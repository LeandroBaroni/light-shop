import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import Aura from '@primeuix/themes/aura';
import { CartService } from '@services/cart.service';
import { LIGHTSHOP_CATALOG } from '@utils/catalog';
import { providePrimeNG } from 'primeng/config';
import { CartDrawer } from './cart-drawer';

describe('CartDrawer', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CartDrawer],
      providers: [provideRouter([]), providePrimeNG({ theme: { preset: Aura } })]
    }).compileComponents();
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

  it('navigates to checkout and emits confirmed closeEvent when cart has items', () => {
    const cart = TestBed.inject(CartService);
    const router = TestBed.inject(Router);
    const navSpy = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);

    const fixture = TestBed.createComponent(CartDrawer);
    const component = fixture.componentInstance;
    const events: Array<{ confirmed: boolean }> = [];
    component.closeEvent.subscribe(ev => events.push(ev));

    cart.addItem(LIGHTSHOP_CATALOG[0]);
    component.visible.set(true);
    component.onDrawerShow();
    component.goToCheckout();

    expect(events).toEqual([{ confirmed: true }]);
    expect(navSpy).toHaveBeenCalledWith('/checkout');
  });

  it('renders empty state when cart has no items', async () => {
    const fixture = TestBed.createComponent(CartDrawer);
    fixture.componentInstance.visible.set(true);
    fixture.detectChanges();
    await fixture.whenStable();

    expect(document.body.textContent).toContain('Seu carrinho está vazio');
  });
});
