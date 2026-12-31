import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import {
  CreateOrderPayload,
  CreatePaymentPayload,
  GatewayError,
  GatewayHealthStatus,
  PaymentLifecycleAction,
  PaymentTransaction
} from '@interfaces/payment.interface';
import { PaymentMethods } from '@typings/paymentMethods';
import { isPositiveFiniteAmount } from '@utils/validators';
import { catchError, map, Observable, of, switchMap, throwError } from 'rxjs';
import { GatewaySessionService } from './gateway-session.service';

const MOCK_STATUS_BY_ACTION: Record<PaymentLifecycleAction, string> = {
  confirm: 'confirmed',
  approve: 'approved',
  decline: 'declined',
  cancel: 'cancelled',
  expire: 'expired',
  retry: 'pending'
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readString(source: Record<string, unknown>, keys: readonly string[]): string | undefined {
  for (const key of keys) {
    const value = source[key];
    if (typeof value === 'string' && value.trim().length > 0) {
      return value;
    }
  }
  return undefined;
}

function readNumber(source: Record<string, unknown>, keys: readonly string[]): number | undefined {
  for (const key of keys) {
    const value = source[key];
    if (typeof value === 'number' && Number.isFinite(value)) {
      return value;
    }
  }
  return undefined;
}

function readBoolean(source: Record<string, unknown>, keys: readonly string[]): boolean | undefined {
  for (const key of keys) {
    const value = source[key];
    if (typeof value === 'boolean') {
      return value;
    }
  }
  return undefined;
}

function unwrapEnvelope(raw: unknown): Record<string, unknown> {
  if (!isRecord(raw)) {
    return {};
  }
  const nested = raw['data'] ?? raw['payment'] ?? raw['order'];
  if (isRecord(nested)) {
    return { ...raw, ...nested };
  }
  return raw;
}

@Service()
export class PaymentService {
  private readonly http = inject(HttpClient);
  private readonly session = inject(GatewaySessionService);
  private readonly mockTransactions = new Map<string, PaymentTransaction>();

  checkHealth(): Observable<GatewayHealthStatus> {
    const url = `${this.session.baseUrl()}/health`;
    return this.http.get<unknown>(url, { headers: this.buildHeaders(false) }).pipe(
      map(raw => {
        const data = unwrapEnvelope(raw);
        const statusText = readString(data, ['status', 'state']) ?? 'ok';
        const environment = readString(data, ['environment', 'env']) ?? 'staging';
        const result: GatewayHealthStatus = {
          available: true,
          status: statusText,
          environment,
          checkedAt: new Date().toISOString(),
          message: `Ambiente ${environment} respondeu com status "${statusText}".`,
          source: 'staging'
        };
        this.session.setHealthStatus(result);
        return result;
      }),
      catchError((error: unknown) => {
        const mapped = this.normalizeGatewayError(error);
        const result: GatewayHealthStatus = {
          available: false,
          status: mapped.code,
          environment: 'staging',
          checkedAt: new Date().toISOString(),
          message: `${mapped.message} ${mapped.guidance}`,
          source: 'staging',
          errorCode: mapped.code
        };
        this.session.setHealthStatus(result);
        return of(result);
      })
    );
  }

  createOrder(payload: CreateOrderPayload): Observable<{ id: string; raw: unknown }> {
    if (!isPositiveFiniteAmount(payload.amount)) {
      return throwError(() => this.createLocalInvalidAmountError());
    }

    if (this.session.isMockMode()) {
      const id = this.generateMockId('mock_ord');
      return of({
        id,
        raw: { id, reference: payload.reference, environment: 'mock-local', simulated: true }
      });
    }

    const url = `${this.session.baseUrl()}/orders`;
    return this.http.post<unknown>(url, payload, { headers: this.buildHeaders(true) }).pipe(
      map(raw => {
        const data = unwrapEnvelope(raw);
        const id = readString(data, ['id', 'order_id', 'orderId']) ?? payload.reference;
        return { id, raw };
      }),
      catchError((error: unknown) => throwError(() => this.normalizeGatewayError(error)))
    );
  }

  createPayment(payload: CreatePaymentPayload, orderId?: string): Observable<PaymentTransaction> {
    if (!isPositiveFiniteAmount(payload.amount)) {
      return throwError(() => this.createLocalInvalidAmountError());
    }

    const safeMetadata = this.sanitizeMetadata(payload.metadata, orderId);

    if (this.session.isMockMode()) {
      const transaction = this.buildMockTransaction({ ...payload, metadata: safeMetadata }, orderId);
      this.mockTransactions.set(transaction.id, transaction);
      return of(transaction);
    }

    const url = `${this.session.baseUrl()}/payments`;
    const body: CreatePaymentPayload = {
      ...payload,
      currency: 'BRL',
      metadata: safeMetadata
    };

    return this.http.post<unknown>(url, body, { headers: this.buildHeaders(true) }).pipe(
      map(raw => this.normalizePaymentResponse(raw, body, orderId)),
      catchError((error: unknown) => throwError(() => this.normalizeGatewayError(error)))
    );
  }

  createOrderAndPayment(payload: CreatePaymentPayload): Observable<PaymentTransaction> {
    if (!isPositiveFiniteAmount(payload.amount)) {
      return throwError(() => this.createLocalInvalidAmountError());
    }

    if (this.session.isMockMode()) {
      const orderId = this.generateMockId('mock_ord');
      return this.createPayment(payload, orderId);
    }

    const orderPayload: CreateOrderPayload = {
      amount: payload.amount,
      currency: 'BRL',
      reference: payload.reference,
      description: payload.description,
      customer: {
        name: payload.name,
        email: payload.email
      },
      metadata: this.sanitizeMetadata(payload.metadata)
    };

    return this.createOrder(orderPayload).pipe(
      switchMap(order => this.createPayment(payload, order.id)),
      catchError((error: unknown) => {
        // Se /orders não estiver habilitado (404), tenta criar diretamente em /payments.
        if (this.isGatewayError(error) && error.httpStatus === 404) {
          return this.createPayment(payload);
        }
        return throwError(() => (this.isGatewayError(error) ? error : this.normalizeGatewayError(error)));
      })
    );
  }

  runLifecycleAction(
    paymentId: string,
    action: PaymentLifecycleAction,
    fallbackContext?: PaymentTransaction
  ): Observable<PaymentTransaction> {
    if (this.session.isMockMode() || paymentId.startsWith('mock_pay_')) {
      const existing = this.mockTransactions.get(paymentId) ?? fallbackContext;
      if (!existing) {
        return throwError(
          () =>
            ({
              code: 'request_error',
              httpStatus: 404,
              message: 'Pagamento simulado não encontrado na sessão atual.',
              guidance: 'Inicie um novo pedido no checkout.',
              retryable: false,
              suggestMock: false
            }) satisfies GatewayError
        );
      }

      const nextStatus = MOCK_STATUS_BY_ACTION[action];
      const nextPixCode =
        existing.method === 'pix' && action === 'retry'
          ? `SIMULATED_PIX_NOT_PAYABLE_MOCK_${Date.now()}`
          : existing.pixCode;

      const updated: PaymentTransaction = {
        ...existing,
        status: nextStatus,
        simulated: true,
        source: 'mock',
        environment: 'mock-local',
        pixCode: nextPixCode,
        updatedAt: new Date().toISOString()
      };
      this.mockTransactions.set(updated.id, updated);
      return of(updated);
    }

    const url = `${this.session.baseUrl()}/payments/${encodeURIComponent(paymentId)}/${action}`;
    return this.http.post<unknown>(url, {}, { headers: this.buildHeaders(true) }).pipe(
      map(raw => {
        const fallbackPayload: CreatePaymentPayload = {
          amount: fallbackContext?.amount ?? 0,
          currency: 'BRL',
          reference: fallbackContext?.reference ?? paymentId,
          method: fallbackContext?.method ?? 'pix',
          name: fallbackContext?.customerName ?? '',
          email: fallbackContext?.customerEmail ?? '',
          description: fallbackContext?.description ?? '',
          metadata: {}
        };
        const normalized = this.normalizePaymentResponse(raw, fallbackPayload, fallbackContext?.orderId, paymentId);
        return {
          ...normalized,
          pixCode: normalized.pixCode ?? fallbackContext?.pixCode,
          createdAt: fallbackContext?.createdAt ?? normalized.createdAt,
          updatedAt: normalized.updatedAt ?? new Date().toISOString()
        };
      }),
      catchError((error: unknown) => throwError(() => this.normalizeGatewayError(error)))
    );
  }

  normalizeGatewayError(error: unknown): GatewayError {
    if (this.isGatewayError(error)) {
      return error;
    }

    if (error instanceof HttpErrorResponse) {
      const serverDetail = this.extractSafeErrorDetail(error.error);

      if (error.status === 0) {
        return {
          code: 'network_or_cors',
          httpStatus: 0,
          message: 'Falha de rede ou bloqueio de CORS ao acessar a gateway Staging pelo navegador.',
          guidance:
            'Verifique sua conexão e a política de CORS do ambiente ou alterne para o Modo Mock Local para continuar a demonstração.',
          retryable: true,
          suggestMock: true
        };
      }

      if (error.status === 401) {
        return {
          code: 'invalid_token',
          httpStatus: 401,
          message: serverDetail ?? 'Token de staging inválido ou ausente (invalid_token).',
          guidance: 'Revise o Bearer token configurado na sessão em memória ou utilize o Modo Mock Local.',
          retryable: false,
          suggestMock: true
        };
      }

      if (error.status === 422) {
        return {
          code: 'invalid_amount',
          httpStatus: 422,
          message: serverDetail ?? 'Valor ou payload rejeitado pela gateway (invalid_amount).',
          guidance: 'Confirme se o valor total é positivo e finito e revise os dados informados no checkout.',
          retryable: false,
          suggestMock: false
        };
      }

      if (error.status === 429) {
        return {
          code: 'rate_limit',
          httpStatus: 429,
          message: serverDetail ?? 'Limite de requisições atingido no ambiente Staging (429).',
          guidance: 'Aguarde alguns instantes antes de tentar novamente.',
          retryable: true,
          suggestMock: false
        };
      }

      if (error.status === 503) {
        return {
          code: 'sandbox_unavailable',
          httpStatus: 503,
          message:
            serverDetail ?? 'O ambiente Staging/Sandbox está temporariamente indisponível (sandbox_unavailable).',
          guidance: 'Tente novamente em instantes ou alterne para o Modo Mock Local para testar o fluxo visual.',
          retryable: true,
          suggestMock: true
        };
      }

      return {
        code: 'request_error',
        httpStatus: error.status,
        message: serverDetail ?? `Erro ao processar requisição na gateway (HTTP ${error.status || 'desconhecido'}).`,
        guidance:
          error.status >= 500
            ? 'Erro interno temporário no ambiente Staging. Tente novamente em instantes.'
            : 'Revise os dados enviados e tente novamente.',
        retryable: error.status >= 500,
        suggestMock: error.status >= 500
      };
    }

    return {
      code: 'request_error',
      httpStatus: 500,
      message: 'Ocorreu um erro inesperado ao comunicar com a gateway.',
      guidance: 'Tente novamente ou alterne para o Modo Mock Local.',
      retryable: true,
      suggestMock: true
    };
  }

  private buildHeaders(includeJson: boolean): HttpHeaders {
    let headers = new HttpHeaders();
    if (includeJson) {
      headers = headers.set('Content-Type', 'application/json');
    }
    const token = this.session.getTokenForRequest();
    if (token) {
      headers = headers.set('Authorization', `Bearer ${token}`);
    }
    return headers;
  }

  private normalizePaymentResponse(
    raw: unknown,
    payload: CreatePaymentPayload,
    orderId?: string,
    fallbackId?: string
  ): PaymentTransaction {
    const data = unwrapEnvelope(raw);
    const id = readString(data, ['id', 'payment_id', 'paymentId']) ?? fallbackId ?? `pay_${Date.now()}`;
    const rawStatus = readString(data, ['status', 'state']) ?? 'pending';
    const amount = readNumber(data, ['amount', 'total']) ?? payload.amount;
    const rawMethod = readString(data, ['method', 'payment_method', 'paymentMethod']);
    const method: PaymentMethods = rawMethod === 'pix' || rawMethod === 'credit_card' ? rawMethod : payload.method;
    const environment = readString(data, ['environment', 'env']) ?? 'staging';
    const simulated = readBoolean(data, ['simulated', 'is_simulated', 'sandbox']) ?? true;
    const pixCode = readString(data, ['pix_code', 'pixCode', 'qr_code', 'qrCode']);
    const resolvedOrderId = readString(data, ['order_id', 'orderId']) ?? orderId;
    const createdAt = readString(data, ['created_at', 'createdAt']) ?? new Date().toISOString();
    const updatedAt = readString(data, ['updated_at', 'updatedAt']);

    return {
      id,
      orderId: resolvedOrderId,
      status: rawStatus.toLowerCase(),
      amount,
      currency: 'BRL',
      method,
      reference: readString(data, ['reference']) ?? payload.reference,
      environment,
      simulated,
      source: 'staging',
      pixCode,
      createdAt,
      updatedAt,
      customerName: readString(data, ['name', 'customer_name']) ?? payload.name,
      customerEmail: readString(data, ['email', 'customer_email']) ?? payload.email,
      description: readString(data, ['description']) ?? payload.description
    };
  }

  private buildMockTransaction(payload: CreatePaymentPayload, orderId?: string): PaymentTransaction {
    const id = this.generateMockId('mock_pay');
    const now = new Date().toISOString();
    const suffix = `${Date.now().toString(36).toUpperCase()}_${payload.reference.replace(/[^A-Za-z0-9]/g, '')}`;

    return {
      id,
      orderId,
      status: 'pending',
      amount: payload.amount,
      currency: 'BRL',
      method: payload.method,
      reference: payload.reference,
      environment: 'mock-local',
      simulated: true,
      source: 'mock',
      pixCode: payload.method === 'pix' ? `SIMULATED_PIX_NOT_PAYABLE_MOCK_${suffix}` : undefined,
      createdAt: now,
      updatedAt: now,
      customerName: payload.name,
      customerEmail: payload.email,
      description: payload.description
    };
  }

  private sanitizeMetadata(
    metadata: Record<string, string | number | boolean>,
    orderId?: string
  ): Record<string, string | number | boolean> {
    const forbidden = new Set(['card_number', 'cardNumber', 'pan', 'cvv', 'security_code', 'token']);
    const clean: Record<string, string | number | boolean> = {};
    for (const [key, value] of Object.entries(metadata)) {
      if (!forbidden.has(key)) {
        clean[key] = value;
      }
    }
    if (orderId) {
      clean['order_id'] = orderId;
    }
    return clean;
  }

  private extractSafeErrorDetail(body: unknown): string | undefined {
    if (typeof body === 'string') {
      const trimmed = body.trim();
      return trimmed.length > 0 && trimmed.length <= 200 ? trimmed : undefined;
    }
    if (!isRecord(body)) {
      return undefined;
    }
    const message = readString(body, ['message', 'error_description', 'detail', 'error']);
    if (!message || message.length > 200) {
      return undefined;
    }
    return message;
  }

  private createLocalInvalidAmountError(): GatewayError {
    return {
      code: 'invalid_amount',
      httpStatus: 422,
      message: 'Valor total inválido: informe um montante positivo e finito em BRL.',
      guidance: 'Adicione produtos válidos ao carrinho antes de finalizar o pedido.',
      retryable: false,
      suggestMock: false
    };
  }

  private generateMockId(prefix: string): string {
    const randomPart = Math.random().toString(36).slice(2, 8);
    return `${prefix}_${Date.now().toString(36)}_${randomPart}`;
  }

  private isGatewayError(error: unknown): error is GatewayError {
    return (
      isRecord(error) &&
      typeof error['code'] === 'string' &&
      typeof error['httpStatus'] === 'number' &&
      typeof error['message'] === 'string'
    );
  }
}
