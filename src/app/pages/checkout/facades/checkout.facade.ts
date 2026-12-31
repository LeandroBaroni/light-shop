import { DOCUMENT } from '@angular/common';
import { computed, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { CheckoutFormModel } from '@interfaces/checkout.interface';
import {
  CreatePaymentPayload,
  GatewayError,
  PaymentLifecycleAction,
  PaymentTransaction,
  PaymentUiState
} from '@interfaces/payment.interface';
import { CartService } from '@services/cart.service';
import { GatewaySessionService } from '@services/gateway-session.service';
import { PaymentService } from '@services/payment.service';
import { detectCardBrand, digitsOnly } from '@utils/formatters';
import { MessageService } from 'primeng/api';
import { firstValueFrom } from 'rxjs';

const STATUS_TO_UI_STATE: Record<string, PaymentUiState> = {
  pending: 'pending',
  processing: 'pending',
  awaiting_payment: 'pending',
  approved: 'approved',
  paid: 'approved',
  confirmed: 'confirmed',
  cancelled: 'cancelled',
  canceled: 'cancelled',
  declined: 'declined',
  rejected: 'declined',
  expired: 'expired',
  failed: 'failed',
  error: 'failed'
};

@Injectable()
export class CheckoutFacade {
  private readonly cartService = inject(CartService);
  private readonly gatewaySession = inject(GatewaySessionService);
  private readonly paymentService = inject(PaymentService);
  private readonly messageService = inject(MessageService);
  private readonly router = inject(Router);
  private readonly document = inject(DOCUMENT);

  private readonly uiStateSignal = signal<PaymentUiState>('idle');
  private readonly isBusySignal = signal(false);
  private readonly transactionSignal = signal<PaymentTransaction | undefined>(undefined);
  private readonly gatewayErrorSignal = signal<GatewayError | undefined>(undefined);
  private readonly copiedMessageSignal = signal('');

  readonly cartItems = this.cartService.items;
  readonly cartTotalItems = this.cartService.totalItems;
  readonly cartSubtotal = this.cartService.subtotal;
  readonly isCartEmpty = this.cartService.isEmpty;
  readonly isMockMode = this.gatewaySession.isMockMode;
  readonly uiState = this.uiStateSignal.asReadonly();
  readonly isBusy = this.isBusySignal.asReadonly();
  readonly transaction = this.transactionSignal.asReadonly();
  readonly gatewayError = this.gatewayErrorSignal.asReadonly();
  readonly copiedMessage = this.copiedMessageSignal.asReadonly();

  readonly displayTotal = computed(() => {
    const tx = this.transactionSignal();
    return tx && this.cartService.isEmpty() ? tx.amount : this.cartService.subtotal();
  });

  async submitPayment(model: CheckoutFormModel): Promise<void> {
    if (this.isBusySignal() || this.cartService.isEmpty()) {
      return;
    }

    const docDigits = digitsOnly(model.document);
    const itemsDescription = this.cartService
      .items()
      .map(item => `${item.quantity}x ${item.product.name}`)
      .join(', ');

    // Only non-sensitive metadata is sent — never full PAN or CVV.
    const metadata: Record<string, string | number | boolean> = {
      items_count: this.cartService.totalItems(),
      document_type: docDigits.length === 14 ? 'CNPJ' : 'CPF',
      store: 'light-shop'
    };

    if (model.method === 'credit_card') {
      const cardDigits = digitsOnly(model.card.number);
      metadata['card_last4'] = cardDigits.slice(-4);
      metadata['card_brand'] = detectCardBrand(model.card.number);
    }

    const payload: CreatePaymentPayload = {
      amount: this.cartService.subtotal(),
      currency: 'BRL',
      reference: model.reference.trim(),
      method: model.method,
      name: model.name.trim(),
      email: model.email.trim(),
      description: `Pedido LightShop (${itemsDescription})`,
      metadata
    };

    this.isBusySignal.set(true);
    this.gatewayErrorSignal.set(undefined);
    this.copiedMessageSignal.set('');
    this.uiStateSignal.set('loading');

    try {
      const tx = await firstValueFrom(this.paymentService.createOrderAndPayment(payload));
      this.transactionSignal.set(tx);
      this.uiStateSignal.set(this.mapStatusToUiState(tx.status));
      this.messageService.add({
        severity: 'success',
        summary: 'Pagamento iniciado',
        detail: `Transação ${tx.id} criada (${tx.source === 'mock' ? 'Modo Mock Local' : 'Staging'}).`
      });
    } catch (err) {
      const mapped = this.paymentService.normalizeGatewayError(err);
      this.gatewayErrorSignal.set(mapped);
      this.uiStateSignal.set('error');
      this.messageService.add({
        severity: 'error',
        summary: 'Erro ao iniciar pagamento',
        detail: mapped.message
      });
    } finally {
      this.isBusySignal.set(false);
    }
  }

  async runLifecycleAction(action: PaymentLifecycleAction): Promise<void> {
    const current = this.transactionSignal();
    if (!current || this.isBusySignal()) {
      return;
    }

    this.isBusySignal.set(true);
    this.gatewayErrorSignal.set(undefined);
    this.copiedMessageSignal.set('');
    this.uiStateSignal.set('loading');

    try {
      const updated = await firstValueFrom(this.paymentService.runLifecycleAction(current.id, action, current));
      const nextState = this.mapStatusToUiState(updated.status);
      this.transactionSignal.set(updated);
      this.uiStateSignal.set(nextState);

      const isFailureOutcome = nextState === 'declined' || nextState === 'failed' || nextState === 'expired';
      this.messageService.add({
        severity: isFailureOutcome ? 'error' : 'success',
        summary: isFailureOutcome ? 'Pagamento não concluído' : 'Status atualizado',
        detail: `Transação ${updated.id} atualizada para "${updated.status}".`
      });
    } catch (err) {
      const mapped = this.paymentService.normalizeGatewayError(err);
      this.gatewayErrorSignal.set(mapped);
      this.uiStateSignal.set('error');
      this.messageService.add({
        severity: 'error',
        summary: 'Erro na ação do pagamento',
        detail: mapped.message
      });
    } finally {
      this.isBusySignal.set(false);
    }
  }

  async copyPixCode(code: string): Promise<void> {
    let copied = false;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(code);
        copied = true;
      }
    } catch {
      copied = false;
    }

    if (!copied) {
      const textarea = this.document.createElement('textarea');
      textarea.value = code;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      this.document.body.appendChild(textarea);
      textarea.select();
      try {
        copied = this.document.execCommand('copy');
      } catch {
        copied = false;
      } finally {
        textarea.remove();
      }
    }

    this.copiedMessageSignal.set(
      copied ? 'Código Pix simulado copiado para a área de transferência.' : 'Selecione e copie o código manualmente.'
    );
  }

  editCheckout(): void {
    this.gatewayErrorSignal.set(undefined);
    this.copiedMessageSignal.set('');
    this.uiStateSignal.set('idle');
  }

  switchToMockMode(): void {
    this.gatewaySession.setMode('mock');
    this.gatewayErrorSignal.set(undefined);
    this.copiedMessageSignal.set('');
    this.uiStateSignal.set('idle');
  }

  startNewOrder(): Promise<boolean> {
    this.cartService.clear();
    this.resetState();
    return this.router.navigateByUrl('/');
  }

  focusField(fieldId: string): void {
    this.document.getElementById(fieldId)?.focus();
  }

  private resetState(): void {
    this.transactionSignal.set(undefined);
    this.gatewayErrorSignal.set(undefined);
    this.copiedMessageSignal.set('');
    this.uiStateSignal.set('idle');
  }

  private mapStatusToUiState(status: string): PaymentUiState {
    return STATUS_TO_UI_STATE[status.toLowerCase()] ?? 'pending';
  }
}
