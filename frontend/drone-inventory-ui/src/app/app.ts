import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { DroneForm } from './drone-form';
import { DroneList } from './drone-list';
import { StudentGroupForm } from './student-group-form';
import { ActiveLoanList } from './active-loan-list';
import { LoanHistory } from './loan-history';
import { LoanForm } from './loan-form';

@Component({
  imports: [RouterOutlet, DroneForm, DroneList, StudentGroupForm, LoanForm, ActiveLoanList, LoanHistory],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  protected readonly title = signal('drone-inventory-ui');
}
