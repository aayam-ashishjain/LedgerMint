import { Routes } from '@angular/router';
import { authGuard, adminGuard } from './core/auth.service';
import { LandingComponent } from './pages/landing/landing.component';
import { LoginComponent } from './pages/login/login.component';
import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { ProfileComponent } from './pages/profile/profile.component';
import { ClientsComponent } from './pages/clients/clients.component';
import { MastersComponent } from './pages/masters/masters.component';
import { BillListComponent } from './pages/bills/bill-list.component';
import { BillCreateComponent } from './pages/bills/bill-create.component';
import { BillPrintComponent } from './pages/bills/bill-print.component';
import { ReconciliationComponent } from './pages/reconciliation/reconciliation.component';
import { AdminComponent } from './pages/admin/admin.component';

export const routes: Routes = [
  { path: '', component: LandingComponent, pathMatch: 'full' },
  { path: 'login', component: LoginComponent },
  { path: 'dashboard', component: DashboardComponent, canActivate: [authGuard] },
  { path: 'profile', component: ProfileComponent, canActivate: [authGuard] },
  { path: 'clients', component: ClientsComponent, canActivate: [authGuard] },
  { path: 'masters', component: MastersComponent, canActivate: [authGuard] },
  { path: 'bills', component: BillListComponent, canActivate: [authGuard] },
  { path: 'bills/new', component: BillCreateComponent, canActivate: [authGuard] },
  { path: 'bills/print/:id', component: BillPrintComponent, canActivate: [authGuard] },
  { path: 'reconciliation', component: ReconciliationComponent, canActivate: [authGuard] },
  { path: 'admin', component: AdminComponent, canActivate: [authGuard, adminGuard] },
  { path: '**', redirectTo: '' }
];
