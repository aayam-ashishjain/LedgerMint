import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="space-y-6">
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl font-bold text-obsidian">Practice Overview</h1>
          <p class="text-sm text-slate-500">Live billing, reimbursement & collection KPIs</p>
        </div>
        <div class="flex gap-2">
          <a routerLink="/bills/new" class="px-4 py-2 bg-mint text-white text-sm font-semibold rounded-lg hover:bg-emerald-600">+ New Bill / Batch Challan</a>
        </div>
      </div>

      <div *ngIf="data" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div class="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <p class="text-xs font-semibold uppercase text-slate-500">Total Billed</p>
          <p class="text-2xl font-bold text-obsidian mt-1">₹{{ data.summary.total_billed | number:'1.2-2' }}</p>
          <p class="text-xs text-slate-400 mt-1">{{ data.summary.total_bills }} total bills</p>
        </div>
        <div class="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <p class="text-xs font-semibold uppercase text-slate-500">Collected</p>
          <p class="text-2xl font-bold text-mint mt-1">₹{{ data.summary.total_collected | number:'1.2-2' }}</p>
        </div>
        <div class="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <p class="text-xs font-semibold uppercase text-slate-500">Outstanding</p>
          <p class="text-2xl font-bold text-amberalert mt-1">₹{{ data.summary.total_outstanding | number:'1.2-2' }}</p>
        </div>
        <div class="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <p class="text-xs font-semibold uppercase text-slate-500">Plan & Quota</p>
          <p class="text-lg font-bold text-obsidian mt-1">{{ data.quota.plan }} PLAN</p>
          <p class="text-xs text-slate-500 mt-1" *ngIf="data.quota.plan === 'FREE'">
            Clients: {{ data.quota.clients_used }}/{{ data.quota.clients_limit }} · Qtr Bills: {{ data.quota.quarter_bills_used }}/{{ data.quota.quarter_bills_limit }}
          </p>
          <p class="text-xs text-mint mt-1" *ngIf="data.quota.plan === 'PAID'">Unlimited Clients & Billing</p>
        </div>
      </div>

      <div *ngIf="data" class="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
        <h2 class="text-sm font-bold text-obsidian uppercase mb-4">6-Month Billed vs Collected Trend</h2>
        <div class="grid grid-cols-6 gap-4 items-end h-48 pt-4">
          <div *ngFor="let m of data.monthly_trend" class="flex flex-col items-center gap-1 h-full justify-end">
            <div class="w-full flex justify-center gap-1 items-end h-36">
              <div class="w-5 bg-obsidian rounded-t" [style.height.%]="barHeight(m.billed)" title="Billed: ₹{{m.billed}}"></div>
              <div class="w-5 bg-mint rounded-t" [style.height.%]="barHeight(m.collected)" title="Collected: ₹{{m.collected}}"></div>
            </div>
            <span class="text-xs text-slate-500">{{ m.month }}</span>
          </div>
        </div>
      </div>
    </div>
  `
})
export class DashboardComponent implements OnInit {
  private api = inject(ApiService);
  data: any = null;
  maxVal = 1;

  ngOnInit() {
    this.api.getKpis().subscribe((res) => {
      this.data = res;
      const vals = (res.monthly_trend || []).flatMap((m: any) => [Number(m.billed), Number(m.collected)]);
      this.maxVal = Math.max(1, ...vals);
    });
  }

  barHeight(val: any): number {
    return Math.max(6, Math.round((Number(val) / this.maxVal) * 100));
  }
}
