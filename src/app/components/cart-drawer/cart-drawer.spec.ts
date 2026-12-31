import { registerLocaleData } from '@angular/common';
import localePt from '@angular/common/locales/pt';
import { LOCALE_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { CartFacade } from '@facades/cart.facade';
import Aura from '@primeuix/themes/aura';
import { CartService } from '@services/cart.service';
import { LIGHTSHOP_CATALOG } from '@utils/catalog';
import { providePrimeNG } from 'primeng/config';
import { CartDrawer } from './cart-drawer';

registerLocaleData(localePt);

describe('CartDrawer', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CartDrawer],
      providers: [
        provideRouter([]),
        providePrimeNG({ theme: { preset: Aura } }),
        { provide: LOCALE_ID, useValue: 'pt-BR' }
      ]
    }).compileComponents();
    TestBed.inject(CartService).clear();
  });

  it('emits closeEvent idempotently via handleClose()', () => {
    const fixture = TestBed.createComponent(CartDrawer);
    const component = fixture.componentInstance;
    const events: Array<{ confirmed: boolean }> = [];
    component.closeEvent.subscribe(ev => events.push(ev));

    component.visible.set(true);
    component.onDrawerShow();
    component.handleClose(false);
    component.handleClose(false);

    expect(component.visible()).toBe(false);
    expect(events).toEqual([{ confirmed: false }]);
  });

  it('blocks goToCheckout when cart is empty and navigates to catalog from empty state button', async () => {
    const router = TestBed.inject(Router);
    const navSpy = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);

    const fixture = TestBed.createComponent(CartDrawer);
    const component = fixture.componentInstance;
    const events: Array<{ confirmed: boolean }> = [];
    component.closeEvent.subscribe(ev => events.push(ev));

    component.visible.set(true);
    component.onDrawerShow();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(document.body.textContent).toContain('Seu carrinho está vazio');
    component.goToCheckout();
    expect(events).toEqual([]);
    expect(navSpy).not.toHaveBeenCalled();

    const exploreBtn = Array.from(document.body.querySelectorAll('button')).find(btn =>
      btn.textContent?.includes('Explorar catálogo')
    ) as HTMLButtonElement;
    exploreBtn.click();

    expect(events).toEqual([{ confirmed: false }]);
    expect(navSpy).toHaveBeenCalledWith('/');
  });

  it('renders populated items, adjusts quantity, removes item, and navigates to checkout', async () => {
    const cartFacade = TestBed.inject(CartFacade);
    const cartService = TestBed.inject(CartService);
    const router = TestBed.inject(Router);
    const navSpy = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);

    const product = LIGHTSHOP_CATALOG[0];
    cartService.addItem(product);

    const fixture = TestBed.createComponent(CartDrawer);
    const component = fixture.componentInstance;
    const events: Array<{ confirmed: boolean }> = [];
    component.closeEvent.subscribe(ev => events.push(ev));

    component.visible.set(true);
    component.onDrawerShow();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(document.body.textContent).toContain(product.name);

    const incBtn = document.body.querySelector(
      `button[aria-label="Aumentar quantidade de ${product.name}"]`
    ) as HTMLButtonElement;
    incBtn.click();
    fixture.detectChanges();
    expect(cartService.getQuantity(product.id)).toBe(2);

    const decBtn = document.body.querySelector(
      `button[aria-label="Diminuir quantidade de ${product.name}"]`
    ) as HTMLButtonElement;
    decBtn.click();
    fixture.detectChanges();
    expect(cartService.getQuantity(product.id)).toBe(1);

    const checkoutBtn = Array.from(document.body.querySelectorAll('button')).find(btn =>
      btn.textContent?.includes('Ir para o checkout')
    ) as HTMLButtonElement;
    checkoutBtn.click();

    expect(events).toEqual([{ confirmed: true }]);
    expect(navSpy).toHaveBeenCalledWith('/checkout');

    const removeBtn = document.body.querySelector(
      `button[aria-label="Remover ${product.name} do carrinho"]`
    ) as HTMLButtonElement;
    removeBtn.click();
    fixture.detectChanges();
    expect(cartFacade.isEmpty()).toBe(true);
  });
});
