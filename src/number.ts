export interface CurrencyParts {
  prefix: string;
  suffix: string;
  precision: number;
}

export function resolveLocale(locale: string): string {
  try {
    return Intl.NumberFormat.supportedLocalesOf([locale])[0] || 'en-US';
  } catch {
    return 'en-US';
  }
}

export function resolveCurrencyParts(locale: string, currency?: string): CurrencyParts | null {
  if (!currency) return null;
  try {
    const formatter = new Intl.NumberFormat(locale, { style: 'currency', currency });
    const parts = formatter.formatToParts(0);
    const firstNumericIndex = parts.findIndex((p) => p.type === 'integer' || p.type === 'minusSign');
    const lastNumericIndex = parts.reduce(
      (last, part, idx) => (part.type === 'integer' || part.type === 'decimal' || part.type === 'fraction' ? idx : last),
      -1,
    );
    const prefix = firstNumericIndex > 0
      ? parts.slice(0, firstNumericIndex).map((p) => p.value).join('')
      : '';
    const suffix = lastNumericIndex >= 0 && lastNumericIndex < parts.length - 1
      ? parts.slice(lastNumericIndex + 1).map((p) => p.value).join('')
      : '';
    const precision = formatter.resolvedOptions().maximumFractionDigits ?? 2;
    return { prefix, suffix, precision };
  } catch {
    return null;
  }
}

export function hasDigits(text: string, digits: Map<string, string>): boolean {
  return Array.from(text).some((character) => digits.has(character));
}

export function clampToBounds(value: number, min?: number, max?: number): number {
  return Math.min(Math.max(value, min ?? -Infinity), max ?? Infinity);
}

export function createDigitMap(locale: string): Map<string, string> {
  const formatter = new Intl.NumberFormat(locale, { useGrouping: false });
  const digits = new Map<string, string>();
  for (let digit = 0; digit <= 9; digit++) {
    const ascii = String(digit);
    const localized = formatter.formatToParts(digit)
      .filter((part) => part.type === 'integer').map((part) => part.value).join('');
    digits.set(ascii, ascii);
    digits.set(localized, ascii);
  }
  return digits;
}

export function stripAffixes(text: string, prefix: string, suffix: string): string {
  if (prefix && text.startsWith(prefix)) text = text.slice(prefix.length);
  if (suffix && text.endsWith(suffix)) text = text.slice(0, -suffix.length);
  return text;
}

export function parseNumber(text: string, digits: Map<string, string>, precision: number): number {
  const negative = /[-\u2212]/.test(text);
  const ascii = Array.from(text).map((character) => digits.get(character) || '').join('');
  // Insert the implied decimal before conversion to avoid overflowing a digit string
  // that represents a finite number after scaling, and unnecessary double rounding.
  const padded = ascii.padStart(precision + 1, '0');
  const decimal = precision === 0 ? padded
    : `${padded.slice(0, -precision)}.${padded.slice(-precision)}`;
  const numeric = Number(decimal);
  return negative ? -numeric : numeric;
}

export function preserveAffixEdit(previous: string, next: string, prefix: string, suffix: string): string {
  let start = 0;
  while (start < previous.length && start < next.length && previous[start] === next[start]) start++;
  let end = previous.length;
  let nextEnd = next.length;
  while (end > start && nextEnd > start && previous[end - 1] === next[nextEnd - 1]) {
    end--;
    nextEnd--;
  }
  const numericEnd = previous.length - suffix.length;
  const onlyPrefix = prefix.length > 0 && start < prefix.length && end <= prefix.length;
  const onlySuffix = suffix.length > 0 && start >= numericEnd && end > numericEnd;
  return onlyPrefix || onlySuffix ? previous : next;
}

function decimalPlaces(value: number): number {
  const [mantissa, exponent = '0'] = String(value).toLowerCase().split('e');
  return Math.max(0, (mantissa.split('.')[1]?.length || 0) - Number(exponent));
}

export function getDecimalSeparator(locale: string): string {
  try {
    const part = new Intl.NumberFormat(locale).formatToParts(1.1).find((p) => p.type === 'decimal');
    return part?.value || '.';
  } catch {
    return '.';
  }
}

export function parsePastedNumber(
  text: string,
  digits: Map<string, string>,
  localeDecimal: string,
): number {
  const negative = /[-\u2212]/.test(text);
  let cleaned = '';
  for (const ch of text) {
    const ascii = digits.get(ch);
    if (ascii !== undefined) cleaned += ascii;
    else if (ch === '.' || ch === ',') cleaned += ch;
    else if (ch === localeDecimal) cleaned += '.';
  }
  if (!cleaned) return NaN;
  const hasDot = cleaned.includes('.');
  const hasComma = cleaned.includes(',');
  let normalized = cleaned;
  if (hasDot && hasComma) {
    const lastDot = cleaned.lastIndexOf('.');
    const lastComma = cleaned.lastIndexOf(',');
    const decChar = lastDot > lastComma ? '.' : ',';
    const thouChar = decChar === '.' ? ',' : '.';
    normalized = cleaned.split(thouChar).join('');
    const idx = normalized.lastIndexOf(decChar);
    normalized = normalized.slice(0, idx).split(decChar).join('') + '.' + normalized.slice(idx + 1);
  } else if (hasDot || hasComma) {
    const sep = hasDot ? '.' : ',';
    const parts = cleaned.split(sep);
    if (parts.length > 2) {
      normalized = parts.join('');
    } else {
      const [intPart, fracPart] = parts;
      const isLocaleDecimal = sep === localeDecimal;
      if (fracPart.length === 3 && intPart.length > 0 && !isLocaleDecimal) {
        normalized = intPart + fracPart;
      } else {
        normalized = `${intPart || '0'}.${fracPart}`;
      }
    }
  }
  const numeric = Number(normalized);
  if (!Number.isFinite(numeric)) return NaN;
  return negative ? -numeric : numeric;
}

export function parseDirectNumber(
  text: string,
  digits: Map<string, string>,
  localeDecimal: string,
  precision: number,
): number {
  const negative = /[-\u2212]/.test(text);
  let intDigits = '';
  let fracDigits = '';
  let inFraction = false;
  for (const ch of text) {
    if (!inFraction && (ch === '.' || ch === ',' || ch === localeDecimal)) {
      if (precision > 0) inFraction = true;
      continue;
    }
    const ascii = digits.get(ch);
    if (ascii !== undefined) {
      if (inFraction) {
        if (fracDigits.length < precision) fracDigits += ascii;
      } else {
        intDigits += ascii;
      }
    }
  }
  if (!intDigits && !fracDigits) return NaN;
  const decimal = fracDigits ? `${intDigits || '0'}.${fracDigits}` : (intDigits || '0');
  const numeric = Number(decimal);
  return negative ? -numeric : numeric;
}

export function addStep(value: number, delta: number): number {
  const places = Math.max(decimalPlaces(value), decimalPlaces(delta));
  const factor = Math.pow(10, places);
  const scaledValue = Math.round(value * factor);
  const scaledDelta = Math.round(delta * factor);
  const sum = scaledValue + scaledDelta;
  if (Number.isSafeInteger(scaledValue) && Number.isSafeInteger(scaledDelta) && Number.isSafeInteger(sum)) {
    return sum / factor;
  }
  return value + delta;
}
