import { DatePipe } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject, OnInit, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, EMPTY, finalize, startWith, Subject, switchMap } from 'rxjs';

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
  imports: [DatePipe],
  template: `
    <h2>Aktive Ausleihen</h2>
    @if (error()) {
      <p role="alert">Die aktiven Ausleihen konnten nicht geladen werden.</p>
      <button type="button" (click)="reload()">Erneut laden</button>
    } @else if (loans().length === 0) {
      <p>{{ loading() ? 'Aktive Ausleihen werden geladen …' : 'Es sind noch keine aktiven Ausleihen vorhanden.' }}</p>
    } @else {
      <div class="table-scroll" tabindex="0" role="region" aria-label="Tabelle">
      <table>
        <thead><tr><th scope="col">Drohne</th><th scope="col">Schülergruppe</th><th scope="col">Ausleihdatum</th><th scope="col">Akkus</th><th scope="col">Propeller</th><th scope="col">Rückgabe</th></tr></thead>
        <tbody>
          @for (loan of loans(); track loan.id) {
            <tr><td>{{ loan.droneName }}</td><td>{{ loan.studentGroupName }}</td><td>{{ loan.loanDate | date:'dd.MM.yyyy' }}</td><td>{{ loan.batteryQuantity }}</td><td>{{ loan.propellerQuantity }}</td>
              <td><button type="button" [disabled]="returning()" (click)="returnLoan(loan.id)"
                [attr.aria-label]="'Drohne ' + loan.droneName + ' zurückgeben'">Drohne zurückgeben</button></td>
            </tr>
          }
        </tbody>
      </table>
      </div>
    }
    <p role="alert">{{ returnError() }}</p>
    <p role="status">{{ returnSuccess() }}</p>
  `,
})
export class ActiveLoanList implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly destroyRef = inject(DestroyRef);
  private readonly refresh = new Subject<void>();
  protected readonly loans = signal<ActiveLoan[]>([]);
  protected readonly error = signal(false);
  protected readonly loading = signal(true);
  protected readonly returning = signal(false);
  protected readonly returnError = signal('');
  protected readonly returnSuccess = signal('');
  readonly returned = output<void>();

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

  protected returnLoan(id: number): void {
    if (this.returning()) return;
    this.returning.set(true);
    this.returnError.set('');
    this.returnSuccess.set('');
    this.http.post(`/api/loans/${id}/return`, null).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.returning.set(false)),
    ).subscribe({
      next: () => {
        this.loans.update((loans) => loans.filter((loan) => loan.id !== id));
        this.returnSuccess.set('Die Drohne wurde zurückgegeben.');
        this.returned.emit();
        this.reload();
      },
      error: (response: HttpErrorResponse) => {
        const messages: Record<number, string> = {
          400: 'Das Rückgabedatum liegt vor dem Ausleihdatum.',
          404: 'Die Ausleihe wurde nicht gefunden.',
          409: 'Die Ausleihe wurde bereits zurückgegeben.',
        };
        this.returnError.set(messages[response.status] ?? 'Die Ausleihe konnte nicht zurückgegeben werden.');
      },
    });
  }

  reload(): void {
    this.refresh.next();
  }
}
