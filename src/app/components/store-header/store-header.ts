import { Component, inject, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { ShellFacade } from '@facades/shell.facade';
import { Bolt } from '@primeicons/angular/bolt';
import { Cog } from '@primeicons/angular/cog';
import { ExclamationTriangle } from '@primeicons/angular/exclamation-triangle';
import { Moon } from '@primeicons/angular/moon';
import { ShoppingCart } from '@primeicons/angular/shopping-cart';
import { Sun } from '@primeicons/angular/sun';
import { ButtonDirective, ButtonIcon } from 'primeng/button';

@Component({
  selector: 'app-store-header',
  templateUrl: './store-header.component.html',
  imports: [
    RouterLink,
    RouterLinkActive,
    ButtonDirective,
    ButtonIcon,
    Bolt,
    Cog,
    ExclamationTriangle,
    Moon,
    ShoppingCart,
    Sun
  ]
})
export class StoreHeaderComponent {
  protected shellFacade = inject(ShellFacade);

  openCart = output<void>();
  openGatewayConfig = output<void>();
}
