import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from './core/auth.service';
import { CacheBusterService } from './core/cache-buster.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div *ngIf="showShell(); else fullPage" class="min-h-screen flex bg-canvas">
      <aside class="no-print w-60 bg-obsidian text-slate-200 flex flex-col justify-between p-4">
        <div>
          <a routerLink="/" class="flex items-center gap-2 text-xl font-extrabold text-white px-2 py-3 mb-4">
            <span class="w-3 h-3 rounded-full bg-mint"></span> LedgerMint
          </a>
          <nav class="space-y-1 text-sm">
            <a routerLink="/dashboard" routerLinkActive="bg-slate-800 text-mint" class="block px-3 py-2 rounded-lg hover:bg-slate-800">Dashboard</a>
            <a routerLink="/profile" routerLinkActive="bg-slate-800 text-mint" class="block px-3 py-2 rounded-lg hover:bg-slate-800">Firm Profile and Banks</a>
            <a routerLink="/clients" routerLinkActive="bg-slate-800 text-mint" class="block px-3 py-2 rounded-lg hover:bg-slate-800">Client Master</a>
            <a routerLink="/masters" routerLinkActive="bg-slate-800 text-mint" class="block px-3 py-2 rounded-lg hover:bg-slate-800">Challan and Services</a>
            <a routerLink="/bills" routerLinkActive="bg-slate-800 text-mint" class="block px-3 py-2 rounded-lg hover:bg-slate-800">Invoices and Memos</a>
            <a routerLink="/bills/new" routerLinkActive="bg-slate-800 text-mint" class="block px-3 py-2 rounded-lg hover:bg-slate-800">Raise Bill / Batch</a>
            <a routerLink="/reconciliation" routerLinkActive="bg-slate-800 text-mint" class="block px-3 py-2 rounded-lg hover:bg-slate-800">Bank Reconciliation</a>
            <a *ngIf="auth.isAdmin()" routerLink="/admin" routerLinkActive="bg-slate-800 text-mint" class="block px-3 py-2 rounded-lg hover:bg-slate-800 text-amberalert">Admin Control</a>
          </nav>
        </div>
        <div class="space-y-2">
          <button (click)="auth.logout()" class="w-full py-2 text-xs font-semibold bg-slate-800 rounded-lg hover:bg-slate-700">
            Sign Out ({{ auth.user?.email }})
          </button>
          <div class="text-[10px] text-slate-500 text-center font-mono">
            v{{ cacheBuster.currentVersion }} · build {{ cacheBuster.currentBuildId }}
          </div>
        </div>
      </aside>
      <main class="flex-1 p-6 overflow-y-auto">
        <router-outlet></router-outlet>
      </main>
    </div>
    <ng-template #fullPage><router-outlet></router-outlet></ng-template>
  `
})
export class AppComponent implements OnInit {
  auth = inject(AuthService);
  cacheBuster = inject(CacheBusterService);
  private router = inject(Router);

  ngOnInit() {
    this.cacheBuster.init();
  }

  showShell(): boolean {
    const url = this.router.url.split('?')[0];
    return this.auth.isLoggedIn() && url !== '/' && !url.startsWith('/login');
  }
}
