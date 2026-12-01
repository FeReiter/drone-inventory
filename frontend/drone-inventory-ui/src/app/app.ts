import { Component } from '@angular/core';
import { DroneForm } from './drone-form';
import { DroneList } from './drone-list';
import { StudentGroupForm } from './student-group-form';
import { ActiveLoanList } from './active-loan-list';
import { LoanHistory } from './loan-history';
import { LoanForm } from './loan-form';

@Component({
  imports: [DroneForm, DroneList, StudentGroupForm, LoanForm, ActiveLoanList, LoanHistory],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {}
