import { statusLabels } from './status-labels';
import { DatePipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, EMPTY, startWith, Subject, switchMap } from 'rxjs';

interface HistoricalLoan {
  id: number;
  droneName: string;
  studentGroupName: string;
  loanDate: string;
  returnDate: string | null;
  status: 'Returned';
  batteryQuantity: number;
  propellerQuantity: number;
}

@Component({
  selector: 'app-loan-history',
  imports: [DatePipe],
  template: `
    <h2>Ausleihhistorie</h2>
    @if (error()) {
      <p role="alert">Die Historie konnte nicht geladen werden.</p>
      <button type="button" (click)="reload()">Erneut laden</button>
    } @else if (loans().length === 0) {
      <p>{{ loading() ? 'Historie wird geladen …' : 'Es sind noch keine zurückgegebenen Ausleihen vorhanden.' }}</p>
    } @else {
      <div class="table-scroll" tabindex="0" role="region" aria-label="Tabelle">
      <table>
        <thead><tr><th scope="col">Drohne</th><th scope="col">Schülergruppe</th><th scope="col">Status</th><th scope="col">Ausleihdatum</th><th scope="col">Rückgabedatum</th><th scope="col">Akkus</th><th scope="col">Propeller</th></tr></thead>
        <tbody>
          @for (loan of loans(); track loan.id) {
            <tr><td>{{ loan.droneName }}</td><td>{{ loan.studentGroupName }}</td><td><span class="status status-returned">{{ statusLabels[loan.status] }}</span></td><td>{{ loan.loanDate | date:'dd.MM.yyyy' }}</td><td>{{ (loan.returnDate | date:'dd.MM.yyyy') ?? '–' }}</td><td>{{ loan.batteryQuantity }}</td><td>{{ loan.propellerQuantity }}</td></tr>
          }
        </tbody>
      </table>
      </div>
    }
  `,
})
export class LoanHistory implements OnInit {
  protected readonly statusLabels = statusLabels;
  private readonly http = inject(HttpClient);
  private readonly destroyRef = inject(DestroyRef);
  private readonly refresh = new Subject<void>();
  protected readonly loans = signal<HistoricalLoan[]>([]);
  protected readonly error = signal(false);
  protected readonly loading = signal(true);

  ngOnInit(): void {
    this.refresh.pipe(
      startWith(undefined),
      switchMap(() => {
        this.error.set(false);
        this.loading.set(true);
        return this.http.get<HistoricalLoan[]>('/api/loans/history').pipe(
          catchError(() => {
            this.loading.set(false);
            this.error.set(true);
            return EMPTY;
          }),
        );
      }),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe((loans) => {
      this.loans.set(loans);
      this.loading.set(false);
    });
  }

  reload(): void {
    this.refresh.next();
  }
}
