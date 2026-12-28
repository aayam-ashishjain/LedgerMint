import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import Papa from 'papaparse';
import { ApiService } from '../../core/api.service';
import { DataGridComponent, GridColumn } from '../../shared/data-grid.component';

@Component({
  selector: 'app-clients',
  standalone: true,
  imports: [CommonModule, FormsModule, DataGridComponent],
  template: `
    <div class="space-y-6">
      <div class="flex flex-wrap justify-between items-center gap-3">
        <h1 class="text-2xl font-bold text-obsidian">Client Master</h1>
        <label class="px-4 py-2 bg-obsidian text-white text-xs font-semibold rounded-lg cursor-pointer hover:bg-slate-800">
          Import Clients CSV
          <input type="file" accept=".csv" (change)="importCsv($event)" class="hidden" />
        </label>
      </div>

      <div *ngIf="error" class="p-3 bg-rose-50 text-rose-700 text-xs rounded-lg">{{ error }}</div>

      <form (ngSubmit)="add()" class="bg-white p-4 rounded-xl border border-slate-200 grid grid-cols-1 md:grid-cols-4 gap-3">
        <input [(ngModel)]="form.client_name" name="client_name" required placeholder="Client Name *" class="px-3 py-2 border rounded-lg text-sm" />
        <input [(ngModel)]="form.gstin" (ngModelChange)="onGstinChange($event)" name="gstin" placeholder="GSTIN (auto-selects state)" class="px-3 py-2 border rounded-lg text-sm uppercase" />
        <select [(ngModel)]="form.state_code" name="state_code" required class="px-3 py-2 border rounded-lg text-sm bg-white">
          <option value="" disabled>-- Select GST State --</option>
          <option *ngFor="let s of gstStates" [value]="s.label">{{ s.label }}</option>
        </select>
        <input [(ngModel)]="form.address" name="address" placeholder="Address" class="px-3 py-2 border rounded-lg text-sm" />
        <button type="submit" class="md:col-span-4 w-fit px-5 py-2 bg-mint text-white text-xs font-semibold rounded-lg">+ Add Client</button>
      </form>

      <app-data-grid [rows]="clients" [columns]="cols" exportName="ledgermint-clients" (onDelete)="remove($event)"></app-data-grid>
    </div>
  `
})
export class ClientsComponent implements OnInit {
  private api = inject(ApiService);
  clients: any[] = [];
  gstStates: any[] = [];
  form: any = { state_code: '09-UTTAR PRADESH' };
  error = '';
  cols: GridColumn[] = [
    { key: 'client_name', label: 'Client Name' },
    { key: 'gstin', label: 'GSTIN' },
    { key: 'state_code', label: 'State' },
    { key: 'address', label: 'Address' }
  ];

  ngOnInit() {
    this.load();
    this.api.getGstStates().subscribe(r => this.gstStates = r);
  }

  load() { this.api.getClients().subscribe(r => this.clients = r); }

  onGstinChange(gstin: string) {
    const prefix = (gstin || '').trim().slice(0, 2);
    const match = this.gstStates.find(s => s.code === prefix);
    if (match) this.form.state_code = match.label;
  }

  add() {
    this.error = '';
    this.api.addClient(this.form).subscribe({
      next: () => { this.form = { state_code: '09-UTTAR PRADESH' }; this.load(); },
      error: (e) => this.error = e.error?.error || 'Failed to add client.'
    });
  }

  importCsv(event: any) {
    const file = event.target.files?.[0];
    if (!file) return;
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (res) => {
        this.api.importClients(res.data as any[]).subscribe({
          next: () => this.load(),
          error: (e) => this.error = e.error?.error || 'CSV import failed.'
        });
      }
    });
  }

  remove(row: any) {
    this.api.deleteClient(row.id).subscribe({
      next: () => this.load(),
      error: (e) => this.error = e.error?.error || 'Cannot delete client.'
    });
  }
}
