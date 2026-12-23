/**
 * Money helpers. Amounts are integer pesos in the sample data, so arithmetic
 * is exact; there is no floating-point rounding anywhere in the checks.
 */
const pesoFormatter = new Intl.NumberFormat("en-PH", {
  maximumFractionDigits: 0,
  minimumFractionDigits: 0,
});

/** Formats an integer peso amount as "₱4,500". */
export function formatPeso(amount: number): string {
  const sign = amount < 0 ? "−" : "";
  return `${sign}₱${pesoFormatter.format(Math.abs(amount))}`;
}

/**
 * Parses user input such as "4,500", "₱4500" or " 4 500 " into integer pesos.
 * Returns null when the input is not a whole, non-negative amount.
 */
export function parsePeso(input: string): number | null {
  const cleaned = input.replace(/[₱,\s]/g, "").replace(/^PHP/i, "");
  if (!/^\d{1,9}$/.test(cleaned)) return null;
  return Number.parseInt(cleaned, 10);
}
