import { CurrencyPipe } from '@angular/common';
import { Component, computed, input, output } from '@angular/core';
import {
  GatewayError,
  PaymentLifecycleAction,
  PaymentTransaction,
  PaymentUiState
} from '@interfaces/payment.interface';
import { Ban } from '@primeicons/angular/ban';
import { Check } from '@primeicons/angular/check';
import { CheckCircle } from '@primeicons/angular/check-circle';
import { Clock } from '@primeicons/angular/clock';
import { Copy } from '@primeicons/angular/copy';
import { ExclamationCircle } from '@primeicons/angular/exclamation-circle';
import { ExclamationTriangle } from '@primeicons/angular/exclamation-triangle';
import { Refresh } from '@primeicons/angular/refresh';
import { Spinner } from '@primeicons/angular/spinner';
import { TimesCircle } from '@primeicons/angular/times-circle';
import { ButtonDirective } from 'primeng/button';

@Component({
  selector: 'app-payment-status-card',
  imports: [
    CurrencyPipe,
    ButtonDirective,
    Ban,
    Check,
    CheckCircle,
    Clock,
    Copy,
    ExclamationCircle,
    ExclamationTriangle,
    Refresh,
    Spinner,
    TimesCircle
  ],
  templateUrl: './payment-status-card.component.html'
})
export class PaymentStatusCard {
  readonly uiState = input.required<PaymentUiState>();
  readonly transaction = input<PaymentTransaction | undefined>(undefined);
  readonly error = input<GatewayError | undefined>(undefined);
  readonly busy = input(false);
  readonly copiedMessage = input('');

  readonly lifecycleAction = output<PaymentLifecycleAction>();
  readonly copyPix = output<string>();
  readonly newOrder = output<void>();
  readonly editCheckout = output<void>();
  readonly switchToMock = output<void>();
  readonly openGatewayConfig = output<void>();

  protected readonly failureTitle = computed(() => {
    switch (this.uiState()) {
      case 'declined':
        return 'Pagamento recusado';
      case 'expired':
        return 'Pagamento expirado';
      case 'failed':
        return 'Falha no pagamento';
      default:
        return 'Erro ao processar requisição';
    }
  });

  protected readonly failureDescription = computed(() => {
    const err = this.error();
    if (err) {
      return err.message;
    }
    switch (this.uiState()) {
      case 'declined':
        return 'A transação foi recusada pela gateway de staging/simulação.';
      case 'expired':
        return 'O prazo deste pagamento expirou. Você pode tentar novamente com /retry.';
      default:
        return 'Não foi possível concluir o pagamento. Tente novamente ou ajuste os dados.';
    }
  });

  protected readonly liveMessage = computed(() => {
    switch (this.uiState()) {
      case 'loading':
        return 'Processando pagamento, aguarde.';
      case 'pending':
        return 'Pagamento iniciado e aguardando confirmação.';
      case 'approved':
        return 'Pagamento aprovado.';
      case 'confirmed':
        return 'Pagamento confirmado.';
      case 'cancelled':
        return 'Pagamento cancelado.';
      case 'declined':
      case 'expired':
      case 'failed':
      case 'error':
        return `${this.failureTitle()}: ${this.failureDescription()}`;
      default:
        return '';
    }
  });

  protected methodLabel(method: PaymentTransaction['method']): string {
    switch (method) {
      case 'pix':
        return 'Pix (simulado)';
      case 'credit_card':
        return 'Cartão de crédito (fictício)';
    }
  }
}
