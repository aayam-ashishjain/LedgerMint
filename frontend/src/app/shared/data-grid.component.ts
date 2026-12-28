import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

export interface GridColumn {
  key: string;
  label: string;
  type?: 'text' | 'currency' | 'date' | 'badge';
}

@Component({
  selector: 'app-data-grid',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      <div class="p-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100">
        <input
          type="text"
          [(ngModel)]="search"
          placeholder="Search records..."
          class="w-full sm:w-72 px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-mint"
        />
        <button
          (click)="exportCsv()"
          class="px-3 py-2 text-xs font-semibold bg-obsidian text-white rounded-lg hover:bg-slate-800 transition"
        >
          Export CSV
        </button>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-sm text-left">
          <thead class="bg-slate-50 text-slate-600 uppercase text-xs">
            <tr>
              <th
                *ngFor="let col of columns"
                (click)="toggleSort(col.key)"
                class="px-4 py-3 cursor-pointer select-none hover:text-obsidian"
              >
                {{ col.label }}
                <span *ngIf="sortKey === col.key">{{ sortAsc ? '▲' : '▼' }}</span>
              </th>
              <th *ngIf="showActions" class="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <tr *ngFor="let row of filteredRows" class="hover:bg-slate-50">
              <td *ngFor="let col of columns" class="px-4 py-3">
                <ng-container [ngSwitch]="col.type">
                  <span *ngSwitchCase="'currency'" class="font-mono font-medium">₹{{ row[col.key] | number:'1.2-2' }}</span>
                  <span *ngSwitchCase="'badge'" class="px-2 py-0.5 text-xs font-semibold rounded-full"
                    [ngClass]="{
                      'bg-emerald-100 text-emerald-800': row[col.key] === 'PAID' || row[col.key] === 'SERVICE',
                      'bg-amber-100 text-amber-800': row[col.key] === 'PARTIAL' || row[col.key] === 'CHALLAN',
                      'bg-rose-100 text-rose-800': row[col.key] === 'UNPAID' || row[col.key] === 'FREE'
                    }">
                    {{ row[col.key] }}
                  </span>
                  <span *ngSwitchDefault>{{ row[col.key] }}</span>
                </ng-container>
              </td>
              <td *ngIf="showActions" class="px-4 py-3 text-right space-x-2">
                <button *ngIf="showPrint" (click)="onPrint.emit(row)" class="text-xs font-semibold text-mint hover:underline">Print/PDF</button>
                <button (click)="onDelete.emit(row)" class="text-xs font-semibold text-rose-600 hover:underline">Delete</button>
              </td>
            </tr>
            <tr *ngIf="!filteredRows.length">
              <td [attr.colspan]="columns.length + (showActions ? 1 : 0)" class="px-4 py-8 text-center text-slate-400">
                No matching records found.
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  `
})
export class DataGridComponent {
  @Input() rows: any[] = [];
  @Input() columns: GridColumn[] = [];
  @Input() exportName = 'ledgermint-export';
  @Input() showActions = true;
  @Input() showPrint = false;
  @Output() onDelete = new EventEmitter<any>();
  @Output() onPrint = new EventEmitter<any>();

  search = '';
  sortKey = '';
  sortAsc = true;

  get filteredRows(): any[] {
    const q = this.search.trim().toLowerCase();
    let list = !q ? [...this.rows] : this.rows.filter(r =>
      this.columns.some(c => String(r[c.key] ?? '').toLowerCase().includes(q))
    );
    if (this.sortKey) {
      list.sort((a, b) => {
        const va = a[this.sortKey] ?? '';
        const vb = b[this.sortKey] ?? '';
        return this.sortAsc ? String(va).localeCompare(String(vb), undefined, { numeric: true })
                            : String(vb).localeCompare(String(va), undefined, { numeric: true });
      });
    }
    return list;
  }

  toggleSort(key: string) {
    if (this.sortKey === key) this.sortAsc = !this.sortAsc;
    else { this.sortKey = key; this.sortAsc = true; }
  }

  exportCsv() {
    const headers = this.columns.map(c => `"${c.label}"`).join(',');
    const lines = this.filteredRows.map(r =>
      this.columns.map(c => `"${String(r[c.key] ?? '').replace(/"/g, '""')}"`).join(',')
    );
    const blob = new Blob([[headers, ...lines].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${this.exportName}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }
}
