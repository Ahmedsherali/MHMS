import { PHONE_REGEX } from './constants';

export function validatePhone(phone) {
  try {
    if (!phone) return { valid: false, message: 'Phone number is required' };
    if (!PHONE_REGEX.test(phone)) {
      return { valid: false, message: 'Phone must match format XXXX-XXXXX (e.g. 1234-45678)' };
    }
    return { valid: true };
  } catch (error) {
    console.error('validatePhone error:', error);
    return { valid: false, message: 'Phone validation failed' };
  }
}

export function formatPhoneInput(value) {
  try {
    const digits = value.replace(/\D/g, '').slice(0, 9);
    if (digits.length <= 4) return digits;
    return `${digits.slice(0, 4)}-${digits.slice(4)}`;
  } catch (error) {
    console.error('formatPhoneInput error:', error);
    return value;
  }
}

export function validateGuestCount(count) {
  try {
    const n = Number(count);
    if (!Number.isInteger(n) || n <= 0) {
      return { valid: false, message: 'Guest count must be a positive integer' };
    }
    return { valid: true, value: n };
  } catch (error) {
    console.error('validateGuestCount error:', error);
    return { valid: false, message: 'Invalid guest count' };
  }
}

export function validateDiscount(percent) {
  try {
    const n = Number(percent ?? 0);
    if (Number.isNaN(n) || n < 0 || n > 100) {
      return { valid: false, message: 'Discount must be between 0 and 100' };
    }
    return { valid: true, value: n };
  } catch (error) {
    console.error('validateDiscount error:', error);
    return { valid: false, message: 'Invalid discount' };
  }
}
