import { CurrencyPipe, NgOptimizedImage } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ArrowRight } from '@primeicons/angular/arrow-right';
import { Bolt } from '@primeicons/angular/bolt';
import { Minus } from '@primeicons/angular/minus';
import { Plus } from '@primeicons/angular/plus';
import { ShoppingCart } from '@primeicons/angular/shopping-cart';
import { ButtonDirective, ButtonIcon } from 'primeng/button';
import { StorefrontFacade } from './facades/storefront.facade';

@Component({
  selector: 'app-storefront-page',
  templateUrl: './storefront.page.html',
  providers: [StorefrontFacade],
  imports: [CurrencyPipe, NgOptimizedImage, RouterLink, ButtonDirective, ButtonIcon, ArrowRight, Bolt, Minus, Plus, ShoppingCart]
})
export class StorefrontPage {
  storefrontFacade = inject(StorefrontFacade);
}
