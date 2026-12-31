import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { CartItem } from '@interfaces/cart.interface';
import { CartService } from '@services/cart.service';
import { LIGHTSHOP_CATALOG } from '@utils/catalog';
import { CartFacade } from './cart.facade';

describe('CartFacade', () => {
  const items = signal<CartItem[]>([]);
  const totalItems = signal(0);
  const subtotal = signal(0);
  const isEmpty = signal(true);

  const cartServiceMock = {
    items: items.asReadonly(),
    totalItems: totalItems.asReadonly(),
    subtotal: subtotal.asReadonly(),
    isEmpty: isEmpty.asReadonly(),
    getQuantity: vi.fn().mockReturnValue(2),
    addItem: vi.fn(),
    updateQuantity: vi.fn(),
    increment: vi.fn(),
    decrement: vi.fn(),
    removeItem: vi.fn(),
    clear: vi.fn()
  };

  const routerMock = {
    navigateByUrl: vi.fn().mockResolvedValue(true)
  };

  let facade: CartFacade;

  beforeEach(() => {
    items.set([]);
    totalItems.set(0);
    subtotal.set(0);
    isEmpty.set(true);
    vi.clearAllMocks();

    TestBed.configureTestingModule({
      providers: [
        CartFacade,
        { provide: CartService, useValue: cartServiceMock },
        { provide: Router, useValue: routerMock }
      ]
    });

    facade = TestBed.inject(CartFacade);
  });

  it('exposes readonly cart signals from CartService', () => {
    expect(facade.items()).toEqual([]);
    expect(facade.totalItems()).toBe(0);
    expect(facade.subtotal()).toBe(0);
    expect(facade.isEmpty()).toBe(true);

    const product = LIGHTSHOP_CATALOG[0];
    items.set([{ product, quantity: 2 }]);
    totalItems.set(2);
    subtotal.set(product.price * 2);
    isEmpty.set(false);

    expect(facade.items().length).toBe(1);
    expect(facade.totalItems()).toBe(2);
    expect(facade.subtotal()).toBe(product.price * 2);
    expect(facade.isEmpty()).toBe(false);
  });

  it('delegates all cart mutations and queries to CartService', () => {
    const product = LIGHTSHOP_CATALOG[0];

    expect(facade.getQuantity(product.id)).toBe(2);
    expect(cartServiceMock.getQuantity).toHaveBeenCalledWith(product.id);

    facade.addItem(product);
    expect(cartServiceMock.addItem).toHaveBeenCalledWith(product, 1);

    facade.addItem(product, 3);
    expect(cartServiceMock.addItem).toHaveBeenCalledWith(product, 3);

    facade.updateQuantity(product.id, 4);
    expect(cartServiceMock.updateQuantity).toHaveBeenCalledWith(product.id, 4);

    facade.increment(product.id);
    expect(cartServiceMock.increment).toHaveBeenCalledWith(product.id);

    facade.decrement(product.id);
    expect(cartServiceMock.decrement).toHaveBeenCalledWith(product.id);

    facade.removeItem(product.id);
    expect(cartServiceMock.removeItem).toHaveBeenCalledWith(product.id);

    facade.clear();
    expect(cartServiceMock.clear).toHaveBeenCalledTimes(1);
  });

  it('navigates to catalog and guards checkout navigation when cart is empty', async () => {
    const catalogResult = await facade.navigateToCatalog();
    expect(catalogResult).toBe(true);
    expect(routerMock.navigateByUrl).toHaveBeenCalledWith('/');

    routerMock.navigateByUrl.mockClear();
    isEmpty.set(true);
    const blockedCheckout = await facade.navigateToCheckout();
    expect(blockedCheckout).toBe(false);
    expect(routerMock.navigateByUrl).not.toHaveBeenCalled();

    isEmpty.set(false);
    const allowedCheckout = await facade.navigateToCheckout();
    expect(allowedCheckout).toBe(true);
    expect(routerMock.navigateByUrl).toHaveBeenCalledWith('/checkout');
  });
});
