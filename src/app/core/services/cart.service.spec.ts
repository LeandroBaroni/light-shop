import { TestBed } from '@angular/core/testing';
import { LIGHTSHOP_CATALOG } from '@utils/catalog';
import { CartService } from './cart.service';

describe('CartService', () => {
  let service: CartService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(CartService);
  });

  it('starts empty with zero totals', () => {
    expect(service.isEmpty()).toBe(true);
    expect(service.totalItems()).toBe(0);
    expect(service.subtotal()).toBe(0);
  });

  it('adds items and increments existing product quantity across multiple items', () => {
    const first = LIGHTSHOP_CATALOG[0];
    const second = LIGHTSHOP_CATALOG[1];
    service.addItem(first);
    service.addItem(second);
    service.addItem(first, 2);

    expect(service.items().length).toBe(2);
    expect(service.getQuantity(first.id)).toBe(3);
    expect(service.getQuantity(second.id)).toBe(1);
    expect(service.totalItems()).toBe(4);
    expect(service.subtotal()).toBe(Number((first.price * 3 + second.price).toFixed(2)));
  });

  it('adjusts quantity, ignores missing ids, and removes item when updated/decremented to zero', () => {
    const first = LIGHTSHOP_CATALOG[0];
    const second = LIGHTSHOP_CATALOG[1];

    service.increment('non-existent');
    service.decrement('non-existent');
    expect(service.isEmpty()).toBe(true);

    service.addItem(first);
    service.addItem(second, 2);
    service.increment(first.id);
    expect(service.getQuantity(first.id)).toBe(2);
    expect(service.getQuantity(second.id)).toBe(2);

    service.updateQuantity(first.id, 0);
    expect(service.getQuantity(first.id)).toBe(0);
    expect(service.items().length).toBe(1);

    service.decrement(second.id);
    service.decrement(second.id);
    expect(service.isEmpty()).toBe(true);
  });

  it('removes item explicitly and clears cart', () => {
    service.addItem(LIGHTSHOP_CATALOG[0]);
    service.addItem(LIGHTSHOP_CATALOG[2]);
    service.removeItem(LIGHTSHOP_CATALOG[0].id);

    expect(service.items().length).toBe(1);
    service.clear();
    expect(service.isEmpty()).toBe(true);
    expect(service.subtotal()).toBe(0);
  });
});
