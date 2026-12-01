import { statusLabels } from './status-labels';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject, OnInit, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { catchError, EMPTY, finalize, forkJoin, startWith, Subject, switchMap } from 'rxjs';

interface Choice {
  id: number;
  name: string;
}

interface DroneChoice extends Choice {
  availability: 'Available' | 'Loaned';
}

@Component({
  selector: 'app-loan-form',
  imports: [FormsModule],
  template: `
    <h2>Drohne ausleihen</h2>
    @if (loading()) {
      <p>Die Auswahl wird geladen …</p>
    }
    @if (loadError()) {
      <p role="alert">Die Auswahl konnte nicht geladen werden.</p>
      <button type="button" (click)="reload()">Erneut laden</button>
    }
    <form (ngSubmit)="save(batteryInput, propellerInput)" novalidate>
      <p><label for="loan-drone">Drohne</label>
        <select id="loan-drone" name="drone" [(ngModel)]="droneId" required>
          <option [ngValue]="null">Drohne auswählen</option>
          @for (drone of drones(); track drone.id) {
            <option [ngValue]="drone.id" [disabled]="drone.availability === 'Loaned'">
              {{ label(drone, drones()) }} · {{ statusLabels[drone.availability] }}
            </option>
          }
        </select>
      </p>
      <p><label for="loan-group">Schülergruppe</label>
        <select id="loan-group" name="group" [(ngModel)]="groupId" required>
          <option [ngValue]="null">Schülergruppe auswählen</option>
          @for (group of groups(); track group.id) {
            <option [ngValue]="group.id">{{ label(group, groups()) }}</option>
          }
        </select>
      </p>
      <p><label for="loan-battery">Akkus</label>
        <input id="loan-battery" #batteryInput name="battery" type="number" min="0" step="1" [(ngModel)]="battery">
      </p>
      <p><label for="loan-propeller">Propeller</label>
        <input id="loan-propeller" #propellerInput name="propeller" type="number" min="0" step="1" [(ngModel)]="propeller">
      </p>
      <button type="submit" [disabled]="saving() || loading() || loadError()">Ausleihen</button>
    </form>
    <p role="alert">{{ error() }}</p>
    <p role="status">{{ success() }}</p>
  `,
})
export class LoanForm implements OnInit {
  protected readonly statusLabels = statusLabels;
  private readonly http = inject(HttpClient);
  private readonly destroyRef = inject(DestroyRef);
  private readonly refresh = new Subject<void>();
  readonly created = output<void>();
  protected droneId: number | null = null;
  protected groupId: number | null = null;
  protected battery: number | null = null;
  protected propeller: number | null = null;
  protected readonly drones = signal<DroneChoice[]>([]);
  protected readonly groups = signal<Choice[]>([]);
  protected readonly saving = signal(false);
  protected readonly loading = signal(true);
  protected readonly loadError = signal(false);
  protected readonly error = signal('');
  protected readonly success = signal('');

  ngOnInit(): void {
    this.refresh.pipe(
      startWith(undefined),
      switchMap(() => {
        this.loading.set(true);
        this.loadError.set(false);
        return forkJoin({
          drones: this.http.get<DroneChoice[]>('/api/drones'),
          groups: this.http.get<Choice[]>('/api/student-groups'),
        }).pipe(catchError(() => {
          this.loadError.set(true);
          this.loading.set(false);
          return EMPTY;
        }));
      }),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe(({ drones, groups }) => {
      this.drones.set(drones);
      this.groups.set(groups);
      if (!drones.some((drone) => drone.id === this.droneId && drone.availability === 'Available')) {
        this.droneId = null;
      }
      if (!groups.some((group) => group.id === this.groupId)) this.groupId = null;
      this.loading.set(false);
    });
  }

  reload(): void {
    this.refresh.next();
  }

  protected label(choice: Choice, options: Choice[]): string {
    return options.some((other) => other.id !== choice.id && other.name === choice.name)
      ? `${choice.name} (ID ${choice.id})`
      : choice.name;
  }

  protected save(batteryInput: HTMLInputElement, propellerInput: HTMLInputElement): void {
    if (this.saving() || this.loading() || this.loadError()) return;
    this.success.set('');
    this.error.set('');
    if (this.droneId === null || this.groupId === null) {
      this.error.set('Wähle eine verfügbare Drohne und eine Schülergruppe aus.');
      return;
    }

    const loanItems = [
      { type: 'Battery', quantity: this.battery ?? 0 },
      { type: 'Propeller', quantity: this.propeller ?? 0 },
    ];
    const inputs = [batteryInput, propellerInput];
    const invalid = loanItems.find(({ quantity }, index) =>
      inputs[index].validity.badInput || !Number.isInteger(quantity) || quantity < 0 || quantity > 2147483647);
    if (invalid) {
      this.error.set(`${invalid.type === 'Battery' ? 'Akkus' : 'Propeller'}: Gib eine ganze Menge von 0 bis 2147483647 ein.`);
      return;
    }

    this.saving.set(true);
    this.http.post('/api/loans', {
      droneId: this.droneId,
      studentGroupId: this.groupId,
      loanItems: loanItems.filter(({ quantity }) => quantity > 0),
    }).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.saving.set(false)),
    ).subscribe({
      next: () => {
        this.droneId = null;
        this.groupId = null;
        this.battery = null;
        this.propeller = null;
        this.success.set('Die Drohne wurde ausgeliehen.');
        this.created.emit();
        this.reload();
      },
      error: (response: HttpErrorResponse) => {
        const messages: Record<number, string> = {
          400: 'Die Angaben zur Ausleihe sind ungültig.',
          404: 'Drohne oder Schülergruppe wurde nicht gefunden.',
          409: 'Die Drohne ist bereits ausgeliehen.',
        };
        const fields = response.status === 400 ? response.error?.errors : undefined;
        const details = Object.values(fields ?? {})
          .flatMap((field) => Array.isArray(field) ? field : [])
          .join(' ');
        const message = messages[response.status] ?? 'Die Ausleihe konnte nicht gespeichert werden.';
        this.error.set(details ? `${message} ${details}` : message);
        if (response.status === 404 || response.status === 409) this.reload();
      },
    });
  }
}
