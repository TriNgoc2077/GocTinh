import { parseAmount } from '../lib/format';

/** Re-format a money input in place, keeping the caret at the same digit. */
export function formatMoneyInput(input: HTMLInputElement): void {
  const caret = input.selectionStart ?? input.value.length;
  const digitsBeforeCaret = input.value.slice(0, caret).replace(/\D/g, '').length;
  const n = parseAmount(input.value);
  input.value = n === null ? '' : new Intl.NumberFormat('vi-VN').format(n);
  let pos = 0;
  let seen = 0;
  while (pos < input.value.length && seen < digitsBeforeCaret) {
    if (/\d/.test(input.value[pos])) seen++;
    pos++;
  }
  if (document.activeElement === input) input.setSelectionRange(pos, pos);
}
