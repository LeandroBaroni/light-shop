import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { CartService } from '@services/cart.service';
import { GatewaySessionService } from '@services/gateway-session.service';
import { ThemeMode, ThemeService } from '@services/theme.service';
import { ShellFacade } from './shell.facade';

describe('ShellFacade', () => {
  const theme = signal<ThemeMode>('light');
  const isDark = signal(false);
  const totalItems = signal(0);
  const isMockMode = signal(true);
  const isStagingMode = signal(false);
  const hasToken = signal(false);

  const themeServiceMock = {
    theme: theme.asReadonly(),
    isDark: isDark.asReadonly(),
    toggleTheme: vi.fn(),
    setTheme: vi.fn()
  };

  const cartServiceMock = {
    totalItems: totalItems.asReadonly()
  };

  const gatewaySessionMock = {
    isMockMode: isMockMode.asReadonly(),
    isStagingMode: isStagingMode.asReadonly(),
    hasToken: hasToken.asReadonly()
  };

  let facade: ShellFacade;

  beforeEach(() => {
    theme.set('light');
    isDark.set(false);
    totalItems.set(0);
    isMockMode.set(true);
    isStagingMode.set(false);
    hasToken.set(false);
    vi.clearAllMocks();

    TestBed.configureTestingModule({
      providers: [
        ShellFacade,
        { provide: ThemeService, useValue: themeServiceMock },
        { provide: CartService, useValue: cartServiceMock },
        { provide: GatewaySessionService, useValue: gatewaySessionMock }
      ]
    });

    facade = TestBed.inject(ShellFacade);
  });

  it('exposes readonly signals delegated from underlying services', () => {
    expect(facade.theme()).toBe('light');
    expect(facade.isDark()).toBe(false);
    expect(facade.cartTotalItems()).toBe(0);
    expect(facade.isMockMode()).toBe(true);
    expect(facade.isStagingMode()).toBe(false);
    expect(facade.hasGatewayToken()).toBe(false);
    expect(facade.isStagingWithoutToken()).toBe(false);

    theme.set('dark');
    isDark.set(true);
    totalItems.set(3);
    isMockMode.set(false);
    isStagingMode.set(true);

    expect(facade.theme()).toBe('dark');
    expect(facade.isDark()).toBe(true);
    expect(facade.cartTotalItems()).toBe(3);
    expect(facade.isMockMode()).toBe(false);
    expect(facade.isStagingMode()).toBe(true);
    expect(facade.hasGatewayToken()).toBe(false);
    expect(facade.isStagingWithoutToken()).toBe(true);

    hasToken.set(true);
    expect(facade.hasGatewayToken()).toBe(true);
    expect(facade.isStagingWithoutToken()).toBe(false);
  });

  it('delegates theme actions to ThemeService', () => {
    facade.toggleTheme();
    facade.setTheme('dark');

    expect(themeServiceMock.toggleTheme).toHaveBeenCalledTimes(1);
    expect(themeServiceMock.setTheme).toHaveBeenCalledWith('dark');
  });

  it('manages cart drawer visibility state', () => {
    expect(facade.cartDrawerOpen()).toBe(false);

    facade.openCartDrawer();
    expect(facade.cartDrawerOpen()).toBe(true);

    facade.closeCartDrawer();
    expect(facade.cartDrawerOpen()).toBe(false);

    facade.setCartDrawerOpen(true);
    expect(facade.cartDrawerOpen()).toBe(true);
  });

  it('manages gateway config dialog visibility state', () => {
    expect(facade.gatewayDialogOpen()).toBe(false);

    facade.openGatewayDialog();
    expect(facade.gatewayDialogOpen()).toBe(true);

    facade.closeGatewayDialog();
    expect(facade.gatewayDialogOpen()).toBe(false);

    facade.setGatewayDialogOpen(true);
    expect(facade.gatewayDialogOpen()).toBe(true);
  });
});
