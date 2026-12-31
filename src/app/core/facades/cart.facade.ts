import { inject, Service } from '@angular/core';
import { Router } from '@angular/router';
import { Product } from '@interfaces/product.interface';
import { CartService } from '@services/cart.service';

@Service()
export class CartFacade {
  private readonly cartService = inject(CartService);
  private readonly router = inject(Router);

  readonly items = this.cartService.items;
  readonly totalItems = this.cartService.totalItems;
  readonly subtotal = this.cartService.subtotal;
  readonly isEmpty = this.cartService.isEmpty;

  getQuantity(productId: string): number {
    return this.cartService.getQuantity(productId);
  }

  addItem(product: Product, quantity = 1): void {
    this.cartService.addItem(product, quantity);
  }

  updateQuantity(productId: string, quantity: number): void {
    this.cartService.updateQuantity(productId, quantity);
  }

  increment(productId: string): void {
    this.cartService.increment(productId);
  }

  decrement(productId: string): void {
    this.cartService.decrement(productId);
  }

  removeItem(productId: string): void {
    this.cartService.removeItem(productId);
  }

  clear(): void {
    this.cartService.clear();
  }

  navigateToCatalog(): Promise<boolean> {
    return this.router.navigateByUrl('/');
  }

  navigateToCheckout(): Promise<boolean> {
    if (this.cartService.isEmpty()) {
      return Promise.resolve(false);
    }
    return this.router.navigateByUrl('/checkout');
  }
}
