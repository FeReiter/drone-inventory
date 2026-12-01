import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { App } from './app';

const drones = [{ id: 7, name: 'TELLO-07', description: null, availability: 'Available' }];
const groups = [{ id: 3, name: 'Gruppe 3' }];
const history = [{
  id: 11, droneName: 'TELLO-07', studentGroupName: 'Gruppe 3', status: 'Returned',
  loanDate: '2026-08-19', returnDate: '2026-08-20', batteryQuantity: 4, propellerQuantity: 8,
}];

function setup() {
  TestBed.configureTestingModule({
    imports: [App],
    providers: [provideHttpClient(), provideHttpClientTesting()],
  });
  const fixture = TestBed.createComponent(App);
  const host: HTMLElement = fixture.nativeElement;
  const http = TestBed.inject(HttpTestingController);
  fixture.detectChanges();

  function flushLists(droneCount: number, groupCount: number, visibleDrones = drones, visibleGroups = groups) {
    const droneRequests = http.match({ method: 'GET', url: '/api/drones' });
    const groupRequests = http.match({ method: 'GET', url: '/api/student-groups' });
    expect(droneRequests).toHaveLength(droneCount);
    expect(groupRequests).toHaveLength(groupCount);
    droneRequests.forEach((request) => request.flush(visibleDrones));
    groupRequests.forEach((request) => request.flush(visibleGroups));
  }

  flushLists(2, 2);
  http.expectOne('/api/loans/active').flush([]);
  http.expectOne('/api/loans/history').flush(history);
  fixture.detectChanges();
  for (const dialog of host.querySelectorAll('dialog')) {
    // jsdom does not implement modal dialogs. Firefox verifies native behavior.
    dialog.showModal = () => dialog.setAttribute('open', '');
    dialog.close = () => dialog.removeAttribute('open');
  }

  return { fixture, host, http, flushLists };
}

describe.each([
  { list: 'app-drone-list', path: '/api/drones/7', name: 'TELLO-07', select: '#loan-drone', deleteDrone: true },
  { list: 'app-student-group-list', path: '/api/student-groups/3', name: 'Gruppe 3', select: '#loan-group', deleteDrone: false },
])('Deletion in $list', ({ list, path, name, select, deleteDrone }) => {
  function openDialog() {
    const setupResult = setup();
    const { fixture, host } = setupResult;
    const container = host.querySelector(list)!;
    const action = container.querySelector<HTMLButtonElement>('tbody button')!;
    action.click();
    fixture.detectChanges();
    const dialog = container.querySelector('dialog')!;
    expect(dialog.open).toBe(true);
    expect(dialog.textContent).toContain(name);
    const [cancel, confirm] = dialog.querySelectorAll('button');
    return { ...setupResult, container, dialog, cancel, confirm };
  }

  it('can cancel and sends no DELETE request', () => {
    const { http, container, dialog, cancel } = openDialog();
    cancel.click();
    expect(dialog.open).toBe(false);
    expect(container.querySelector('tbody')?.textContent).toContain(name);
    http.expectNone(path);
    http.verify();
  });

  it('deletes only after confirmation and refreshes the list and loan options', async () => {
    const { fixture, host, http, flushLists, dialog, container, confirm } = openDialog();
    await fixture.whenStable();
    const dropdown = host.querySelector<HTMLSelectElement>(select)!;
    expect(dropdown.options[1].textContent).toContain(name);
    dropdown.selectedIndex = 1;
    dropdown.dispatchEvent(new Event('change'));
    http.expectNone(path);

    confirm.click();
    fixture.detectChanges();
    expect(dialog.open).toBe(false);
    expect(container.querySelector<HTMLButtonElement>('tbody button')!.disabled).toBe(true);
    http.expectOne({ method: 'DELETE', url: path }).flush(null, { status: 204, statusText: 'No Content' });
    flushLists(deleteDrone ? 2 : 1, deleteDrone ? 1 : 2, deleteDrone ? [] : drones, deleteDrone ? groups : []);
    fixture.detectChanges();
    await fixture.whenStable();

    expect(container.querySelector('tbody tr')).toBeNull();
    expect(container.querySelector('[role=status]')?.textContent).toContain('wurde gelöscht');
    expect(dropdown.options).toHaveLength(1);
    expect(dropdown.selectedIndex).toBe(0);
    expect(host.querySelector('app-loan-history tbody')?.textContent).toContain(name);
    http.verify();
  });

  it.each([[409, 'aktiven Ausleihe'], [404, 'nicht gefunden'], [500, 'konnte nicht gelöscht werden']])(
    'keeps the row and reports HTTP %i in German', (status, message) => {
      const { fixture, http, container, confirm } = openDialog();
      confirm.click();
      http.expectOne({ method: 'DELETE', url: path }).flush({}, { status, statusText: 'Error' });
      fixture.detectChanges();
      expect(container.querySelector('tbody')?.textContent).toContain(name);
      expect(container.querySelector('[role=alert]')?.textContent).toContain(message);
      expect(container.querySelector('[role=status]')?.textContent).toBe('');
      http.verify();
    },
  );
});

it('reloads the group list and loan choices after creating a group', async () => {
  const { fixture, host, http, flushLists } = setup();
  const field = host.querySelector<HTMLInputElement>('#student-group-name')!;
  field.value = 'Gruppe 5';
  field.dispatchEvent(new Event('input'));
  host.querySelector('app-student-group-form form')!.dispatchEvent(new Event('submit', { cancelable: true }));
  const added = { id: 5, name: 'Gruppe 5' };
  http.expectOne({ method: 'POST', url: '/api/student-groups' }).flush(added);
  flushLists(1, 2, drones, [...groups, added]);
  fixture.detectChanges();
  await fixture.whenStable();
  expect(host.querySelector('app-student-group-list tbody')?.textContent).toContain('Gruppe 5');
  expect(host.querySelector('#loan-group')?.textContent).toContain('Gruppe 5');
  http.verify();
});
