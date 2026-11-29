import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { DroneForm } from './drone-form';

describe('DroneForm', () => {
  function setup() {
    TestBed.configureTestingModule({
      imports: [DroneForm],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const fixture = TestBed.createComponent(DroneForm);
    fixture.detectChanges();
    const host: HTMLElement = fixture.nativeElement;
    const http = TestBed.inject(HttpTestingController);
    function submit(name: string, description = '') {
      const input = host.querySelector<HTMLInputElement>('input')!;
      input.value = name;
      input.dispatchEvent(new Event('input'));
      const textarea = host.querySelector<HTMLTextAreaElement>('textarea')!;
      textarea.value = description;
      textarea.dispatchEvent(new Event('input'));
      host.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
      fixture.detectChanges();
    }
    return { fixture, host, http, submit };
  }

  it.each(['Ä', 'x'.repeat(100)])('sends only the name and description and shows success', (name) => {
    const { fixture, host, http, submit } = setup();
    submit(` ${name} `, ' Freitext ');
    const request = http.expectOne({ url: '/api/drones', method: 'POST' });
    expect(request.request.body).toEqual({ name, description: ' Freitext ' });
    request.flush({ id: 1, name, description: ' Freitext ' }, { status: 201, statusText: 'Created' });
    fixture.detectChanges();
    expect(host.querySelector('[role=status]')!.textContent).toContain('wurde angelegt');
    http.verify();
  });

  it.each(['', '  ', 'x'.repeat(101)])('rejects an invalid name before HTTP', (name) => {
    const { host, http, submit } = setup();
    submit(name);
    http.expectNone('/api/drones');
    expect(host.querySelector('#drone-name-error')!.textContent).toContain('1 bis 100');
    http.verify();
  });

  it('displays backend field errors and keeps the input', () => {
    const { fixture, host, http, submit } = setup();
    submit('TELLO-07');
    http.expectOne('/api/drones').flush({ errors: { name: ['Backend-Feldfehler'] } },
      { status: 400, statusText: 'Bad Request' });
    fixture.detectChanges();
    expect(host.querySelector('#drone-name-error')!.textContent).toContain('Backend-Feldfehler');
    expect(host.querySelector('input')!.value).toBe('TELLO-07');
    http.verify();
  });
});
