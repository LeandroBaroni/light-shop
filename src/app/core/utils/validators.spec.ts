import {
  detectCardBrand,
  digitsOnly,
  formatCardExpiry,
  formatCardNumber,
  formatCpfCnpj,
  generateOrderReference
} from './formatters';
import {
  isPositiveFiniteAmount,
  isValidCardExpiry,
  isValidCnpj,
  isValidCpf,
  isValidCpfCnpj,
  isValidCvv,
  isValidLuhn
} from './validators';

describe('formatters', () => {
  it('removes non-digit characters', () => {
    expect(digitsOnly('123.456.789-01')).toBe('12345678901');
  });

  it('formats CPF up to 11 digits and CNPJ from 12 to 14 digits', () => {
    expect(formatCpfCnpj('52998224725')).toBe('529.982.247-25');
    expect(formatCpfCnpj('11222333000181')).toBe('11.222.333/0001-81');
    expect(formatCpfCnpj('1122233300018199')).toBe('11.222.333/0001-81');
  });

  it('formats card number in groups of 4 digits', () => {
    expect(formatCardNumber('4111111111111111')).toBe('4111 1111 1111 1111');
    expect(formatCardNumber('4111-1111-1111-1111')).toBe('4111 1111 1111 1111');
  });

  it('formats card expiry as MM/AA', () => {
    expect(formatCardExpiry('1229')).toBe('12/29');
    expect(formatCardExpiry('12')).toBe('12');
    expect(formatCardExpiry('1')).toBe('1');
  });

  it('detects common card brands', () => {
    expect(detectCardBrand('4111 1111')).toBe('Visa (fictício)');
    expect(detectCardBrand('5500 0000')).toBe('Mastercard (fictício)');
    expect(detectCardBrand('3782 8224')).toBe('Amex (fictício)');
  });

  it('generates readable order reference with date prefix', () => {
    const ref = generateOrderReference(new Date(2026, 11, 30));
    expect(ref).toMatch(/^LS-20261230-\d{4}$/);
  });
});

describe('validators', () => {
  it('validates CPF correctly', () => {
    expect(isValidCpf('529.982.247-25')).toBe(true);
    expect(isValidCpf('52998224725')).toBe(true);
    expect(isValidCpf('111.111.111-11')).toBe(false);
    expect(isValidCpf('529.982.247-24')).toBe(false);
    expect(isValidCpf('12345')).toBe(false);
  });

  it('validates CNPJ correctly', () => {
    expect(isValidCnpj('11.222.333/0001-81')).toBe(true);
    expect(isValidCnpj('11222333000181')).toBe(true);
    expect(isValidCnpj('00.000.000/0000-00')).toBe(false);
    expect(isValidCnpj('11.222.333/0001-82')).toBe(false);
  });

  it('validates CPF or CNPJ based on digit count', () => {
    expect(isValidCpfCnpj('529.982.247-25')).toBe(true);
    expect(isValidCpfCnpj('11.222.333/0001-81')).toBe(true);
    expect(isValidCpfCnpj('123.456.789-00')).toBe(false);
    expect(isValidCpfCnpj('123456789012')).toBe(false);
  });

  it('validates card number with Luhn algorithm', () => {
    expect(isValidLuhn('4111 1111 1111 1111')).toBe(true);
    expect(isValidLuhn('5555 5555 5555 4444')).toBe(true);
    expect(isValidLuhn('4111 1111 1111 1112')).toBe(false);
    expect(isValidLuhn('0000 0000 0000 0000')).toBe(false);
    expect(isValidLuhn('4111')).toBe(false);
  });

  it('validates card expiry MM/AA against reference date', () => {
    const refDate = new Date(2026, 11, 30); // Dez/2026
    expect(isValidCardExpiry('12/26', refDate)).toBe(true);
    expect(isValidCardExpiry('01/27', refDate)).toBe(true);
    expect(isValidCardExpiry('11/26', refDate)).toBe(false);
    expect(isValidCardExpiry('13/28', refDate)).toBe(false);
    expect(isValidCardExpiry('00/28', refDate)).toBe(false);
    expect(isValidCardExpiry('1228', refDate)).toBe(false);
  });

  it('validates CVV with 3 or 4 digits', () => {
    expect(isValidCvv('123')).toBe(true);
    expect(isValidCvv('1234')).toBe(true);
    expect(isValidCvv('12')).toBe(false);
    expect(isValidCvv('12345')).toBe(false);
    expect(isValidCvv('12a')).toBe(false);
  });

  it('validates positive finite amounts', () => {
    expect(isPositiveFiniteAmount(199.9)).toBe(true);
    expect(isPositiveFiniteAmount(0)).toBe(false);
    expect(isPositiveFiniteAmount(-10)).toBe(false);
    expect(isPositiveFiniteAmount(Number.NaN)).toBe(false);
    expect(isPositiveFiniteAmount(Number.POSITIVE_INFINITY)).toBe(false);
  });
});
