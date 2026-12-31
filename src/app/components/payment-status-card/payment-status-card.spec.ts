import { registerLocaleData } from '@angular/common';
import localePt from '@angular/common/locales/pt';
import { LOCALE_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { GatewayError, PaymentLifecycleAction, PaymentTransaction } from '@interfaces/payment.interface';
import { PaymentStatusCard } from './payment-status-card';

registerLocaleData(localePt);

const BASE_TX: PaymentTransaction = {
  id: 'mock_pay_123',
  status: 'pending',
  amount: 289.9,
  currency: 'BRL',
  method: 'pix',
  reference: 'LS-20261230-0001',
  environment: 'mock-local',
  simulated: true,
  source: 'mock',
  pixCode: 'SIMULATED_PIX_NOT_PAYABLE_MOCK_ABC',
  createdAt: '2026-12-30T15:00:00.000Z',
  customerName: 'Ana Silva',
  customerEmail: 'ana@lightshop.example',
  description: 'Pedido LightShop'
};

describe('PaymentStatusCard', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PaymentStatusCard],
      providers: [{ provide: LOCALE_ID, useValue: 'pt-BR' }]
    }).compileComponents();
  });

  it('renders idle state without crashing', async () => {
    const fixture = TestBed.createComponent(PaymentStatusCard);
    fixture.componentRef.setInput('uiState', 'idle');
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('[aria-live="polite"]')?.textContent?.trim()).toBe('');
  });

  it('renders loading state with aria-busy="true"', async () => {
    const fixture = TestBed.createComponent(PaymentStatusCard);
    fixture.componentRef.setInput('uiState', 'loading');
    fixture.componentRef.setInput('busy', true);
    await fixture.whenStable();

    const section = fixture.nativeElement.querySelector('section') as HTMLElement;
    expect(section.getAttribute('aria-busy')).toBe('true');
    expect(section.textContent).toContain('Processando pagamento...');
  });

  it('renders pending Pix state with non-payable warning, copied feedback, and emits all lifecycle actions', async () => {
    const fixture = TestBed.createComponent(PaymentStatusCard);
    fixture.componentRef.setInput('uiState', 'pending');
    fixture.componentRef.setInput('transaction', BASE_TX);

    const copiedCodes: string[] = [];
    const actions: PaymentLifecycleAction[] = [];
    fixture.componentInstance.copyPix.subscribe(code => copiedCodes.push(code));
    fixture.componentInstance.lifecycleAction.subscribe(action => actions.push(action));

    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.textContent).toContain('mock_pay_123');
    expect(el.textContent).toContain('SIMULATED_PIX_NOT_PAYABLE_MOCK_ABC');
    expect(el.textContent).toContain('não pagável em bancos reais');

    const copyBtn = Array.from(el.querySelectorAll('button')).find(b => b.textContent?.includes('Copiar código Pix'));
    copyBtn?.click();
    expect(copiedCodes).toEqual(['SIMULATED_PIX_NOT_PAYABLE_MOCK_ABC']);

    fixture.componentRef.setInput('copiedMessage', 'Copiado!');
    await fixture.whenStable();
    expect(el.textContent).toContain('Copiado!');

    for (const label of ['Confirmar', 'Aprovar', 'Expirar', 'Recusar', 'Cancelar']) {
      const btn = Array.from(el.querySelectorAll('button')).find(b => b.textContent?.includes(label));
      btn?.click();
    }
    expect(actions).toEqual(['confirm', 'approve', 'expire', 'decline', 'cancel']);
  });

  it('renders approved and confirmed receipts for mock/staging and pix/credit_card', async () => {
    const fixture = TestBed.createComponent(PaymentStatusCard);
    let newOrderCount = 0;
    fixture.componentInstance.newOrder.subscribe(() => newOrderCount++);

    fixture.componentRef.setInput('uiState', 'approved');
    fixture.componentRef.setInput('transaction', { ...BASE_TX, status: 'approved' });
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('simulação local');
    expect(fixture.nativeElement.textContent).toContain('Pix (simulado)');

    fixture.componentRef.setInput('uiState', 'confirmed');
    fixture.componentRef.setInput('transaction', {
      ...BASE_TX,
      status: 'confirmed',
      source: 'staging',
      simulated: false,
      method: 'credit_card',
      pixCode: undefined
    });
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Pagamento confirmado!');
    expect(el.textContent).toContain('Cartão de crédito (fictício)');
    expect(el.textContent).toContain('Não');

    const newOrderBtn = Array.from(el.querySelectorAll('button')).find(b => b.textContent?.includes('Novo pedido'));
    newOrderBtn?.click();
    expect(newOrderCount).toBe(1);
  });

  it('renders cancelled state and emits editCheckout and newOrder', async () => {
    const fixture = TestBed.createComponent(PaymentStatusCard);
    fixture.componentRef.setInput('uiState', 'cancelled');
    fixture.componentRef.setInput('transaction', { ...BASE_TX, status: 'cancelled' });

    let edited = false;
    let restarted = false;
    fixture.componentInstance.editCheckout.subscribe(() => (edited = true));
    fixture.componentInstance.newOrder.subscribe(() => (restarted = true));

    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Pagamento cancelado');

    Array.from(el.querySelectorAll('button'))
      .find(b => b.textContent?.includes('Voltar ao checkout'))
      ?.click();
    Array.from(el.querySelectorAll('button'))
      .find(b => b.textContent?.includes('Novo pedido'))
      ?.click();

    expect(edited).toBe(true);
    expect(restarted).toBe(true);
  });

  it('renders declined, expired, failed, and error states with fallback descriptions and recovery actions', async () => {
    const fixture = TestBed.createComponent(PaymentStatusCard);

    fixture.componentRef.setInput('uiState', 'declined');
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('Pagamento recusado');
    expect(fixture.nativeElement.textContent).toContain('recusada pela gateway');

    fixture.componentRef.setInput('uiState', 'expired');
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('Pagamento expirado');
    expect(fixture.nativeElement.textContent).toContain('/retry');

    fixture.componentRef.setInput('uiState', 'failed');
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('Falha no pagamento');
    expect(fixture.nativeElement.textContent).toContain('Não foi possível concluir o pagamento');

    const err: GatewayError = {
      code: 'invalid_token',
      httpStatus: 401,
      message: 'Token inválido',
      guidance: 'Revise o token.',
      retryable: false,
      suggestMock: true
    };
    fixture.componentRef.setInput('uiState', 'error');
    fixture.componentRef.setInput('error', err);
    fixture.componentRef.setInput('transaction', BASE_TX);

    let switched = false;
    let configured = false;
    const actions: PaymentLifecycleAction[] = [];
    fixture.componentInstance.switchToMock.subscribe(() => (switched = true));
    fixture.componentInstance.openGatewayConfig.subscribe(() => (configured = true));
    fixture.componentInstance.lifecycleAction.subscribe(action => actions.push(action));

    await fixture.whenStable();
    const alert = fixture.nativeElement.querySelector('[role="alert"]') as HTMLElement;
    expect(alert.textContent).toContain('invalid_token');
    expect(alert.textContent).toContain('HTTP 401');

    Array.from(alert.querySelectorAll('button'))
      .find(b => b.textContent?.includes('Tentar novamente'))
      ?.click();
    Array.from(alert.querySelectorAll('button'))
      .find(b => b.textContent?.includes('Configurar token'))
      ?.click();
    Array.from(alert.querySelectorAll('button'))
      .find(b => b.textContent?.includes('Usar Modo Mock'))
      ?.click();

    expect(actions).toEqual(['retry']);
    expect(configured).toBe(true);
    expect(switched).toBe(true);
  });
});
