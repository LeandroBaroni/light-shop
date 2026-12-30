import { registerLocaleData } from '@angular/common';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import localePt from '@angular/common/locales/pt';
import { LOCALE_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import Aura from '@primeuix/themes/aura';
import { CartService } from '@services/cart.service';
import { DEFAULT_GATEWAY_BASE_URL, GatewaySessionService } from '@services/gateway-session.service';
import { LIGHTSHOP_CATALOG } from '@utils/catalog';
import { MessageService } from 'primeng/api';
import { providePrimeNG } from 'primeng/config';
import { CheckoutPage } from './checkout.page';

registerLocaleData(localePt);

describe('CheckoutPage', () => {
  let cart: CartService;
  let session: GatewaySessionService;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CheckoutPage],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        MessageService,
        providePrimeNG({ theme: { preset: Aura } }),
        { provide: LOCALE_ID, useValue: 'pt-BR' }
      ]
    }).compileComponents();

    cart = TestBed.inject(CartService);
    session = TestBed.inject(GatewaySessionService);
    httpMock = TestBed.inject(HttpTestingController);
    cart.clear();
    cart.addItem(LIGHTSHOP_CATALOG[0]);
    session.setMode('mock');
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('blocks invalid submit, fires zero HTTP requests, and renders role="alert" error summary', async () => {
    session.setMode('staging');
    session.setToken('stg_token_123');

    const fixture = TestBed.createComponent(CheckoutPage);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;

    const formEl = el.querySelector('form') as HTMLFormElement;
    formEl.dispatchEvent(new Event('submit', { cancelable: true }));
    fixture.detectChanges();
    await fixture.whenStable();

    httpMock.expectNone(`${DEFAULT_GATEWAY_BASE_URL}/orders`);
    httpMock.expectNone(`${DEFAULT_GATEWAY_BASE_URL}/payments`);

    const alert = el.querySelector('[role="alert"]') as HTMLElement;
    expect(alert).toBeTruthy();
    expect(alert.textContent).toContain('Nome completo');
    expect(alert.textContent).toContain('E-mail');
    expect(el.querySelector('#buyer-name')?.getAttribute('aria-invalid')).toBe('true');
    expect(el.querySelector('#buyer-name')?.getAttribute('aria-describedby')).toBe('buyer-name-error');
  });

  it('offers only pix and credit_card and shows fictional card fields only for credit_card', async () => {
    const fixture = TestBed.createComponent(CheckoutPage);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelector('input[type="radio"][value="pix"]')).toBeTruthy();
    expect(el.querySelector('input[type="radio"][value="credit_card"]')).toBeTruthy();
    expect(el.querySelector('input[type="radio"][value="debit_card"]')).toBeNull();
    expect(el.querySelector('#card-number')).toBeNull();

    const creditRadio = el.querySelector('input[type="radio"][value="credit_card"]') as HTMLInputElement;
    creditRadio.click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(el.querySelector('#card-number')).toBeTruthy();
    expect(el.textContent).toContain('exclusivamente dados fictícios de cartão');

    const pixRadio = el.querySelector('input[type="radio"][value="pix"]') as HTMLInputElement;
    pixRadio.click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(el.querySelector('#card-number')).toBeNull();
  });

  const settle = async (fixture: ReturnType<typeof TestBed.createComponent<CheckoutPage>>): Promise<void> => {
    fixture.detectChanges();
    await new Promise(resolve => setTimeout(resolve, 0));
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  };

  it('executes full mock lifecycle and emits success/error PrimeNG toasts', async () => {
    const messageService = TestBed.inject(MessageService);
    const toastSpy = vi.spyOn(messageService, 'add');

    const fixture = TestBed.createComponent(CheckoutPage);
    await settle(fixture);
    const el = fixture.nativeElement as HTMLElement;

    const fillBtn = Array.from(el.querySelectorAll('button')).find(b =>
      b.textContent?.includes('Preencher dados fictícios')
    );
    fillBtn?.click();
    await settle(fixture);

    const formEl = el.querySelector('form') as HTMLFormElement;
    formEl.dispatchEvent(new Event('submit', { cancelable: true }));
    await settle(fixture);

    expect(el.textContent).toContain('Pagamento iniciado (pendente)');
    expect(el.textContent).toContain('SIMULATED_PIX_NOT_PAYABLE_');
    expect(toastSpy).toHaveBeenCalledWith(expect.objectContaining({ severity: 'success' }));

    const declineBtn = Array.from(el.querySelectorAll('button')).find(b => b.textContent?.includes('Recusar'));
    declineBtn?.click();
    await settle(fixture);
    expect(el.textContent).toContain('Pagamento recusado');
    expect(toastSpy).toHaveBeenCalledWith(expect.objectContaining({ severity: 'error' }));

    const retryBtn = Array.from(el.querySelectorAll('button')).find(b => b.textContent?.includes('Tentar novamente'));
    retryBtn?.click();
    await settle(fixture);
    expect(el.textContent).toContain('Pagamento iniciado (pendente)');

    const approveBtn = Array.from(el.querySelectorAll('button')).find(b => b.textContent?.includes('Aprovar'));
    approveBtn?.click();
    await settle(fixture);
    expect(el.textContent).toContain('Pagamento aprovado (simulação local)');
  });

  it('renders mapped gateway error state (401 invalid_token) and emits error toast in staging mode', async () => {
    const messageService = TestBed.inject(MessageService);
    const toastSpy = vi.spyOn(messageService, 'add');

    session.setMode('staging');
    session.setToken('bad_token');

    const fixture = TestBed.createComponent(CheckoutPage);
    await settle(fixture);
    const el = fixture.nativeElement as HTMLElement;

    const fillBtn = Array.from(el.querySelectorAll('button')).find(b =>
      b.textContent?.includes('Preencher dados fictícios')
    );
    fillBtn?.click();
    await settle(fixture);

    const formEl = el.querySelector('form') as HTMLFormElement;
    formEl.dispatchEvent(new Event('submit', { cancelable: true }));
    fixture.detectChanges();
    await new Promise(resolve => setTimeout(resolve, 0));

    const orderReq = httpMock.expectOne(`${DEFAULT_GATEWAY_BASE_URL}/orders`);
    orderReq.flush({ error: 'invalid_token' }, { status: 401, statusText: 'Unauthorized' });

    await settle(fixture);

    expect(el.textContent).toContain('invalid_token');
    expect(el.textContent).toContain('Configurar token');
    expect(el.textContent).toContain('Usar Modo Mock Local');
    expect(toastSpy).toHaveBeenCalledWith(expect.objectContaining({ severity: 'error' }));
  });

  it('blocks duplicate submission while loading', async () => {
    session.setMode('staging');
    session.setToken('stg_token_123');

    const fixture = TestBed.createComponent(CheckoutPage);
    await settle(fixture);
    const el = fixture.nativeElement as HTMLElement;

    const fillBtn = Array.from(el.querySelectorAll('button')).find(b =>
      b.textContent?.includes('Preencher dados fictícios')
    );
    fillBtn?.click();
    await settle(fixture);

    const formEl = el.querySelector('form') as HTMLFormElement;
    formEl.dispatchEvent(new Event('submit', { cancelable: true }));
    formEl.dispatchEvent(new Event('submit', { cancelable: true }));
    fixture.detectChanges();
    await new Promise(resolve => setTimeout(resolve, 0));

    const orderReqs = httpMock.match(`${DEFAULT_GATEWAY_BASE_URL}/orders`);
    expect(orderReqs.length).toBe(1);
    orderReqs[0].flush({ id: 'ord_dup' });

    await new Promise(resolve => setTimeout(resolve, 0));
    const payReq = httpMock.expectOne(`${DEFAULT_GATEWAY_BASE_URL}/payments`);
    payReq.flush({ id: 'pay_dup', status: 'pending', environment: 'staging', simulated: true });

    await settle(fixture);
    expect(el.textContent).toContain('pay_dup');
  });
});
