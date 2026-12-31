import { Component, computed, inject, model, output, signal } from '@angular/core';
import { GatewayFacade } from '@facades/gateway.facade';
import { DrawerOutput } from '@interfaces/drawer-output.interface';
import { GatewayConfigResult, GatewayMode } from '@interfaces/payment.interface';
import { CheckCircle } from '@primeicons/angular/check-circle';
import { ExclamationTriangle } from '@primeicons/angular/exclamation-triangle';
import { Eye } from '@primeicons/angular/eye';
import { EyeSlash } from '@primeicons/angular/eye-slash';
import { Lock } from '@primeicons/angular/lock';
import { Refresh } from '@primeicons/angular/refresh';
import { Shield } from '@primeicons/angular/shield';
import { Spinner } from '@primeicons/angular/spinner';
import { ButtonDirective, ButtonIcon } from 'primeng/button';
import { Dialog } from 'primeng/dialog';
import { InputText } from 'primeng/inputtext';

@Component({
  selector: 'app-gateway-config-dialog',
  imports: [
    Dialog,
    ButtonDirective,
    ButtonIcon,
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
  protected gatewayFacade = inject(GatewayFacade);

  protected defaultBaseUrl = this.gatewayFacade.defaultBaseUrl;
  protected draftMode = signal<GatewayMode>('mock');
  protected draftBaseUrl = signal(this.gatewayFacade.defaultBaseUrl);
  protected draftToken = signal('');
  protected showToken = signal(false);
  protected showMissingStagingTokenWarning = computed(
    () => this.draftMode() === 'staging' && this.draftToken().trim().length === 0
  );
  private closeEmitted = false;

  visible = model(false);
  closeEvent = output<DrawerOutput<GatewayConfigResult>>();

  onDialogShow(): void {
    this.closeEmitted = false;
    this.draftMode.set(this.gatewayFacade.mode());
    this.draftBaseUrl.set(this.gatewayFacade.baseUrl());
    this.draftToken.set(this.gatewayFacade.getTokenSnapshot());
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
    this.gatewayFacade.clearToken();
    this.draftMode.set('mock');
  }

  async verifyStagingHealth(): Promise<void> {
    await this.gatewayFacade.verifyStagingHealth(this.draftBaseUrl(), this.draftToken());
  }

  saveConfig(): void {
    const result = this.gatewayFacade.applyConfig({
      mode: this.draftMode(),
      baseUrl: this.draftBaseUrl(),
      token: this.draftToken()
    });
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
