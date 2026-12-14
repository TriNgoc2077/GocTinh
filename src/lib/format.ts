const vnd = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 });

/** 30000000 -> "30.000.000" */
export const formatNumber = (n: number) => vnd.format(Math.round(n));

/** 30000000 -> "30.000.000 đ" */
export const formatVnd = (n: number) => `${formatNumber(n)} đ`;

/** "30.000.000 đ" -> 30000000. Empty or invalid -> null. */
export function parseAmount(text: string): number | null {
  const digits = text.replace(/\D/g, '');
  if (!digits) return null;
  const n = Number(digits);
  return Number.isSafeInteger(n) ? n : null;
}

/** Percent from basis points: 1050 -> "10,5%" */
export const formatBp = (bp: number) =>
  `${new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 }).format(bp / 100)}%`;
