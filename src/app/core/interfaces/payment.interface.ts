import { PaymentMethods } from '@typings/paymentMethods';

export type GatewayMode = 'mock' | 'staging';
export type GatewaySource = 'staging' | 'mock';

export type PaymentLifecycleAction = 'confirm' | 'approve' | 'decline' | 'cancel' | 'expire' | 'retry';

export type PaymentUiState =
  'idle' | 'loading' | 'pending' | 'approved' | 'confirmed' | 'cancelled' | 'declined' | 'failed' | 'expired' | 'error';

export type GatewayErrorCode =
  'invalid_token' | 'invalid_amount' | 'rate_limit' | 'sandbox_unavailable' | 'request_error' | 'network_or_cors';

export interface GatewayHealthStatus {
  available: boolean;
  status: string;
  environment: string;
  checkedAt: string;
  message: string;
  source: GatewaySource;
  errorCode?: GatewayErrorCode;
}

export interface CreateOrderPayload {
  amount: number;
  currency: 'BRL';
  reference: string;
  description: string;
  customer: {
    name: string;
    email: string;
  };
  metadata: Record<string, string | number | boolean>;
}

export interface CreatePaymentPayload {
  amount: number;
  currency: 'BRL';
  reference: string;
  method: PaymentMethods;
  name: string;
  email: string;
  description: string;
  metadata: Record<string, string | number | boolean>;
}

export interface PaymentTransaction {
  id: string;
  orderId?: string;
  status: string;
  amount: number;
  currency: 'BRL';
  method: PaymentMethods;
  reference: string;
  environment: string;
  simulated: boolean;
  source: GatewaySource;
  pixCode?: string;
  createdAt: string;
  updatedAt?: string;
  customerName: string;
  customerEmail: string;
  description: string;
}

export interface GatewayError {
  code: GatewayErrorCode;
  httpStatus: number;
  message: string;
  guidance: string;
  retryable: boolean;
  suggestMock: boolean;
}

export interface GatewayConfigInput {
  mode: GatewayMode;
  baseUrl: string;
  token: string;
}

export interface GatewayConfigResult {
  mode: GatewayMode;
  baseUrl: string;
  hasToken: boolean;
}
