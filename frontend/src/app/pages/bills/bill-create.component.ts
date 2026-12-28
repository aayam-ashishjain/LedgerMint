import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ApiService } from '../../core/api.service';

@Component({
  selector: 'app-bill-create',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="space-y-6 max-w-5xl">
      <div class="flex items-center justify-between">
        <h1 class="text-2xl font-bold text-obsidian">Raise Bill</h1>
        <div class="flex bg-slate-200 p-1 rounded-lg text-xs font-semibold">
          <button (click)="mode='SINGLE'" [class.bg-white]="mode==='SINGLE'" class="px-3 py-1.5 rounded-md">Single Client Bill</button>
          <button (click)="mode='BATCH'" [class.bg-white]="mode==='BATCH'" class="px-3 py-1.5 rounded-md">Batch Challan (Multi-Client)</button>
        </div>
      </div>

      <div *ngIf="error" class="p-3 bg-rose-50 text-rose-700 text-xs rounded-lg">{{ error }}</div>

      <!-- SINGLE BILL MODE -->
      <div *ngIf="mode === 'SINGLE'" class="bg-white p-6 rounded-xl border border-slate-200 space-y-5">
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label class="text-xs font-semibold text-slate-600">Bill Type</label>
            <select [(ngModel)]="billType" class="w-full mt-1 px-3 py-2 border rounded-lg text-sm">
              <option value="INVOICE">Tax Invoice (Professional Fees)</option>
              <option value="REIMBURSEMENT">Reimbursement Memo</option>
            </select>
          </div>
          <div>
            <label class="text-xs font-semibold text-slate-600">Client</label>
            <select [(ngModel)]="clientId" class="w-full mt-1 px-3 py-2 border rounded-lg text-sm">
              <option value="">-- Select Client --</option>
              <option *ngFor="let c of clients" [value]="c.id">{{ c.client_name }}</option>
            </select>
          </div>
          <div>
            <label class="text-xs font-semibold text-slate-600">Date</label>
            <input type="date" [(ngModel)]="billDate" class="w-full mt-1 px-3 py-2 border rounded-lg text-sm" />
          </div>
        </div>

        <div class="space-y-3">
          <div class="flex justify-between items-center">
            <h3 class="text-sm font-bold text-obsidian">Line Items (Master Challan/Service or Others)</h3>
            <button (click)="addRow()" class="text-xs font-semibold text-mint hover:underline">+ Add Row</button>
          </div>

          <div *ngFor="let row of lines; let i = index" class="grid grid-cols-1 md:grid-cols-12 gap-2 items-center bg-slate-50 p-3 rounded-lg">
            <select [(ngModel)]="row.source_type" (change)="row.master_id=''; row.description=''" class="md:col-span-2 px-2 py-1.5 border rounded text-xs">
              <option value="CHALLAN">Challan</option>
              <option value="SERVICE">Service</option>
              <option value="OTHER">Others (Custom)</option>
            </select>

            <select *ngIf="row.source_type !== 'OTHER'" [(ngModel)]="row.master_id" (change)="pickMaster(row)" class="md:col-span-4 px-2 py-1.5 border rounded text-xs">
              <option value="">-- Choose from Master --</option>
              <option *ngFor="let m of mastersByType(row.source_type)" [value]="m.id">{{ m.name }}</option>
            </select>

            <input *ngIf="row.source_type === 'OTHER'" [(ngModel)]="row.description" placeholder="Type custom narration..." class="md:col-span-4 px-2 py-1.5 border rounded text-xs" />

            <input type="number" [(ngModel)]="row.unit_rate" placeholder="Cost (₹)" class="md:col-span-2 px-2 py-1.5 border rounded text-xs" />
            <input type="number" [(ngModel)]="row.gst_rate" placeholder="GST %" class="md:col-span-2 px-2 py-1.5 border rounded text-xs" />
            <button (click)="lines.splice(i, 1)" class="md:col-span-2 text-xs text-rose-600">Remove</button>
          </div>
        </div>

        <button (click)="saveSingle()" class="px-6 py-2.5 bg-mint text-white text-sm font-semibold rounded-lg hover:bg-emerald-600">
          Save & Open Print/PDF
        </button>
      </div>

      <!-- BATCH CHALLAN MODE (1 Transaction for multiple clients) -->
      <div *ngIf="mode === 'BATCH'" class="bg-white p-6 rounded-xl border border-slate-200 space-y-4">
        <p class="text-xs text-slate-500">Raise Reimbursement Memos with a Challan for multiple clients in a single database transaction.</p>
        <div *ngFor="let e of batchEntries; let i = index" class="grid grid-cols-1 md:grid-cols-12 gap-2 bg-slate-50 p-3 rounded-lg">
          <select [(ngModel)]="e.client_id" class="md:col-span-4 px-2 py-1.5 border rounded text-xs">
            <option value="">-- Client --</option>
            <option *ngFor="let c of clients" [value]="c.id">{{ c.client_name }}</option>
          </select>
          <select [(ngModel)]="e.master_id" (change)="pickBatchMaster(e)" class="md:col-span-4 px-2 py-1.5 border rounded text-xs">
            <option value="">-- Select Challan --</option>
            <option *ngFor="let m of mastersByType('CHALLAN')" [value]="m.id">{{ m.name }}</option>
          </select>
          <input type="number" [(ngModel)]="e.unit_rate" placeholder="Cost (₹)" class="md:col-span-2 px-2 py-1.5 border rounded text-xs" />
          <button (click)="batchEntries.splice(i, 1)" class="md:col-span-2 text-xs text-rose-600">Remove</button>
        </div>
        <div class="flex gap-3">
          <button (click)="batchEntries.push({ source_type: 'CHALLAN', client_id: '', master_id: '', description: '', unit_rate: 0, gst_rate: 0 })" class="px-4 py-2 bg-slate-200 text-xs font-semibold rounded-lg">+ Add Client Row</button>
          <button (click)="saveBatch()" class="px-5 py-2 bg-mint text-white text-xs font-semibold rounded-lg">Generate All Bills in 1 Transaction</button>
        </div>
      </div>
    </div>
  `
})
export class BillCreateComponent implements OnInit {
  private api = inject(ApiService);
  private router = inject(Router);

  mode: 'SINGLE' | 'BATCH' = 'SINGLE';
  clients: any[] = [];
  masters: any[] = [];
  billType = 'REIMBURSEMENT';
  clientId = '';
  billDate = new Date().toISOString().slice(0, 10);
  error = '';

  lines: any[] = [{ source_type: 'CHALLAN', master_id: '', description: '', unit_rate: 0, gst_rate: 0, qty: 1 }];
  batchEntries: any[] = [{ source_type: 'CHALLAN', client_id: '', master_id: '', description: '', unit_rate: 0, gst_rate: 0 }];

  ngOnInit() {
    this.api.getClients().subscribe(r => this.clients = r);
    this.api.getItems().subscribe(r => this.masters = r);
  }

  mastersByType(type: string) {
    return this.masters.filter(m => m.item_type === type);
  }

  addRow() {
    this.lines.push({ source_type: 'SERVICE', master_id: '', description: '', unit_rate: 0, gst_rate: 0, qty: 1 });
  }

  pickMaster(row: any) {
    const m = this.masters.find(x => x.id === row.master_id);
    if (m) {
      row.description = m.name;
      row.unit_rate = Number(m.default_rate);
      row.gst_rate = Number(m.gst_rate);
      row.hsn_sac = m.hsn_sac;
    }
  }

  pickBatchMaster(e: any) {
    const m = this.masters.find(x => x.id === e.master_id);
    if (m) {
      e.description = m.name;
      e.unit_rate = Number(m.default_rate);
      e.gst_rate = Number(m.gst_rate);
    }
  }

  saveSingle() {
    this.error = '';
    this.api.createBill({
      client_id: this.clientId,
      bill_type: this.billType,
      bill_date: this.billDate,
      items: this.lines
    }).subscribe({
      next: (bill) => this.router.navigate(['/bills/print', bill.id]),
      error: (e) => this.error = e.error?.error || 'Could not save bill.'
    });
  }

  saveBatch() {
    this.error = '';
    this.api.createBatchChallan({ bill_date: this.billDate, entries: this.batchEntries }).subscribe({
      next: () => this.router.navigate(['/bills']),
      error: (e) => this.error = e.error?.error || 'Batch transaction failed.'
    });
  }
}
