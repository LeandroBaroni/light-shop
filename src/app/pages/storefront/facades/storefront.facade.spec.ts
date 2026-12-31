import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { CartService } from '@services/cart.service';
import { LIGHTSHOP_CATALOG, PRODUCT_CATEGORIES } from '@utils/catalog';
import { StorefrontFacade } from './storefront.facade';

describe('StorefrontFacade', () => {
  const isEmpty = signal(true);
  const totalItems = signal(0);
  const subtotal = signal(0);
  const quantities = new Map<string, number>();

  const cartServiceMock = {
    isEmpty: isEmpty.asReadonly(),
    totalItems: totalItems.asReadonly(),
    subtotal: subtotal.asReadonly(),
    getQuantity: vi.fn((id: string) => quantities.get(id) ?? 0),
    addItem: vi.fn((product: { id: string; price: number }) => {
      const next = (quantities.get(product.id) ?? 0) + 1;
      quantities.set(product.id, next);
      totalItems.update(v => v + 1);
      isEmpty.set(false);
    }),
    decrement: vi.fn((productId: string) => {
      const next = Math.max(0, (quantities.get(productId) ?? 0) - 1);
      if (next === 0) {
        quantities.delete(productId);
      } else {
        quantities.set(productId, next);
      }
      totalItems.update(v => Math.max(0, v - 1));
      isEmpty.set(quantities.size === 0);
    })
  };

  let facade: StorefrontFacade;

  beforeEach(() => {
    quantities.clear();
    isEmpty.set(true);
    totalItems.set(0);
    subtotal.set(0);
    vi.clearAllMocks();

    TestBed.configureTestingModule({
      providers: [StorefrontFacade, { provide: CartService, useValue: cartServiceMock }]
    });

    facade = TestBed.inject(StorefrontFacade);
  });

  it('exposes categories and filters products by selected category', () => {
    expect(facade.categories).toBe(PRODUCT_CATEGORIES);
    expect(facade.selectedCategory()).toBe('Todos');
    expect(facade.filteredProducts().length).toBe(LIGHTSHOP_CATALOG.length);

    facade.selectCategory('Áudio & Vídeo');
    expect(facade.selectedCategory()).toBe('Áudio & Vídeo');
    expect(facade.filteredProducts().every(p => p.category === 'Áudio & Vídeo')).toBe(true);
  });

  it('adds and decrements products while emitting accessible live announcements', () => {
    const product = LIGHTSHOP_CATALOG[0];

    expect(facade.getProductQuantity(product.id)).toBe(0);

    facade.addProduct(product);
    expect(facade.getProductQuantity(product.id)).toBe(1);
    expect(facade.liveAnnouncement()).toBe(`${product.name} adicionado ao carrinho. Quantidade: 1.`);

    facade.addProduct(product);
    expect(facade.getProductQuantity(product.id)).toBe(2);
    expect(facade.liveAnnouncement()).toBe(`${product.name} adicionado ao carrinho. Quantidade: 2.`);

    facade.decrementProduct(product);
    expect(facade.getProductQuantity(product.id)).toBe(1);
    expect(facade.liveAnnouncement()).toBe(`Quantidade de ${product.name} atualizada para 1.`);

    facade.decrementProduct(product);
    expect(facade.getProductQuantity(product.id)).toBe(0);
    expect(facade.liveAnnouncement()).toBe(`${product.name} removido do carrinho.`);
  });
});
