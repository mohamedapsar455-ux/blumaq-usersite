// Customer phone numbers are one 10-digit Indian mobile (starts 6-9), without +91; the API enforces the same rule.
// Pasted numbers such as "+91 98765 43210" or "098765 43210" keep their last 10 digits.
export const normalizeIndianMobile = (value) => {
  const digits = String(value ?? '').replace(/\D/g, '');
  return digits.length > 10 ? digits.slice(-10) : digits;
};
export const isValidIndianMobile = (value) => /^[6-9]\d{9}$/.test(String(value ?? ''));
export const MOBILE_ERROR = 'Enter a valid 10-digit Indian mobile number';
