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
  let nextId = 0;
  socket.addEventListener('message', (event) => {
    const message = JSON.parse(event.data);
    if (message.id) {
      const request = pending.get(message.id);
      if (!request) return;
      pending.delete(message.id);
      if (message.type === 'error') request.reject(new Error(message.message));
      else request.resolve(message.result);
    } else if (message.method === 'network.responseCompleted' &&
        new URL(message.params.response.url).pathname === '/api/loans') {
      statusByContext.get(message.params.context)?.push(message.params.response.status);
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
    statusByContext.set(context, loanStatuses);
    await send('browsingContext.setViewport', { context, viewport: { width: 1440, height: 960 } });
    await send('browsingContext.navigate', { context, url: uiUrl, wait: 'interactive' });
    return {
      loanStatuses,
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
  await startBackend();
  const persisted = await openTab();
  await until('Erneute Ausleihe nach zweitem Backend-Neustart', async () =>
    (await persisted.run(cells, 'app-drone-list tbody td:not(.delete-action)'))[2] === 'Ausgeliehen' &&
    (await persisted.run(cells, 'app-active-loan-list tbody td')).length === 6 &&
    (await persisted.run(cells, 'app-loan-history tbody td')).join('|') === history.join('|'));
  passed('Aktive Ausleihe und Historie nach zweitem Backend-Neustart erhalten');

  const openApi = await (await fetchLocal(`${apiUrl}/openapi/v1.json`)).json();
  assert.equal(openApi.info.title, 'Drohnenverwaltung');
  assert.equal(openApi.paths['/api/loans'].post.summary, 'Drohne ausleihen');
  passed('Deutsche OpenAPI-Beschreibungen');
} finally {
  browserSockets.forEach((socket) => socket.close());
  await Promise.all(children.map(stop));
  console.log(`SQLite-Datei und Prozesslogs: ${work}`);
}
