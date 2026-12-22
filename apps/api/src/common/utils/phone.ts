/**
 * Bangladesh mobile numbers only (+880). Accepts 01XXXXXXXXX, 1XXXXXXXXX,
 * 8801XXXXXXXXX or +8801XXXXXXXXX (spaces/dashes ignored) and returns the
 * canonical +8801XXXXXXXXX form, or null if it is not a valid BD mobile.
 */
export function normalizeBdMobile(
  raw: string | null | undefined,
): string | null {
  if (!raw) return null;
  let d = raw.replace(/\D/g, '');
  if (d.startsWith('00')) d = d.slice(2);
  if (d.startsWith('880')) d = d.slice(3);
  if (d.startsWith('0')) d = d.slice(1);
  return /^1[3-9]\d{8}$/.test(d) ? `+880${d}` : null;
}

export function maskPhone(phone: string): string {
  return phone.length > 6
    ? `${phone.slice(0, 7)}****${phone.slice(-2)}`
    : phone;
}
