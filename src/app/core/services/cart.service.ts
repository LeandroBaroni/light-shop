import { computed, Service, signal } from '@angular/core';
import { CartItem } from '@interfaces/cart.interface';
import { Product } from '@interfaces/product.interface';

@Service()
export class CartService {
  private itemsSignal = signal<CartItem[]>([]);

  items = this.itemsSignal.asReadonly();
  totalItems = computed(() => this.itemsSignal().reduce((acc, item) => acc + item.quantity, 0));
  subtotal = computed(() =>
    Number(
      this.itemsSignal()
        .reduce((acc, item) => acc + item.product.price * item.quantity, 0)
        .toFixed(2)
    )
  );
  isEmpty = computed(() => this.itemsSignal().length === 0);

  getQuantity(productId: string): number {
    return this.itemsSignal().find(item => item.product.id === productId)?.quantity ?? 0;
  }

  addItem(product: Product, quantity = 1): void {
    const safeQuantity = Math.max(1, Math.floor(quantity));
    this.itemsSignal.update(items => {
      const existing = items.find(item => item.product.id === product.id);
      if (existing) {
        return items.map(item =>
          item.product.id === product.id ? { ...item, quantity: item.quantity + safeQuantity } : item
        );
      }
      return [...items, { product, quantity: safeQuantity }];
    });
  }

  updateQuantity(productId: string, quantity: number): void {
    const normalized = Math.floor(quantity);
    if (normalized <= 0) {
      this.removeItem(productId);
      return;
    }
    this.itemsSignal.update(items =>
      items.map(item => (item.product.id === productId ? { ...item, quantity: normalized } : item))
    );
  }

  increment(productId: string): void {
    const current = this.getQuantity(productId);
    if (current > 0) {
      this.updateQuantity(productId, current + 1);
    }
  }

  decrement(productId: string): void {
    const current = this.getQuantity(productId);
    if (current > 0) {
      this.updateQuantity(productId, current - 1);
    }
  }

  removeItem(productId: string): void {
    this.itemsSignal.update(items => items.filter(item => item.product.id !== productId));
  }

  clear(): void {
    this.itemsSignal.set([]);
  }
}
