import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ApiService } from '../../core/api.service';

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="space-y-6">
      <h1 class="text-2xl font-bold text-obsidian">Admin Subscription Control</h1>
      <div class="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <table class="w-full text-sm text-left">
          <thead class="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th class="px-4 py-3">Firm / Email</th>
              <th class="px-4 py-3">Clients</th>
              <th class="px-4 py-3">Qtr Bills</th>
              <th class="px-4 py-3">Plan</th>
              <th class="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody class="divide-y">
            <tr *ngFor="let u of users">
              <td class="px-4 py-3">
                <div class="font-semibold">{{ u.firm_name || '—' }}</div>
                <div class="text-xs text-slate-500">{{ u.email }}</div>
              </td>
              <td class="px-4 py-3">{{ u.client_count }}</td>
              <td class="px-4 py-3">{{ u.quarter_bills }}</td>
              <td class="px-4 py-3">
                <span class="px-2 py-0.5 text-xs font-bold rounded-full"
                  [ngClass]="u.plan === 'PAID' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-700'">
                  {{ u.plan }}
                </span>
              </td>
              <td class="px-4 py-3 text-right">
                <button (click)="togglePlan(u)" class="px-3 py-1.5 text-xs font-semibold rounded-lg text-white"
                  [ngClass]="u.plan === 'PAID' ? 'bg-rose-600' : 'bg-mint'">
                  {{ u.plan === 'PAID' ? 'Downgrade to FREE' : 'Activate PAID' }}
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  `
})
export class AdminComponent implements OnInit {
  private api = inject(ApiService);
  users: any[] = [];

  ngOnInit() { this.load(); }
  load() { this.api.getAdminUsers().subscribe(r => this.users = r); }

  togglePlan(u: any) {
    const next = u.plan === 'PAID' ? 'FREE' : 'PAID';
    this.api.updateUserPlan(u.id, next).subscribe(() => this.load());
  }
}
