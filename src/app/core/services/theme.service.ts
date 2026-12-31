import { DOCUMENT } from '@angular/common';
import { computed, inject, Service, signal } from '@angular/core';

type ThemeMode = 'light' | 'dark';

@Service()
export class ThemeService {
  private readonly document = inject(DOCUMENT);
  private readonly themeSignal = signal<ThemeMode>('light');

  readonly isDark = computed(() => this.themeSignal() === 'dark');

  constructor() {
    this.applyTheme(this.themeSignal());
  }

  toggleTheme(): void {
    const next: ThemeMode = this.themeSignal() === 'dark' ? 'light' : 'dark';
    this.themeSignal.set(next);
    this.applyTheme(next);
  }

  private applyTheme(mode: ThemeMode): void {
    const root = this.document.documentElement;
    if (!root) {
      return;
    }
    root.classList.toggle('dark', mode === 'dark');
    root.classList.toggle('light', mode === 'light');
    root.setAttribute('data-theme', mode);
  }
}
