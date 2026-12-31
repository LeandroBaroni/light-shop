import { inject, Service, signal } from '@angular/core';
import { CartService } from '@services/cart.service';
import { GatewaySessionService } from '@services/gateway-session.service';
import { ThemeMode, ThemeService } from '@services/theme.service';

@Service()
export class ShellFacade {
  private readonly themeService = inject(ThemeService);
  private readonly cartService = inject(CartService);
  private readonly gatewaySession = inject(GatewaySessionService);

  private readonly cartDrawerOpenSignal = signal(false);
  private readonly gatewayDialogOpenSignal = signal(false);

  readonly theme = this.themeService.theme;
  readonly isDark = this.themeService.isDark;
  readonly cartTotalItems = this.cartService.totalItems;
  readonly isMockMode = this.gatewaySession.isMockMode;
  readonly isStagingMode = this.gatewaySession.isStagingMode;
  readonly cartDrawerOpen = this.cartDrawerOpenSignal.asReadonly();
  readonly gatewayDialogOpen = this.gatewayDialogOpenSignal.asReadonly();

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
