import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActiveLoanList } from './active-loan-list';
import { App } from './app';

describe('Active loans in App', () => {
  const row = {
    id: 9, droneName: 'TELLO-07', studentGroupName: 'Group 3', loanDate: '2026-08-19',
    batteryQuantity: 4, propellerQuantity: 8,
  };

  function setupReturn() {
    TestBed.configureTestingModule({
      imports: [App],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const fixture = TestBed.createComponent(App);
    const host: HTMLElement = fixture.nativeElement;
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    const drones = http.match('/api/drones');
    expect(drones).toHaveLength(2);
    drones.forEach((request) => request.flush([{ id: 7, name: 'TELLO-07', availability: 'Loaned' }]));
    const groups = http.match('/api/student-groups');
    expect(groups).toHaveLength(2);
    groups.forEach((request) => request.flush([]));
    http.expectOne('/api/loans/active').flush([row]);
    http.expectOne('/api/loans/history').flush([]);
    fixture.detectChanges();
    host.querySelector<HTMLButtonElement>('app-active-loan-list tbody button')!.click();
    const request = http.expectOne({ method: 'POST', url: '/api/loans/9/return' });
    expect(request.request.body).toBeNull();
    return { fixture, host, http, request };
  }

  it('removes a successful return and reloads Drone availability', () => {
    const { fixture, host, http, request } = setupReturn();
    request.flush({ id: 9, status: 'Returned', returnDate: '2026-08-20' });
    http.expectOne('/api/loans/history').flush([{ ...row, status: 'Returned', returnDate: '2026-08-20' }]);
    http.expectOne('/api/loans/active').flush([]);
    const drones = http.match('/api/drones');
    expect(drones).toHaveLength(2);
    drones.forEach((refresh) => refresh.flush([{ id: 7, name: 'TELLO-07', availability: 'Available' }]));
    http.expectOne('/api/student-groups').flush([]);
    fixture.detectChanges();
    expect(host.querySelector('app-active-loan-list tbody tr')).toBeNull();
    expect(host.querySelector('app-active-loan-list [role=status]')!.textContent).toContain('wurde zurückgegeben');
    expect(host.querySelector('app-drone-list tbody')!.textContent).toContain('Verfügbar');
    expect(host.querySelector('app-loan-history tbody')!.textContent).toContain('Zurückgegeben');
    http.verify();
  });

  it.each([[400, 'vor dem Ausleihdatum'], [404, 'nicht gefunden'], [409, 'bereits zurückgegeben']])(
    'keeps the visible Loan after HTTP %i', (status, message) => {
      const { fixture, host, http, request } = setupReturn();
      request.flush({}, { status, statusText: 'Error' });
      fixture.detectChanges();
      expect(host.querySelector('app-active-loan-list tbody tr')).not.toBeNull();
      expect(host.querySelector('app-active-loan-list [role=alert]')!.textContent).toContain(message);
      expect(host.querySelector('app-active-loan-list [role=status]')!.textContent).toBe('');
      http.expectNone('/api/drones');
      http.verify();
    },
  );

  it('shows a load error and retries the active list', () => {
    TestBed.configureTestingModule({
      imports: [ActiveLoanList],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const fixture = TestBed.createComponent(ActiveLoanList);
    const http = TestBed.inject(HttpTestingController);
    const host: HTMLElement = fixture.nativeElement;
    fixture.detectChanges();
    http.expectOne('/api/loans/active').flush(null, { status: 500, statusText: 'Server Error' });
    fixture.detectChanges();
    expect(host.querySelector('[role=alert]')).not.toBeNull();
    host.querySelector('button')!.click();
    http.expectOne('/api/loans/active').flush([]);
    fixture.detectChanges();
    expect(host.textContent).toContain('keine aktiven Ausleihen');
    http.verify();
  });

  it('shows all five columns and reloads after creating a Loan', async () => {
    TestBed.configureTestingModule({
      imports: [App],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const fixture = TestBed.createComponent(App);
    const host: HTMLElement = fixture.nativeElement;
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    const drones = [{ id: 7, name: 'TELLO-07', availability: 'Available' }];
    const groups = [{ id: 3, name: 'Group 3' }];
    const row = {
      id: 9, droneName: 'TELLO-07', studentGroupName: 'Group 3', loanDate: '2026-08-19',
      batteryQuantity: 4, propellerQuantity: 8,
    };
    const initial = http.match('/api/drones');
    expect(initial).toHaveLength(2);
    initial.forEach((request) => request.flush(drones));
    const initialGroups = http.match('/api/student-groups');
    expect(initialGroups).toHaveLength(2);
    initialGroups.forEach((request) => request.flush(groups));
    http.expectOne('/api/loans/active').flush([]);
    http.expectOne('/api/loans/history').flush([]);
    fixture.detectChanges();
    await fixture.whenStable();
    for (const id of ['#loan-drone', '#loan-group']) {
      const select = host.querySelector<HTMLSelectElement>(id)!;
      select.selectedIndex = 1;
      select.dispatchEvent(new Event('change'));
    }
    host.querySelector('app-loan-form form')!.dispatchEvent(new Event('submit', { cancelable: true }));
    http.expectOne({ method: 'POST', url: '/api/loans' }).flush({ id: 9 });
    http.expectOne({ method: 'GET', url: '/api/loans/active' }).flush([row]);
    const reloaded = http.match('/api/drones');
    expect(reloaded).toHaveLength(2);
    reloaded.forEach((request) => request.flush([{ ...drones[0], availability: 'Loaned' }]));
    http.expectOne('/api/student-groups').flush(groups);
    fixture.detectChanges();
    const cells = host.querySelectorAll('app-active-loan-list tbody td:not(:last-child)');
    expect(Array.from(cells, (cell) => cell.textContent?.trim())).toEqual([
      'TELLO-07', 'Group 3', '19.08.2026', '4', '8',
    ]);
    http.verify();
  });
});
