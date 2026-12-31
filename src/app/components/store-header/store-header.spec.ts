import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ShellFacade } from '@facades/shell.facade';
import { StoreHeaderComponent } from './store-header';

describe('StoreHeaderComponent', () => {
  const isMockMode = signal(true);
  const isStagingMode = signal(false);
  const isDark = signal(false);
  const cartTotalItems = signal(2);

  const shellFacadeMock = {
    isMockMode: isMockMode.asReadonly(),
    isStagingMode: isStagingMode.asReadonly(),
    isDark: isDark.asReadonly(),
    cartTotalItems: cartTotalItems.asReadonly(),
    toggleTheme: vi.fn()
  };

  beforeEach(async () => {
    isMockMode.set(true);
    isStagingMode.set(false);
    isDark.set(false);
    cartTotalItems.set(2);
    vi.clearAllMocks();

    await TestBed.configureTestingModule({
      imports: [StoreHeaderComponent],
      providers: [provideRouter([]), { provide: ShellFacade, useValue: shellFacadeMock }]
    }).compileComponents();
  });

  it('renders mock mode badge, light mode toggle, and cart counter', async () => {
    const fixture = TestBed.createComponent(StoreHeaderComponent);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;

    const gatewayBtn = Array.from(el.querySelectorAll('button')).find(btn =>
      btn.getAttribute('aria-label')?.includes('Modo Mock Local ativo')
    );
    expect(gatewayBtn).toBeTruthy();
    expect(el.textContent).toContain('Modo Mock Local');

    const themeBtn = Array.from(el.querySelectorAll('button')).find(
      btn => btn.getAttribute('aria-label') === 'Ativar tema escuro'
    );
    expect(themeBtn?.getAttribute('aria-pressed')).toBe('false');

    const cartBtn = Array.from(el.querySelectorAll('button')).find(btn =>
      btn.getAttribute('aria-label')?.includes('Abrir carrinho com 2 item(ns)')
    );
    expect(cartBtn).toBeTruthy();
  });

  it('renders staging mode and dark mode states and delegates theme toggle', async () => {
    isMockMode.set(false);
    isStagingMode.set(true);
    isDark.set(true);
    cartTotalItems.set(5);

    const fixture = TestBed.createComponent(StoreHeaderComponent);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.textContent).toContain('Staging Juntos Se Faz');
    const gatewayBtn = Array.from(el.querySelectorAll('button')).find(btn =>
      btn.getAttribute('aria-label')?.includes('Modo Staging ativo')
    );
    expect(gatewayBtn).toBeTruthy();

    const themeBtn = Array.from(el.querySelectorAll('button')).find(
      btn => btn.getAttribute('aria-label') === 'Ativar tema claro'
    ) as HTMLButtonElement;
    expect(themeBtn.getAttribute('aria-pressed')).toBe('true');

    themeBtn.click();
    expect(shellFacadeMock.toggleTheme).toHaveBeenCalledTimes(1);
  });

  it('emits openGatewayConfig and openCart events', async () => {
    const fixture = TestBed.createComponent(StoreHeaderComponent);
    await fixture.whenStable();
    const component = fixture.componentInstance;
    const el = fixture.nativeElement as HTMLElement;

    let cartOpened = false;
    let gatewayOpened = false;
    component.openCart.subscribe(() => (cartOpened = true));
    component.openGatewayConfig.subscribe(() => (gatewayOpened = true));

    const gatewayBtn = Array.from(el.querySelectorAll('button')).find(btn =>
      btn.getAttribute('aria-label')?.includes('Abrir configuração da gateway')
    ) as HTMLButtonElement;
    const cartBtn = Array.from(el.querySelectorAll('button')).find(btn =>
      btn.getAttribute('aria-label')?.includes('Abrir carrinho')
    ) as HTMLButtonElement;

    gatewayBtn.click();
    cartBtn.click();

    expect(gatewayOpened).toBe(true);
    expect(cartOpened).toBe(true);
  });
});
