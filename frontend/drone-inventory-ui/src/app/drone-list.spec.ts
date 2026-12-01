import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { App } from './app';

describe('Drone list in App', () => {
  function setup() {
    TestBed.configureTestingModule({
      imports: [App],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const http = TestBed.inject(HttpTestingController);
    const initial = http.match({ method: "GET", url: "/api/drones" });
    initial[1].flush([]);
    const groups = http.match("/api/student-groups");
    expect(groups).toHaveLength(2);
    groups.forEach((request) => request.flush([]));
    http.expectOne("/api/loans/active").flush([]);
    http.expectOne("/api/loans/history").flush([]);
    const list = initial[0];
    return { fixture, host: fixture.nativeElement as HTMLElement, http, list };
  }

  it('shows both availabilities and reloads after a successful POST', () => {
    const { fixture, host, http, list } = setup();
    const drones = [
      { id: 1, name: 'TELLO-02', description: 'Freitext A', availability: 'Available' },
      { id: 2, name: 'TELLO-07', description: 'Freitext B', availability: 'Loaned' },
    ];
    list.flush(drones);
    fixture.detectChanges();
    const rows = host.querySelectorAll('app-drone-list tbody tr');
    expect(rows[0].textContent).toContain('TELLO-02Freitext AVerfügbar');
    expect(rows[1].textContent).toContain('TELLO-07Freitext BAusgeliehen');

    const name = host.querySelector<HTMLInputElement>('#drone-name')!;
    name.value = 'TELLO-09';
    name.dispatchEvent(new Event('input'));
    host.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
    const added = { id: 3, name: 'TELLO-09', description: null, availability: 'Available' };
    http.expectOne({ url: '/api/drones', method: 'POST' }).flush(added);
    const reloaded = http.match({ method: "GET", url: "/api/drones" });
    expect(reloaded).toHaveLength(2);
    reloaded[1].flush([]);
    http.expectOne("/api/student-groups").flush([]);
    reloaded[0].flush([...drones, added]);
    fixture.detectChanges();
    expect(host.querySelectorAll('app-drone-list tbody tr')).toHaveLength(3);
    expect(host.querySelector('app-drone-list tbody')!.textContent).toContain('TELLO-09');
    http.verify();
  });

  it('shows a load error and supports retry to an empty result', () => {
    const { fixture, host, http, list } = setup();
    list.flush(null, { status: 500, statusText: 'Server Error' });
    fixture.detectChanges();
    expect(host.querySelector('app-drone-list [role=alert]')!.textContent).toContain('nicht geladen');
    host.querySelector<HTMLButtonElement>('app-drone-list button')!.click();
    http.expectOne('/api/drones').flush([]);
    fixture.detectChanges();
    expect(host.querySelector('app-drone-list')!.textContent).toContain('keine Drohnen');
    http.verify();
  });
});
