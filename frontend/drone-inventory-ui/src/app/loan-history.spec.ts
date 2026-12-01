import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { LoanHistory } from './loan-history';

describe('LoanHistory', () => {
  it('shows the same persisted historical row after reloading', () => {
    TestBed.configureTestingModule({
      imports: [LoanHistory],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const fixture = TestBed.createComponent(LoanHistory);
    const http = TestBed.inject(HttpTestingController);
    const host: HTMLElement = fixture.nativeElement;
    const loan = {
      id: 9, droneName: 'TELLO-07', studentGroupName: 'Group 3', status: 'Returned',
      loanDate: '2026-08-19', returnDate: '2026-08-20', batteryQuantity: 4, propellerQuantity: 8,
    };
    fixture.detectChanges();
    for (let attempt = 0; attempt < 2; attempt++) {
      http.expectOne({ method: 'GET', url: '/api/loans/history' }).flush([loan]);
      fixture.detectChanges();
      expect(Array.from(host.querySelectorAll('tbody td'), (cell) => cell.textContent?.trim())).toEqual([
        'TELLO-07', 'Group 3', 'Zurückgegeben', '19.08.2026', '20.08.2026', '4', '8',
      ]);
      if (attempt === 0) fixture.componentInstance.reload();
    }
    http.verify();
  });

  it('recovers from a load error and shows an empty history', () => {
    TestBed.configureTestingModule({
      imports: [LoanHistory],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const fixture = TestBed.createComponent(LoanHistory);
    const http = TestBed.inject(HttpTestingController);
    const host: HTMLElement = fixture.nativeElement;
    fixture.detectChanges();
    http.expectOne('/api/loans/history').flush(null, { status: 500, statusText: 'Server Error' });
    fixture.detectChanges();
    expect(host.querySelector('[role=alert]')!.textContent).toContain('nicht geladen');
    host.querySelector('button')!.click();
    http.expectOne('/api/loans/history').flush([]);
    fixture.detectChanges();
    expect(host.textContent).toContain('keine zurückgegebenen Ausleihen');
    http.verify();
  });
});
