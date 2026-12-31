import { computed, inject, Injectable, signal } from '@angular/core';
import { Product, ProductCategory } from '@interfaces/product.interface';
import { CartService } from '@services/cart.service';
import { LIGHTSHOP_CATALOG, PRODUCT_CATEGORIES } from '@utils/catalog';

@Injectable()
export class StorefrontFacade {
  private readonly cartService = inject(CartService);

  private readonly selectedCategorySignal = signal<ProductCategory>('Todos');
  private readonly liveAnnouncementSignal = signal('');

  readonly categories = PRODUCT_CATEGORIES;
  readonly selectedCategory = this.selectedCategorySignal.asReadonly();
  readonly liveAnnouncement = this.liveAnnouncementSignal.asReadonly();
  readonly isCartEmpty = this.cartService.isEmpty;
  readonly cartTotalItems = this.cartService.totalItems;
  readonly cartSubtotal = this.cartService.subtotal;

  readonly filteredProducts = computed(() => {
    const category = this.selectedCategorySignal();
    if (category === 'Todos') {
      return LIGHTSHOP_CATALOG;
    }
    return LIGHTSHOP_CATALOG.filter(product => product.category === category);
  });

  selectCategory(category: ProductCategory): void {
    this.selectedCategorySignal.set(category);
  }

  getProductQuantity(productId: string): number {
    return this.cartService.getQuantity(productId);
  }

  addProduct(product: Product): void {
    this.cartService.addItem(product);
    const qty = this.cartService.getQuantity(product.id);
    this.liveAnnouncementSignal.set(`${product.name} adicionado ao carrinho. Quantidade: ${qty}.`);
  }

  decrementProduct(product: Product): void {
    this.cartService.decrement(product.id);
    const qty = this.cartService.getQuantity(product.id);
    this.liveAnnouncementSignal.set(
      qty > 0 ? `Quantidade de ${product.name} atualizada para ${qty}.` : `${product.name} removido do carrinho.`
    );
  }
}
