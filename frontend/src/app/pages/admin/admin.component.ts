import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/api.service';

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="space-y-6">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 class="text-2xl font-bold text-obsidian">Admin Control Center</h1>
          <p class="text-xs text-slate-500">Approve firm setups, manage Free/Paid packages, inspect & remove clients or purge entire firm accounts.</p>
        </div>
        <button (click)="exportUsersCsv()" class="px-4 py-2 bg-obsidian text-white text-xs font-semibold rounded-lg hover:bg-slate-800">
          Export Firms CSV
        </button>
      </div>

      <!-- Platform KPIs -->
      <div *ngIf="stats" class="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <p class="text-xs font-semibold uppercase text-slate-500">Total Firms</p>
          <p class="text-2xl font-bold text-obsidian mt-1">{{ stats.total_firms }}</p>
        </div>
        <div class="bg-white p-4 rounded-xl border border-amber-200 bg-amber-50/40 shadow-sm">
          <p class="text-xs font-semibold uppercase text-amber-700">Pending Approval</p>
          <p class="text-2xl font-bold text-amber-600 mt-1">{{ stats.pending_firms }}</p>
        </div>
        <div class="bg-white p-4 rounded-xl border border-emerald-200 bg-emerald-50/40 shadow-sm">
          <p class="text-xs font-semibold uppercase text-emerald-700">Paid Pro Firms</p>
          <p class="text-2xl font-bold text-mint mt-1">{{ stats.paid_firms }}</p>
        </div>
        <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <p class="text-xs font-semibold uppercase text-slate-500">Platform Bills</p>
          <p class="text-2xl font-bold text-obsidian mt-1">{{ stats.total_bills_platform }}</p>
        </div>
      </div>

      <!-- Search & Filter -->
      <div class="flex flex-wrap items-center gap-3">
        <input [(ngModel)]="search" placeholder="Search firm, email, or phone..."
          class="w-full sm:w-72 px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-mint" />
        <select [(ngModel)]="statusFilter" class="px-3 py-2 text-sm border border-slate-300 rounded-lg">
          <option value="ALL">All Statuses</option>
          <option value="PENDING">Pending Approval</option>
          <option value="APPROVED">Approved</option>
          <option value="SUSPENDED">Suspended</option>
        </select>
      </div>

      <div *ngIf="notice" class="p-3 rounded-lg bg-emerald-50 text-emerald-800 text-xs font-semibold">{{ notice }}</div>
      <div *ngIf="error" class="p-3 rounded-lg bg-rose-50 text-rose-700 text-xs font-semibold">{{ error }}</div>

      <!-- Firms Table -->
      <div class="bg-white rounded-xl border border-slate-200 overflow-x-auto shadow-sm">
        <table class="w-full text-sm text-left">
          <thead class="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th class="px-4 py-3">Firm & Contact</th>
              <th class="px-4 py-3">Status</th>
              <th class="px-4 py-3">Package</th>
              <th class="px-4 py-3">Usage (Clients / Bills)</th>
              <th class="px-4 py-3 text-right">Admin Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <tr *ngFor="let u of filteredUsers" class="hover:bg-slate-50">
              <td class="px-4 py-3">
                <div class="font-semibold text-obsidian">
                  {{ u.firm_name || 'Unconfigured Firm' }}
                  <span *ngIf="u.role === 'ADMIN'" class="ml-1 px-1.5 py-0.5 text-[10px] bg-obsidian text-white rounded">ADMIN</span>
                </div>
                <div class="text-xs text-slate-500">{{ u.email }} <span *ngIf="u.phone">· {{ u.phone }}</span></div>
              </td>
              <td class="px-4 py-3">
                <span class="px-2 py-0.5 text-xs font-bold rounded-full"
                  [ngClass]="{
                    'bg-emerald-100 text-emerald-800': u.status === 'APPROVED',
                    'bg-amber-100 text-amber-800': u.status === 'PENDING',
                    'bg-rose-100 text-rose-800': u.status === 'SUSPENDED'
                  }">
                  {{ u.status }}
                </span>
              </td>
              <td class="px-4 py-3">
                <span class="px-2 py-0.5 text-xs font-bold rounded-full"
                  [ngClass]="u.plan === 'PAID' ? 'bg-indigo-100 text-indigo-800' : 'bg-slate-100 text-slate-700'">
                  {{ u.plan }}
                </span>
              </td>
              <td class="px-4 py-3 text-xs text-slate-600">
                <button (click)="openClients(u)" class="underline font-semibold text-obsidian hover:text-mint">
                  {{ u.client_count }} Clients
                </button>
                · Qtr Bills: <strong>{{ u.quarter_bills }}</strong> (Total: {{ u.total_bills }})
              </td>
              <td class="px-4 py-3 text-right space-x-1.5 whitespace-nowrap" *ngIf="u.role !== 'ADMIN'">
                <button *ngIf="u.status !== 'APPROVED'" (click)="setStatus(u, 'APPROVED')"
                  class="px-2.5 py-1 text-xs font-semibold rounded bg-mint text-white hover:bg-emerald-600">
                  Approve
                </button>
                <button *ngIf="u.status === 'APPROVED'" (click)="setStatus(u, 'SUSPENDED')"
                  class="px-2.5 py-1 text-xs font-semibold rounded bg-amber-500 text-white hover:bg-amber-600">
                  Suspend
                </button>
                <button (click)="togglePlan(u)"
                  class="px-2.5 py-1 text-xs font-semibold rounded bg-obsidian text-white hover:bg-slate-800">
                  {{ u.plan === 'PAID' ? 'Set FREE' : 'Set PAID' }}
                </button>
                <button (click)="openClients(u)"
                  class="px-2.5 py-1 text-xs font-semibold rounded border border-slate-300 text-slate-700 hover:bg-slate-100">
                  Clients
                </button>
                <button (click)="resetPwd(u)"
                  class="px-2.5 py-1 text-xs font-semibold rounded border border-slate-300 text-slate-700 hover:bg-slate-100">
                  Reset Pwd
                </button>
                <button (click)="deleteAll(u)"
                  class="px-2.5 py-1 text-xs font-semibold rounded bg-rose-600 text-white hover:bg-rose-700">
                  Delete Firm &amp; Data
                </button>
              </td>
              <td *ngIf="u.role === 'ADMIN'" class="px-4 py-3 text-right text-xs text-slate-400">
                <button (click)="openClients(u)" class="px-2.5 py-1 text-xs font-semibold rounded border border-slate-300 text-slate-700 hover:bg-slate-100 mr-2">
                  Clients
                </button>
                Primary Admin
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Granular Client Inspector Panel -->
      <div *ngIf="selectedFirm" class="bg-white rounded-xl border-2 border-obsidian p-5 shadow-md space-y-4">
        <div class="flex items-center justify-between border-b pb-3">
          <div>
            <h2 class="text-lg font-bold text-obsidian">
              Clients under {{ selectedFirm.firm_name || selectedFirm.email }}
            </h2>
            <p class="text-xs text-slate-500">Removing a client permanently deletes that client and all their associated bills and reconciliations.</p>
          </div>
          <button (click)="selectedFirm = null; firmClients = []" class="px-3 py-1.5 text-xs font-semibold bg-slate-100 rounded-lg hover:bg-slate-200">
            Close
          </button>
        </div>

        <div *ngIf="!firmClients.length" class="text-xs text-slate-400 py-4 text-center">
          No clients registered under this firm.
        </div>

        <div *ngIf="firmClients.length" class="overflow-x-auto">
          <table class="w-full text-sm text-left">
            <thead class="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th class="px-3 py-2">Client Name</th>
                <th class="px-3 py-2">GSTIN</th>
                <th class="px-3 py-2">Bills</th>
                <th class="px-3 py-2">Total Billed</th>
                <th class="px-3 py-2 text-right">Action</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              <tr *ngFor="let c of firmClients">
                <td class="px-3 py-2 font-semibold text-obsidian">{{ c.client_name }}</td>
                <td class="px-3 py-2 text-xs text-slate-500">{{ c.gstin || '—' }}</td>
                <td class="px-3 py-2 text-xs">{{ c.bill_count }}</td>
                <td class="px-3 py-2 font-mono text-xs">₹{{ c.total_billed | number:'1.2-2' }}</td>
                <td class="px-3 py-2 text-right">
                  <button (click)="removeClient(c)" class="px-2.5 py-1 text-xs font-semibold rounded bg-rose-600 text-white hover:bg-rose-700">
                    Remove Client &amp; Bills
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `
})
export class AdminComponent implements OnInit {
  private api = inject(ApiService);
  stats: any = null;
  users: any[] = [];
  selectedFirm: any = null;
  firmClients: any[] = [];
  search = '';
  statusFilter = 'ALL';
  notice = '';
  error = '';

  ngOnInit() { this.load(); }

  load() {
    this.api.getAdminStats().subscribe(s => this.stats = s);
    this.api.getAdminUsers().subscribe(u => this.users = u);
  }

  get filteredUsers() {
    const q = this.search.trim().toLowerCase();
    return this.users.filter(u => {
      if (this.statusFilter !== 'ALL' && u.status !== this.statusFilter) return false;
      if (!q) return true;
      return `${u.firm_name || ''} ${u.email || ''} ${u.phone || ''}`.toLowerCase().includes(q);
    });
  }

  flash(msg: string) {
    this.error = '';
    this.notice = msg;
    setTimeout(() => this.notice = '', 4000);
  }

  setStatus(u: any, status: 'APPROVED' | 'SUSPENDED') {
    this.api.updateUserStatus(u.id, status).subscribe({
      next: () => { this.flash(`${u.email} marked as ${status}.`); this.load(); },
      error: (e) => this.error = e.error?.error || 'Status update failed.'
    });
  }

  togglePlan(u: any) {
    const next = u.plan === 'PAID' ? 'FREE' : 'PAID';
    this.api.updateUserPlan(u.id, next).subscribe({
      next: () => { this.flash(`${u.email} switched to ${next} plan.`); this.load(); },
      error: (e) => this.error = e.error?.error || 'Plan update failed.'
    });
  }

  resetPwd(u: any) {
    const pwd = prompt(`Enter temporary password (min 6 chars) for ${u.email}:`);
    if (!pwd || pwd.length < 6) return;
    this.api.resetUserPassword(u.id, pwd).subscribe({
      next: () => this.flash(`Password reset for ${u.email}.`),
      error: (e) => this.error = e.error?.error || 'Password reset failed.'
    });
  }

  openClients(u: any) {
    this.selectedFirm = u;
    this.api.getAdminUserClients(u.id).subscribe({
      next: (rows) => this.firmClients = rows,
      error: (e) => this.error = e.error?.error || 'Failed to load clients.'
    });
  }

  removeClient(c: any) {
    const ok = confirm(`PERMANENTLY DELETE client "${c.client_name}" and all ${c.bill_count} associated bill(s)? This cannot be undone.`);
    if (!ok) return;
    this.api.deleteAdminClient(c.id).subscribe({
      next: (res) => {
        this.flash(`Removed client "${res.client_name}" and ${res.bills_removed} bill(s).`);
        this.openClients(this.selectedFirm);
        this.load();
      },
      error: (e) => this.error = e.error?.error || 'Failed to remove client.'
    });
  }

  deleteAll(u: any) {
    const ok = confirm(`PERMANENTLY DELETE ${u.email} (${u.firm_name || 'Firm'}) and ALL their clients, bills, masters, and bank records? This cannot be undone.`);
    if (!ok) return;
    this.api.deleteUserWithContent(u.id).subscribe({
      next: () => {
        if (this.selectedFirm?.id === u.id) {
          this.selectedFirm = null;
          this.firmClients = [];
        }
        this.flash(`Removed ${u.email} and all associated data.`);
        this.load();
      },
      error: (e) => this.error = e.error?.error || 'Failed to delete firm.'
    });
  }

  exportUsersCsv() {
    const headers = ['Firm Name', 'Email', 'Phone', 'Status', 'Plan', 'Clients', 'Quarter Bills', 'Total Bills'];
    const lines = this.filteredUsers.map(u =>
      [u.firm_name || '', u.email, u.phone || '', u.status, u.plan, u.client_count, u.quarter_bills, u.total_bills]
        .map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')
    );
    const blob = new Blob([[headers.join(','), ...lines].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ledgermint-firms.csv';
    a.click();
    URL.revokeObjectURL(url);
  }
}
