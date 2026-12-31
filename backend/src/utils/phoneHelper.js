/**
 * Normalizes an Indian mobile number to +91XXXXXXXXXX format.
 * Returns null if invalid.
 */
export function normalizeIndianMobile(input) {
  if (!input) return null;
  const digits = String(input).replace(/\D/g, '');

  let tenDigits = '';
  if (digits.length === 10) {
    tenDigits = digits;
  } else if (digits.length === 11 && digits.startsWith('0')) {
    tenDigits = digits.slice(1);
  } else if (digits.length === 12 && digits.startsWith('91')) {
    tenDigits = digits.slice(2);
  } else {
    return null;
  }

  if (!/^[6-9]\d{9}$/.test(tenDigits)) {
    return null;
  }
  return `+91${tenDigits}`;
}

export function maskMobileNumber(mobile) {
  if (!mobile) return '';
  const str = String(mobile);
  if (str.length < 6) return str;
  return `${str.slice(0, 3)} ******${str.slice(-4)}`;
}
