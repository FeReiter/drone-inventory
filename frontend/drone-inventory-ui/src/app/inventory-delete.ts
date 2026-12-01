import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, ElementRef, inject, input, output, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';

@Component({
  selector: 'app-inventory-delete',
  template: `
    <dialog #confirmation [attr.aria-labelledby]="resource() + '-delete-heading'">
      <h2 [id]="resource() + '-delete-heading'">{{ label() }} löschen?</h2>
      <p>„{{ target()?.name }}“ (ID {{ target()?.id }}) wird aus der Übersicht und der Ausleihwahl entfernt. Die Ausleihhistorie bleibt erhalten.</p>
      <div class="dialog-actions">
        <button type="button" class="secondary" autofocus (click)="confirmation.close()">Abbrechen</button>
        <button type="button" (click)="confirm()">Löschen bestätigen</button>
      </div>
    </dialog>
    <p role="alert">{{ error() }}</p>
    <p role="status">{{ success() }}</p>
  `,
  styles: `
    dialog {
      width: min(28rem, calc(100% - 2rem));
      border: 1px solid #d5dfeb;
      border-radius: .8rem;
      padding: 1.5rem;
      color: inherit;
    }
    dialog::backdrop { background: #14264180; }
    .dialog-actions { display: flex; flex-wrap: wrap; gap: .5rem; justify-content: flex-end; }
    .secondary { background: #e7eef8; color: #17243b; }
    .secondary:hover:enabled { background: #d5dfeb; }
  `,
})
export class InventoryDelete {
  readonly resource = input.required<'drones' | 'student-groups'>();
  readonly label = input.required<string>();
  readonly deleted = output<void>();
  readonly deleting = signal(false);
  protected readonly target = signal<{ id: number; name: string } | null>(null);
  protected readonly error = signal('');
  protected readonly success = signal('');
  private readonly confirmation = viewChild.required<ElementRef<HTMLDialogElement>>('confirmation');
  private readonly http = inject(HttpClient);
  private readonly destroyRef = inject(DestroyRef);

  open(id: number, name: string): void {
    if (this.deleting()) return;
    this.target.set({ id, name });
    this.confirmation().nativeElement.showModal();
  }

  protected confirm(): void {
    const target = this.target();
    const dialog = this.confirmation().nativeElement;
    if (!target || !dialog.open || this.deleting()) return;

    dialog.close();
    this.target.set(null);
    this.error.set('');
    this.success.set('');
    this.deleting.set(true);
    this.http.delete<void>(`/api/${this.resource()}/${target.id}`).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.deleting.set(false)),
    ).subscribe({
      next: () => {
        this.success.set(`${this.label()} „${target.name}“ wurde gelöscht.`);
        this.deleted.emit();
      },
      error: (response: HttpErrorResponse) => {
        const messages: Record<number, string> = {
          404: `${this.label()} „${target.name}“ wurde nicht gefunden.`,
          409: `${this.label()} „${target.name}“ kann wegen einer aktiven Ausleihe nicht gelöscht werden.`,
        };
        this.error.set(messages[response.status] ?? `${this.label()} „${target.name}“ konnte nicht gelöscht werden.`);
      },
    });
  }
}
