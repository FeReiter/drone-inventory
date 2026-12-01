import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { mkdir, mkdtemp, open, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const backend = join(root, 'backend/DroneInventory.Api');
const frontend = join(root, 'frontend/drone-inventory-ui');
const work = await mkdtemp(join(tmpdir(), 'drone-inventory-browser-'));
const dotnet = process.env.DOTNET ?? 'dotnet';
const ef = process.env.DOTNET_EF;
const apiUrl = 'http://localhost:' + (process.env.BROWSER_API_PORT ?? '5250');
const uiPort = process.env.BROWSER_UI_PORT ?? '4420';
const uiUrl = 'http://localhost:' + uiPort;
const env = {
  ...process.env,
  ASPNETCORE_ENVIRONMENT: 'Development',
  ConnectionStrings__DroneInventory: `Data Source=${join(work, 'test.db')};Foreign Keys=True`,
};
const children = [];
const browserSockets = [];

async function until(label, get) {
  const deadline = Date.now() + 30_000;
  let lastError;
  while (Date.now() < deadline) {
    try {
      const result = await get();
      if (result) return result;
    } catch (error) {
      lastError = error;
    }
    await delay(150);
  }
  throw new Error(`Zeitlimit: ${label}`, { cause: lastError });
}

async function start(command, args, cwd, name) {
  const log = await open(join(work, `${name}.log`), 'a');
  const child = spawn(command, args, { cwd, env, stdio: ['ignore', log.fd, log.fd] });
  children.push(child);
  try {
    await once(child, 'spawn');
  } finally {
    await log.close();
  }
  return child;
}

async function stop(child) {
  if (child.exitCode !== null || child.signalCode !== null || !child.pid) return;
  const closed = once(child, 'exit');
  child.kill();
  if (!(await Promise.race([closed.then(() => true), delay(3000, false, { ref: false })]))) {
    child.kill('SIGKILL');
    await closed;
  }
}

async function fetchLocal(url, options) {
  return fetch(url, { ...options, signal: AbortSignal.timeout(2000) });
}

async function requireFree(url) {
  const response = await fetchLocal(url).catch(() => null);
  assert.equal(response, null, `Port bereits belegt: ${url}`);
}

async function startBackend() {
  const child = await start(dotnet,
    ['bin/Debug/net10.0/DroneInventory.Api.dll', '--urls', apiUrl], backend, 'backend');
  await until('Backend bereit', async () => (await fetchLocal(`${apiUrl}/api/drones`)).ok);
  return child;
}

async function connectBrowser(url) {
  const socket = new WebSocket(url);
  const pending = new Map();
  const statusByContext = new Map();
  const deletesByContext = new Map();
  let nextId = 0;
  socket.addEventListener('message', (event) => {
    const message = JSON.parse(event.data);
    if (message.id) {
      const request = pending.get(message.id);
      if (!request) return;
      pending.delete(message.id);
      if (message.type === 'error') request.reject(new Error(message.message));
      else request.resolve(message.result);
    } else if (message.method === 'network.responseCompleted') {
      const { context, request, response } = message.params;
      const path = new URL(response.url).pathname;
      if (path === '/api/loans') statusByContext.get(context)?.push(response.status);
      if (request.method === 'DELETE' && /^\/api\/(drones|student-groups)\/\d+$/.test(path)) {
        deletesByContext.get(context)?.push({ path, status: response.status });
      }
    }
  });
  socket.addEventListener('close', () => {
    for (const request of pending.values()) request.reject(new Error('Firefox hat die Verbindung geschlossen.'));
    pending.clear();
  });
  await new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve, { once: true });
    socket.addEventListener('error', reject, { once: true });
  });
  browserSockets.push(socket);

  async function send(method, params = {}) {
    const id = ++nextId;
    const response = new Promise((resolve, reject) => pending.set(id, { resolve, reject }));
    socket.send(JSON.stringify({ id, method, params }));
    try {
      return await Promise.race([
        response,
        delay(5000, undefined, { ref: false }).then(() => { throw new Error(`Firefox: ${method}`); }),
      ]);
    } finally {
      pending.delete(id);
    }
  }

  await send('session.new', { capabilities: { alwaysMatch: {} } });
  await send('session.subscribe', { events: ['network.responseCompleted'] });

  return async function openTab() {
    const { context } = await send('browsingContext.create', { type: 'tab' });
    const loanStatuses = [];
    const deleteResponses = [];
    statusByContext.set(context, loanStatuses);
    deletesByContext.set(context, deleteResponses);
    await send('browsingContext.setViewport', { context, viewport: { width: 1440, height: 960 } });
    await send('browsingContext.navigate', { context, url: uiUrl, wait: 'interactive' });
    return {
      loanStatuses,
      deleteResponses,
      async screenshot(name, width, height) {
        await send('browsingContext.setViewport', { context, viewport: { width, height } });
        const { data } = await send('browsingContext.captureScreenshot', { context, origin: 'document' });
        await writeFile(join(work, name), Buffer.from(data, 'base64'));
      },
      async run(fn, ...args) {
        const result = await send('script.evaluate', {
          expression: `JSON.stringify((${fn})(...${JSON.stringify(args)}) ?? null)`,
          target: { context }, awaitPromise: false,
        });
        if (result.type === 'exception') throw new Error(result.exceptionDetails.text);
        return JSON.parse(result.result.value);
      },
    };
  };
}

function fill(selector, value) {
  const element = document.querySelector(selector);
  element.value = value;
  element.dispatchEvent(new Event('input', { bubbles: true }));
}

function select() {
  for (const id of ['#loan-drone', '#loan-group']) {
    const element = document.querySelector(id);
    element.selectedIndex = 1;
    element.dispatchEvent(new Event('change', { bubbles: true }));
  }
}

function click(selector) {
  const element = document.querySelector(selector);
  if (!element || element.disabled) throw new Error(`Aktion nicht verfügbar: ${selector}`);
  element.click();
}

function text(selector) {
  return document.querySelector(selector)?.textContent?.trim() ?? '';
}

function cells(selector) {
  return Array.from(document.querySelectorAll(selector), (cell) => cell.textContent.trim());
}

async function readyToLoan(tab) {
  await until('Drone und StudentGroup auswählbar', () => tab.run(() => {
    const drone = document.querySelector('#loan-drone option:nth-child(2)');
    const group = document.querySelector('#loan-group option:nth-child(2)');
    return drone && !drone.disabled && group && !document.querySelector('app-loan-form button[type=submit]').disabled;
  }));
}

const deleteCases = [
  {
    list: 'app-drone-list', resource: 'drones', name: 'TELLO-07', label: 'Drohne',
    select: '#loan-drone', empty: 'Es sind noch keine Drohnen vorhanden.',
  },
  {
    list: 'app-student-group-list', resource: 'student-groups', name: 'Gruppe 3', label: 'Schülergruppe',
    select: '#loan-group', empty: 'Es sind noch keine Schülergruppen vorhanden.',
  },
];

async function openDeleteDialog(tab, { list, name, label }) {
  await tab.run(click, `${list} tbody button`);
  await until(`Löschdialog für ${name} sichtbar`, () => tab.run((selector, displayName, heading) => {
    const dialog = document.querySelector(`${selector} dialog:modal`);
    return dialog?.querySelector('h2')?.textContent === heading &&
      dialog.textContent.includes(displayName) &&
      dialog.querySelector('button').textContent.trim() === 'Abbrechen' &&
      document.activeElement === dialog.querySelector('button');
  }, list, name, `${label} löschen?`));
}

async function historyRows(tab) {
  const rows = await tab.run(() => Array.from(
    document.querySelectorAll('app-loan-history tbody tr'),
    (row) => Array.from(row.cells, (cell) => cell.textContent.trim()),
  ));
  return rows.sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
}

function emptyListAndChoice({ list, select, empty }) {
  const overview = document.querySelector(list);
  return overview?.textContent.includes(empty) && !overview.querySelector('tbody tr') &&
    document.querySelector(select).options.length === 1;
}

const passed = (label) => console.log(`OK ${label}`);

try {
  await requireFree(apiUrl);
  await requireFree(uiUrl);
  const migration = spawnSync(ef ?? dotnet,
    [...(ef ? [] : ['ef']), 'database', 'update', '--no-build'],
    { cwd: backend, env, encoding: 'utf8', timeout: 30_000 });
  assert.equal(migration.status, 0, migration.error?.message ?? migration.stderr);
  passed('Migration auf neuer SQLite-Datei');
  let api = await startBackend();

  const angularArgs = ['node_modules/@angular/cli/bin/ng.js', 'serve', '--port', uiPort];
  if (process.env.BROWSER_API_PORT) {
    const proxyConfig = join(work, 'proxy.json');
    await writeFile(proxyConfig, JSON.stringify({ '/api/**': { target: apiUrl } }));
    angularArgs.push('--proxy-config', proxyConfig);
  }
  await start(process.execPath, angularArgs, frontend, 'angular');
  await until('Angular und REST-Proxy bereit', async () => (await fetchLocal(`${uiUrl}/api/drones`)).ok);
  const profile = join(work, 'firefox');
  await mkdir(profile);
  await start(process.env.FIREFOX ?? 'firefox',
    ['--headless', '--no-remote', '--remote-debugging-port', '0', '--profile', profile, 'about:blank'],
    work, 'firefox');
  const browserUrl = await until('Firefox WebDriver BiDi', async () => {
    const log = await readFile(join(work, 'firefox.log'), 'utf8');
    return log.match(/WebDriver BiDi listening on (ws:\/\/[^\s]+)/)?.[1];
  });
  const openTab = await connectBrowser(`${browserUrl}/session`);
  const main = await openTab();
  try {
    await until('Drohnenverwaltung im sichtbaren Bereich', () => main.run(() => {
      const field = document.querySelector('#drone-name');
      return document.documentElement.lang === 'de-AT' && document.title === 'Drohnenverwaltung' &&
        document.querySelector('h1')?.textContent === 'Drohnenverwaltung' &&
        field && field.getBoundingClientRect().top < innerHeight &&
        !document.querySelector('a[href*="angular.dev"]');
    }));
    passed('Drohnenverwaltung öffnet direkt im Browser');
  } catch (error) {
    console.error(await main.run(() => ({ url: location.href, title: document.title, lang: document.documentElement.lang, heading: document.querySelector('h1')?.textContent, height: innerHeight, fieldTop: document.querySelector('#drone-name')?.getBoundingClientRect().top })));
    throw error;
  }
  await main.run(fill, '#drone-name', 'TELLO-07');
  await main.run(fill, '#drone-description', 'SSID: TELLO-9FA21B, rechter Propellerschutz beschädigt');
  await main.run(click, 'app-drone-form button[type=submit]');
  await until('Drone angelegt und verfügbar', async () =>
    (await main.run(cells, 'app-drone-list tbody td:not(.delete-action)')).join('|') ===
    'TELLO-07|SSID: TELLO-9FA21B, rechter Propellerschutz beschädigt|Verfügbar');
  passed('Drone mit Freitext angelegt und als Verfügbar angezeigt');

  await main.run(fill, '#student-group-name', 'Gruppe 3');
  await main.run(click, 'app-student-group-form button[type=submit]');
  await until('StudentGroup bestätigt', async () =>
    (await main.run(text, 'app-student-group-form [role=status]')).includes('Gruppe 3'));
  passed('StudentGroup in Angular angelegt');

  const stale = await openTab();
  await readyToLoan(main);
  await readyToLoan(stale);
  await main.run(select);
  await stale.run(select);
  await main.run(fill, '#loan-battery', '4');
  await main.run(fill, '#loan-propeller', '8');
  await main.run(click, 'app-loan-form button[type=submit]');
  await until('Ausgeliehen und aktive Liste', async () => {
    const active = await main.run(cells, 'app-active-loan-list tbody td');
    return active.length === 6 && (await main.run(cells, 'app-drone-list tbody td:not(.delete-action)'))[2] === 'Ausgeliehen' &&
      await main.run(() => document.querySelector('#loan-drone option:nth-child(2)')?.disabled);
  });
  const active = await main.run(cells, 'app-active-loan-list tbody td');
  assert.deepEqual([active[0], active[1], active[3], active[4]], ['TELLO-07', 'Gruppe 3', '4', '8']);
  assert.match(active[2], /^\d{2}\.\d{2}\.\d{4}$/);
  assert.deepEqual(main.loanStatuses, [201]);
  assert.equal(await main.run(() => document.querySelector('#loan-drone option:nth-child(2)').disabled), true);
  passed('Loan mit 4 Battery und 8 Propeller, aktive Liste und Ausgeliehen');

  await stale.run(click, 'app-loan-form button[type=submit]');
  await until('Zweitversuch mit HTTP 409', async () =>
    stale.loanStatuses.includes(409) &&
    (await stale.run(text, 'app-loan-form [role=alert]')).includes('bereits ausgeliehen'));
  assert.deepEqual(stale.loanStatuses, [409]);
  passed('Veraltete Auswahl im zweiten Tab erhält HTTP 409');

  await main.run(click, 'app-active-loan-list tbody button');
  await until('Rückgabe, Verfügbar und Historie', async () =>
    (await main.run(cells, 'app-drone-list tbody td:not(.delete-action)'))[2] === 'Verfügbar' &&
    (await main.run(cells, 'app-active-loan-list tbody td')).length === 0 &&
    (await main.run(cells, 'app-loan-history tbody td')).length === 7);
  const history = await main.run(cells, 'app-loan-history tbody td');
  assert.deepEqual(history.slice(0, 4), ['TELLO-07', 'Gruppe 3', 'Zurückgegeben', active[2]]);
  assert.match(history[4], /^\d{2}\.\d{2}\.\d{4}$/);
  const toIso = (date) => date.split('.').reverse().join('-');
  assert.ok(toIso(history[4]) >= toIso(active[2]));
  assert.deepEqual(history.slice(5), ['4', '8']);
  passed('Rückgabe gibt Drone frei und erhält alle Daten in der Historie');

  await main.screenshot('01-drohnenverwaltung.png', 1440, 960);
  await stop(api);
  api = await startBackend();
  const restarted = await openTab();
  await readyToLoan(restarted);
  await until('Historie nach Backend-Neustart und Seitenaufruf', async () =>
    (await restarted.run(cells, 'app-loan-history tbody td')).length === 7 &&
    (await restarted.run(cells, 'app-drone-list tbody td:not(.delete-action)'))[2] === 'Verfügbar' &&
    (await restarted.run(text, 'app-active-loan-list')).includes('keine aktiven Ausleihen vorhanden'));
  assert.deepEqual(await restarted.run(cells, 'app-loan-history tbody td'), history);
  assert.equal((await restarted.run(cells, 'app-drone-list tbody td:not(.delete-action)'))[2], 'Verfügbar');
  assert.deepEqual(await restarted.run(cells, 'app-active-loan-list tbody td'), []);
  passed('Historie und Verfügbar nach Backend-Neustart aus derselben SQLite-Datei');

  await restarted.run(select);
  await restarted.run(click, 'app-loan-form button[type=submit]');
  await until('Erneute Loan mit Verfügbar→Ausgeliehen', async () =>
    (await restarted.run(cells, 'app-drone-list tbody td:not(.delete-action)'))[2] === 'Ausgeliehen' &&
    (await restarted.run(cells, 'app-active-loan-list tbody td')).length === 6);
  assert.deepEqual(restarted.loanStatuses, [201]);
  assert.deepEqual((await restarted.run(cells, 'app-active-loan-list tbody td')).slice(3, 5), ['0', '0']);
  assert.deepEqual(await restarted.run(cells, 'app-loan-history tbody td'), history);
  passed('Dieselbe Drohne erneut ausgeliehen, Historie unverändert');

  await restarted.screenshot('02-aktive-ausleihe.png', 1440, 960);
  await restarted.screenshot('03-mobil.png', 390, 844);
  assert.equal(await restarted.run(() => document.documentElement.scrollWidth <= innerWidth), true);
  await stop(api);
  api = await startBackend();
  const persisted = await openTab();
  await until('Erneute Ausleihe nach zweitem Backend-Neustart', async () =>
    (await persisted.run(cells, 'app-drone-list tbody td:not(.delete-action)'))[2] === 'Ausgeliehen' &&
    (await persisted.run(cells, 'app-active-loan-list tbody td')).length === 6 &&
    (await persisted.run(cells, 'app-loan-history tbody td')).join('|') === history.join('|'));
  passed('Aktive Ausleihe und Historie nach zweitem Backend-Neustart erhalten');

  await until('Schülergruppenliste geladen', async () =>
    (await persisted.run(cells, 'app-student-group-list tbody td:first-child')).includes('Gruppe 3'));
  for (const [index, target] of deleteCases.entries()) {
    await openDeleteDialog(persisted, target);
    if (index === 0) await persisted.screenshot('04-loeschbestaetigung.png', 1440, 960);
    await persisted.run(click, `${target.list} dialog button:first-child`);
    assert.equal(await persisted.run((list) => !!document.querySelector(`${list} dialog[open]`), target.list), false);
    assert.ok((await persisted.run(text, `${target.list} tbody`)).includes(target.name));
  }
  assert.deepEqual(persisted.deleteResponses, []);
  passed('Beide Löschdialoge abbrechbar, Datensätze bleiben sichtbar');

  for (const [index, target] of deleteCases.entries()) {
    await openDeleteDialog(persisted, target);
    await persisted.run(click, `${target.list} dialog button:last-child`);
    await until(`Aktive Ausleihe verhindert Löschen von ${target.name}`, async () =>
      persisted.deleteResponses.length === index + 1 &&
      (await persisted.run(text, `${target.list} [role=alert]`)).includes('aktiven Ausleihe'));
    assert.match(persisted.deleteResponses[index].path, new RegExp(`^/api/${target.resource}/[0-9]+$`));
    assert.equal(persisted.deleteResponses[index].status, 409);
    assert.ok((await persisted.run(text, `${target.list} tbody`)).includes(target.name));
  }
  assert.deepEqual(await persisted.run(cells, 'app-loan-history tbody td'), history);
  await persisted.screenshot('05-loeschkonflikt.png', 1440, 960);
  passed('Aktive Ausleihe verhindert beide Löschungen mit HTTP 409 und deutschen Meldungen');

  await persisted.run(click, 'app-active-loan-list tbody button');
  await readyToLoan(persisted);
  await until('Zweite Rückgabe vollständig gespeichert', async () =>
    (await persisted.run(cells, 'app-loan-history tbody td')).length === 14 &&
    (await persisted.run(cells, 'app-active-loan-list tbody td')).length === 0);
  const historyBeforeDelete = await historyRows(persisted);
  assert.equal(historyBeforeDelete.length, 2);
  assert.ok(historyBeforeDelete.some(row => JSON.stringify(row) === JSON.stringify(history)));
  const secondHistory = historyBeforeDelete.find(row => row[5] === '0' && row[6] === '0');
  assert.ok(secondHistory);
  assert.deepEqual(secondHistory.slice(0, 3), ['TELLO-07', 'Gruppe 3', 'Zurückgegeben']);
  assert.match(secondHistory[3], /^\d{2}\.\d{2}\.\d{4}$/);
  assert.match(secondHistory[4], /^\d{2}\.\d{2}\.\d{4}$/);
  assert.ok(toIso(secondHistory[4]) >= toIso(secondHistory[3]));

  for (const [index, target] of deleteCases.entries()) {
    await openDeleteDialog(persisted, target);
    await persisted.run(click, `${target.list} dialog button:last-child`);
    await until(`${target.name} gelöscht und Auswahl neu geladen`, async () =>
      persisted.deleteResponses.length === index + 3 &&
      (await persisted.run(text, `${target.list} [role=status]`)).includes(`„${target.name}“ wurde gelöscht`) &&
      await persisted.run(emptyListAndChoice, target));
    assert.deepEqual(persisted.deleteResponses[index + 2], { ...persisted.deleteResponses[index], status: 204 });
    assert.deepEqual(await historyRows(persisted), historyBeforeDelete);
  }
  await persisted.screenshot('06-historie-nach-loeschung.png', 1440, 960);
  passed('Beide Löschungen liefern HTTP 204, Listen und Auswahl aktualisiert, Historie erhalten');

  await stop(api);
  await startBackend();
  const afterDeleteRestart = await openTab();
  await until('Löschungen und Historie nach drittem Backend-Neustart', async () => {
    const lists = await Promise.all(deleteCases.map(target => afterDeleteRestart.run(emptyListAndChoice, target)));
    return lists.every(Boolean) && (await historyRows(afterDeleteRestart)).length === historyBeforeDelete.length;
  });
  assert.deepEqual(await historyRows(afterDeleteRestart), historyBeforeDelete);

  const droneOptions = await fetchLocal(`${uiUrl}/api/drones`);
  const groupOptions = await fetchLocal(`${uiUrl}/api/student-groups`);
  assert.equal(droneOptions.status, 200);
  assert.equal(groupOptions.status, 200);
  assert.deepEqual(await droneOptions.json(), []);
  assert.deepEqual(await groupOptions.json(), []);
  passed('Soft Delete und vollständige Historie nach drittem Backend-Neustart erhalten');

  const openApi = await (await fetchLocal(`${apiUrl}/openapi/v1.json`)).json();
  assert.equal(openApi.info.title, 'Drohnenverwaltung');
  assert.equal(openApi.paths['/api/loans'].post.summary, 'Drohne ausleihen');
  assert.equal(openApi.paths['/api/drones/{id}'].delete.summary, 'Drohne löschen');
  assert.equal(openApi.paths['/api/student-groups/{id}'].delete.summary, 'Schülergruppe löschen');
  passed('Deutsche OpenAPI-Beschreibungen');
} finally {
  browserSockets.forEach((socket) => socket.close());
  await Promise.all(children.map(stop));
  console.log(`SQLite-Datei und Prozesslogs: ${work}`);
}
