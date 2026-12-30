import { PaymentMethods } from '@typings/paymentMethods';

export interface CheckoutCardModel {
  number: string;
  holder: string;
  expiry: string;
  cvv: string;
}

export interface CheckoutFormModel {
  name: string;
  email: string;
  document: string;
  reference: string;
  method: PaymentMethods;
  card: CheckoutCardModel;
}

export interface CheckoutErrorItem {
  fieldId: string;
  label: string;
  message: string;
}
