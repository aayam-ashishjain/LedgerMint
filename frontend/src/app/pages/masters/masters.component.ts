import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import Papa from 'papaparse';
import { ApiService } from '../../core/api.service';
import { DataGridComponent, GridColumn } from '../../shared/data-grid.component';

@Component({
  selector: 'app-masters',
  standalone: true,
  imports: [CommonModule, FormsModule, DataGridComponent],
  template: `
    <div class="space-y-6">
      <div class="flex flex-wrap justify-between items-center gap-3">
        <h1 class="text-2xl font-bold text-obsidian">Challan & Service Master</h1>
        <label class="px-4 py-2 bg-obsidian text-white text-xs font-semibold rounded-lg cursor-pointer">
          Import Master CSV
          <input type="file" accept=".csv" (change)="importCsv($event)" class="hidden" />
        </label>
      </div>

      <form (ngSubmit)="add()" class="bg-white p-4 rounded-xl border border-slate-200 grid grid-cols-1 md:grid-cols-5 gap-3">
        <select [(ngModel)]="form.item_type" name="item_type" class="px-3 py-2 border rounded-lg text-sm">
          <option value="CHALLAN">Challan</option>
          <option value="SERVICE">Service</option>
        </select>
        <input [(ngModel)]="form.name" name="name" required placeholder="Item / Challan Name *" class="md:col-span-2 px-3 py-2 border rounded-lg text-sm" />
        <input [(ngModel)]="form.default_rate" name="default_rate" type="number" placeholder="Default Rate (₹)" class="px-3 py-2 border rounded-lg text-sm" />
        <input [(ngModel)]="form.gst_rate" name="gst_rate" type="number" placeholder="GST %" class="px-3 py-2 border rounded-lg text-sm" />
        <button type="submit" class="md:col-span-5 w-fit px-5 py-2 bg-mint text-white text-xs font-semibold rounded-lg">+ Save Master Item</button>
      </form>

      <app-data-grid [rows]="items" [columns]="cols" exportName="ledgermint-masters" (onDelete)="remove($event)"></app-data-grid>
    </div>
  `
})
export class MastersComponent implements OnInit {
  private api = inject(ApiService);
  items: any[] = [];
  form: any = { item_type: 'CHALLAN', default_rate: 300, gst_rate: 0 };
  cols: GridColumn[] = [
    { key: 'item_type', label: 'Type', type: 'badge' },
    { key: 'name', label: 'Description' },
    { key: 'hsn_sac', label: 'HSN/SAC' },
    { key: 'default_rate', label: 'Rate', type: 'currency' },
    { key: 'gst_rate', label: 'GST %' }
  ];

  ngOnInit() { this.load(); }
  load() { this.api.getItems().subscribe(r => this.items = r); }

  add() {
    this.api.addItem(this.form).subscribe(() => {
      this.form = { item_type: 'CHALLAN', default_rate: 300, gst_rate: 0 };
      this.load();
    });
  }

  importCsv(event: any) {
    const file = event.target.files?.[0];
    if (!file) return;
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (res) => this.api.importItems(res.data as any[]).subscribe(() => this.load())
    });
  }

  remove(row: any) { this.api.deleteItem(row.id).subscribe(() => this.load()); }
}
