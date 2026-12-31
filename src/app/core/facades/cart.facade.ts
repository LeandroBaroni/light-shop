import { inject, Service } from '@angular/core';
import { Router } from '@angular/router';
import { CartService } from '@services/cart.service';

@Service()
export class CartFacade {
  private readonly cartService = inject(CartService);
  private readonly router = inject(Router);

  readonly items = this.cartService.items;
  readonly totalItems = this.cartService.totalItems;
  readonly subtotal = this.cartService.subtotal;
  readonly isEmpty = this.cartService.isEmpty;

  increment(productId: string): void {
    this.cartService.increment(productId);
  }

  decrement(productId: string): void {
    this.cartService.decrement(productId);
  }

  removeItem(productId: string): void {
    this.cartService.removeItem(productId);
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
