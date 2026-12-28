import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/api.service';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="space-y-6 max-w-4xl">
      <h1 class="text-2xl font-bold text-obsidian">Firm Profile & Bank Accounts</h1>

      <form (ngSubmit)="saveProfile()" class="bg-white p-6 rounded-xl border border-slate-200 space-y-4">
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label class="text-xs font-semibold text-slate-600">Firm Name</label>
            <input [(ngModel)]="profile.firm_name" name="firm_name" required class="w-full mt-1 px-3 py-2 border rounded-lg text-sm" />
          </div>
          <div>
            <label class="text-xs font-semibold text-slate-600">Authorised Signatory Name</label>
            <input [(ngModel)]="profile.signatory_name" name="signatory_name" required class="w-full mt-1 px-3 py-2 border rounded-lg text-sm" />
          </div>
          <div>
            <label class="text-xs font-semibold text-slate-600">Email</label>
            <input [(ngModel)]="profile.email" name="email" class="w-full mt-1 px-3 py-2 border rounded-lg text-sm" />
          </div>
          <div>
            <label class="text-xs font-semibold text-slate-600">Phone</label>
            <input [(ngModel)]="profile.phone" name="phone" class="w-full mt-1 px-3 py-2 border rounded-lg text-sm" />
          </div>
          <div>
            <label class="text-xs font-semibold text-slate-600">GSTIN</label>
            <input [(ngModel)]="profile.gstin" (ngModelChange)="onGstinChange($event)" name="gstin" class="w-full mt-1 px-3 py-2 border rounded-lg text-sm uppercase" />
          </div>
          <div>
            <label class="text-xs font-semibold text-slate-600">State & Code</label>
            <select [(ngModel)]="profile.state_code" name="state_code" class="w-full mt-1 px-3 py-2 border rounded-lg text-sm bg-white">
              <option value="" disabled>-- Select GST State --</option>
              <option *ngFor="let s of gstStates" [value]="s.label">{{ s.label }}</option>
            </select>
          </div>
        </div>
        <div>
          <label class="text-xs font-semibold text-slate-600">Office Address</label>
          <textarea [(ngModel)]="profile.address" name="address" rows="2" class="w-full mt-1 px-3 py-2 border rounded-lg text-sm"></textarea>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          <div>
            <label class="text-xs font-semibold text-slate-600 block mb-1">Firm Logo (PNG/JPG)</label>
            <input type="file" accept="image/*" (change)="onFile($event, 'logo_base64')" class="text-xs" />
            <img *ngIf="profile.logo_base64" [src]="profile.logo_base64" class="h-14 mt-2 border rounded p-1" />
          </div>
          <div>
            <label class="text-xs font-semibold text-slate-600 block mb-1">Authorised Signature Image</label>
            <input type="file" accept="image/*" (change)="onFile($event, 'signature_base64')" class="text-xs" />
            <img *ngIf="profile.signature_base64" [src]="profile.signature_base64" class="h-14 mt-2 border rounded p-1" />
          </div>
        </div>

        <button type="submit" class="px-5 py-2 bg-mint text-white text-sm font-semibold rounded-lg hover:bg-emerald-600">
          Save Firm Profile
        </button>
        <span *ngIf="saved" class="ml-3 text-xs font-semibold text-mint">Saved!</span>
      </form>

      <div class="bg-white p-6 rounded-xl border border-slate-200 space-y-4">
        <h2 class="text-lg font-bold text-obsidian">Bank Accounts (Professional Fees & Reimbursements)</h2>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
          <select [(ngModel)]="newBank.account_purpose" class="px-3 py-2 border rounded-lg text-sm">
            <option value="PROFESSIONAL_FEES">Professional Fees</option>
            <option value="REIMBURSEMENT">Reimbursement</option>
          </select>
          <input [(ngModel)]="newBank.account_name" placeholder="Account Name" class="px-3 py-2 border rounded-lg text-sm" />
          <input [(ngModel)]="newBank.bank_name" placeholder="Bank Name (e.g. IDBI BANK)" class="px-3 py-2 border rounded-lg text-sm" />
          <input [(ngModel)]="newBank.account_number" placeholder="Account Number" class="px-3 py-2 border rounded-lg text-sm" />
          <input [(ngModel)]="newBank.ifsc_code" placeholder="IFSC Code" class="px-3 py-2 border rounded-lg text-sm" />
          <input [(ngModel)]="newBank.branch" placeholder="Branch" class="px-3 py-2 border rounded-lg text-sm" />
        </div>
        <button (click)="addBank()" class="px-4 py-2 bg-obsidian text-white text-xs font-semibold rounded-lg">+ Add Bank Account</button>

        <div class="divide-y pt-2">
          <div *ngFor="let b of banks" class="py-3 flex justify-between items-center text-sm">
            <div>
              <span class="px-2 py-0.5 text-xs font-semibold rounded bg-slate-100 mr-2">{{ b.account_purpose }}</span>
              <strong>{{ b.bank_name }}</strong> — {{ b.account_number }} (IFSC: {{ b.ifsc_code }})
            </div>
            <button (click)="deleteBank(b.id)" class="text-xs text-rose-600 hover:underline">Remove</button>
          </div>
        </div>
      </div>
    </div>
  `
})
export class ProfileComponent implements OnInit {
  private api = inject(ApiService);
  profile: any = {};
  banks: any[] = [];
  gstStates: any[] = [];
  saved = false;
  newBank: any = { account_purpose: 'PROFESSIONAL_FEES', account_type: 'Current', is_default: true };

  ngOnInit() {
    this.load();
    this.api.getGstStates().subscribe(r => this.gstStates = r);
  }

  onGstinChange(gstin: string) {
    const prefix = (gstin || '').trim().slice(0, 2);
    const match = this.gstStates.find(s => s.code === prefix);
    if (match) this.profile.state_code = match.label;
  }

  load() {
    this.api.getProfile().subscribe((res) => {
      this.profile = res.profile || {};
      this.banks = res.bank_accounts || [];
    });
  }

  onFile(event: any, field: 'logo_base64' | 'signature_base64') {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => { this.profile[field] = reader.result as string; };
    reader.readAsDataURL(file);
  }

  saveProfile() {
    this.api.saveProfile(this.profile).subscribe(() => {
      this.saved = true;
      setTimeout(() => this.saved = false, 2500);
    });
  }

  addBank() {
    this.api.addBank(this.newBank).subscribe(() => {
      this.newBank = { account_purpose: 'PROFESSIONAL_FEES', account_type: 'Current', is_default: true };
      this.load();
    });
  }

  deleteBank(id: string) {
    this.api.deleteBank(id).subscribe(() => this.load());
  }
}
