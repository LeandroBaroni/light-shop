import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { CartDrawer } from '@components/cart-drawer/cart-drawer';
import { GatewayConfigDialog } from '@components/gateway-config-dialog/gateway-config-dialog';
import { StoreHeaderComponent } from '@components/store-header/store-header';
import { ShellFacade } from '@facades/shell.facade';
import { DrawerOutput } from '@interfaces/drawer-output.interface';
import { GatewayConfigResult } from '@interfaces/payment.interface';
import { Toast } from 'primeng/toast';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, StoreHeaderComponent, CartDrawer, GatewayConfigDialog, Toast],
  template: `
    <div class="flex min-h-screen flex-col">
      <a href="#main-content" class="ls-skip-link">Pular para o conteúdo principal</a>

      <app-store-header
        (openCart)="shellFacade.openCartDrawer()"
        (openGatewayConfig)="shellFacade.openGatewayDialog()"
      />

      <main id="main-content" class="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <router-outlet />
      </main>

      <footer class="border-0 border-t border-solid border-(--border-subtle) bg-(--surface-card)">
        <div
          class="mx-auto flex max-w-6xl flex-col items-start justify-between gap-2 px-4 py-6 text-xs ls-text-muted sm:flex-row sm:items-center sm:px-6"
        >
          <p><strong>LightShop</strong> — Loja demonstrativa exclusivamente front-end (Angular 22 + PrimeNG 21).</p>
          <p>Ambiente Staging / Simulado — não utilize dados reais de pagamento.</p>
        </div>
      </footer>

      <app-cart-drawer
        [visible]="shellFacade.cartDrawerOpen()"
        (visibleChange)="shellFacade.setCartDrawerOpen($event)"
        (closeEvent)="onCartDrawerClose($event)"
      />
      <app-gateway-config-dialog
        [visible]="shellFacade.gatewayDialogOpen()"
        (visibleChange)="shellFacade.setGatewayDialogOpen($event)"
        (closeEvent)="onGatewayDialogClose($event)"
      />
      <p-toast position="top-right" />
    </div>
  `
})
export class App {
  protected readonly shellFacade = inject(ShellFacade);

  protected onCartDrawerClose(_event: DrawerOutput<void>): void {
    this.shellFacade.closeCartDrawer();
  }

  protected onGatewayDialogClose(_event: DrawerOutput<GatewayConfigResult>): void {
    this.shellFacade.closeGatewayDialog();
  }
}
