import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Component, inject, output, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { finalize } from 'rxjs';

@Component({
  selector: 'app-drone-form',
  imports: [ReactiveFormsModule],
  template: `
    <h2>Drone anlegen</h2>
    <form [formGroup]="form" (ngSubmit)="save()" novalidate>
      <p><label for="drone-name">Name</label><br>
        <input id="drone-name" formControlName="name" required aria-describedby="drone-name-error">
      </p>
      <p id="drone-name-error" role="alert">{{ nameError() }}</p>
      <p><label for="drone-description">Beschreibung</label><br>
        <textarea id="drone-description" formControlName="description"></textarea>
      </p>
      <button type="submit" [disabled]="saving()">Anlegen</button>
    </form>
    <p role="status">{{ success() }}</p>
    <p role="alert">{{ error() }}</p>
  `,
})
export class DroneForm {
  private readonly http = inject(HttpClient);
  readonly created = output<void>();
  protected readonly form = new FormGroup({
    name: new FormControl('', { nonNullable: true }),
    description: new FormControl('', { nonNullable: true }),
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
    const { name: input, description } = this.form.getRawValue();
    const name = input.trim();
    if (name.length < 1 || name.length > 100) {
      this.nameError.set('Der Name muss 1 bis 100 Zeichen enthalten.');
      return;
    }

    this.saving.set(true);
    this.http.post<{ name: string }>('/api/drones', { name, description })
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: (drone) => {
          this.form.reset();
          this.success.set(`Drone „${drone.name}“ wurde angelegt.`);
          this.created.emit();
        },
        error: (response: HttpErrorResponse) => {
          const fields = response.status === 400 ? response.error?.errors?.name : undefined;
          if (Array.isArray(fields) && fields.length) {
            this.nameError.set(fields.join(' '));
          } else {
            this.error.set('Die Drone konnte nicht angelegt werden.');
          }
        },
      });
  }
}
