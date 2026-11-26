/** Room codes are 6 digits, shown as 154-772 (build spec §5). */
export function normaliseCode(input: string) {
  return input.replace(/\D/g, "").slice(0, 6);
}

export function formatCodeInput(input: string) {
  const digits = normaliseCode(input);
  return digits.length > 3 ? `${digits.slice(0, 3)}-${digits.slice(3)}` : digits;
}
