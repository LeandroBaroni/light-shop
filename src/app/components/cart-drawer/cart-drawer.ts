import { CurrencyPipe, NgOptimizedImage } from '@angular/common';
import { Component, inject, model, output } from '@angular/core';
import { Router } from '@angular/router';
import { ArrowRight } from '@primeicons/angular/arrow-right';
import { Minus } from '@primeicons/angular/minus';
import { Plus } from '@primeicons/angular/plus';
import { ShoppingCart } from '@primeicons/angular/shopping-cart';
import { Trash } from '@primeicons/angular/trash';
import { DrawerOutput } from '@interfaces/drawer-output.interface';
import { CartService } from '@services/cart.service';
import { ButtonDirective } from 'primeng/button';
import { Drawer } from 'primeng/drawer';

@Component({
  selector: 'app-cart-drawer',
  imports: [CurrencyPipe, NgOptimizedImage, Drawer, ButtonDirective, ArrowRight, Minus, Plus, ShoppingCart, Trash],
  templateUrl: './cart-drawer.component.html'
})
export class CartDrawer {
  protected readonly cartService = inject(CartService);
  private readonly router = inject(Router);
  private closeEmitted = false;

  readonly visible = model(false);
  readonly closeEvent = output<DrawerOutput<void>>();

  onDrawerShow(): void {
    this.closeEmitted = false;
  }

  handleClose(confirmed = false): void {
    if (this.closeEmitted) {
      this.visible.set(false);
      return;
    }
    this.closeEmitted = true;
    this.visible.set(false);
    this.closeEvent.emit({ confirmed });
  }

  returnToCatalog(): void {
    this.handleClose(false);
    void this.router.navigateByUrl('/');
  }

  goToCheckout(): void {
    if (this.cartService.isEmpty()) {
      return;
    }
    this.handleClose(true);
    void this.router.navigateByUrl('/checkout');
  }
}
