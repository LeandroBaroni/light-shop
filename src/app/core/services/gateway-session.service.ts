import { computed, Service, signal } from '@angular/core';
import { GatewayHealthStatus, GatewayMode } from '@interfaces/payment.interface';

export const DEFAULT_GATEWAY_BASE_URL = 'https://www.juntosefaz.com.br/gateway/api/v1';

@Service()
export class GatewaySessionService {
  // Token mantido exclusivamente em memória durante a sessão atual.
  // Nunca é persistido em localStorage, sessionStorage, cookies ou logs.
  private readonly tokenSignal = signal<string>('');
  private readonly modeSignal = signal<GatewayMode>('mock');
  private readonly baseUrlSignal = signal<string>(DEFAULT_GATEWAY_BASE_URL);
  private readonly healthStatusSignal = signal<GatewayHealthStatus | undefined>(undefined);

  readonly mode = this.modeSignal.asReadonly();
  readonly baseUrl = this.baseUrlSignal.asReadonly();
  readonly healthStatus = this.healthStatusSignal.asReadonly();
  readonly hasToken = computed(() => this.tokenSignal().trim().length > 0);
  readonly isMockMode = computed(() => this.modeSignal() === 'mock');
  readonly isStagingMode = computed(() => this.modeSignal() === 'staging');
  readonly maskedToken = computed(() => {
    const raw = this.tokenSignal().trim();
    if (!raw) {
      return '';
    }
    if (raw.length <= 4) {
      return '••••';
    }
    return `••••••${raw.slice(-4)}`;
  });

  setToken(token: string): void {
    this.tokenSignal.set(token.trim());
  }

  clearToken(): void {
    this.tokenSignal.set('');
    if (this.modeSignal() === 'staging') {
      this.modeSignal.set('mock');
    }
  }

  setMode(mode: GatewayMode): void {
    this.modeSignal.set(mode);
  }

  setBaseUrl(url: string): void {
    const normalized = url.trim().replace(/\/+$/, '');
    this.baseUrlSignal.set(normalized || DEFAULT_GATEWAY_BASE_URL);
  }

  setHealthStatus(status: GatewayHealthStatus | undefined): void {
    this.healthStatusSignal.set(status);
  }

  getTokenForRequest(): string {
    return this.tokenSignal().trim();
  }
}
