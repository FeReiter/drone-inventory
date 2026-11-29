import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { LoanForm } from './loan-form';

describe('LoanForm', () => {
  const drones = [
    { id: 1, name: 'TELLO-07', availability: 'Available' },
    { id: 2, name: 'TELLO-07', availability: 'Loaned' },
  ];
  const groups = [{ id: 3, name: 'Group 3' }, { id: 4, name: 'Group 3' }];

  async function setup() {
    TestBed.configureTestingModule({
      imports: [LoanForm],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const fixture = TestBed.createComponent(LoanForm);
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    function load() {
      http.expectOne('/api/drones').flush(drones);
      http.expectOne('/api/student-groups').flush(groups);
      fixture.detectChanges();
    }
    load();
    await fixture.whenStable();
    const host: HTMLElement = fixture.nativeElement;
    function select(id: string, index: number) {
      const input = host.querySelector<HTMLSelectElement>(id)!;
      input.selectedIndex = index;
      input.dispatchEvent(new Event('change'));
    }
    function submit() {
      host.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
      fixture.detectChanges();
    }
    return { fixture, http, host, select, submit, load };
  }

  it('shows duplicate IDs and availability, posts only the selections and reloads', async () => {
    const { fixture, http, host, select, submit, load } = await setup();
    expect(host.querySelector('#loan-drone')!.textContent).toContain('TELLO-07 (ID 1) · Available');
    expect(host.querySelector('#loan-drone')!.textContent).toContain('TELLO-07 (ID 2) · Loaned');
    expect(host.querySelector<HTMLSelectElement>('#loan-drone')!.options[2].disabled).toBe(true);
    expect(host.querySelector('#loan-group')!.textContent).toContain('Group 3 (ID 4)');
    select('#loan-drone', 1);
    select('#loan-group', 2);
    submit();
    const request = http.expectOne({ method: 'POST', url: '/api/loans' });
    expect(request.request.body).toEqual({ droneId: 1, studentGroupId: 4 });
    request.flush({ id: 9 });
    load();
    fixture.detectChanges();
    expect(host.querySelector('[role=status]')!.textContent).toContain('Loan wurde angelegt');
    http.verify();
  });

  it.each([
    [400, 'ungültig'], [404, 'nicht gefunden'], [409, 'bereits ausgeliehen'],
  ])('shows HTTP %i as a failure', async (status, message) => {
    const { fixture, http, host, select, submit, load } = await setup();
    select('#loan-drone', 1);
    select('#loan-group', 1);
    submit();
    http.expectOne('/api/loans').flush({ errors: { droneId: ['DroneId prüfen.'] } }, { status, statusText: 'Error' });
    if (status !== 400) load();
    fixture.detectChanges();
    expect(host.querySelector('[role=alert]')!.textContent).toContain(message);
    if (status === 400) expect(host.querySelector('[role=alert]')!.textContent).toContain('DroneId prüfen.');
    expect(host.querySelector('[role=status]')!.textContent).toBe('');
    http.verify();
  });

  it('requires both selections before saving', async () => {
    const { http, host, submit } = await setup();
    submit();
    http.expectNone('/api/loans');
    expect(host.querySelector('[role=alert]')!.textContent).toContain('Wähle');
    http.verify();
  });
});
