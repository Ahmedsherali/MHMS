const PHONE_REGEX = /^\d{4}-\d{5}$/;
const VALID_SHIFTS = ['EVENING', 'NIGHT'];
const VALID_PACKAGE_TYPES = ['HALL_ONLY', 'HALL_WITH_CATERING'];
const VALID_EXPENSE_CATEGORIES = [
  'ELECTRICITY',
  'GAS',
  'WATER',
  'WEAR_TEAR',
  'MANAGER_WAGES',
  'WORKER_WAGES',
];
const VALID_EMPLOYEE_TYPES = ['PERMANENT', 'DAILY_WAGER'];

function validatePhone(phone) {
  try {
    if (!phone || typeof phone !== 'string') {
      return { valid: false, message: 'Phone number is required' };
    }
    if (!PHONE_REGEX.test(phone)) {
      return {
        valid: false,
        message: 'Phone must match format XXXX-XXXXX (e.g. 1234-45678)',
      };
    }
    return { valid: true };
  } catch (error) {
    console.error('Phone validation error:', error);
    return { valid: false, message: 'Phone validation failed' };
  }
}

function validateShift(shift) {
  try {
    if (!VALID_SHIFTS.includes(shift)) {
      return {
        valid: false,
        message: 'Shift must be EVENING (2-4 PM) or NIGHT (6-10 PM)',
      };
    }
    return { valid: true };
  } catch (error) {
    console.error('Shift validation error:', error);
    return { valid: false, message: 'Shift validation failed' };
  }
}

function validateGuestCount(guestCount) {
  try {
    const count = Number(guestCount);
    if (!Number.isInteger(count) || count <= 0) {
      return { valid: false, message: 'Guest count must be a positive integer' };
    }
    return { valid: true, value: count };
  } catch (error) {
    console.error('Guest count validation error:', error);
    return { valid: false, message: 'Guest count validation failed' };
  }
}

function validateDiscountPercent(discountPercent) {
  try {
    const percent = Number(discountPercent ?? 0);
    if (Number.isNaN(percent) || percent < 0 || percent > 100) {
      return { valid: false, message: 'Discount must be between 0 and 100' };
    }
    return { valid: true, value: percent };
  } catch (error) {
    console.error('Discount validation error:', error);
    return { valid: false, message: 'Discount validation failed' };
  }
}

function validatePackageType(packageType) {
  try {
    if (!VALID_PACKAGE_TYPES.includes(packageType)) {
      return {
        valid: false,
        message: 'Package type must be HALL_ONLY or HALL_WITH_CATERING',
      };
    }
    return { valid: true };
  } catch (error) {
    console.error('Package type validation error:', error);
    return { valid: false, message: 'Package type validation failed' };
  }
}

function validateExpenseCategory(category) {
  try {
    if (!VALID_EXPENSE_CATEGORIES.includes(category)) {
      return { valid: false, message: 'Invalid expense category' };
    }
    return { valid: true };
  } catch (error) {
    console.error('Expense category validation error:', error);
    return { valid: false, message: 'Expense category validation failed' };
  }
}

function validateEmployeeType(type) {
  try {
    if (!VALID_EMPLOYEE_TYPES.includes(type)) {
      return { valid: false, message: 'Employee type must be PERMANENT or DAILY_WAGER' };
    }
    return { valid: true };
  } catch (error) {
    console.error('Employee type validation error:', error);
    return { valid: false, message: 'Employee type validation failed' };
  }
}

function parseDateOnly(dateInput) {
  try {
    const date = new Date(dateInput);
    if (Number.isNaN(date.getTime())) {
      return { valid: false, message: 'Invalid date' };
    }
    const normalized = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
    return { valid: true, value: normalized };
  } catch (error) {
    console.error('Date parsing error:', error);
    return { valid: false, message: 'Date parsing failed' };
  }
}

module.exports = {
  PHONE_REGEX,
  VALID_SHIFTS,
  VALID_PACKAGE_TYPES,
  VALID_EXPENSE_CATEGORIES,
  VALID_EMPLOYEE_TYPES,
  validatePhone,
  validateShift,
  validateGuestCount,
  validateDiscountPercent,
  validatePackageType,
  validateExpenseCategory,
  validateEmployeeType,
  parseDateOnly,
};
