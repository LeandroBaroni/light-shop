import { DOCUMENT } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { ThemeService } from './theme.service';

describe('ThemeService', () => {
  let service: ThemeService;
  let doc: Document;

  beforeEach(() => {
    const win = window;
    Object.defineProperty(win, 'matchMedia', {
      writable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: query.includes('prefers-color-scheme: dark'),
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn()
      }))
    });

    TestBed.configureTestingModule({});
    doc = TestBed.inject(DOCUMENT);
    doc.documentElement.classList.remove('dark', 'light');
    doc.documentElement.removeAttribute('data-theme');
    service = TestBed.inject(ThemeService);
  });

  it('defaults to light mode even when prefers-color-scheme: dark is active', () => {
    expect(service.theme()).toBe('light');
    expect(service.isDark()).toBe(false);
    expect(doc.documentElement.classList.contains('light')).toBe(true);
    expect(doc.documentElement.classList.contains('dark')).toBe(false);
    expect(doc.documentElement.getAttribute('data-theme')).toBe('light');
  });

  it('toggles between light and dark and updates root element classes', () => {
    service.toggleTheme();
    expect(service.isDark()).toBe(true);
    expect(doc.documentElement.classList.contains('dark')).toBe(true);
    expect(doc.documentElement.getAttribute('data-theme')).toBe('dark');

    service.toggleTheme();
    expect(service.isDark()).toBe(false);
    expect(doc.documentElement.classList.contains('light')).toBe(true);
    expect(doc.documentElement.getAttribute('data-theme')).toBe('light');
  });

  it('handles missing documentElement safely', () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [{ provide: DOCUMENT, useValue: { documentElement: null } as unknown as Document }]
    });
    const safeService = TestBed.inject(ThemeService);
    safeService.setTheme('dark');
    expect(safeService.isDark()).toBe(true);
  });
});
