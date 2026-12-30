import { Component, inject, model, output, signal } from '@angular/core';
import { CheckCircle } from '@primeicons/angular/check-circle';
import { ExclamationTriangle } from '@primeicons/angular/exclamation-triangle';
import { Eye } from '@primeicons/angular/eye';
import { EyeSlash } from '@primeicons/angular/eye-slash';
import { Lock } from '@primeicons/angular/lock';
import { Refresh } from '@primeicons/angular/refresh';
import { Shield } from '@primeicons/angular/shield';
import { Spinner } from '@primeicons/angular/spinner';
import { DrawerOutput } from '@interfaces/drawer-output.interface';
import { GatewayConfigResult, GatewayMode } from '@interfaces/payment.interface';
import { DEFAULT_GATEWAY_BASE_URL, GatewaySessionService } from '@services/gateway-session.service';
import { PaymentService } from '@services/payment.service';
import { MessageService } from 'primeng/api';
import { ButtonDirective } from 'primeng/button';
import { Dialog } from 'primeng/dialog';
import { InputText } from 'primeng/inputtext';
import { firstValueFrom } from 'rxjs';

@Component({
  selector: 'app-gateway-config-dialog',
  imports: [
    Dialog,
    ButtonDirective,
    InputText,
    CheckCircle,
    ExclamationTriangle,
    Eye,
    EyeSlash,
    Lock,
    Refresh,
    Shield,
    Spinner
  ],
  templateUrl: './gateway-config-dialog.component.html'
})
export class GatewayConfigDialog {
  protected readonly gatewaySession = inject(GatewaySessionService);
  private readonly paymentService = inject(PaymentService);
  private readonly messageService = inject(MessageService);

  protected readonly defaultBaseUrl = DEFAULT_GATEWAY_BASE_URL;
  protected readonly draftMode = signal<GatewayMode>('mock');
  protected readonly draftBaseUrl = signal(DEFAULT_GATEWAY_BASE_URL);
  protected readonly draftToken = signal('');
  protected readonly showToken = signal(false);
  protected readonly checkingHealth = signal(false);
  private closeEmitted = false;

  readonly visible = model(false);
  readonly closeEvent = output<DrawerOutput<GatewayConfigResult>>();

  onDialogShow(): void {
    this.closeEmitted = false;
    this.draftMode.set(this.gatewaySession.mode());
    this.draftBaseUrl.set(this.gatewaySession.baseUrl());
    this.draftToken.set(this.gatewaySession.getTokenForRequest());
    this.showToken.set(false);
  }

  onBaseUrlInput(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.draftBaseUrl.set(target.value);
  }

  onTokenInput(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.draftToken.set(target.value);
  }

  clearToken(): void {
    this.draftToken.set('');
    this.gatewaySession.clearToken();
    this.draftMode.set('mock');
  }

  async verifyStagingHealth(): Promise<void> {
    if (this.checkingHealth()) {
      return;
    }
    this.checkingHealth.set(true);
    const previousUrl = this.gatewaySession.baseUrl();
    const previousToken = this.gatewaySession.getTokenForRequest();
    this.gatewaySession.setBaseUrl(this.draftBaseUrl());
    if (this.draftToken().trim()) {
      this.gatewaySession.setToken(this.draftToken());
    }
    try {
      const health = await firstValueFrom(this.paymentService.checkHealth());
      this.messageService.add({
        severity: health.available ? 'success' : 'error',
        summary: health.available ? 'Staging disponível' : 'Falha ao consultar Staging',
        detail: health.message
      });
    } finally {
      this.gatewaySession.setBaseUrl(previousUrl);
      this.gatewaySession.setToken(previousToken);
      this.checkingHealth.set(false);
    }
  }

  saveConfig(): void {
    this.gatewaySession.setBaseUrl(this.draftBaseUrl());
    this.gatewaySession.setToken(this.draftToken());
    this.gatewaySession.setMode(this.draftMode());
    const result: GatewayConfigResult = {
      mode: this.gatewaySession.mode(),
      baseUrl: this.gatewaySession.baseUrl(),
      hasToken: this.gatewaySession.hasToken()
    };
    this.handleClose(true, result);
  }

  handleClose(confirmed = false, data?: GatewayConfigResult): void {
    if (this.closeEmitted) {
      this.visible.set(false);
      return;
    }
    this.closeEmitted = true;
    this.visible.set(false);
    this.closeEvent.emit({ confirmed, data });
  }
}
