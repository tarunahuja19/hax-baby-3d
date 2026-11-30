/**
 * Contact helpers. Config holds placeholders until the owner fills them in; these functions
 * decide whether a value is real, so the UI can hide a route instead of showing a fake one.
 */

export function isPlaceholderPhone(value: string): boolean {
  const digits = value.replace(/\D/g, '');
  return /todo/i.test(value) || digits === '' || /^0+$/.test(digits.replace(/^91/, ''));
}

export function isPlaceholderEmail(value: string): boolean {
  return (
    value.trim() === '' ||
    /todo/i.test(value) ||
    /\.invalid$/i.test(value.trim()) ||
    !value.includes('@')
  );
}

export function isPlaceholderText(value: string): boolean {
  return value.trim() === '' || /todo/i.test(value);
}

/** Digits only, with India's country code added to bare 10-digit numbers: what wa.me wants. */
export function whatsappDigits(value: string): string {
  const digits = value.replace(/\D/g, '');
  return digits.length === 10 ? `91${digits}` : digits;
}

/** https://wa.me/<number>?text=<encoded>, or null while the number is a placeholder. */
export function buildWhatsAppUrl(number: string, text: string): string | null {
  if (isPlaceholderPhone(number)) return null;
  return `https://wa.me/${whatsappDigits(number)}?text=${encodeURIComponent(text)}`;
}

export function buildMailtoUrl(email: string, subject: string, body: string): string | null {
  if (isPlaceholderEmail(email)) return null;
  return `mailto:${email.trim()}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

/** tel: href for a phone number, or null while it is a placeholder. */
export function buildTelUrl(phone: string): string | null {
  if (isPlaceholderPhone(phone)) return null;
  return `tel:+${whatsappDigits(phone)}`;
}
