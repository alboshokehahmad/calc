export type Operator = '+' | '−' | '×' | '÷';

export interface HistoryItem {
  id: string;
  expression: string;
  result: string;
  timestamp: number;
}

const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
const ARABIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

export function toPersianDigits(input: string): string {
  return input
    .replace(/\d/g, (digit) => PERSIAN_DIGITS[Number(digit)])
    .replace(/\./g, '٫')
    .replace(/,/g, '٬');
}

export function normalizeDigitKey(key: string): string | null {
  if (/^[0-9]$/.test(key)) return key;
  const persianIndex = PERSIAN_DIGITS.indexOf(key);
  if (persianIndex !== -1) return String(persianIndex);
  const arabicIndex = ARABIC_DIGITS.indexOf(key);
  if (arabicIndex !== -1) return String(arabicIndex);
  return null;
}

export function formatRawNumber(value: string, usePersian: boolean): string {
  if (value === 'Error' || value === 'Infinity' || value === '-Infinity' || value === 'NaN') {
    return 'خطا';
  }

  if (value.includes('e') || value.includes('E')) {
    return usePersian ? toPersianDigits(value) : value;
  }

  const isNegative = value.startsWith('-');
  const unsigned = isNegative ? value.slice(1) : value;
  const [integerPart = '0', decimalPart] = unsigned.split('.');

  const formattedInt = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const combined =
    decimalPart !== undefined ? `${formattedInt}.${decimalPart}` : formattedInt;
  const signed = isNegative ? `−${combined}` : combined;

  return usePersian ? toPersianDigits(signed) : signed;
}

export function cleanPrecision(value: number): string {
  if (!Number.isFinite(value)) {
    return 'Error';
  }
  if (Object.is(value, -0) || Math.abs(value) === 0) {
    return '0';
  }
  // Avoid floating-point noise like 0.1 + 0.2 = 0.30000000000000004
  const rounded = Number.parseFloat(value.toPrecision(12));
  if (Math.abs(rounded) >= 1e13 || (Math.abs(rounded) > 0 && Math.abs(rounded) < 1e-9)) {
    return rounded.toExponential(6).replace(/\.?0+e/, 'e');
  }
  return String(rounded);
}

export function calculate(a: number, b: number, operator: Operator): string {
  switch (operator) {
    case '+':
      return cleanPrecision(a + b);
    case '−':
      return cleanPrecision(a - b);
    case '×':
      return cleanPrecision(a * b);
    case '÷':
      if (b === 0) return 'Error';
      return cleanPrecision(a / b);
    default:
      return String(b);
  }
}

export function mapKeyToOperator(key: string): Operator | null {
  if (key === '+') return '+';
  if (key === '-') return '−';
  if (key === '*' || key.toLowerCase() === 'x') return '×';
  if (key === '/') return '÷';
  return null;
}

export function formatTimeLabel(timestamp: number, usePersian: boolean): string {
  const date = new Date(timestamp);
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const formatted = `${hours}:${minutes}`;
  return usePersian ? toPersianDigits(formatted) : formatted;
}

export function getDisplayTextSize(raw: string): string {
  const length = raw.replace('-', '').replace('.', '').length;
  if (length <= 9) return 'text-[2.75rem] sm:text-[3.25rem]';
  if (length <= 12) return 'text-[2.25rem] sm:text-[2.6rem]';
  if (length <= 15) return 'text-[1.8rem] sm:text-[2.1rem]';
  return 'text-[1.45rem] sm:text-[1.7rem]';
}
