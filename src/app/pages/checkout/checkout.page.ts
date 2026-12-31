import { CurrencyPipe, NgOptimizedImage } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { email, form, FormField, hidden, minLength, required, submit, validate } from '@angular/forms/signals';
import { RouterLink } from '@angular/router';
import { GatewayConfigDialog } from '@components/gateway-config-dialog/gateway-config-dialog';
import { PaymentStatusCard } from '@components/payment-status-card/payment-status-card';
import { CheckoutErrorItem, CheckoutFormModel } from '@interfaces/checkout.interface';
import { DrawerOutput } from '@interfaces/drawer-output.interface';
import { GatewayConfigResult, PaymentLifecycleAction } from '@interfaces/payment.interface';
import { ArrowLeft } from '@primeicons/angular/arrow-left';
import { CreditCard } from '@primeicons/angular/credit-card';
import { ExclamationTriangle } from '@primeicons/angular/exclamation-triangle';
import { Lock } from '@primeicons/angular/lock';
import { Qrcode } from '@primeicons/angular/qrcode';
import {
  detectCardBrand,
  digitsOnly,
  formatCardExpiry,
  formatCardNumber,
  formatCpfCnpj,
  generateOrderReference
} from '@utils/formatters';
import { isValidCardExpiry, isValidCpfCnpj, isValidCvv, isValidLuhn } from '@utils/validators';
import { ButtonDirective } from 'primeng/button';
import { InputText } from 'primeng/inputtext';
import { CheckoutFacade } from './facades/checkout.facade';

@Component({
  selector: 'app-checkout-page',
  providers: [CheckoutFacade],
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
  protected readonly checkoutFacade = inject(CheckoutFacade);

  protected readonly gatewayDialogOpen = signal(false);
  protected readonly showErrorSummary = signal(false);

  protected readonly checkoutModel = signal<CheckoutFormModel>(this.createInitialModel());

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

  protected readonly errorSummary = computed<CheckoutErrorItem[]>(() => {
    const items: CheckoutErrorItem[] = [];
    const pushIfError = (fieldId: string, label: string, errors: readonly { message?: string }[]): void => {
      if (errors.length > 0) {
        items.push({ fieldId, label, message: this.resolveErrorMessage(errors[0]) });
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

  protected resolveErrorMessage(error: { message?: string }): string {
    return error.message ?? 'Valor inválido.';
  }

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
    this.checkoutFacade.focusField(fieldId);
  }

  protected onSubmit(event: Event): void {
    event.preventDefault();
    if (this.checkoutFacade.isBusy() || this.checkoutFacade.isCartEmpty()) {
      return;
    }

    this.showErrorSummary.set(true);
    void submit(this.checkoutForm, async () => {
      await this.checkoutFacade.submitPayment(this.checkoutModel());
    });
  }

  protected async onLifecycleAction(action: PaymentLifecycleAction): Promise<void> {
    await this.checkoutFacade.runLifecycleAction(action);
  }

  protected async onCopyPix(code: string): Promise<void> {
    await this.checkoutFacade.copyPixCode(code);
  }

  protected onEditCheckout(): void {
    this.checkoutFacade.editCheckout();
  }

  protected onSwitchToMock(): void {
    this.checkoutFacade.switchToMockMode();
  }

  protected onNewOrder(): void {
    this.showErrorSummary.set(false);
    this.checkoutModel.set(this.createInitialModel());
    void this.checkoutFacade.startNewOrder();
  }

  protected onGatewayDialogClose(_event: DrawerOutput<GatewayConfigResult>): void {
    this.gatewayDialogOpen.set(false);
  }

  private createInitialModel(): CheckoutFormModel {
    return {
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
    };
  }
}
