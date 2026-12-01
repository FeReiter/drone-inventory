import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { App } from './app';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    })
      .compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('renders the inventory and loads the lists from the root component', async () => {
    const fixture = TestBed.createComponent(App);
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();

    const drones = http.match('/api/drones');
    expect(drones).toHaveLength(2);
    drones.forEach(request => request.flush([{ id: 1, name: 'TELLO-07', availability: 'Available' }]));
    const groups = http.match('/api/student-groups');
    expect(groups).toHaveLength(2);
    groups.forEach(request => request.flush([]));
    for (const url of ['/api/loans/active', '/api/loans/history']) {
      http.expectOne(url).flush([]);
    }

    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    expect(root.querySelector('header h1')?.textContent).toBe('Drohnenverwaltung');
    for (const selector of [
      'app-drone-form', 'app-drone-list', 'app-student-group-form', 'app-student-group-list',
      'app-loan-form', 'app-active-loan-list', 'app-loan-history',
    ]) {
      expect(root.querySelector(selector)).not.toBeNull();
    }
    expect(root.querySelector('app-drone-list tbody')?.textContent).toContain('TELLO-07');
    expect(root.textContent).not.toContain('Hello, drone-inventory-ui');
    expect(root.querySelector('a[href*="angular.dev"]')).toBeNull();
    http.verify();
  });
});
