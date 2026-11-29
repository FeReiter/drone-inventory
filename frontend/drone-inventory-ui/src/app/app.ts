import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { DroneForm } from './drone-form';

@Component({
  imports: [RouterOutlet, DroneForm],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  protected readonly title = signal('drone-inventory-ui');
}
