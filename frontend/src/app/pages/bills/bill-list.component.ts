import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { DataGridComponent, GridColumn } from '../../shared/data-grid.component';

@Component({
  selector: 'app-bill-list',
  standalone: true,
  imports: [CommonModule, RouterLink, DataGridComponent],
  template: `
    <div class="space-y-6">
      <div class="flex justify-between items-center">
        <h1 class="text-2xl font-bold text-obsidian">Invoices & Reimbursement Memos</h1>
        <a routerLink="/bills/new" class="px-4 py-2 bg-mint text-white text-sm font-semibold rounded-lg">+ Create Bill</a>
      </div>
      <app-data-grid
        [rows]="bills"
        [columns]="cols"
        [showPrint]="true"
        exportName="ledgermint-bills"
        (onPrint)="printBill($event)"
        (onDelete)="deleteBill($event)"
      ></app-data-grid>
    </div>
  `
})
export class BillListComponent implements OnInit {
  private api = inject(ApiService);
  private router = inject(Router);
  bills: any[] = [];
  cols: GridColumn[] = [
    { key: 'bill_number', label: 'Bill No.' },
    { key: 'bill_date', label: 'Date' },
    { key: 'bill_type', label: 'Type' },
    { key: 'client_name', label: 'Client' },
    { key: 'total_amount', label: 'Total', type: 'currency' },
    { key: 'status', label: 'Status', type: 'badge' }
  ];

  ngOnInit() { this.load(); }
  load() { this.api.getBills().subscribe(r => this.bills = r); }
  printBill(row: any) { this.router.navigate(['/bills/print', row.id]); }
  deleteBill(row: any) { this.api.deleteBill(row.id).subscribe(() => this.load()); }
}
