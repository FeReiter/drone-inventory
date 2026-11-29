import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { StudentGroupForm } from './student-group-form';

describe('StudentGroupForm', () => {
  function setup() {
    TestBed.configureTestingModule({
      imports: [StudentGroupForm],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const fixture = TestBed.createComponent(StudentGroupForm);
    fixture.detectChanges();
    const host: HTMLElement = fixture.nativeElement;
    const http = TestBed.inject(HttpTestingController);
    function submit(name: string) {
      const input = host.querySelector<HTMLInputElement>('input')!;
      input.value = name;
      input.dispatchEvent(new Event('input'));
      host.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
      fixture.detectChanges();
    }
    return { fixture, host, http, submit };
  }

  it.each(['Group 3', 'Ä', 'x'.repeat(100)])('sends only the name and shows success', (name) => {
    const { fixture, host, http, submit } = setup();
    submit(` ${name} `);
    const request = http.expectOne({ url: '/api/student-groups', method: 'POST' });
    expect(request.request.body).toEqual({ name });
    request.flush({ id: 1, name }, { status: 201, statusText: 'Created' });
    fixture.detectChanges();
    expect(host.querySelector('[role=status]')!.textContent).toContain('wurde angelegt');
    http.verify();
  });

  it.each(['', '  ', 'x'.repeat(101)])('rejects an invalid name before HTTP', (name) => {
    const { host, http, submit } = setup();
    submit(name);
    http.expectNone('/api/student-groups');
    expect(host.querySelector('#student-group-name-error')!.textContent).toContain('1 bis 100');
    http.verify();
  });

  it('displays backend field errors and keeps the input', () => {
    const { fixture, host, http, submit } = setup();
    submit('Group 3');
    http.expectOne('/api/student-groups').flush({ errors: { name: ['Backend-Feldfehler'] } },
      { status: 400, statusText: 'Bad Request' });
    fixture.detectChanges();
    expect(host.querySelector('#student-group-name-error')!.textContent).toContain('Backend-Feldfehler');
    expect(host.querySelector('input')!.value).toBe('Group 3');
    http.verify();
  });
});
