import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { DroneForm } from './drone-form';
import { DroneList } from './drone-list';

@Component({
  imports: [RouterOutlet, DroneForm, DroneList],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  protected readonly title = signal('drone-inventory-ui');
}
