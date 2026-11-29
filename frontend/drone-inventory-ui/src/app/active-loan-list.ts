import { HttpClient } from '@angular/common/http';
import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, EMPTY, startWith, Subject, switchMap } from 'rxjs';

interface ActiveLoan {
  id: number;
  droneName: string;
  studentGroupName: string;
  loanDate: string;
  batteryQuantity: number;
  propellerQuantity: number;
}

@Component({
  selector: 'app-active-loan-list',
  template: `
    <h2>Aktive Loans</h2>
    @if (error()) {
      <p role="alert">Die aktiven Loans konnten nicht geladen werden.</p>
      <button type="button" (click)="reload()">Erneut laden</button>
    } @else if (loans().length === 0) {
      <p>{{ loading() ? 'Aktive Loans werden geladen …' : 'Es sind noch keine aktiven Loans vorhanden.' }}</p>
    } @else {
      <table>
        <thead><tr><th scope="col">Drone</th><th scope="col">StudentGroup</th><th scope="col">LoanDate</th><th scope="col">Battery</th><th scope="col">Propeller</th></tr></thead>
        <tbody>
          @for (loan of loans(); track loan.id) {
            <tr><td>{{ loan.droneName }}</td><td>{{ loan.studentGroupName }}</td><td>{{ loan.loanDate }}</td><td>{{ loan.batteryQuantity }}</td><td>{{ loan.propellerQuantity }}</td></tr>
          }
        </tbody>
      </table>
    }
  `,
})
export class ActiveLoanList implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly destroyRef = inject(DestroyRef);
  private readonly refresh = new Subject<void>();
  protected readonly loans = signal<ActiveLoan[]>([]);
  protected readonly error = signal(false);
  protected readonly loading = signal(true);

  ngOnInit(): void {
    this.refresh.pipe(
      startWith(undefined),
      switchMap(() => {
        this.error.set(false);
        this.loading.set(true);
        return this.http.get<ActiveLoan[]>('/api/loans/active').pipe(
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
