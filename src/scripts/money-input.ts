import { parseAmount } from '../lib/format';

/**
 * Re-format a money input in place, keeping the caret at the same digit.
 *
 * @param event The "input" event, to tell the Delete key from other edits.
 */
export function formatMoneyInput(input: HTMLInputElement, event: Event): void {
  const caret = input.selectionStart ?? input.value.length;
  const typed = input.value;
  const digitsBeforeCaret = typed.slice(0, caret).replace(/\D/g, '').length;
  const n = parseAmount(typed);
  input.value = n === null ? '' : new Intl.NumberFormat('vi-VN').format(n);
  let pos = 0;
  let seen = 0;
  while (pos < input.value.length && seen < digitsBeforeCaret) {
    if (/\d/.test(input.value[pos])) seen++;
    pos++;
  }
  // Delete removed a dot and formatting put it back: step over it, or every further Delete repeats this.
  if ((event as InputEvent).inputType === 'deleteContentForward' && input.value[pos] === '.' && typed[caret] !== '.') pos++;
  if (document.activeElement === input) input.setSelectionRange(pos, pos);
}
