import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import Papa from 'papaparse';
import { ApiService } from '../../core/api.service';

@Component({
  selector: 'app-reconciliation',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="space-y-6">
      <div class="flex flex-wrap justify-between items-center gap-3">
        <div>
          <h1 class="text-2xl font-bold text-obsidian">Bank Statement & Bill Reconciliation</h1>
          <p class="text-xs text-slate-500">Import bank CSV (columns: txn_date, narration, reference_no, credit_amount) and map credits to open bills.</p>
        </div>
        <label class="px-4 py-2 bg-obsidian text-white text-xs font-semibold rounded-lg cursor-pointer">
          Import Bank Statement CSV
          <input type="file" accept=".csv" (change)="importBankCsv($event)" class="hidden" />
        </label>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div class="bg-white p-5 rounded-xl border border-slate-200 space-y-3">
          <h2 class="text-sm font-bold uppercase text-obsidian">Unallocated Bank Credits</h2>
          <div *ngFor="let t of txns" (click)="selectedTxn = t; allocatedAmount = t.unallocated_amount"
            class="p-3 border rounded-lg cursor-pointer hover:border-mint"
            [class.border-mint]="selectedTxn?.id === t.id" [class.bg-emerald-50]="selectedTxn?.id === t.id">
            <div class="flex justify-between text-sm font-semibold">
              <span>{{ t.txn_date | date:'dd-MMM-yyyy' }}</span>
              <span class="text-mint">Unallocated: ₹{{ t.unallocated_amount | number:'1.2-2' }}</span>
            </div>
            <p class="text-xs text-slate-500 truncate mt-1">{{ t.narration }}</p>
          </div>
        </div>

        <div class="bg-white p-5 rounded-xl border border-slate-200 space-y-4">
          <h2 class="text-sm font-bold uppercase text-obsidian">Map Credit to Open Bill</h2>
          <div *ngIf="!selectedTxn" class="text-xs text-slate-400">Select a bank credit entry on the left to reconcile.</div>
          <div *ngIf="selectedTxn" class="space-y-3">
            <select [(ngModel)]="selectedBillId" class="w-full px-3 py-2 border rounded-lg text-sm">
              <option value="">-- Select Open Bill --</option>
              <option *ngFor="let b of openBills" [value]="b.id">
                {{ b.bill_number }} — {{ b.client_name }} (Due: ₹{{ b.total_amount - b.amount_paid }})
              </option>
            </select>
            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="text-xs font-semibold">Bank Amount Allocated (₹)</label>
                <input type="number" [(ngModel)]="allocatedAmount" class="w-full mt-1 px-3 py-2 border rounded-lg text-sm" />
              </div>
              <div>
                <label class="text-xs font-semibold">TDS Deducted (₹)</label>
                <input type="number" [(ngModel)]="tdsDeducted" class="w-full mt-1 px-3 py-2 border rounded-lg text-sm" />
              </div>
            </div>
            <button (click)="reconcile()" class="px-5 py-2 bg-mint text-white text-sm font-semibold rounded-lg">Confirm Reconciliation</button>
          </div>
        </div>
      </div>
    </div>
  `
})
export class ReconciliationComponent implements OnInit {
  private api = inject(ApiService);
  txns: any[] = [];
  openBills: any[] = [];
  selectedTxn: any = null;
  selectedBillId = '';
  allocatedAmount = 0;
  tdsDeducted = 0;

  ngOnInit() { this.load(); }

  load() {
    this.api.getBankTxns().subscribe(r => this.txns = r.filter(t => Number(t.unallocated_amount) > 0));
    this.api.getBills().subscribe(r => this.openBills = r.filter(b => b.status !== 'PAID'));
  }

  importBankCsv(event: any) {
    const file = event.target.files?.[0];
    if (!file) return;
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (res) => this.api.importBankTxns(res.data as any[]).subscribe(() => this.load())
    });
  }

  reconcile() {
    if (!this.selectedTxn || !this.selectedBillId) return;
    this.api.mapPayment({
      bank_txn_id: this.selectedTxn.id,
      bill_id: this.selectedBillId,
      allocated_amount: this.allocatedAmount,
      tds_deducted: this.tdsDeducted
    }).subscribe(() => {
      this.selectedTxn = null;
      this.selectedBillId = '';
      this.tdsDeducted = 0;
      this.load();
    });
  }
}
