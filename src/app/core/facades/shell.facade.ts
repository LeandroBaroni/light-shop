import { computed, inject, Service, signal } from '@angular/core';
import { CartService } from '@services/cart.service';
import { GatewaySessionService } from '@services/gateway-session.service';
import { ThemeMode, ThemeService } from '@services/theme.service';

@Service()
export class ShellFacade {
  private themeService = inject(ThemeService);
  private cartService = inject(CartService);
  private gatewaySession = inject(GatewaySessionService);

  private cartDrawerOpenSignal = signal(false);
  private gatewayDialogOpenSignal = signal(false);

  theme = this.themeService.theme;
  isDark = this.themeService.isDark;
  cartTotalItems = this.cartService.totalItems;
  isMockMode = this.gatewaySession.isMockMode;
  isStagingMode = this.gatewaySession.isStagingMode;
  hasGatewayToken = this.gatewaySession.hasToken;
  isStagingWithoutToken = computed(() => this.gatewaySession.isStagingMode() && !this.gatewaySession.hasToken());
  cartDrawerOpen = this.cartDrawerOpenSignal.asReadonly();
  gatewayDialogOpen = this.gatewayDialogOpenSignal.asReadonly();

  toggleTheme(): void {
    this.themeService.toggleTheme();
  }

  setTheme(mode: ThemeMode): void {
    this.themeService.setTheme(mode);
  }

  openCartDrawer(): void {
    this.cartDrawerOpenSignal.set(true);
  }

  closeCartDrawer(): void {
    this.cartDrawerOpenSignal.set(false);
  }

  setCartDrawerOpen(open: boolean): void {
    this.cartDrawerOpenSignal.set(open);
  }

  openGatewayDialog(): void {
    this.gatewayDialogOpenSignal.set(true);
  }

  closeGatewayDialog(): void {
    this.gatewayDialogOpenSignal.set(false);
  }

  setGatewayDialogOpen(open: boolean): void {
    this.gatewayDialogOpenSignal.set(open);
  }
}
