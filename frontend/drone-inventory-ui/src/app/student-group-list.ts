import { HttpClient } from '@angular/common/http';
import { Component, DestroyRef, inject, OnInit, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, EMPTY, startWith, Subject, switchMap } from 'rxjs';
import { InventoryDelete } from './inventory-delete';

interface ListedStudentGroup {
  id: number;
  name: string;
}

@Component({
  selector: 'app-student-group-list',
  imports: [InventoryDelete],
  template: `
    <h2>Schülergruppen</h2>
    @if (error()) {
      <p role="alert">Die Schülergruppen konnten nicht geladen werden.</p>
      <button type="button" (click)="reload()">Erneut laden</button>
    } @else if (groups().length === 0) {
      <p>{{ loading() ? 'Schülergruppen werden geladen …' : 'Es sind noch keine Schülergruppen vorhanden.' }}</p>
    } @else {
      <div class="table-scroll" tabindex="0" role="region" aria-label="Schülergruppenliste">
        <table>
          <thead><tr><th scope="col">Name</th><th scope="col">Aktion</th></tr></thead>
          <tbody>
            @for (group of groups(); track group.id) {
              <tr>
                <td>{{ group.name }}</td>
                <td>
                  <button type="button" [disabled]="deleteAction.deleting()"
                    [attr.aria-label]="group.name + ' (ID ' + group.id + ') löschen'"
                    (click)="deleteAction.open(group.id, group.name)">Löschen</button>
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    }
    <app-inventory-delete #deleteAction resource="student-groups" label="Schülergruppe"
      (deleted)="reload(); deleted.emit()" />
  `,
})
export class StudentGroupList implements OnInit {
  readonly deleted = output<void>();
  private readonly http = inject(HttpClient);
  private readonly destroyRef = inject(DestroyRef);
  private readonly refresh = new Subject<void>();
  protected readonly groups = signal<ListedStudentGroup[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal(false);

  ngOnInit(): void {
    this.refresh.pipe(
      startWith(undefined),
      switchMap(() => {
        this.error.set(false);
        this.loading.set(true);
        return this.http.get<ListedStudentGroup[]>('/api/student-groups').pipe(
          catchError(() => {
            this.loading.set(false);
            this.error.set(true);
            return EMPTY;
          }),
        );
      }),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe((groups) => {
      this.groups.set(groups);
      this.loading.set(false);
    });
  }

  reload(): void {
    this.refresh.next();
  }
}
