import { Component, inject, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { Bolt } from '@primeicons/angular/bolt';
import { Cog } from '@primeicons/angular/cog';
import { Moon } from '@primeicons/angular/moon';
import { ShoppingCart } from '@primeicons/angular/shopping-cart';
import { Sun } from '@primeicons/angular/sun';
import { CartService } from '@services/cart.service';
import { GatewaySessionService } from '@services/gateway-session.service';
import { ThemeService } from '@services/theme.service';
import { ButtonDirective } from 'primeng/button';

@Component({
  selector: 'app-store-header',
  templateUrl: './store-header.component.html',
  imports: [RouterLink, RouterLinkActive, ButtonDirective, Bolt, Cog, Moon, ShoppingCart, Sun]
})
export class StoreHeaderComponent {
  protected readonly cartService = inject(CartService);
  protected readonly themeService = inject(ThemeService);
  protected readonly gatewaySession = inject(GatewaySessionService);

  readonly openCart = output<void>();
  readonly openGatewayConfig = output<void>();
}
