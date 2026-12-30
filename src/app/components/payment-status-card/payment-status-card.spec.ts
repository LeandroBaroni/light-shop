import { registerLocaleData } from '@angular/common';
import localePt from '@angular/common/locales/pt';
import { LOCALE_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  GatewayError,
  PaymentLifecycleAction,
  PaymentTransaction
} from '@interfaces/payment.interface';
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

  it('renders loading state with aria-busy="true"', async () => {
    const fixture = TestBed.createComponent(PaymentStatusCard);
    fixture.componentRef.setInput('uiState', 'loading');
    fixture.componentRef.setInput('busy', true);
    await fixture.whenStable();

    const section = fixture.nativeElement.querySelector('section') as HTMLElement;
    expect(section.getAttribute('aria-busy')).toBe('true');
    expect(section.textContent).toContain('Processando pagamento...');
  });

  it('renders pending Pix state with non-payable warning and emits copy & lifecycle events', async () => {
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

    const confirmBtn = Array.from(el.querySelectorAll('button')).find(b => b.textContent?.includes('Confirmar'));
    confirmBtn?.click();
    expect(actions).toEqual(['confirm']);
  });

  it('renders approved and confirmed receipt with mock transparency notice', async () => {
    const fixture = TestBed.createComponent(PaymentStatusCard);
    fixture.componentRef.setInput('uiState', 'approved');
    fixture.componentRef.setInput('transaction', { ...BASE_TX, status: 'approved' });
    await fixture.whenStable();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('simulação local');
    expect(el.textContent).toContain('Novo pedido');
  });

  it('renders error state with role="alert" and mock switch option', async () => {
    const err: GatewayError = {
      code: 'network_or_cors',
      httpStatus: 0,
      message: 'Bloqueio de CORS',
      guidance: 'Use Modo Mock Local.',
      retryable: true,
      suggestMock: true
    };
    const fixture = TestBed.createComponent(PaymentStatusCard);
    fixture.componentRef.setInput('uiState', 'error');
    fixture.componentRef.setInput('error', err);

    let switched = false;
    fixture.componentInstance.switchToMock.subscribe(() => (switched = true));
    await fixture.whenStable();

    const alert = fixture.nativeElement.querySelector('[role="alert"]') as HTMLElement;
    expect(alert).toBeTruthy();
    expect(alert.textContent).toContain('network_or_cors');

    const mockBtn = Array.from(alert.querySelectorAll('button')).find(b => b.textContent?.includes('Usar Modo Mock'));
    mockBtn?.click();
    expect(switched).toBe(true);
  });
});
