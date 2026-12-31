import { DOCUMENT } from '@angular/common';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { CartItem } from '@interfaces/cart.interface';
import { CheckoutFormModel } from '@interfaces/checkout.interface';
import { GatewayError, PaymentTransaction } from '@interfaces/payment.interface';
import { CartService } from '@services/cart.service';
import { GatewaySessionService } from '@services/gateway-session.service';
import { PaymentService } from '@services/payment.service';
import { LIGHTSHOP_CATALOG } from '@utils/catalog';
import { MessageService } from 'primeng/api';
import { of, Subject, throwError } from 'rxjs';
import { CheckoutFacade } from './checkout.facade';

const PIX_MODEL: CheckoutFormModel = {
  name: '  Ana Silva  ',
  email: '  ana@lightshop.example  ',
  document: '529.982.247-25',
  reference: '  LS-20261230-1001  ',
  method: 'pix',
  card: {
    number: '',
    holder: '',
    expiry: '',
    cvv: ''
  }
};

const CARD_MODEL: CheckoutFormModel = {
  name: 'Empresa Teste LTDA',
  email: 'financeiro@lightshop.example',
  document: '11.222.333/0001-81',
  reference: 'LS-20261230-2002',
  method: 'credit_card',
  card: {
    number: '4111 1111 1111 1111',
    holder: 'EMPRESA TESTE',
    expiry: '12/29',
    cvv: '123'
  }
};

const BASE_TX: PaymentTransaction = {
  id: 'pay_001',
  status: 'pending',
  amount: LIGHTSHOP_CATALOG[0].price,
  currency: 'BRL',
  method: 'pix',
  reference: 'LS-20261230-1001',
  environment: 'mock-local',
  simulated: true,
  source: 'mock',
  pixCode: 'SIMULATED_PIX_NOT_PAYABLE_001',
  createdAt: '2026-12-30T15:00:00.000Z',
  customerName: 'Ana Silva',
  customerEmail: 'ana@lightshop.example',
  description: 'Pedido LightShop'
};

describe('CheckoutFacade', () => {
  const items = signal<CartItem[]>([]);
  const totalItems = signal(0);
  const subtotal = signal(0);
  const isEmpty = signal(true);
  const isMockMode = signal(true);

  const cartServiceMock = {
    items: items.asReadonly(),
    totalItems: totalItems.asReadonly(),
    subtotal: subtotal.asReadonly(),
    isEmpty: isEmpty.asReadonly(),
    clear: vi.fn(() => {
      items.set([]);
      totalItems.set(0);
      subtotal.set(0);
      isEmpty.set(true);
    })
  };

  const gatewaySessionMock = {
    isMockMode: isMockMode.asReadonly(),
    setMode: vi.fn()
  };

  const paymentServiceMock = {
    createOrderAndPayment: vi.fn(),
    runLifecycleAction: vi.fn(),
    normalizeGatewayError: vi.fn()
  };

  const messageServiceMock = {
    add: vi.fn()
  };

  const routerMock = {
    navigateByUrl: vi.fn().mockResolvedValue(true)
  };

  let facade: CheckoutFacade;
  let doc: Document;

  beforeEach(() => {
    items.set([{ product: LIGHTSHOP_CATALOG[0], quantity: 1 }]);
    totalItems.set(1);
    subtotal.set(LIGHTSHOP_CATALOG[0].price);
    isEmpty.set(false);
    isMockMode.set(true);
    vi.clearAllMocks();

    TestBed.configureTestingModule({
      providers: [
        CheckoutFacade,
        { provide: CartService, useValue: cartServiceMock },
        { provide: GatewaySessionService, useValue: gatewaySessionMock },
        { provide: PaymentService, useValue: paymentServiceMock },
        { provide: MessageService, useValue: messageServiceMock },
        { provide: Router, useValue: routerMock }
      ]
    });

    facade = TestBed.inject(CheckoutFacade);
    doc = TestBed.inject(DOCUMENT);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('guards submitPayment when cart is empty or busy', async () => {
    isEmpty.set(true);
    await facade.submitPayment(PIX_MODEL);
    expect(paymentServiceMock.createOrderAndPayment).not.toHaveBeenCalled();

    isEmpty.set(false);
    const pending$ = new Subject<PaymentTransaction>();
    paymentServiceMock.createOrderAndPayment.mockReturnValueOnce(pending$.asObservable());

    const first = facade.submitPayment(PIX_MODEL);
    expect(facade.isBusy()).toBe(true);
    await facade.submitPayment(PIX_MODEL);
    expect(paymentServiceMock.createOrderAndPayment).toHaveBeenCalledTimes(1);

    pending$.next(BASE_TX);
    pending$.complete();
    await first;
    expect(facade.isBusy()).toBe(false);
  });

  it('submits Pix/CPF in mock mode and credit_card/CNPJ in staging mode without leaking PAN or CVV', async () => {
    paymentServiceMock.createOrderAndPayment.mockReturnValueOnce(of(BASE_TX));
    await facade.submitPayment(PIX_MODEL);

    expect(paymentServiceMock.createOrderAndPayment).toHaveBeenCalledWith(
      expect.objectContaining({
        reference: 'LS-20261230-1001',
        name: 'Ana Silva',
        email: 'ana@lightshop.example',
        method: 'pix',
        metadata: {
          items_count: 1,
          document_type: 'CPF',
          store: 'light-shop'
        }
      })
    );
    expect(facade.uiState()).toBe('pending');
    expect(messageServiceMock.add).toHaveBeenCalledWith(
      expect.objectContaining({
        severity: 'success',
        detail: expect.stringContaining('Modo Mock Local')
      })
    );

    const stagingTx: PaymentTransaction = {
      ...BASE_TX,
      id: 'pay_stg_2',
      source: 'staging',
      method: 'credit_card',
      status: 'unknown_future_status'
    };
    paymentServiceMock.createOrderAndPayment.mockReturnValueOnce(of(stagingTx));
    await facade.submitPayment(CARD_MODEL);

    const cardPayload = paymentServiceMock.createOrderAndPayment.mock.calls[1][0];
    expect(cardPayload.metadata).toEqual({
      items_count: 1,
      document_type: 'CNPJ',
      store: 'light-shop',
      card_last4: '1111',
      card_brand: 'Visa (fictício)'
    });
    expect(cardPayload.metadata['pan']).toBeUndefined();
    expect(cardPayload.metadata['cvv']).toBeUndefined();
    expect(facade.uiState()).toBe('pending');
    expect(messageServiceMock.add).toHaveBeenLastCalledWith(
      expect.objectContaining({
        severity: 'success',
        detail: expect.stringContaining('Staging')
      })
    );
  });

  it('computes displayTotal using transaction amount only when cart is empty', async () => {
    expect(facade.displayTotal()).toBe(LIGHTSHOP_CATALOG[0].price);

    const customTx: PaymentTransaction = { ...BASE_TX, amount: 999.9 };
    paymentServiceMock.createOrderAndPayment.mockReturnValueOnce(of(customTx));
    await facade.submitPayment(PIX_MODEL);
    expect(facade.displayTotal()).toBe(LIGHTSHOP_CATALOG[0].price);

    isEmpty.set(true);
    expect(facade.displayTotal()).toBe(999.9);
  });

  it('handles submitPayment errors with mapped gateway error and error toast', async () => {
    const mapped: GatewayError = {
      code: 'invalid_token',
      httpStatus: 401,
      message: 'Token inválido',
      guidance: 'Revise o token.',
      retryable: false,
      suggestMock: true
    };
    paymentServiceMock.createOrderAndPayment.mockReturnValueOnce(throwError(() => new Error('401')));
    paymentServiceMock.normalizeGatewayError.mockReturnValueOnce(mapped);

    await facade.submitPayment(PIX_MODEL);

    expect(facade.uiState()).toBe('error');
    expect(facade.gatewayError()).toEqual(mapped);
    expect(facade.isBusy()).toBe(false);
    expect(messageServiceMock.add).toHaveBeenCalledWith(
      expect.objectContaining({ severity: 'error', summary: 'Erro ao iniciar pagamento', detail: 'Token inválido' })
    );
  });

  it('guards lifecycle actions and handles success, failure outcomes, and thrown errors', async () => {
    await facade.runLifecycleAction('confirm');
    expect(paymentServiceMock.runLifecycleAction).not.toHaveBeenCalled();

    paymentServiceMock.createOrderAndPayment.mockReturnValueOnce(of(BASE_TX));
    await facade.submitPayment(PIX_MODEL);

    const pending$ = new Subject<PaymentTransaction>();
    paymentServiceMock.runLifecycleAction.mockReturnValueOnce(pending$.asObservable());
    const inFlight = facade.runLifecycleAction('approve');
    await facade.runLifecycleAction('cancel');
    expect(paymentServiceMock.runLifecycleAction).toHaveBeenCalledTimes(1);
    pending$.next({ ...BASE_TX, status: 'approved' });
    pending$.complete();
    await inFlight;
    expect(facade.uiState()).toBe('approved');
    expect(messageServiceMock.add).toHaveBeenLastCalledWith(
      expect.objectContaining({ severity: 'success', summary: 'Status atualizado' })
    );

    paymentServiceMock.runLifecycleAction.mockReturnValueOnce(of({ ...BASE_TX, status: 'declined' }));
    await facade.runLifecycleAction('decline');
    expect(facade.uiState()).toBe('declined');
    expect(messageServiceMock.add).toHaveBeenLastCalledWith(
      expect.objectContaining({ severity: 'error', summary: 'Pagamento não concluído' })
    );

    paymentServiceMock.runLifecycleAction.mockReturnValueOnce(of({ ...BASE_TX, status: 'expired' }));
    await facade.runLifecycleAction('expire');
    expect(facade.uiState()).toBe('expired');
    expect(messageServiceMock.add).toHaveBeenLastCalledWith(
      expect.objectContaining({ severity: 'error', summary: 'Pagamento não concluído' })
    );

    paymentServiceMock.runLifecycleAction.mockReturnValueOnce(of({ ...BASE_TX, status: 'failed' }));
    await facade.runLifecycleAction('decline');
    expect(facade.uiState()).toBe('failed');
    expect(messageServiceMock.add).toHaveBeenLastCalledWith(
      expect.objectContaining({ severity: 'error', summary: 'Pagamento não concluído' })
    );

    const mapped: GatewayError = {
      code: 'network_or_cors',
      httpStatus: 0,
      message: 'Erro de rede',
      guidance: 'Use mock.',
      retryable: true,
      suggestMock: true
    };
    paymentServiceMock.runLifecycleAction.mockReturnValueOnce(throwError(() => new Error('net')));
    paymentServiceMock.normalizeGatewayError.mockReturnValueOnce(mapped);
    await facade.runLifecycleAction('retry');
    expect(facade.uiState()).toBe('error');
    expect(facade.gatewayError()).toEqual(mapped);
    expect(messageServiceMock.add).toHaveBeenLastCalledWith(
      expect.objectContaining({ severity: 'error', summary: 'Erro na ação do pagamento', detail: 'Erro de rede' })
    );
  });

  it('copies Pix code using Clipboard API and handles all fallback branches', async () => {
    const originalClipboard = navigator.clipboard;
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });

    await facade.copyPixCode('PIX_CODE_1');
    expect(writeText).toHaveBeenCalledWith('PIX_CODE_1');
    expect(facade.copiedMessage()).toBe('Código Pix simulado copiado para a área de transferência.');

    // Fallback: clipboard rejects, execCommand succeeds
    writeText.mockRejectedValueOnce(new Error('denied'));
    const execCommand = vi.fn().mockReturnValue(true);
    Object.defineProperty(doc, 'execCommand', { configurable: true, value: execCommand });
    await facade.copyPixCode('PIX_CODE_2');
    expect(execCommand).toHaveBeenCalledWith('copy');
    expect(facade.copiedMessage()).toBe('Código Pix simulado copiado para a área de transferência.');

    // Fallback: clipboard unavailable, execCommand returns false
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined });
    execCommand.mockReturnValueOnce(false);
    await facade.copyPixCode('PIX_CODE_3');
    expect(facade.copiedMessage()).toBe('Selecione e copie o código manualmente.');

    // Fallback: execCommand throws
    execCommand.mockImplementationOnce(() => {
      throw new Error('unsupported');
    });
    await facade.copyPixCode('PIX_CODE_4');
    expect(facade.copiedMessage()).toBe('Selecione e copie o código manualmente.');

    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: originalClipboard });
  });

  it('handles editCheckout, switchToMockMode, focusField, resetState, and startNewOrder', async () => {
    const input = doc.createElement('input');
    input.id = 'buyer-name-focus-test';
    doc.body.appendChild(input);
    const focusSpy = vi.spyOn(input, 'focus');

    facade.focusField('buyer-name-focus-test');
    expect(focusSpy).toHaveBeenCalledTimes(1);
    facade.focusField('missing-element-id');
    input.remove();

    paymentServiceMock.createOrderAndPayment.mockReturnValueOnce(of(BASE_TX));
    await facade.submitPayment(PIX_MODEL);
    expect(facade.transaction()).toBeDefined();

    facade.editCheckout();
    expect(facade.uiState()).toBe('idle');
    expect(facade.gatewayError()).toBeUndefined();
    expect(facade.copiedMessage()).toBe('');

    facade.switchToMockMode();
    expect(gatewaySessionMock.setMode).toHaveBeenCalledWith('mock');
    expect(facade.uiState()).toBe('idle');

    const navResult = await facade.startNewOrder();
    expect(navResult).toBe(true);
    expect(cartServiceMock.clear).toHaveBeenCalledTimes(1);
    expect(facade.transaction()).toBeUndefined();
    expect(facade.uiState()).toBe('idle');
    expect(routerMock.navigateByUrl).toHaveBeenCalledWith('/');
  });
});
