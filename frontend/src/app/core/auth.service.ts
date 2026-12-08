import { Injectable, inject } from '@angular/core';
import { HttpInterceptorFn } from '@angular/common/http';
import { Router, CanActivateFn } from '@angular/router';

export interface AuthUser {
  id: string;
  email: string;
  role: 'USER' | 'ADMIN';
  plan: 'FREE' | 'PAID';
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private router = inject(Router);

  get token(): string | null {
    return localStorage.getItem('lm_token');
  }

  get user(): AuthUser | null {
    const raw = localStorage.getItem('lm_user');
    return raw ? JSON.parse(raw) : null;
  }

  setSession(token: string, user: AuthUser) {
    localStorage.setItem('lm_token', token);
    localStorage.setItem('lm_user', JSON.stringify(user));
  }

  logout() {
    localStorage.removeItem('lm_token');
    localStorage.removeItem('lm_user');
    this.router.navigate(['/login']);
  }

  isLoggedIn(): boolean {
    return !!this.token;
  }

  isAdmin(): boolean {
    return this.user?.role === 'ADMIN';
  }
}

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const token = localStorage.getItem('lm_token');
  if (token) {
    req = req.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
  }
  return next(req);
};

export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (auth.isLoggedIn()) return true;
  router.navigate(['/login']);
  return false;
};

export const adminGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (auth.isAdmin()) return true;
  router.navigate(['/dashboard']);
  return false;
};
