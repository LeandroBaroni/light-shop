import { CurrencyPipe, DOCUMENT, NgOptimizedImage } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { email, form, FormField, hidden, minLength, required, submit, validate } from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import { GatewayConfigDialog } from '@components/gateway-config-dialog/gateway-config-dialog';
import { PaymentStatusCard } from '@components/payment-status-card/payment-status-card';
import { CheckoutErrorItem, CheckoutFormModel } from '@interfaces/checkout.interface';
import { DrawerOutput } from '@interfaces/drawer-output.interface';
import {
  CreatePaymentPayload,
  GatewayConfigResult,
  GatewayError,
  PaymentLifecycleAction,
  PaymentTransaction,
  PaymentUiState
} from '@interfaces/payment.interface';
import { ArrowLeft } from '@primeicons/angular/arrow-left';
import { CreditCard } from '@primeicons/angular/credit-card';
import { ExclamationTriangle } from '@primeicons/angular/exclamation-triangle';
import { Lock } from '@primeicons/angular/lock';
import { Qrcode } from '@primeicons/angular/qrcode';
import { CartService } from '@services/cart.service';
import { GatewaySessionService } from '@services/gateway-session.service';
import { PaymentService } from '@services/payment.service';
import {
  detectCardBrand,
  digitsOnly,
  formatCardExpiry,
  formatCardNumber,
  formatCpfCnpj,
  generateOrderReference
} from '@utils/formatters';
import { isValidCardExpiry, isValidCpfCnpj, isValidCvv, isValidLuhn } from '@utils/validators';
import { MessageService } from 'primeng/api';
import { ButtonDirective } from 'primeng/button';
import { InputText } from 'primeng/inputtext';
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

@Component({
  selector: 'app-checkout-page',
  imports: [
    CurrencyPipe,
    NgOptimizedImage,
    RouterLink,
    FormField,
    InputText,
    ButtonDirective,
    PaymentStatusCard,
    GatewayConfigDialog,
    ArrowLeft,
    CreditCard,
    ExclamationTriangle,
    Lock,
    Qrcode
  ],
  templateUrl: './checkout.page.html'
})
export class CheckoutPage {
  protected readonly cartService = inject(CartService);
  protected readonly gatewaySession = inject(GatewaySessionService);
  private readonly paymentService = inject(PaymentService);
  private readonly messageService = inject(MessageService);
  private readonly router = inject(Router);
  private readonly document = inject(DOCUMENT);

  protected readonly gatewayDialogOpen = signal(false);
  protected readonly uiState = signal<PaymentUiState>('idle');
  protected readonly isBusy = signal(false);
  protected readonly transaction = signal<PaymentTransaction | undefined>(undefined);
  protected readonly gatewayError = signal<GatewayError | undefined>(undefined);
  protected readonly showErrorSummary = signal(false);
  protected readonly copiedMessage = signal('');

  protected readonly checkoutModel = signal<CheckoutFormModel>({
    name: '',
    email: '',
    document: '',
    reference: generateOrderReference(),
    method: 'pix',
    card: {
      number: '',
      holder: '',
      expiry: '',
      cvv: ''
    }
  });

  protected readonly checkoutForm = form(this.checkoutModel, s => {
    required(s.name, { message: 'Informe seu nome completo.' });
    minLength(s.name, 3, { message: 'O nome deve ter pelo menos 3 caracteres.' });

    required(s.email, { message: 'Informe um endereço de e-mail.' });
    email(s.email, { message: 'Informe um endereço de e-mail válido.' });

    required(s.document, { message: 'Informe um CPF ou CNPJ fictício.' });
    validate(s.document, ({ value }) => {
      if (!value()) {
        return undefined;
      }
      return isValidCpfCnpj(value())
        ? undefined
        : { kind: 'cpfCnpj', message: 'Informe um CPF (11 dígitos) ou CNPJ (14 dígitos) válido.' };
    });

    required(s.reference, { message: 'Informe a referência do pedido.' });
    minLength(s.reference, 4, { message: 'A referência deve ter pelo menos 4 caracteres.' });

    hidden(s.card, { when: ({ valueOf }) => valueOf(s.method) === 'pix' });

    required(s.card.number, { message: 'Informe o número fictício do cartão.' });
    validate(s.card.number, ({ value }) => {
      if (!value()) {
        return undefined;
      }
      return isValidLuhn(value())
        ? undefined
        : { kind: 'luhn', message: 'Número de cartão inválido (verificação Luhn).' };
    });

    required(s.card.holder, { message: 'Informe o nome do titular fictício.' });
    minLength(s.card.holder, 3, { message: 'O nome do titular deve ter pelo menos 3 caracteres.' });

    required(s.card.expiry, { message: 'Informe a validade no formato MM/AA.' });
    validate(s.card.expiry, ({ value }) => {
      if (!value()) {
        return undefined;
      }
      return isValidCardExpiry(value())
        ? undefined
        : { kind: 'expiry', message: 'Use uma validade futura válida no formato MM/AA.' };
    });

    required(s.card.cvv, { message: 'Informe o CVV fictício (3 ou 4 dígitos).' });
    validate(s.card.cvv, ({ value }) => {
      if (!value()) {
        return undefined;
      }
      return isValidCvv(value()) ? undefined : { kind: 'cvv', message: 'O CVV deve conter 3 ou 4 dígitos numéricos.' };
    });
  });

  protected readonly cardBrand = computed(() => {
    const number = this.checkoutModel().card.number;
    return digitsOnly(number).length >= 4 ? detectCardBrand(number) : '';
  });

  protected readonly displayTotal = computed(() => {
    const tx = this.transaction();
    return tx && this.cartService.isEmpty() ? tx.amount : this.cartService.subtotal();
  });

  protected readonly errorSummary = computed<CheckoutErrorItem[]>(() => {
    const items: CheckoutErrorItem[] = [];
    const pushIfError = (fieldId: string, label: string, errors: readonly { message?: string }[]): void => {
      if (errors.length > 0) {
        items.push({ fieldId, label, message: errors[0].message ?? 'Valor inválido.' });
      }
    };

    pushIfError('buyer-name', 'Nome completo', this.checkoutForm.name().errors());
    pushIfError('buyer-email', 'E-mail', this.checkoutForm.email().errors());
    pushIfError('buyer-document', 'CPF/CNPJ fictício', this.checkoutForm.document().errors());
    pushIfError('order-reference', 'Referência do pedido', this.checkoutForm.reference().errors());

    if (!this.checkoutForm.card().hidden()) {
      pushIfError('card-number', 'Número do cartão', this.checkoutForm.card.number().errors());
      pushIfError('card-holder', 'Titular do cartão', this.checkoutForm.card.holder().errors());
      pushIfError('card-expiry', 'Validade', this.checkoutForm.card.expiry().errors());
      pushIfError('card-cvv', 'CVV', this.checkoutForm.card.cvv().errors());
    }

    return items;
  });

  protected isFieldInvalid(field: { touched(): boolean; errors(): readonly unknown[] }): boolean {
    return field.touched() && field.errors().length > 0;
  }

  protected onDocumentInput(event: Event): void {
    const target = event.target as HTMLInputElement;
    const formatted = formatCpfCnpj(target.value);
    target.value = formatted;
    this.checkoutModel.update(m => ({ ...m, document: formatted }));
  }

  protected onCardNumberInput(event: Event): void {
    const target = event.target as HTMLInputElement;
    const formatted = formatCardNumber(target.value);
    target.value = formatted;
    this.checkoutModel.update(m => ({ ...m, card: { ...m.card, number: formatted } }));
  }

  protected onCardExpiryInput(event: Event): void {
    const target = event.target as HTMLInputElement;
    const formatted = formatCardExpiry(target.value);
    target.value = formatted;
    this.checkoutModel.update(m => ({ ...m, card: { ...m.card, expiry: formatted } }));
  }

  protected onCardCvvInput(event: Event): void {
    const target = event.target as HTMLInputElement;
    const cleaned = digitsOnly(target.value).slice(0, 4);
    target.value = cleaned;
    this.checkoutModel.update(m => ({ ...m, card: { ...m.card, cvv: cleaned } }));
  }

  protected fillFictionalDemoData(): void {
    const futureYear = String((new Date().getFullYear() + 3) % 100).padStart(2, '0');
    this.checkoutModel.update(m => ({
      ...m,
      name: 'Maria Oliveira (Teste)',
      email: 'maria.teste@lightshop.example',
      document: '529.982.247-25',
      card: {
        number: '4111 1111 1111 1111',
        holder: 'MARIA OLIVEIRA TESTE',
        expiry: `12/${futureYear}`,
        cvv: '123'
      }
    }));
  }

  protected focusField(fieldId: string): void {
    this.document.getElementById(fieldId)?.focus();
  }

  protected onSubmit(event: Event): void {
    event.preventDefault();
    if (this.isBusy() || this.cartService.isEmpty()) {
      return;
    }

    this.showErrorSummary.set(true);
    void submit(this.checkoutForm, async () => {
      await this.executePaymentCreation();
    });
  }

  protected async onLifecycleAction(action: PaymentLifecycleAction): Promise<void> {
    const current = this.transaction();
    if (!current || this.isBusy()) {
      return;
    }

    this.isBusy.set(true);
    this.gatewayError.set(undefined);
    this.copiedMessage.set('');
    this.uiState.set('loading');

    try {
      const updated = await firstValueFrom(this.paymentService.runLifecycleAction(current.id, action, current));
      const nextState = this.mapStatusToUiState(updated.status);
      this.transaction.set(updated);
      this.uiState.set(nextState);

      const isFailureOutcome = nextState === 'declined' || nextState === 'failed' || nextState === 'expired';
      this.messageService.add({
        severity: isFailureOutcome ? 'error' : 'success',
        summary: isFailureOutcome ? 'Pagamento não concluído' : 'Status atualizado',
        detail: `Transação ${updated.id} atualizada para "${updated.status}".`
      });
    } catch (err) {
      const mapped = this.paymentService.normalizeGatewayError(err);
      this.gatewayError.set(mapped);
      this.uiState.set('error');
      this.messageService.add({
        severity: 'error',
        summary: 'Erro na ação do pagamento',
        detail: mapped.message
      });
    } finally {
      this.isBusy.set(false);
    }
  }

  protected async onCopyPix(code: string): Promise<void> {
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

    this.copiedMessage.set(
      copied ? 'Código Pix simulado copiado para a área de transferência.' : 'Selecione e copie o código manualmente.'
    );
  }

  protected onEditCheckout(): void {
    this.gatewayError.set(undefined);
    this.copiedMessage.set('');
    this.uiState.set('idle');
  }

  protected onSwitchToMock(): void {
    this.gatewaySession.setMode('mock');
    this.gatewayError.set(undefined);
    this.copiedMessage.set('');
    this.uiState.set('idle');
  }

  protected onNewOrder(): void {
    this.cartService.clear();
    this.transaction.set(undefined);
    this.gatewayError.set(undefined);
    this.copiedMessage.set('');
    this.showErrorSummary.set(false);
    this.uiState.set('idle');
    this.checkoutModel.set({
      name: '',
      email: '',
      document: '',
      reference: generateOrderReference(),
      method: 'pix',
      card: {
        number: '',
        holder: '',
        expiry: '',
        cvv: ''
      }
    });
    this.router.navigateByUrl('/');
  }

  protected onGatewayDialogClose(_event: DrawerOutput<GatewayConfigResult>): void {
    this.gatewayDialogOpen.set(false);
  }

  private async executePaymentCreation(): Promise<void> {
    if (this.isBusy()) {
      return;
    }

    const model = this.checkoutModel();
    const docDigits = digitsOnly(model.document);
    const itemsDescription = this.cartService
      .items()
      .map(item => `${item.quantity}x ${item.product.name}`)
      .join(', ');

    // Apenas metadados seguros são enviados — nunca PAN completo ou CVV.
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

    this.isBusy.set(true);
    this.gatewayError.set(undefined);
    this.copiedMessage.set('');
    this.uiState.set('loading');

    try {
      const tx = await firstValueFrom(this.paymentService.createOrderAndPayment(payload));
      this.transaction.set(tx);
      this.uiState.set(this.mapStatusToUiState(tx.status));
      this.messageService.add({
        severity: 'success',
        summary: 'Pagamento iniciado',
        detail: `Transação ${tx.id} criada (${tx.source === 'mock' ? 'Modo Mock Local' : 'Staging'}).`
      });
    } catch (err) {
      const mapped = this.paymentService.normalizeGatewayError(err);
      this.gatewayError.set(mapped);
      this.uiState.set('error');
      this.messageService.add({
        severity: 'error',
        summary: 'Erro ao iniciar pagamento',
        detail: mapped.message
      });
    } finally {
      this.isBusy.set(false);
    }
  }

  private mapStatusToUiState(status: string): PaymentUiState {
    return STATUS_TO_UI_STATE[status.toLowerCase()] ?? 'pending';
  }
}
