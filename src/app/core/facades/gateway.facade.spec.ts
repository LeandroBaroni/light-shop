import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { GatewayHealthStatus, GatewayMode } from '@interfaces/payment.interface';
import { DEFAULT_GATEWAY_BASE_URL, GatewaySessionService } from '@services/gateway-session.service';
import { PaymentService } from '@services/payment.service';
import { MessageService } from 'primeng/api';
import { of, Subject, throwError } from 'rxjs';
import { GatewayFacade } from './gateway.facade';

describe('GatewayFacade', () => {
  const mode = signal<GatewayMode>('mock');
  const baseUrl = signal(DEFAULT_GATEWAY_BASE_URL);
  const healthStatus = signal<GatewayHealthStatus | undefined>(undefined);
  const hasToken = signal(false);
  const isMockMode = signal(true);
  const isStagingMode = signal(false);
  const maskedToken = signal('');

  let currentToken = '';
  const sessionMock = {
    mode: mode.asReadonly(),
    baseUrl: baseUrl.asReadonly(),
    healthStatus: healthStatus.asReadonly(),
    hasToken: hasToken.asReadonly(),
    isMockMode: isMockMode.asReadonly(),
    isStagingMode: isStagingMode.asReadonly(),
    maskedToken: maskedToken.asReadonly(),
    getTokenForRequest: vi.fn(() => currentToken),
    setBaseUrl: vi.fn((url: string) => baseUrl.set(url || DEFAULT_GATEWAY_BASE_URL)),
    setToken: vi.fn((token: string) => {
      currentToken = token.trim();
      hasToken.set(currentToken.length > 0);
      maskedToken.set(currentToken ? `••••••${currentToken.slice(-4)}` : '');
    }),
    setMode: vi.fn((nextMode: GatewayMode) => {
      mode.set(nextMode);
      isMockMode.set(nextMode === 'mock');
      isStagingMode.set(nextMode === 'staging');
    }),
    clearToken: vi.fn(() => {
      currentToken = '';
      hasToken.set(false);
      maskedToken.set('');
      mode.set('mock');
      isMockMode.set(true);
      isStagingMode.set(false);
    })
  };

  const paymentServiceMock = {
    checkHealth: vi.fn()
  };

  const messageServiceMock = {
    add: vi.fn()
  };

  let facade: GatewayFacade;

  beforeEach(() => {
    currentToken = '';
    mode.set('mock');
    baseUrl.set(DEFAULT_GATEWAY_BASE_URL);
    healthStatus.set(undefined);
    hasToken.set(false);
    isMockMode.set(true);
    isStagingMode.set(false);
    maskedToken.set('');
    vi.clearAllMocks();

    TestBed.configureTestingModule({
      providers: [
        GatewayFacade,
        { provide: GatewaySessionService, useValue: sessionMock },
        { provide: PaymentService, useValue: paymentServiceMock },
        { provide: MessageService, useValue: messageServiceMock }
      ]
    });

    facade = TestBed.inject(GatewayFacade);
  });

  it('exposes session signals and applies/clears config cleanly', () => {
    expect(facade.defaultBaseUrl).toBe(DEFAULT_GATEWAY_BASE_URL);
    expect(facade.mode()).toBe('mock');
    expect(facade.isMockMode()).toBe(true);
    expect(facade.isStagingMode()).toBe(false);
    expect(facade.hasToken()).toBe(false);
    expect(facade.maskedToken()).toBe('');
    expect(facade.healthStatus()).toBeUndefined();
    expect(facade.getTokenSnapshot()).toBe('');

    const applied = facade.applyConfig({
      mode: 'staging',
      baseUrl: 'https://staging.example/api/v1',
      token: 'stg_token_1234'
    });

    expect(applied).toEqual({
      mode: 'staging',
      baseUrl: 'https://staging.example/api/v1',
      hasToken: true
    });
    expect(facade.getTokenSnapshot()).toBe('stg_token_1234');

    facade.switchToMockMode();
    expect(sessionMock.setMode).toHaveBeenCalledWith('mock');

    facade.clearToken();
    expect(sessionMock.clearToken).toHaveBeenCalledTimes(1);
    expect(facade.hasToken()).toBe(false);
  });

  it('verifies staging health, emits success/error toasts, and restores previous URL/token', async () => {
    currentToken = 'prev_token';
    const availableStatus: GatewayHealthStatus = {
      available: true,
      status: 'ok',
      environment: 'staging',
      checkedAt: '2026-12-30T00:00:00.000Z',
      message: 'Ambiente staging respondeu com status "ok".',
      source: 'staging'
    };
    paymentServiceMock.checkHealth.mockReturnValueOnce(of(availableStatus));

    const okResult = await facade.verifyStagingHealth('https://custom.example/api', 'draft_token_99');
    expect(okResult).toEqual(availableStatus);
    expect(facade.baseUrl()).toBe(DEFAULT_GATEWAY_BASE_URL);
    expect(currentToken).toBe('prev_token');
    expect(facade.checkingHealth()).toBe(false);
    expect(messageServiceMock.add).toHaveBeenCalledWith(
      expect.objectContaining({ severity: 'success', summary: 'Staging disponível' })
    );

    const unavailableStatus: GatewayHealthStatus = {
      available: false,
      status: 'sandbox_unavailable',
      environment: 'staging',
      checkedAt: '2026-12-30T00:00:00.000Z',
      message: 'Indisponível',
      source: 'staging',
      errorCode: 'sandbox_unavailable'
    };
    let tokenDuringCheck: string | undefined;
    paymentServiceMock.checkHealth.mockImplementationOnce(() => {
      tokenDuringCheck = currentToken;
      return of(unavailableStatus);
    });

    const failResult = await facade.verifyStagingHealth('https://custom.example/api', '   ');
    expect(failResult).toEqual(unavailableStatus);
    expect(tokenDuringCheck).toBe('');
    expect(sessionMock.setToken).toHaveBeenCalledWith('   ');
    expect(sessionMock.setToken).toHaveBeenLastCalledWith('prev_token');
    expect(currentToken).toBe('prev_token');
    expect(messageServiceMock.add).toHaveBeenCalledWith(
      expect.objectContaining({ severity: 'error', summary: 'Falha ao consultar Staging' })
    );
  });

  it('guards against concurrent health checks and restores state even when observable errors', async () => {
    const pending$ = new Subject<GatewayHealthStatus>();
    paymentServiceMock.checkHealth.mockReturnValueOnce(pending$.asObservable());

    const firstCall = facade.verifyStagingHealth('https://draft.example/api', 'draft_tok');
    expect(facade.checkingHealth()).toBe(true);

    const ignoredCall = await facade.verifyStagingHealth('https://other.example/api', 'other_tok');
    expect(ignoredCall).toBeUndefined();
    expect(paymentServiceMock.checkHealth).toHaveBeenCalledTimes(1);

    pending$.complete();
    await expect(firstCall).rejects.toThrow();
    expect(facade.checkingHealth()).toBe(false);
    expect(facade.baseUrl()).toBe(DEFAULT_GATEWAY_BASE_URL);

    paymentServiceMock.checkHealth.mockReturnValueOnce(throwError(() => new Error('boom')));
    await expect(facade.verifyStagingHealth('https://err.example/api', 'err_tok')).rejects.toThrow('boom');
    expect(facade.checkingHealth()).toBe(false);
    expect(facade.baseUrl()).toBe(DEFAULT_GATEWAY_BASE_URL);
  });
});
