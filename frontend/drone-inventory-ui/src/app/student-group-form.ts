import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Component, inject, output, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { finalize } from 'rxjs';

@Component({
  selector: 'app-student-group-form',
  imports: [ReactiveFormsModule],
  template: `
    <h2>StudentGroup anlegen</h2>
    <form [formGroup]="form" (ngSubmit)="save()" novalidate>
      <p><label for="student-group-name">Name</label><br>
        <input id="student-group-name" formControlName="name" required aria-describedby="student-group-name-error">
      </p>
      <p id="student-group-name-error" role="alert">{{ nameError() }}</p>
      <button type="submit" [disabled]="saving()">Anlegen</button>
    </form>
    <p role="status">{{ success() }}</p>
    <p role="alert">{{ error() }}</p>
  `,
})
export class StudentGroupForm {
  private readonly http = inject(HttpClient);
  readonly created = output<void>();
  protected readonly form = new FormGroup({
    name: new FormControl('', { nonNullable: true }),
  });
  protected readonly saving = signal(false);
  protected readonly nameError = signal('');
  protected readonly error = signal('');
  protected readonly success = signal('');

  protected save(): void {
    if (this.saving()) return;

    this.nameError.set('');
    this.error.set('');
    this.success.set('');
    const { name: input } = this.form.getRawValue();
    const name = input.trim();
    if (name.length < 1 || name.length > 100) {
      this.nameError.set('Der Name muss 1 bis 100 Zeichen enthalten.');
      return;
    }

    this.saving.set(true);
    this.http.post<{ name: string }>('/api/student-groups', { name })
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: (group) => {
          this.form.reset();
          this.success.set(`StudentGroup „${group.name}“ wurde angelegt.`);
          this.created.emit();
        },
        error: (response: HttpErrorResponse) => {
          const fields = response.status === 400 ? response.error?.errors?.name : undefined;
          if (Array.isArray(fields) && fields.length) {
            this.nameError.set(fields.join(' '));
          } else {
            this.error.set('Die StudentGroup konnte nicht angelegt werden.');
          }
        },
      });
  }
}
