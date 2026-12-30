import { registerLocaleData } from '@angular/common';
import localePt from '@angular/common/locales/pt';
import { LOCALE_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { CartService } from '@services/cart.service';
import { LIGHTSHOP_CATALOG } from '@utils/catalog';
import { StorefrontPage } from './storefront.page';

registerLocaleData(localePt);

describe('StorefrontPage', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StorefrontPage],
      providers: [provideRouter([]), { provide: LOCALE_ID, useValue: 'pt-BR' }]
    }).compileComponents();
  });

  it('renders full catalog with BRL prices and accessible images', async () => {
    const fixture = TestBed.createComponent(StorefrontPage);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelectorAll('article').length).toBe(LIGHTSHOP_CATALOG.length);
    expect(el.textContent).toContain('R$');
    const images = Array.from(el.querySelectorAll('img'));
    expect(images.every(img => Boolean(img.getAttribute('alt')?.trim()))).toBe(true);
  });

  it('filters catalog by category', async () => {
    const fixture = TestBed.createComponent(StorefrontPage);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;

    const audioVideoBtn = Array.from(el.querySelectorAll('button')).find(
      btn => btn.textContent?.trim() === 'Áudio & Vídeo'
    );
    audioVideoBtn?.click();
    fixture.detectChanges();

    expect(audioVideoBtn?.getAttribute('aria-pressed')).toBe('true');
    const expected = LIGHTSHOP_CATALOG.filter(p => p.category === 'Áudio & Vídeo').length;
    expect(el.querySelectorAll('article').length).toBe(expected);
  });

  it('adds product to cart and announces via polite live region', async () => {
    const cart = TestBed.inject(CartService);
    const fixture = TestBed.createComponent(StorefrontPage);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;

    const addBtn = Array.from(el.querySelectorAll('button')).find(btn =>
      btn.textContent?.includes('Adicionar ao carrinho')
    );
    addBtn?.click();
    fixture.detectChanges();

    expect(cart.totalItems()).toBe(1);
    const liveRegion = el.querySelector('[aria-live="polite"]');
    expect(liveRegion?.textContent).toContain('adicionado ao carrinho');
  });
});
