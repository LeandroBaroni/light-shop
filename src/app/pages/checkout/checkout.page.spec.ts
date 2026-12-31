import { registerLocaleData } from '@angular/common';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import localePt from '@angular/common/locales/pt';
import { LOCALE_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter, Router } from '@angular/router';
import { GatewayConfigDialog } from '@components/gateway-config-dialog/gateway-config-dialog';
import { PaymentStatusCard } from '@components/payment-status-card/payment-status-card';
import Aura from '@primeuix/themes/aura';
import { CartService } from '@services/cart.service';
import { DEFAULT_GATEWAY_BASE_URL, GatewaySessionService } from '@services/gateway-session.service';
import { LIGHTSHOP_CATALOG } from '@utils/catalog';
import { MessageService } from 'primeng/api';
import { providePrimeNG } from 'primeng/config';
import { CheckoutPage } from './checkout.page';
import { CheckoutFacade } from './facades/checkout.facade';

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

  const settle = async (fixture: ReturnType<typeof TestBed.createComponent<CheckoutPage>>): Promise<void> => {
    fixture.detectChanges();
    await new Promise(resolve => setTimeout(resolve, 0));
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  };

  it('renders empty cart state and ignores submit when cart is empty', async () => {
    cart.clear();
    const fixture = TestBed.createComponent(CheckoutPage);
    await settle(fixture);
    const el = fixture.nativeElement as HTMLElement;

    expect(el.textContent).toContain('Seu carrinho está vazio');

    const facade = fixture.debugElement.injector.get(CheckoutFacade);
    const submitSpy = vi.spyOn(facade, 'submitPayment');
    (fixture.componentInstance as unknown as { onSubmit(event: Event): void }).onSubmit(
      new Event('submit', { cancelable: true })
    );
    expect(submitSpy).not.toHaveBeenCalled();
  });

  it('blocks invalid submit, fires zero HTTP requests, renders role="alert" error summary, and focuses field', async () => {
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

    const facade = fixture.debugElement.injector.get(CheckoutFacade);
    const focusSpy = vi.spyOn(facade, 'focusField');
    const summaryBtn = alert.querySelector('button') as HTMLButtonElement;
    summaryBtn.click();
    expect(focusSpy).toHaveBeenCalledWith('buyer-name');
  });

  it('offers only pix and credit_card, formats inputs, and validates fictional card fields', async () => {
    const fixture = TestBed.createComponent(CheckoutPage);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelector('input[type="radio"][value="pix"]')).toBeTruthy();
    expect(el.querySelector('input[type="radio"][value="credit_card"]')).toBeTruthy();
    expect(el.querySelector('input[type="radio"][value="debit_card"]')).toBeNull();
    expect(el.querySelector('#card-number')).toBeNull();

    const docInput = el.querySelector('#buyer-document') as HTMLInputElement;
    docInput.value = '52998224725';
    docInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(docInput.value).toBe('529.982.247-25');

    const creditRadio = el.querySelector('input[type="radio"][value="credit_card"]') as HTMLInputElement;
    creditRadio.click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(el.querySelector('#card-number')).toBeTruthy();
    expect(el.textContent).toContain('exclusivamente dados fictícios de cartão');

    const cardNumberInput = el.querySelector('#card-number') as HTMLInputElement;
    cardNumberInput.value = '4111111111111112';
    cardNumberInput.dispatchEvent(new Event('input'));

    const cardExpiryInput = el.querySelector('#card-expiry') as HTMLInputElement;
    cardExpiryInput.value = '0120';
    cardExpiryInput.dispatchEvent(new Event('input'));

    const cardCvvInput = el.querySelector('#card-cvv') as HTMLInputElement;
    cardCvvInput.value = '12a';
    cardCvvInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(cardNumberInput.value).toBe('4111 1111 1111 1112');
    expect(cardExpiryInput.value).toBe('01/20');
    expect(cardCvvInput.value).toBe('12');

    const formEl = el.querySelector('form') as HTMLFormElement;
    formEl.dispatchEvent(new Event('submit', { cancelable: true }));
    await settle(fixture);

    expect(el.textContent).toContain('Número de cartão inválido');
    expect(el.textContent).toContain('Use uma validade futura válida');
    expect(el.textContent).toContain('O CVV deve conter 3 ou 4 dígitos');

    // Fill valid credit card values to cover valid return branches
    cardNumberInput.value = '4111111111111111';
    cardNumberInput.dispatchEvent(new Event('input'));
    cardExpiryInput.value = '1299';
    cardExpiryInput.dispatchEvent(new Event('input'));
    cardCvvInput.value = '123';
    cardCvvInput.dispatchEvent(new Event('input'));
    docInput.value = '111';
    docInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const pixRadio = el.querySelector('input[type="radio"][value="pix"]') as HTMLInputElement;
    pixRadio.click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(el.querySelector('#card-number')).toBeNull();

    const fallbackMsg = (
      fixture.componentInstance as unknown as {
        resolveErrorMessage(error: { message?: string }): string;
      }
    ).resolveErrorMessage({});
    expect(fallbackMsg).toBe('Valor inválido.');
  });

  it('executes full mock lifecycle, delegates status card events, and handles gateway dialog', async () => {
    const messageService = TestBed.inject(MessageService);
    const router = TestBed.inject(Router);
    const toastSpy = vi.spyOn(messageService, 'add');
    const navSpy = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);

    const fixture = TestBed.createComponent(CheckoutPage);
    await settle(fixture);
    const el = fixture.nativeElement as HTMLElement;
    const facade = fixture.debugElement.injector.get(CheckoutFacade);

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

    const copySpy = vi.spyOn(facade, 'copyPixCode').mockResolvedValue(undefined);
    const statusCard = fixture.debugElement.query(By.directive(PaymentStatusCard))
      .componentInstance as PaymentStatusCard;
    statusCard.copyPix.emit('PIX_TEST');
    expect(copySpy).toHaveBeenCalledWith('PIX_TEST');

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

    const editSpy = vi.spyOn(facade, 'editCheckout').mockImplementation(() => {});
    const mockSpy = vi.spyOn(facade, 'switchToMockMode').mockImplementation(() => {});

    const gatewayDialog = fixture.debugElement.query(By.directive(GatewayConfigDialog))
      .componentInstance as GatewayConfigDialog;
    gatewayDialog.closeEvent.emit({ confirmed: false });
    fixture.detectChanges();

    statusCard.editCheckout.emit();
    statusCard.switchToMock.emit();
    expect(editSpy).toHaveBeenCalledTimes(1);
    expect(mockSpy).toHaveBeenCalledTimes(1);

    statusCard.newOrder.emit();
    await settle(fixture);
    expect(navSpy).toHaveBeenCalledWith('/');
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
