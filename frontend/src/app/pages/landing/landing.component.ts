import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="min-h-screen bg-canvas text-slate-900 font-sans">
      <!-- Sticky Top Navigation -->
      <header class="sticky top-0 z-50 bg-obsidian/95 backdrop-blur border-b border-slate-800">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <a routerLink="/" class="flex items-center gap-2.5 text-xl font-extrabold text-white tracking-tight">
            <span class="w-3.5 h-3.5 rounded-full bg-mint shadow-[0_0_12px_#10B981]"></span>
            LedgerMint
          </a>

          <nav class="hidden md:flex items-center gap-7 text-sm font-medium text-slate-300">
            <a href="#features" class="hover:text-mint transition">Features</a>
            <a href="#workflow" class="hover:text-mint transition">How It Works</a>
            <a href="#pricing" class="hover:text-mint transition">Pricing</a>
          </nav>

          <div class="flex items-center gap-3">
            <ng-container *ngIf="auth.isLoggedIn(); else guestButtons">
              <a routerLink="/dashboard" class="px-4 py-2 bg-mint text-obsidian text-sm font-bold rounded-lg hover:bg-emerald-400 transition">
                Open Dashboard →
              </a>
            </ng-container>
            <ng-template #guestButtons>
              <a routerLink="/login" class="px-3.5 py-2 text-sm font-semibold text-slate-200 hover:text-white transition">
                Sign In
              </a>
              <a routerLink="/login" [queryParams]="{ mode: 'register' }"
                 class="px-4 py-2 bg-mint text-obsidian text-sm font-bold rounded-lg hover:bg-emerald-400 transition shadow-lg shadow-emerald-500/20">
                Start Free
              </a>
            </ng-template>
          </div>
        </div>
      </header>

      <!-- Hero Section -->
      <section class="relative overflow-hidden bg-obsidian text-white pt-16 pb-24 lg:pt-24 lg:pb-28">
        <div class="absolute -top-24 -right-24 w-96 h-96 bg-mint/15 rounded-full blur-3xl pointer-events-none"></div>
        <div class="absolute bottom-0 left-0 w-72 h-72 bg-amberalert/10 rounded-full blur-3xl pointer-events-none"></div>

        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center relative z-10">
          <div class="lg:col-span-7 space-y-6">
            <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-800/90 border border-slate-700 text-xs font-semibold text-mint">
              <span class="w-2 h-2 rounded-full bg-mint animate-pulse"></span>
              Built Specifically for Indian CAs, CSs & Tax Practitioners
            </div>

            <h1 class="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.1]">
              Stop Chasing Challans in Excel.
              <span class="text-mint block mt-1">Bill & Reconcile in Seconds.</span>
            </h1>

            <p class="text-base sm:text-lg text-slate-300 max-w-2xl leading-relaxed">
              Generate GST Tax Invoices and Reimbursement Memos with separate bank accounts, raise batch ROC/MCA challan bills across dozens of clients in one click, and reconcile bank statements with Section 194J TDS built right in.
            </p>

            <div class="flex flex-wrap items-center gap-4 pt-2">
              <a routerLink="/login" [queryParams]="{ mode: 'register' }"
                 class="px-7 py-3.5 bg-mint text-obsidian text-sm sm:text-base font-extrabold rounded-xl hover:bg-emerald-400 transition shadow-xl shadow-emerald-500/25">
                Create Free Account
              </a>
              <a href="https://wa.me/919315364374?text=Hi%2C%20I%20want%20a%20demo%20of%20LedgerMint%20for%20my%20practice."
                 target="_blank" rel="noopener"
                 class="px-6 py-3.5 bg-slate-800 border border-slate-700 text-white text-sm sm:text-base font-bold rounded-xl hover:border-mint hover:text-mint transition">
                WhatsApp for Live Demo · +91 9315364374
              </a>
            </div>

            <p class="text-xs text-slate-400 pt-1">
              Free Forever tier included (10 clients, 30 bills/quarter) · No credit card required · Instant A4 Vector PDFs
            </p>
          </div>

          <!-- Hero Right Preview Card -->
          <div class="lg:col-span-5">
            <div class="bg-white text-slate-900 rounded-2xl shadow-2xl border border-slate-200 p-6 space-y-5">
              <div class="flex items-center justify-between border-b border-slate-200 pb-3">
                <div>
                  <p class="text-[10px] font-bold uppercase tracking-wider text-mint">Live Practice Snapshot</p>
                  <p class="text-sm font-extrabold text-obsidian">Reimbursement & Fee Billing</p>
                </div>
                <span class="px-2.5 py-1 text-[11px] font-bold bg-emerald-100 text-emerald-800 rounded-full">194J TDS Ready</span>
              </div>

              <div class="grid grid-cols-2 gap-3">
                <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                  <p class="text-[11px] text-slate-500 font-semibold">Collected This Quarter</p>
                  <p class="text-xl font-extrabold text-mint mt-0.5">₹4,82,500</p>
                </div>
                <div class="p-3.5 rounded-xl bg-amber-50/70 border border-amber-100">
                  <p class="text-[11px] text-amber-800 font-semibold">Pending Receivables</p>
                  <p class="text-xl font-extrabold text-amber-600 mt-0.5">₹64,200</p>
                </div>
              </div>

              <div class="rounded-xl border border-slate-200 overflow-hidden text-xs">
                <div class="bg-obsidian text-white px-3.5 py-2 flex justify-between font-semibold">
                  <span>Recent Batch Challan Run</span>
                  <span class="text-mint">1 Transaction</span>
                </div>
                <div class="divide-y divide-slate-100 bg-white">
                  <div class="px-3.5 py-2.5 flex justify-between items-center">
                    <span>Reimbursement Expenses AOC-4</span>
                    <span class="font-mono font-bold">₹300.00</span>
                  </div>
                  <div class="px-3.5 py-2.5 flex justify-between items-center">
                    <span>Reimbursement Expenses MGT-7</span>
                    <span class="font-mono font-bold">₹300.00</span>
                  </div>
                  <div class="px-3.5 py-2.5 flex justify-between items-center">
                    <span>Annual Secretarial Compliance</span>
                    <span class="font-mono font-bold text-mint">₹15,000.00</span>
                  </div>
                </div>
              </div>

              <div class="flex items-center justify-between text-xs text-slate-500 pt-1">
                <span>Auto-routed Bank Details + Signature</span>
                <span class="font-bold text-obsidian">Print / PDF Ready ✓</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- Value Metrics Bar -->
      <section class="bg-white border-b border-slate-200">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-1 md:grid-cols-3 gap-6 text-center">
          <div>
            <p class="text-3xl font-extrabold text-obsidian">2 Bank Tracks</p>
            <p class="text-xs text-slate-500 mt-1">Auto-switches bank accounts between Professional Fees and Reimbursements</p>
          </div>
          <div>
            <p class="text-3xl font-extrabold text-mint">1-Click Batch</p>
            <p class="text-xs text-slate-500 mt-1">Raise challan bills across multiple clients in a single atomic transaction</p>
          </div>
          <div>
            <p class="text-3xl font-extrabold text-amberalert">Zero TDS Drift</p>
            <p class="text-xs text-slate-500 mt-1">Map bank credits against open bills while recording Section 194J TDS</p>
          </div>
        </div>
      </section>

      <!-- Features Grid -->
      <section id="features" class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div class="text-center max-w-2xl mx-auto mb-14">
          <p class="text-xs font-bold uppercase tracking-widest text-mint">Everything Your Practice Needs</p>
          <h2 class="text-3xl sm:text-4xl font-extrabold text-obsidian mt-2">
            Built Around Real CA & CS Workflows
          </h2>
          <p class="text-sm text-slate-600 mt-3">
            Generic invoicing tools break the moment you handle statutory challans, reimbursement memos, and net-of-TDS bank credits. LedgerMint handles all of them out of the box.
          </p>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <div class="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:border-mint transition">
            <div class="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 font-extrabold flex items-center justify-center mb-4">01</div>
            <h3 class="text-lg font-bold text-obsidian">Tax Invoices & Reimbursement Memos</h3>
            <p class="text-sm text-slate-600 mt-2">
              Maintain separate firm bank accounts for professional fees and out-of-pocket reimbursements. LedgerMint prints the right bank block automatically on every bill.
            </p>
          </div>

          <div class="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:border-mint transition">
            <div class="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 font-extrabold flex items-center justify-center mb-4">02</div>
            <h3 class="text-lg font-bold text-obsidian">Batch Challan Billing</h3>
            <p class="text-sm text-slate-600 mt-2">
              Filed AOC-4 or MGT-7 for 20 clients today? Select them once, enter the challan amounts, and generate every numbered Reimbursement Memo in one transaction.
            </p>
          </div>

          <div class="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:border-mint transition">
            <div class="w-10 h-10 rounded-xl bg-slate-100 text-obsidian font-extrabold flex items-center justify-center mb-4">03</div>
            <h3 class="text-lg font-bold text-obsidian">Boardroom-Ready A4 Print & PDF</h3>
            <p class="text-sm text-slate-600 mt-2">
              Firm logo top-left, date top-right, HSN/SAC & GST columns, Indian-format Amount in Words, bank details, and your digital signature at the bottom.
            </p>
          </div>

          <div class="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:border-mint transition">
            <div class="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 font-extrabold flex items-center justify-center mb-4">04</div>
            <h3 class="text-lg font-bold text-obsidian">Bank Statement & TDS Reconciliation</h3>
            <p class="text-sm text-slate-600 mt-2">
              Upload your bank statement CSV, map incoming credits against one or multiple open bills, and log TDS deducted so paid bills never stay stuck as partial.
            </p>
          </div>

          <div class="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:border-mint transition">
            <div class="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 font-extrabold flex items-center justify-center mb-4">05</div>
            <h3 class="text-lg font-bold text-obsidian">Bulk CSV Imports & Custom Narrations</h3>
            <p class="text-sm text-slate-600 mt-2">
              Import your entire Client Master and Service/Challan Master via CSV in seconds. Need a one-off line item? Pick "Others" and type any custom narration and cost.
            </p>
          </div>

          <div class="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:border-mint transition">
            <div class="w-10 h-10 rounded-xl bg-slate-100 text-obsidian font-extrabold flex items-center justify-center mb-4">06</div>
            <h3 class="text-lg font-bold text-obsidian">Searchable, Exportable Grids & KPIs</h3>
            <p class="text-sm text-slate-600 mt-2">
              Every register—Clients, Services, Challans, and Bills—is instantly searchable, sortable, and downloadable to CSV, backed by a 6-month collection dashboard.
            </p>
          </div>
        </div>
      </section>

      <!-- 3-Step Workflow -->
      <section id="workflow" class="bg-obsidian text-white py-16">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div class="text-center mb-12">
            <p class="text-xs font-bold uppercase tracking-widest text-mint">Go Live In 5 Minutes</p>
            <h2 class="text-3xl font-extrabold mt-2">Three Steps From Signup to First Invoice</h2>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div class="bg-slate-800/60 border border-slate-700 p-6 rounded-2xl">
              <span class="text-mint font-mono text-sm font-bold">STEP 1</span>
              <h3 class="text-lg font-bold mt-2">Configure Firm & Banks</h3>
              <p class="text-sm text-slate-300 mt-2">Upload your firm logo, authorised signatory image, GSTIN, and separate bank accounts for Fees and Reimbursements.</p>
            </div>
            <div class="bg-slate-800/60 border border-slate-700 p-6 rounded-2xl">
              <span class="text-mint font-mono text-sm font-bold">STEP 2</span>
              <h3 class="text-lg font-bold mt-2">Import Clients & Masters</h3>
              <p class="text-sm text-slate-300 mt-2">Drop in your existing client list and standard challans/services via CSV—no manual re-typing.</p>
            </div>
            <div class="bg-slate-800/60 border border-slate-700 p-6 rounded-2xl">
              <span class="text-mint font-mono text-sm font-bold">STEP 3</span>
              <h3 class="text-lg font-bold mt-2">Bill, Print & Reconcile</h3>
              <p class="text-sm text-slate-300 mt-2">Raise single or batch bills, print crisp A4 PDFs, and match incoming bank credits with TDS in one screen.</p>
            </div>
          </div>
        </div>
      </section>

      <!-- Pricing Section -->
      <section id="pricing" class="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div class="text-center mb-12">
          <p class="text-xs font-bold uppercase tracking-widest text-mint">Simple, Transparent Plans</p>
          <h2 class="text-3xl sm:text-4xl font-extrabold text-obsidian mt-2">Start Free. Upgrade When Your Practice Scales.</h2>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-8 items-stretch">
          <!-- Free Plan -->
          <div class="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
            <div>
              <span class="px-3 py-1 text-xs font-bold bg-slate-100 text-slate-700 rounded-full">STARTER</span>
              <h3 class="text-2xl font-extrabold text-obsidian mt-4">Free Forever</h3>
              <p class="text-4xl font-extrabold text-obsidian mt-2">₹0 <span class="text-sm font-normal text-slate-500">/ month</span></p>
              <ul class="mt-6 space-y-3 text-sm text-slate-600">
                <li>✓ Up to <strong>10 Clients</strong></li>
                <li>✓ Up to <strong>30 Bills per Quarter</strong></li>
                <li>✓ Tax Invoices & Reimbursement Memos</li>
                <li>✓ Logo, Signature & Dual Bank Accounts</li>
                <li>✓ CSV Import/Export & Bank Reconciliation</li>
              </ul>
            </div>
            <a routerLink="/login" [queryParams]="{ mode: 'register' }"
               class="mt-8 block text-center py-3 rounded-xl bg-obsidian text-white font-bold text-sm hover:bg-slate-800 transition">
              Start Free Account
            </a>
          </div>

          <!-- Paid Pro Plan -->
          <div class="bg-obsidian text-white p-8 rounded-2xl border-2 border-mint shadow-xl relative flex flex-col justify-between">
            <span class="absolute -top-3.5 right-6 px-3 py-1 text-xs font-extrabold bg-amberalert text-obsidian rounded-full uppercase">
              Recommended
            </span>
            <div>
              <span class="px-3 py-1 text-xs font-bold bg-mint/20 text-mint rounded-full">UNLIMITED PRACTICE</span>
              <h3 class="text-2xl font-extrabold mt-4">LedgerMint Pro</h3>
              <p class="text-4xl font-extrabold text-mint mt-2">Unlimited <span class="text-sm font-normal text-slate-300">Access</span></p>
              <ul class="mt-6 space-y-3 text-sm text-slate-200">
                <li>✓ <strong>Unlimited</strong> Clients & Master Items</li>
                <li>✓ <strong>Unlimited</strong> Invoices, Memos & Batch Challans</li>
                <li>✓ Full Bank Statement & 194J TDS Reconciliation</li>
                <li>✓ Instant Admin Activation on Payment</li>
                <li>✓ Priority WhatsApp Onboarding & Support</li>
              </ul>
            </div>
            <a href="https://wa.me/919315364374?text=Hi%2C%20I%20would%20like%20to%20activate%20LedgerMint%20Pro."
               target="_blank" rel="noopener"
               class="mt-8 block text-center py-3 rounded-xl bg-mint text-obsidian font-extrabold text-sm hover:bg-emerald-400 transition">
              Activate Pro via WhatsApp
            </a>
          </div>
        </div>
      </section>

      <!-- Final Call-To-Action Banner -->
      <section class="bg-mint text-obsidian py-14">
        <div class="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-5">
          <h2 class="text-3xl sm:text-4xl font-extrabold">Ready to Modernize Your Firm's Billing?</h2>
          <p class="text-sm sm:text-base font-medium max-w-xl mx-auto">
            Create your free account in 30 seconds or call/WhatsApp us for a quick guided setup for your practice.
          </p>
          <div class="flex flex-wrap justify-center gap-4 pt-2">
            <a routerLink="/login" [queryParams]="{ mode: 'register' }"
               class="px-7 py-3.5 bg-obsidian text-white font-bold rounded-xl hover:bg-slate-800 transition">
              Register Free Now
            </a>
            <a href="tel:+919315364374"
               class="px-7 py-3.5 bg-white text-obsidian font-extrabold rounded-xl hover:bg-slate-100 transition shadow">
              Call / WhatsApp: +91 9315364374
            </a>
          </div>
        </div>
      </section>

      <!-- Footer -->
      <footer class="bg-obsidian text-slate-400 py-8 text-center text-xs">
        <div class="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <p class="font-semibold text-white">LedgerMint · Billing & Reconciliation for CAs, CSs & Professionals</p>
          <p>Support & Demo: <a href="tel:+919315364374" class="text-mint font-semibold hover:underline">+91 9315364374</a></p>
        </div>
      </footer>
    </div>
  `
})
export class LandingComponent {
  auth = inject(AuthService);
}
