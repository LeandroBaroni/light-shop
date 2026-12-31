import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { CreatePaymentPayload, GatewayError, PaymentLifecycleAction } from '@interfaces/payment.interface';
import { firstValueFrom, throwError } from 'rxjs';
import { DEFAULT_GATEWAY_BASE_URL, GatewaySessionService } from './gateway-session.service';
import { PaymentService } from './payment.service';

const SAMPLE_PAYLOAD: CreatePaymentPayload = {
  amount: 289.9,
  currency: 'BRL',
  reference: 'LS-20261230-1001',
  method: 'pix',
  name: 'Ana Silva',
  email: 'ana@lightshop.example',
  description: 'Pedido LightShop (1x Teclado Mecânico Compacto K75)',
  metadata: {
    items_count: 1,
    document_type: 'CPF',
    pan: '4111111111111111',
    cvv: '123'
  }
};

describe('PaymentService', () => {
  let service: PaymentService;
  let session: GatewaySessionService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    service = TestBed.inject(PaymentService);
    session = TestBed.inject(GatewaySessionService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('checks GET /health with token and without token including non-record fallback', async () => {
    session.setToken('stg_token_abc');
    const promise = firstValueFrom(service.checkHealth());

    const req = httpMock.expectOne(`${DEFAULT_GATEWAY_BASE_URL}/health`);
    expect(req.request.method).toBe('GET');
    expect(req.request.headers.get('Authorization')).toBe('Bearer stg_token_abc');
    req.flush({ status: 'ok', environment: 'staging' });

    const health = await promise;
    expect(health.available).toBe(true);
    expect(health.environment).toBe('staging');
    expect(session.healthStatus()?.available).toBe(true);

    session.clearToken();
    const fallbackPromise = firstValueFrom(service.checkHealth());
    const fallbackReq = httpMock.expectOne(`${DEFAULT_GATEWAY_BASE_URL}/health`);
    expect(fallbackReq.request.headers.get('Authorization')).toBeNull();
    fallbackReq.flush('plain-text');

    const fallbackHealth = await fallbackPromise;
    expect(fallbackHealth.status).toBe('ok');
    expect(fallbackHealth.environment).toBe('staging');
  });

  it('maps health check 503 and CORS (status 0) errors cleanly', async () => {
    const firstPromise = firstValueFrom(service.checkHealth());
    httpMock
      .expectOne(`${DEFAULT_GATEWAY_BASE_URL}/health`)
      .flush({ error: 'sandbox_unavailable' }, { status: 503, statusText: 'Service Unavailable' });
    const unavailable = await firstPromise;
    expect(unavailable.available).toBe(false);
    expect(unavailable.errorCode).toBe('sandbox_unavailable');

    const secondPromise = firstValueFrom(service.checkHealth());
    httpMock.expectOne(`${DEFAULT_GATEWAY_BASE_URL}/health`).error(new ProgressEvent('error'));
    const cors = await secondPromise;
    expect(cors.available).toBe(false);
    expect(cors.errorCode).toBe('network_or_cors');
  });

  it('rejects non-positive or non-finite amount locally across create methods', async () => {
    session.setMode('staging');
    session.setToken('stg_token_abc');

    await expect(firstValueFrom(service.createPayment({ ...SAMPLE_PAYLOAD, amount: 0 }))).rejects.toMatchObject({
      code: 'invalid_amount',
      httpStatus: 422
    });

    await expect(
      firstValueFrom(service.createPayment({ ...SAMPLE_PAYLOAD, amount: Number.NaN }))
    ).rejects.toMatchObject({ code: 'invalid_amount', httpStatus: 422 });

    await expect(
      firstValueFrom(
        service.createOrder({
          amount: -5,
          currency: 'BRL',
          reference: 'REF-1',
          description: 'desc',
          customer: { name: 'Ana', email: 'ana@example.com' },
          metadata: {}
        })
      )
    ).rejects.toMatchObject({ code: 'invalid_amount', httpStatus: 422 });

    await expect(
      firstValueFrom(service.createOrderAndPayment({ ...SAMPLE_PAYLOAD, amount: Number.POSITIVE_INFINITY }))
    ).rejects.toMatchObject({ code: 'invalid_amount', httpStatus: 422 });
  });

  it('handles createOrder in mock and staging modes with id fallback and errors', async () => {
    session.setMode('mock');
    const mockOrder = await firstValueFrom(
      service.createOrder({
        amount: 100,
        currency: 'BRL',
        reference: 'REF-MOCK',
        description: 'desc',
        customer: { name: 'Ana', email: 'ana@example.com' },
        metadata: {}
      })
    );
    expect(mockOrder.id).toMatch(/^mock_ord_/);

    session.setMode('staging');
    session.setToken('stg_token');
    const fallbackPromise = firstValueFrom(
      service.createOrder({
        amount: 100,
        currency: 'BRL',
        reference: 'REF-FALLBACK',
        description: 'desc',
        customer: { name: 'Ana', email: 'ana@example.com' },
        metadata: {}
      })
    );
    httpMock.expectOne(`${DEFAULT_GATEWAY_BASE_URL}/orders`).flush({});
    expect((await fallbackPromise).id).toBe('REF-FALLBACK');

    const errorPromise = firstValueFrom(
      service.createOrder({
        amount: 100,
        currency: 'BRL',
        reference: 'REF-ERR',
        description: 'desc',
        customer: { name: 'Ana', email: 'ana@example.com' },
        metadata: {}
      })
    );
    httpMock.expectOne(`${DEFAULT_GATEWAY_BASE_URL}/orders`).flush('bad', { status: 400, statusText: 'Bad Request' });
    await expect(errorPromise).rejects.toMatchObject({ code: 'request_error', httpStatus: 400 });
  });

  it('sends POST /orders and POST /payments with Bearer header and sanitizes sensitive card metadata', async () => {
    session.setMode('staging');
    session.setToken('stg_token_xyz');

    const promise = firstValueFrom(service.createOrderAndPayment(SAMPLE_PAYLOAD));

    const orderReq = httpMock.expectOne(`${DEFAULT_GATEWAY_BASE_URL}/orders`);
    expect(orderReq.request.method).toBe('POST');
    expect(orderReq.request.headers.get('Authorization')).toBe('Bearer stg_token_xyz');
    expect(orderReq.request.body.metadata['pan']).toBeUndefined();
    expect(orderReq.request.body.metadata['cvv']).toBeUndefined();
    orderReq.flush({ id: 'ord_001' });

    const payReq = httpMock.expectOne(`${DEFAULT_GATEWAY_BASE_URL}/payments`);
    expect(payReq.request.method).toBe('POST');
    expect(payReq.request.headers.get('Authorization')).toBe('Bearer stg_token_xyz');
    expect(payReq.request.body.amount).toBe(289.9);
    expect(payReq.request.body.currency).toBe('BRL');
    expect(payReq.request.body.metadata['order_id']).toBe('ord_001');
    expect(payReq.request.body.metadata['pan']).toBeUndefined();
    expect(payReq.request.body.metadata['cvv']).toBeUndefined();

    payReq.flush({
      data: {
        id: 'pay_001',
        status: 'pending',
        environment: 'staging',
        simulated: true,
        pix_code: 'SIMULATED_PIX_NOT_PAYABLE_001'
      }
    });

    const tx = await promise;
    expect(tx.id).toBe('pay_001');
    expect(tx.orderId).toBe('ord_001');
    expect(tx.status).toBe('pending');
    expect(tx.source).toBe('staging');
    expect(tx.simulated).toBe(true);
    expect(tx.pixCode).toBe('SIMULATED_PIX_NOT_PAYABLE_001');
  });

  it('handles createOrderAndPayment mock mode, 404 fallback, gateway error rethrow, and unknown error normalization', async () => {
    session.setMode('mock');
    const mockTx = await firstValueFrom(service.createOrderAndPayment(SAMPLE_PAYLOAD));
    expect(mockTx.source).toBe('mock');

    session.setMode('staging');
    session.setToken('stg_token_xyz');

    const fallbackPromise = firstValueFrom(service.createOrderAndPayment(SAMPLE_PAYLOAD));
    httpMock
      .expectOne(`${DEFAULT_GATEWAY_BASE_URL}/orders`)
      .flush({ message: 'Not found' }, { status: 404, statusText: 'Not Found' });
    const payReq = httpMock.expectOne(`${DEFAULT_GATEWAY_BASE_URL}/payments`);
    payReq.flush({ payment: { method: 'credit_card', total: 150, is_simulated: false } });
    const fallbackTx = await fallbackPromise;
    expect(fallbackTx.method).toBe('credit_card');
    expect(fallbackTx.amount).toBe(150);
    expect(fallbackTx.simulated).toBe(false);
    expect(fallbackTx.id).toMatch(/^pay_/);

    const unknownMethodPromise = firstValueFrom(service.createPayment(SAMPLE_PAYLOAD));
    httpMock
      .expectOne(`${DEFAULT_GATEWAY_BASE_URL}/payments`)
      .flush({ order: { method: 'invalid_method', status: 'paid' } });
    const unknownMethodTx = await unknownMethodPromise;
    expect(unknownMethodTx.method).toBe('pix');
    expect(unknownMethodTx.status).toBe('paid');

    const gwErrPromise = firstValueFrom(service.createOrderAndPayment(SAMPLE_PAYLOAD));
    httpMock
      .expectOne(`${DEFAULT_GATEWAY_BASE_URL}/orders`)
      .flush({ message: 'Unauthorized' }, { status: 401, statusText: 'Unauthorized' });
    await expect(gwErrPromise).rejects.toMatchObject({ code: 'invalid_token', httpStatus: 401 });

    const spy = vi.spyOn(service, 'createOrder').mockReturnValueOnce(throwError(() => new Error('unexpected')));
    await expect(firstValueFrom(service.createOrderAndPayment(SAMPLE_PAYLOAD))).rejects.toMatchObject({
      code: 'request_error',
      httpStatus: 500
    });
    spy.mockRestore();
  });

  it('calls all 6 lifecycle endpoints in staging mode with and without fallbackContext', async () => {
    session.setMode('staging');
    session.setToken('stg_token_xyz');

    const actions: PaymentLifecycleAction[] = ['confirm', 'approve', 'decline', 'cancel', 'expire', 'retry'];
    for (const action of actions) {
      const promise = firstValueFrom(service.runLifecycleAction('pay_42', action));
      const req = httpMock.expectOne(`${DEFAULT_GATEWAY_BASE_URL}/payments/pay_42/${action}`);
      expect(req.request.method).toBe('POST');
      expect(req.request.headers.get('Authorization')).toBe('Bearer stg_token_xyz');
      req.flush({
        id: 'pay_42',
        status: action === 'retry' ? 'pending' : action,
        environment: 'staging',
        simulated: true
      });
      const result = await promise;
      expect(result.id).toBe('pay_42');
    }

    const withContextPromise = firstValueFrom(
      service.runLifecycleAction('pay_ctx', 'confirm', {
        id: 'pay_ctx',
        orderId: 'ord_ctx',
        status: 'pending',
        amount: 50,
        currency: 'BRL',
        method: 'pix',
        reference: 'REF-CTX',
        environment: 'staging',
        simulated: true,
        source: 'staging',
        pixCode: 'PIX_OLD',
        createdAt: '2026-01-01T00:00:00.000Z',
        customerName: 'Ana',
        customerEmail: 'ana@example.com',
        description: 'Pedido'
      })
    );
    httpMock.expectOne(`${DEFAULT_GATEWAY_BASE_URL}/payments/pay_ctx/confirm`).flush({ status: 'confirmed' });
    const ctxResult = await withContextPromise;
    expect(ctxResult.id).toBe('pay_ctx');
    expect(ctxResult.pixCode).toBe('PIX_OLD');
    expect(ctxResult.createdAt).toBe('2026-01-01T00:00:00.000Z');
    expect(ctxResult.updatedAt).toBeDefined();

    const failPromise = firstValueFrom(service.runLifecycleAction('pay_err', 'approve'));
    httpMock
      .expectOne(`${DEFAULT_GATEWAY_BASE_URL}/payments/pay_err/approve`)
      .flush(null, { status: 500, statusText: 'Server Error' });
    await expect(failPromise).rejects.toMatchObject({ code: 'request_error', httpStatus: 500 });
  });

  it.each([
    [401, 'invalid_token', true],
    [422, 'invalid_amount', false],
    [429, 'rate_limit', false],
    [503, 'sandbox_unavailable', true],
    [400, 'request_error', false],
    [413, 'request_error', false],
    [500, 'request_error', true]
  ] as const)(
    'maps HTTP %i to error code %s with and without server detail',
    async (status, expectedCode, suggestMock) => {
      session.setMode('staging');
      session.setToken('stg_token_xyz');

      const withDetail = firstValueFrom(service.createPayment(SAMPLE_PAYLOAD));
      httpMock
        .expectOne(`${DEFAULT_GATEWAY_BASE_URL}/payments`)
        .flush({ message: `Erro ${status}` }, { status, statusText: 'Error' });

      let captured: GatewayError | undefined;
      try {
        await withDetail;
      } catch (err) {
        captured = err as GatewayError;
      }

      expect(captured?.code).toBe(expectedCode);
      expect(captured?.httpStatus).toBe(status);
      expect(captured?.suggestMock).toBe(suggestMock);

      const withoutDetail = firstValueFrom(service.createPayment(SAMPLE_PAYLOAD));
      httpMock.expectOne(`${DEFAULT_GATEWAY_BASE_URL}/payments`).flush(null, { status, statusText: 'Error' });
      await expect(withoutDetail).rejects.toMatchObject({ code: expectedCode, httpStatus: status });
    }
  );

  it('normalizes edge-case error payloads cleanly', () => {
    const existing: GatewayError = {
      code: 'rate_limit',
      httpStatus: 429,
      message: 'Already normalized',
      guidance: 'Wait',
      retryable: true,
      suggestMock: false
    };
    expect(service.normalizeGatewayError(existing)).toBe(existing);

    const nonHttp = service.normalizeGatewayError(new Error('raw error'));
    expect(nonHttp.code).toBe('request_error');
    expect(nonHttp.httpStatus).toBe(500);

    const longString = 'x'.repeat(250);
    const longStringErr = service.normalizeGatewayError(new HttpErrorResponse({ error: longString, status: 400 }));
    expect(longStringErr.message).toContain('HTTP 400');

    const longMsgErr = service.normalizeGatewayError(
      new HttpErrorResponse({ error: { message: longString }, status: 400 })
    );
    expect(longMsgErr.message).toContain('HTTP 400');

    const nanStatusErr = service.normalizeGatewayError(new HttpErrorResponse({ error: 123, status: Number.NaN }));
    expect(nanStatusErr.message).toContain('HTTP desconhecido');
  });

  it('runs transparent mock mode locally including missing transaction error and credit_card retry', async () => {
    session.setMode('mock');
    await expect(firstValueFrom(service.runLifecycleAction('mock_pay_missing', 'confirm'))).rejects.toMatchObject({
      code: 'request_error',
      httpStatus: 404
    });

    const created = await firstValueFrom(service.createPayment(SAMPLE_PAYLOAD));
    expect(created.source).toBe('mock');
    expect(created.simulated).toBe(true);
    expect(created.environment).toBe('mock-local');
    expect(created.pixCode).toMatch(/^SIMULATED_PIX_NOT_PAYABLE_/);

    const declined = await firstValueFrom(service.runLifecycleAction(created.id, 'decline', created));
    expect(declined.status).toBe('declined');

    const retried = await firstValueFrom(service.runLifecycleAction(created.id, 'retry', declined));
    expect(retried.status).toBe('pending');
    expect(retried.pixCode).toMatch(/^SIMULATED_PIX_NOT_PAYABLE_/);

    const approved = await firstValueFrom(service.runLifecycleAction(created.id, 'approve', retried));
    expect(approved.status).toBe('approved');
    expect(approved.source).toBe('mock');

    const cardTx = await firstValueFrom(service.createPayment({ ...SAMPLE_PAYLOAD, method: 'credit_card' }));
    expect(cardTx.pixCode).toBeUndefined();
    const cardRetry = await firstValueFrom(service.runLifecycleAction('mock_pay_external', 'retry', cardTx));
    expect(cardRetry.pixCode).toBeUndefined();
  });
});
