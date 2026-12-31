import { CurrencyPipe, NgOptimizedImage } from '@angular/common';
import { Component, inject, model, output } from '@angular/core';
import { CartFacade } from '@facades/cart.facade';
import { DrawerOutput } from '@interfaces/drawer-output.interface';
import { ArrowRight } from '@primeicons/angular/arrow-right';
import { Minus } from '@primeicons/angular/minus';
import { Plus } from '@primeicons/angular/plus';
import { ShoppingCart } from '@primeicons/angular/shopping-cart';
import { Trash } from '@primeicons/angular/trash';
import { ButtonDirective, ButtonIcon } from 'primeng/button';
import { Drawer } from 'primeng/drawer';

@Component({
  selector: 'app-cart-drawer',
  imports: [CurrencyPipe, NgOptimizedImage, Drawer, ButtonDirective, ButtonIcon, ArrowRight, Minus, Plus, ShoppingCart, Trash],
  templateUrl: './cart-drawer.component.html'
})
export class CartDrawer {
  protected readonly cartFacade = inject(CartFacade);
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
    void this.cartFacade.navigateToCatalog();
  }

  goToCheckout(): void {
    if (this.cartFacade.isEmpty()) {
      return;
    }
    this.handleClose(true);
    void this.cartFacade.navigateToCheckout();
  }
}
