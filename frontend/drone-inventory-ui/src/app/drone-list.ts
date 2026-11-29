import { HttpClient } from '@angular/common/http';
import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, EMPTY, startWith, Subject, switchMap } from 'rxjs';

interface ListedDrone {
  id: number;
  name: string;
  description: string | null;
  availability: 'Available' | 'Loaned';
}

@Component({
  selector: 'app-drone-list',
  template: `
    <h2>Drones</h2>
    @if (error()) {
      <p role="alert">Die Drones konnten nicht geladen werden.</p>
      <button type="button" (click)="reload()">Erneut laden</button>
    } @else if (drones().length === 0) {
      <p>{{ loading() ? 'Drones werden geladen …' : 'Es sind noch keine Drones vorhanden.' }}</p>
    } @else {
      <table>
        <thead><tr><th scope="col">Name</th><th scope="col">Beschreibung</th><th scope="col">Verfügbarkeit</th></tr></thead>
        <tbody>
          @for (drone of drones(); track drone.id) {
            <tr><td>{{ drone.name }}</td><td>{{ drone.description || '–' }}</td><td>{{ drone.availability }}</td></tr>
          }
        </tbody>
      </table>
    }
  `,
})
export class DroneList implements OnInit {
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
