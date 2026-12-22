// Customer phone numbers are one 10-digit Indian mobile (starts 6-9), without +91; the API enforces the same rule.
// Keep only the first ten digits; extra characters/digits are never accepted into phone inputs.
export const normalizeIndianMobile = (value) => String(value ?? '').replace(/\D/g, '').slice(0, 10);
export const isValidIndianMobile = (value) => {
  const phone = String(value ?? '');
  return /^[6-9]\d{9}$/.test(phone) && !/^(\d)\1{9}$/.test(phone);
};
export const MOBILE_ERROR = 'Enter a valid 10-digit Indian mobile number that does not repeat one digit';
