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
    expect(host.querySelector('#loan-drone')!.textContent).toContain('TELLO-07 (ID 1) · Verfügbar');
    expect(host.querySelector('#loan-drone')!.textContent).toContain('TELLO-07 (ID 2) · Ausgeliehen');
    expect(host.querySelector<HTMLSelectElement>('#loan-drone')!.options[2].disabled).toBe(true);
    expect(host.querySelector('#loan-group')!.textContent).toContain('Group 3 (ID 4)');
    select('#loan-drone', 1);
    select('#loan-group', 2);
    submit();
    const request = http.expectOne({ method: 'POST', url: '/api/loans' });
    expect(request.request.body).toEqual({ droneId: 1, studentGroupId: 4, loanItems: [] });
    request.flush({ id: 9 });
    load();
    fixture.detectChanges();
    expect(host.querySelector('[role=status]')!.textContent).toContain('Die Drohne wurde ausgeliehen');
    http.verify();
  });

  it.each([
    [400, 'ungültig'], [404, 'nicht gefunden'], [409, 'bereits ausgeliehen'],
  ])('shows HTTP %i as a failure', async (status, message) => {
    const { fixture, http, host, select, submit, load } = await setup();
    select('#loan-drone', 1);
    select('#loan-group', 1);
    submit();
    http.expectOne('/api/loans').flush({ errors: { droneId: ['Bitte wähle eine Drohne.'] } }, { status, statusText: 'Error' });
    if (status !== 400) load();
    fixture.detectChanges();
    expect(host.querySelector('[role=alert]')!.textContent).toContain(message);
    if (status === 400) expect(host.querySelector('[role=alert]')!.textContent).toContain('Bitte wähle eine Drohne.');
    expect(host.querySelector('[role=status]')!.textContent).toBe('');
    http.verify();
  });

  it.each([[4, 8], [0, 0]])('sends quantities %i and %i without item IDs', async (battery, propeller) => {
    const { http, host, select, submit, load } = await setup();
    select('#loan-drone', 1);
    select('#loan-group', 1);
    expect(host.querySelectorAll('input[type=number]')).toHaveLength(2);
    setQuantity(host, '#loan-battery', battery);
    setQuantity(host, '#loan-propeller', propeller);
    submit();
    const request = http.expectOne('/api/loans');
    expect(request.request.body).toEqual({
      droneId: 1, studentGroupId: 3,
      loanItems: battery ? [{ type: 'Battery', quantity: battery }, { type: 'Propeller', quantity: propeller }] : [],
    });
    request.flush({ id: 8 });
    load();
    http.verify();
  });

  it.each([-1, 1.5, 2147483648])('rejects invalid quantity %s', async (quantity) => {
    const { http, host, select, submit } = await setup();
    select('#loan-drone', 1);
    select('#loan-group', 1);
    setQuantity(host, '#loan-battery', quantity);
    submit();
    http.expectNone('/api/loans');
    expect(host.querySelector('[role=alert]')!.textContent).toContain('Akkus');
    http.verify();
  });

  it('rejects unfinished input that the browser reports as an empty bad number', async () => {
    const { http, host, select, submit } = await setup();
    select('#loan-drone', 1);
    select('#loan-group', 1);
    const input = host.querySelector<HTMLInputElement>('#loan-battery')!;
    Object.defineProperty(input, 'validity', { value: { badInput: true } });
    submit();
    http.expectNone('/api/loans');
    expect(host.querySelector('[role=alert]')!.textContent).toContain('Akkus');
    http.verify();
  });

  it('shows a LoanItem field error from the backend', async () => {
    const { fixture, http, host, select, submit } = await setup();
    select('#loan-drone', 1);
    select('#loan-group', 1);
    setQuantity(host, '#loan-propeller', 8);
    submit();
    http.expectOne('/api/loans').flush({ errors: { 'loanItems[0].quantity': ['Menge überprüfen.'] } },
      { status: 400, statusText: 'Bad Request' });
    fixture.detectChanges();
    expect(host.querySelector('[role=alert]')!.textContent).toContain('Menge überprüfen.');
    http.verify();
  });

  function setQuantity(host: HTMLElement, selector: string, value: number) {
    const input = host.querySelector<HTMLInputElement>(selector)!;
    input.value = String(value);
    input.dispatchEvent(new Event('input'));
  }

  it('requires both selections before saving', async () => {
    const { http, host, submit } = await setup();
    submit();
    http.expectNone('/api/loans');
    expect(host.querySelector('[role=alert]')!.textContent).toContain('Wähle');
    http.verify();
  });
});
