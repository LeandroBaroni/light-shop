import { CurrencyPipe, NgOptimizedImage } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Product, ProductCategory } from '@interfaces/product.interface';
import { ArrowRight } from '@primeicons/angular/arrow-right';
import { Bolt } from '@primeicons/angular/bolt';
import { Minus } from '@primeicons/angular/minus';
import { Plus } from '@primeicons/angular/plus';
import { ShoppingCart } from '@primeicons/angular/shopping-cart';
import { CartService } from '@services/cart.service';
import { LIGHTSHOP_CATALOG, PRODUCT_CATEGORIES } from '@utils/catalog';
import { ButtonDirective } from 'primeng/button';

@Component({
  selector: 'app-storefront-page',
  templateUrl: './storefront.page.html',
  imports: [CurrencyPipe, NgOptimizedImage, RouterLink, ButtonDirective, ArrowRight, Bolt, Minus, Plus, ShoppingCart]
})
export class StorefrontPage {
  protected readonly cartService = inject(CartService);
  protected readonly categories = PRODUCT_CATEGORIES;
  protected readonly selectedCategory = signal<ProductCategory>('Todos');
  protected readonly liveAnnouncement = signal('');

  protected readonly filteredProducts = computed(() => {
    const category = this.selectedCategory();
    if (category === 'Todos') {
      return LIGHTSHOP_CATALOG;
    }
    return LIGHTSHOP_CATALOG.filter(product => product.category === category);
  });

  protected addProduct(product: Product): void {
    this.cartService.addItem(product);
    const qty = this.cartService.getQuantity(product.id);
    this.liveAnnouncement.set(`${product.name} adicionado ao carrinho. Quantidade: ${qty}.`);
  }

  protected decrementProduct(product: Product): void {
    this.cartService.decrement(product.id);
    const qty = this.cartService.getQuantity(product.id);
    this.liveAnnouncement.set(
      qty > 0 ? `Quantidade de ${product.name} atualizada para ${qty}.` : `${product.name} removido do carrinho.`
    );
  }
}
