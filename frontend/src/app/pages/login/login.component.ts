import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, ActivatedRoute, RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { environment } from '../../../environments/environment';

declare const google: any;

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="min-h-screen bg-obsidian flex items-center justify-center p-4">
      <div class="bg-white rounded-2xl shadow-2xl w-full max-w-md p-8">
        <div class="text-center mb-6">
          <a routerLink="/" class="inline-flex items-center gap-2 text-2xl font-extrabold text-obsidian hover:opacity-80">
            <span class="w-3 h-3 rounded-full bg-mint"></span> LedgerMint
          </a>
          <p class="text-xs text-slate-500 mt-1">Billing, Reimbursements & Reconciliation for CAs & CSs</p>
        </div>

        <div *ngIf="error" class="mb-4 p-3 rounded-lg bg-rose-50 text-rose-700 text-xs">{{ error }}</div>

        <form (ngSubmit)="submit()" class="space-y-4">
          <div *ngIf="isRegister">
            <label class="block text-xs font-semibold text-slate-600 mb-1">Firm Name</label>
            <input [(ngModel)]="firmName" name="firmName" required class="w-full px-3 py-2 border rounded-lg text-sm" placeholder="e.g. Jain Aarti & Associates" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 mb-1">Email</label>
            <input [(ngModel)]="email" name="email" type="email" required class="w-full px-3 py-2 border rounded-lg text-sm" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 mb-1">Password</label>
            <input [(ngModel)]="password" name="password" type="password" required minlength="6" class="w-full px-3 py-2 border rounded-lg text-sm" />
          </div>
          <button type="submit" class="w-full py-2.5 bg-mint text-white font-semibold rounded-lg hover:bg-emerald-600 transition">
            {{ isRegister ? 'Create Free Account' : 'Sign In' }}
          </button>
        </form>

        <div class="my-5 flex items-center gap-3 text-xs text-slate-400">
          <div class="flex-1 h-px bg-slate-200"></div> OR <div class="flex-1 h-px bg-slate-200"></div>
        </div>

        <div id="googleBtn" class="flex justify-center"></div>

        <p class="text-center text-xs text-slate-600 mt-6">
          {{ isRegister ? 'Already registered?' : 'New to LedgerMint?' }}
          <button (click)="isRegister = !isRegister; error = ''" class="text-mint font-semibold hover:underline ml-1">
            {{ isRegister ? 'Sign In' : 'Register Free' }}
          </button>
        </p>
      </div>
    </div>
  `
})
export class LoginComponent implements OnInit {
  private api = inject(ApiService);
  private auth = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  isRegister = false;
  firmName = '';
  email = '';
  password = '';
  error = '';

  ngOnInit() {
    this.isRegister = this.route.snapshot.queryParamMap.get('mode') === 'register';
    setTimeout(() => {
      if (typeof google !== 'undefined' && google.accounts) {
        google.accounts.id.initialize({
          client_id: environment.googleClientId,
          callback: (resp: any) => this.handleGoogle(resp.credential)
        });
        google.accounts.id.renderButton(document.getElementById('googleBtn'), { theme: 'outline', size: 'large', width: 320 });
      }
    }, 400);
  }

  submit() {
    this.error = '';
    const obs = this.isRegister
      ? this.api.register({ email: this.email, password: this.password, firm_name: this.firmName })
      : this.api.login({ email: this.email, password: this.password });

    obs.subscribe({
      next: (res) => {
        if (res.pending) {
          this.error = res.message || 'Registration received! Awaiting Admin approval.';
          return;
        }
        this.auth.setSession(res.token, res.user);
        this.router.navigate([res.user.role === 'ADMIN' ? '/admin' : '/dashboard']);
      },
      error: (err) => this.error = err.error?.error || 'Authentication failed.'
    });
  }

  handleGoogle(credential: string) {
    this.api.googleLogin(credential).subscribe({
      next: (res) => {
        if (res.pending) {
          this.error = res.message || 'Registration received! Awaiting Admin approval.';
          return;
        }
        this.auth.setSession(res.token, res.user);
        this.router.navigate([res.user.role === 'ADMIN' ? '/admin' : '/dashboard']);
      },
      error: (err) => this.error = err.error?.error || 'Google sign-in failed.'
    });
  }
}
