import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { amountToIndianWords } from '../../shared/number-to-words';

@Component({
  selector: 'app-bill-print',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="space-y-4">
      <div class="no-print flex justify-end gap-2">
        <button (click)="print()" class="px-5 py-2 bg-obsidian text-white text-sm font-semibold rounded-lg hover:bg-slate-800">
          Print / Save as PDF
        </button>
      </div>

      <div *ngIf="data" class="print-sheet bg-white max-w-[210mm] mx-auto p-8 border border-slate-300 shadow-lg text-xs text-slate-900">
        <!-- Top Header: Logo Left, Title Center, Date & Original/Duplicate Right -->
        <div class="flex justify-between items-start border-b-2 border-slate-800 pb-3">
          <div class="flex items-start gap-3">
            <img *ngIf="data.firm.logo_base64" [src]="data.firm.logo_base64" class="h-14 w-auto object-contain" />
            <div>
              <h1 class="text-xl font-extrabold text-obsidian tracking-wide uppercase">{{ data.firm.firm_name }}</h1>
              <p class="whitespace-pre-line text-[11px]">{{ data.firm.address }}</p>
              <p class="text-[11px]">{{ data.firm.state_code }} | GSTIN: <strong>{{ data.firm.gstin || 'N/A' }}</strong></p>
            </div>
          </div>
          <div class="text-right">
            <p class="italic text-[11px] font-semibold">Original / Duplicate</p>
            <p class="text-sm font-bold uppercase mt-1">{{ data.bill.bill_type === 'REIMBURSEMENT' ? 'Reimbursement Invoice' : 'Tax Invoice' }}</p>
            <p class="mt-2">Date: <strong class="underline">{{ data.bill.bill_date | date:'dd-MMM-yyyy' }}</strong></p>
            <p>Phone: {{ data.firm.phone }}</p>
            <p>Email: {{ data.firm.email }}</p>
          </div>
        </div>

        <!-- Bill Meta & Buyer Details -->
        <div class="grid grid-cols-2 gap-4 py-3 border-b border-slate-300">
          <div>
            <p>Bill No.: <strong class="underline">{{ data.bill.bill_number }}</strong></p>
            <p class="italic text-slate-600 mt-2">Buyer details:</p>
            <p class="text-sm font-bold italic">{{ data.bill.client_name }}</p>
            <p class="whitespace-pre-line">{{ data.bill.client_address }}</p>
            <p>State: {{ data.bill.client_state }}</p>
            <p>GSTIN: <strong>{{ data.bill.client_gstin || 'Unregistered' }}</strong></p>
          </div>
          <div class="text-right space-y-1">
            <p>PO Reference: <strong>{{ data.bill.po_reference }}</strong></p>
            <p>Place of Supply: <strong>{{ data.bill.place_of_supply }}</strong></p>
            <p>GST Applicable: <strong>{{ data.bill.gst_type === 'IGST' ? 'IGST' : 'CGST + SGST' }}</strong></p>
          </div>
        </div>

        <!-- Line Items Table -->
        <table class="w-full border-collapse border border-slate-800 mt-4">
          <thead>
            <tr class="bg-slate-100">
              <th class="border border-slate-800 px-2 py-1.5 text-center">S.No.</th>
              <th class="border border-slate-800 px-2 py-1.5 text-left">Item Description</th>
              <th class="border border-slate-800 px-2 py-1.5 text-center">HSN/SAC</th>
              <th class="border border-slate-800 px-2 py-1.5 text-center">Qty</th>
              <th class="border border-slate-800 px-2 py-1.5 text-center">UOM</th>
              <th class="border border-slate-800 px-2 py-1.5 text-right">Unit Rate</th>
              <th class="border border-slate-800 px-2 py-1.5 text-center">GST %</th>
              <th class="border border-slate-800 px-2 py-1.5 text-right">GST Amt</th>
              <th class="border border-slate-800 px-2 py-1.5 text-right">Total Amount</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let it of data.items; let i = index">
              <td class="border border-slate-800 px-2 py-2 text-center">{{ i + 1 }}</td>
              <td class="border border-slate-800 px-2 py-2">{{ it.description }}</td>
              <td class="border border-slate-800 px-2 py-2 text-center">{{ it.hsn_sac }}</td>
              <td class="border border-slate-800 px-2 py-2 text-center">{{ it.qty }}</td>
              <td class="border border-slate-800 px-2 py-2 text-center">{{ it.uom }}</td>
              <td class="border border-slate-800 px-2 py-2 text-right">{{ it.unit_rate | number:'1.2-2' }}</td>
              <td class="border border-slate-800 px-2 py-2 text-center">{{ it.gst_rate }}%</td>
              <td class="border border-slate-800 px-2 py-2 text-right">{{ it.gst_amount | number:'1.2-2' }}</td>
              <td class="border border-slate-800 px-2 py-2 text-right font-semibold">{{ it.line_total | number:'1.2-2' }}</td>
            </tr>
            <tr class="font-bold bg-slate-50">
              <td colspan="8" class="border border-slate-800 px-2 py-2 text-right">Total Amount:</td>
              <td class="border border-slate-800 px-2 py-2 text-right">{{ data.bill.total_amount | number:'1.2-2' }}</td>
            </tr>
          </tbody>
        </table>

        <!-- Amount in Words -->
        <div class="border border-t-0 border-slate-800 px-3 py-2 font-bold italic">
          {{ amountWords }}
        </div>

        <!-- Footer: Bank Details Left, Signature Right -->
        <div class="grid grid-cols-2 gap-6 mt-6 pt-4">
          <div class="text-[11px] space-y-0.5" *ngIf="data.bank">
            <p class="font-bold underline mb-1">Bank Details:</p>
            <p>Account Name: <strong>{{ data.bank.account_name }}</strong></p>
            <p>Acc. Type: {{ data.bank.account_type }}</p>
            <p>Bank: {{ data.bank.bank_name }}</p>
            <p>Acc. Number: <strong>{{ data.bank.account_number }}</strong></p>
            <p>IFSC Code: <strong>{{ data.bank.ifsc_code }}</strong></p>
            <p>Branch: {{ data.bank.branch }}</p>
          </div>
          <div class="text-right flex flex-col items-end justify-between">
            <p class="font-bold">For M/s {{ data.firm.firm_name }}</p>
            <img *ngIf="data.firm.signature_base64" [src]="data.firm.signature_base64" class="h-16 my-2 object-contain" />
            <div *ngIf="!data.firm.signature_base64" class="h-16"></div>
            <p class="font-semibold">{{ data.firm.signatory_name }}</p>
            <p class="text-[11px]">{{ data.firm.signatory_designation || 'Proprietor / A.R.' }}</p>
          </div>
        </div>

        <p class="text-center text-[10px] italic text-slate-600 mt-6">
          Please deduct TDS, if applicable, before making the payment.
        </p>
      </div>
    </div>
  `
})
export class BillPrintComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private api = inject(ApiService);
  data: any = null;
  amountWords = '';

  ngOnInit() {
    const id = this.route.snapshot.paramMap.get('id')!;
    this.api.getBill(id).subscribe((res) => {
      this.data = res;
      this.amountWords = amountToIndianWords(Number(res.bill.total_amount));
    });
  }

  print() { window.print(); }
}
