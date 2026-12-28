import { Injectable } from '@angular/core';
import { BUILD_INFO } from '../../environments/build-info';

@Injectable({ providedIn: 'root' })
export class CacheBusterService {
  readonly currentBuildId = BUILD_INFO.buildId;
  readonly currentVersion = BUILD_INFO.version;
  private initialized = false;

  init() {
    if (this.initialized) return;
    this.initialized = true;

    this.checkForUpdate();

    // Re-check whenever user switches back to the browser tab
    window.addEventListener('focus', () => this.checkForUpdate());

    // Periodic background check every 5 minutes
    setInterval(() => this.checkForUpdate(), 5 * 60 * 1000);
  }

  async checkForUpdate(): Promise<void> {
    try {
      const res = await fetch(`/version.json?cb=${Date.now()}`, {
        cache: 'no-store',
        headers: { 'Cache-Control': 'no-cache, no-store, must-revalidate' }
      });
      if (!res.ok) return;
      const remote = await res.json();
      if (!remote?.buildId || remote.buildId === this.currentBuildId) return;

      // Prevent infinite reload loops if CDN is mid-propagation
      const guardKey = `lm_reloaded_${remote.buildId}`;
      if (sessionStorage.getItem(guardKey)) return;
      sessionStorage.setItem(guardKey, '1');

      // Clear any Cache Storage entries before reloading
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map(k => caches.delete(k)));
      }

      window.location.reload();
    } catch {
      // Ignore transient offline errors
    }
  }
}
