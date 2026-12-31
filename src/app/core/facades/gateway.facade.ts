import { inject, Service, signal } from '@angular/core';
import { GatewayConfigInput, GatewayConfigResult, GatewayHealthStatus } from '@interfaces/payment.interface';
import { DEFAULT_GATEWAY_BASE_URL, GatewaySessionService } from '@services/gateway-session.service';
import { PaymentService } from '@services/payment.service';
import { MessageService } from 'primeng/api';
import { firstValueFrom } from 'rxjs';

@Service()
export class GatewayFacade {
  private readonly gatewaySession = inject(GatewaySessionService);
  private readonly paymentService = inject(PaymentService);
  private readonly messageService = inject(MessageService);

  private readonly checkingHealthSignal = signal(false);

  readonly defaultBaseUrl = DEFAULT_GATEWAY_BASE_URL;
  readonly mode = this.gatewaySession.mode;
  readonly baseUrl = this.gatewaySession.baseUrl;
  readonly healthStatus = this.gatewaySession.healthStatus;
  readonly hasToken = this.gatewaySession.hasToken;
  readonly isMockMode = this.gatewaySession.isMockMode;
  readonly isStagingMode = this.gatewaySession.isStagingMode;
  readonly maskedToken = this.gatewaySession.maskedToken;
  readonly checkingHealth = this.checkingHealthSignal.asReadonly();

  getTokenSnapshot(): string {
    return this.gatewaySession.getTokenForRequest();
  }

  applyConfig(config: GatewayConfigInput): GatewayConfigResult {
    this.gatewaySession.setBaseUrl(config.baseUrl);
    this.gatewaySession.setToken(config.token);
    this.gatewaySession.setMode(config.mode);
    return {
      mode: this.gatewaySession.mode(),
      baseUrl: this.gatewaySession.baseUrl(),
      hasToken: this.gatewaySession.hasToken()
    };
  }

  clearToken(): void {
    this.gatewaySession.clearToken();
  }

  switchToMockMode(): void {
    this.gatewaySession.setMode('mock');
  }

  async verifyStagingHealth(draftBaseUrl: string, draftToken: string): Promise<GatewayHealthStatus | undefined> {
    if (this.checkingHealthSignal()) {
      return undefined;
    }

    this.checkingHealthSignal.set(true);
    const previousUrl = this.gatewaySession.baseUrl();
    const previousToken = this.gatewaySession.getTokenForRequest();
    this.gatewaySession.setBaseUrl(draftBaseUrl);
    if (draftToken.trim()) {
      this.gatewaySession.setToken(draftToken);
    }

    try {
      const health = await firstValueFrom(this.paymentService.checkHealth());
      this.messageService.add({
        severity: health.available ? 'success' : 'error',
        summary: health.available ? 'Staging disponível' : 'Falha ao consultar Staging',
        detail: health.message
      });
      return health;
    } finally {
      this.gatewaySession.setBaseUrl(previousUrl);
      this.gatewaySession.setToken(previousToken);
      this.checkingHealthSignal.set(false);
    }
  }
}
