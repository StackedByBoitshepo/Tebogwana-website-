// Exactly six digits, not part of a longer number such as a phone number.
const group = /(?<!\d[ \u00a0-]?)(\d{3})[ \u00a0-]?(\d{3})(?![ \u00a0-]?\d)/;

/** The six-digit code inside some pasted or filled-in text, if there is one. */
export function findCode(text: string) {
  const found = text.match(group);
  return found ? found[1] + found[2] : null;
}

/**
 * What a code box should hold after its text changed from `previous` to `raw`.
 *
 * Keeping "the first six digits" is not enough. A browser that fills an email
 * address into the box leaves that address's digits in front of the real code,
 * and new digits added after an old code are cut off. Both send a wrong code
 * for somebody who entered the right one.
 */
export function nextDigits(raw: string, previous: string) {
  // Words or an address are never typed here on purpose: take a whole code out
  // of them, or leave the box as it was.
  if (/[^\d\s-]/.test(raw)) return findCode(raw) ?? previous;
  const digits = raw.replace(/\D/g, "");
  if (digits.length <= 6) return digits;
  // A whole code added to what was already there replaces it. Any other length,
  // such as a phone number, is not a code.
  if (digits.length !== previous.length + 6) return previous;
  return digits.startsWith(previous)
    ? digits.slice(previous.length)
    : digits.slice(0, 6);
}
