import { statusLabels } from './status-labels';
import { HttpClient } from '@angular/common/http';
import { Component, DestroyRef, inject, OnInit, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, EMPTY, startWith, Subject, switchMap } from 'rxjs';
import { InventoryDelete } from './inventory-delete';

interface ListedDrone {
  id: number;
  name: string;
  description: string | null;
  availability: 'Available' | 'Loaned';
}

@Component({
  selector: 'app-drone-list',
  imports: [InventoryDelete],
  template: `
    <h2>Drohnen</h2>
    @if (error()) {
      <p role="alert">Die Drohnen konnten nicht geladen werden.</p>
      <button type="button" (click)="reload()">Erneut laden</button>
    } @else if (drones().length === 0) {
      <p>{{ loading() ? 'Drohnen werden geladen …' : 'Es sind noch keine Drohnen vorhanden.' }}</p>
    } @else {
      <div class="table-scroll" tabindex="0" role="region" aria-label="Tabelle">
      <table>
        <thead><tr><th scope="col">Name</th><th scope="col">Beschreibung</th><th scope="col">Verfügbarkeit</th><th scope="col">Aktion</th></tr></thead>
        <tbody>
          @for (drone of drones(); track drone.id) {
            <tr>
              <td>{{ drone.name }}</td><td>{{ drone.description || '–' }}</td>
              <td><span class="status" [class.status-available]="drone.availability === 'Available'">{{ statusLabels[drone.availability] }}</span></td>
              <td class="delete-action">
                <button type="button" [disabled]="deleteAction.deleting()"
                  [attr.aria-label]="drone.name + ' (ID ' + drone.id + ') löschen'"
                  (click)="deleteAction.open(drone.id, drone.name)">Löschen</button>
              </td>
            </tr>
          }
        </tbody>
      </table>
      </div>
    }
    <app-inventory-delete #deleteAction resource="drones" label="Drohne"
      (deleted)="reload(); deleted.emit()" />
  `,
})
export class DroneList implements OnInit {
  readonly deleted = output<void>();
  protected readonly statusLabels = statusLabels;
  private readonly http = inject(HttpClient);
  private readonly destroyRef = inject(DestroyRef);
  private readonly refresh = new Subject<void>();
  protected readonly drones = signal<ListedDrone[]>([]);
  protected readonly error = signal(false);
  protected readonly loading = signal(true);

  ngOnInit(): void {
    this.refresh.pipe(
      startWith(undefined),
      switchMap(() => {
        this.error.set(false);
        this.loading.set(true);
        return this.http.get<ListedDrone[]>('/api/drones').pipe(
          catchError(() => {
            this.loading.set(false);
            this.error.set(true);
            return EMPTY;
          }),
        );
      }),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe((drones) => {
      this.drones.set(drones);
      this.loading.set(false);
    });
  }

  reload(): void {
    this.refresh.next();
  }
}
