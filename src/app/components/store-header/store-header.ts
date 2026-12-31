import { Component, inject, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { ShellFacade } from '@facades/shell.facade';
import { Bolt } from '@primeicons/angular/bolt';
import { Cog } from '@primeicons/angular/cog';
import { Moon } from '@primeicons/angular/moon';
import { ShoppingCart } from '@primeicons/angular/shopping-cart';
import { Sun } from '@primeicons/angular/sun';
import { ButtonDirective, ButtonIcon } from 'primeng/button';

@Component({
  selector: 'app-store-header',
  templateUrl: './store-header.component.html',
  imports: [RouterLink, RouterLinkActive, ButtonDirective, ButtonIcon, Bolt, Cog, Moon, ShoppingCart, Sun]
})
export class StoreHeaderComponent {
  protected readonly shellFacade = inject(ShellFacade);

  readonly openCart = output<void>();
  readonly openGatewayConfig = output<void>();
}
