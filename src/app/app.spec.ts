import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { CartDrawer } from '@components/cart-drawer/cart-drawer';
import { GatewayConfigDialog } from '@components/gateway-config-dialog/gateway-config-dialog';
import { StoreHeaderComponent } from '@components/store-header/store-header';
import { ShellFacade } from '@facades/shell.facade';
import Aura from '@primeuix/themes/aura';
import { MessageService } from 'primeng/api';
import { providePrimeNG } from 'primeng/config';
import { App } from './app';
import { appConfig } from './app.config';
import { CheckoutPage } from './pages/checkout/checkout.page';
import { StorefrontPage } from './pages/storefront/storefront.page';
import { routes } from './routes/app.routes';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        MessageService,
        providePrimeNG({ theme: { preset: Aura } })
      ]
    }).compileComponents();
  });

  it('creates the LightShop shell with semantic landmarks', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;

    expect(fixture.componentInstance).toBeTruthy();
    expect(compiled.querySelector('header')).toBeTruthy();
    expect(compiled.querySelector('main#main-content')).toBeTruthy();
    expect(compiled.querySelector('footer')).toBeTruthy();
    expect(compiled.textContent).toContain('LightShop');
    expect(compiled.textContent).toContain('Modo Mock Local');
  });

  it('provides accessible skip link and header action buttons', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;

    const skipLink = compiled.querySelector('a.ls-skip-link');
    expect(skipLink?.getAttribute('href')).toBe('#main-content');

    const cartBtn = Array.from(compiled.querySelectorAll('button')).find(btn =>
      btn.getAttribute('aria-label')?.includes('Abrir carrinho')
    );
    expect(cartBtn).toBeTruthy();
  });

  it('opens and closes cart drawer and gateway dialog through ShellFacade', async () => {
    const shellFacade = TestBed.inject(ShellFacade);
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();

    const header = fixture.debugElement.query(By.directive(StoreHeaderComponent))
      .componentInstance as StoreHeaderComponent;
    const cartDrawer = fixture.debugElement.query(By.directive(CartDrawer)).componentInstance as CartDrawer;
    const gatewayDialog = fixture.debugElement.query(By.directive(GatewayConfigDialog))
      .componentInstance as GatewayConfigDialog;

    header.openCart.emit();
    fixture.detectChanges();
    expect(shellFacade.cartDrawerOpen()).toBe(true);

    cartDrawer.visible.set(false);
    fixture.detectChanges();
    expect(shellFacade.cartDrawerOpen()).toBe(false);

    header.openCart.emit();
    fixture.detectChanges();
    expect(shellFacade.cartDrawerOpen()).toBe(true);
    cartDrawer.closeEvent.emit({ confirmed: false });
    expect(shellFacade.cartDrawerOpen()).toBe(false);

    header.openGatewayConfig.emit();
    fixture.detectChanges();
    expect(shellFacade.gatewayDialogOpen()).toBe(true);

    gatewayDialog.visible.set(false);
    fixture.detectChanges();
    expect(shellFacade.gatewayDialogOpen()).toBe(false);

    header.openGatewayConfig.emit();
    fixture.detectChanges();
    expect(shellFacade.gatewayDialogOpen()).toBe(true);
    gatewayDialog.closeEvent.emit({ confirmed: false });
    expect(shellFacade.gatewayDialogOpen()).toBe(false);
  });

  it('exposes valid application configuration and lazy-loaded route definitions', async () => {
    expect(appConfig.providers.length).toBeGreaterThan(0);

    const storefrontRoute = routes.find(route => route.path === '');
    const checkoutRoute = routes.find(route => route.path === 'checkout');
    const wildcardRoute = routes.find(route => route.path === '**');

    expect(storefrontRoute?.loadComponent).toBeDefined();
    expect(checkoutRoute?.loadComponent).toBeDefined();
    expect(wildcardRoute?.redirectTo).toBe('');

    const storefrontComp = await (storefrontRoute!.loadComponent as () => Promise<unknown>)();
    const checkoutComp = await (checkoutRoute!.loadComponent as () => Promise<unknown>)();

    expect(storefrontComp).toBe(StorefrontPage);
    expect(checkoutComp).toBe(CheckoutPage);
  });
});
