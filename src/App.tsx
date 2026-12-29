import { useCallback, useEffect, useState } from 'react';
import { Check, Copy, Delete, History, Moon, Sun } from 'lucide-react';
import { HistoryPanel } from './components/HistoryPanel';
import {
  calculate,
  formatRawNumber,
  getDisplayTextSize,
  mapKeyToOperator,
  normalizeDigitKey,
  toPersianDigits,
  type HistoryItem,
  type Operator,
} from './utils/calculator';

const HISTORY_STORAGE_KEY = 'simple-calc-history-v1';
const THEME_STORAGE_KEY = 'simple-calc-theme-v1';
const DIGIT_STORAGE_KEY = 'simple-calc-digits-v1';
const MAX_INPUT_DIGITS = 15;
const MAX_HISTORY_ITEMS = 40;

function loadStoredHistory(): HistoryItem[] {
  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.slice(0, MAX_HISTORY_ITEMS);
  } catch {
    return [];
  }
}

export default function App() {
  const [displayValue, setDisplayValue] = useState<string>('0');
  const [previousValue, setPreviousValue] = useState<string | null>(null);
  const [operator, setOperator] = useState<Operator | null>(null);
  const [waitingForOperand, setWaitingForOperand] = useState<boolean>(false);
  const [expressionPreview, setExpressionPreview] = useState<string>('');
  const [lastRepeat, setLastRepeat] = useState<{
    operator: Operator;
    operand: string;
  } | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [history, setHistory] = useState<HistoryItem[]>(() => loadStoredHistory());
  const [isHistoryOpen, setIsHistoryOpen] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);

  const [usePersianDigits, setUsePersianDigits] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem(DIGIT_STORAGE_KEY);
      return saved ? saved === 'fa' : true;
    } catch {
      return true;
    }
  });

  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'dark') return true;
      if (saved === 'light') return false;
      return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage errors
    }
  }, [isDark]);

  useEffect(() => {
    try {
      window.localStorage.setItem(DIGIT_STORAGE_KEY, usePersianDigits ? 'fa' : 'en');
    } catch {
      // Ignore storage errors
    }
  }, [usePersianDigits]);

  useEffect(() => {
    try {
      window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history));
    } catch {
      // Ignore storage errors
    }
  }, [history]);

  const clearAll = useCallback(() => {
    setDisplayValue('0');
    setPreviousValue(null);
    setOperator(null);
    setWaitingForOperand(false);
    setExpressionPreview('');
    setLastRepeat(null);
    setErrorMessage(null);
  }, []);

  const handleClearPress = useCallback(() => {
    if (errorMessage || waitingForOperand || displayValue === '0') {
      clearAll();
      return;
    }
    // Entry clear only when user is actively typing a non-zero number
    setDisplayValue('0');
  }, [clearAll, displayValue, errorMessage, waitingForOperand]);

  const inputDigit = useCallback(
    (digit: string) => {
      if (errorMessage) {
        setDisplayValue(digit);
        setPreviousValue(null);
        setOperator(null);
        setExpressionPreview('');
        setErrorMessage(null);
        setWaitingForOperand(false);
        setLastRepeat(null);
        return;
      }

      if (waitingForOperand) {
        setDisplayValue(digit);
        setWaitingForOperand(false);
        return;
      }

      const rawDigitCount = displayValue.replace('-', '').replace('.', '').length;
      if (rawDigitCount >= MAX_INPUT_DIGITS) return;

      setDisplayValue((prev) => (prev === '0' ? digit : prev + digit));
    },
    [displayValue, errorMessage, waitingForOperand]
  );

  const inputDecimal = useCallback(() => {
    if (errorMessage) {
      setDisplayValue('0.');
      setPreviousValue(null);
      setOperator(null);
      setExpressionPreview('');
      setErrorMessage(null);
      setWaitingForOperand(false);
      setLastRepeat(null);
      return;
    }

    if (waitingForOperand) {
      setDisplayValue('0.');
      setWaitingForOperand(false);
      return;
    }

    if (!displayValue.includes('.')) {
      setDisplayValue((prev) => prev + '.');
    }
  }, [displayValue, errorMessage, waitingForOperand]);

  const handleBackspace = useCallback(() => {
    if (errorMessage) {
      clearAll();
      return;
    }
    if (waitingForOperand) return;

    setDisplayValue((prev) => {
      if (prev.length <= 1 || (prev.length === 2 && prev.startsWith('-'))) {
        return '0';
      }
      return prev.slice(0, -1);
    });
  }, [clearAll, errorMessage, waitingForOperand]);

  const toggleSign = useCallback(() => {
    if (errorMessage) return;
    if (displayValue === '0' || displayValue === '0.') return;

    setDisplayValue((prev) => (prev.startsWith('-') ? prev.slice(1) : `-${prev}`));
  }, [displayValue, errorMessage]);

  const handlePercent = useCallback(() => {
    if (errorMessage) return;
    const currentNum = Number.parseFloat(displayValue);
    if (Number.isNaN(currentNum)) return;

    let resultValue: number;
    if (previousValue !== null && (operator === '+' || operator === '−')) {
      const baseNum = Number.parseFloat(previousValue);
      resultValue = (baseNum * currentNum) / 100;
    } else {
      resultValue = currentNum / 100;
    }

    const formatted = calculate(resultValue, 1, '×');
    setDisplayValue(formatted);
    setWaitingForOperand(false);
  }, [displayValue, errorMessage, operator, previousValue]);

  const pushHistory = useCallback((expression: string, result: string) => {
    const newItem: HistoryItem = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      expression,
      result,
      timestamp: Date.now(),
    };
    setHistory((prev) => [newItem, ...prev].slice(0, MAX_HISTORY_ITEMS));
  }, []);

  const handleOperator = useCallback(
    (nextOperator: Operator) => {
      if (errorMessage) {
        clearAll();
        return;
      }

      const currentFormatted = formatRawNumber(displayValue, false);

      if (operator && !waitingForOperand && previousValue !== null) {
        const a = Number.parseFloat(previousValue);
        const b = Number.parseFloat(displayValue);
        const result = calculate(a, b, operator);

        if (result === 'Error') {
          setDisplayValue('Error');
          setErrorMessage('تقسیم بر صفر ممکن نیست');
          setPreviousValue(null);
          setOperator(null);
          setWaitingForOperand(false);
          setExpressionPreview(`${formatRawNumber(previousValue, false)} ${operator} ${currentFormatted}`);
          return;
        }

        const expr = `${formatRawNumber(previousValue, false)} ${operator} ${currentFormatted}`;
        pushHistory(expr, result);

        setDisplayValue(result);
        setPreviousValue(result);
        setOperator(nextOperator);
        setWaitingForOperand(true);
        setExpressionPreview(`${formatRawNumber(result, false)} ${nextOperator}`);
        setLastRepeat(null);
        return;
      }

      const cleanCurrent = displayValue.endsWith('.') ? displayValue.slice(0, -1) : displayValue;
      setPreviousValue(cleanCurrent);
      setOperator(nextOperator);
      setWaitingForOperand(true);
      setExpressionPreview(`${formatRawNumber(cleanCurrent, false)} ${nextOperator}`);
      setLastRepeat(null);
    },
    [clearAll, displayValue, errorMessage, operator, previousValue, pushHistory, waitingForOperand]
  );

  const handleEquals = useCallback(() => {
    if (errorMessage) {
      clearAll();
      return;
    }

    if (operator && previousValue !== null) {
      const cleanRight = displayValue.endsWith('.') ? displayValue.slice(0, -1) : displayValue;
      const a = Number.parseFloat(previousValue);
      const b = Number.parseFloat(cleanRight);
      const result = calculate(a, b, operator);
      const expr = `${formatRawNumber(previousValue, false)} ${operator} ${formatRawNumber(cleanRight, false)}`;

      if (result === 'Error') {
        setDisplayValue('Error');
        setErrorMessage('تقسیم بر صفر ممکن نیست');
        setExpressionPreview(`${expr} =`);
        setPreviousValue(null);
        setOperator(null);
        setWaitingForOperand(false);
        setLastRepeat(null);
        return;
      }

      pushHistory(expr, result);
      setExpressionPreview(`${expr} =`);
      setDisplayValue(result);
      setLastRepeat({ operator, operand: cleanRight });
      setPreviousValue(null);
      setOperator(null);
      setWaitingForOperand(true);
      return;
    }

    if (lastRepeat) {
      const a = Number.parseFloat(displayValue);
      const b = Number.parseFloat(lastRepeat.operand);
      const result = calculate(a, b, lastRepeat.operator);
      const expr = `${formatRawNumber(displayValue, false)} ${lastRepeat.operator} ${formatRawNumber(lastRepeat.operand, false)}`;

      if (result === 'Error') {
        setDisplayValue('Error');
        setErrorMessage('تقسیم بر صفر ممکن نیست');
        setExpressionPreview(`${expr} =`);
        setLastRepeat(null);
        return;
      }

      pushHistory(expr, result);
      setExpressionPreview(`${expr} =`);
      setDisplayValue(result);
      setWaitingForOperand(true);
    }
  }, [clearAll, displayValue, errorMessage, lastRepeat, operator, previousValue, pushHistory]);

  const handleCopy = useCallback(async () => {
    if (errorMessage) return;
    try {
      await navigator.clipboard.writeText(displayValue);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard API unavailable in restricted contexts
    }
  }, [displayValue, errorMessage]);

  const handleSelectHistory = useCallback((item: HistoryItem) => {
    setDisplayValue(item.result);
    setPreviousValue(null);
    setOperator(null);
    setWaitingForOperand(true);
    setExpressionPreview(`${item.expression} =`);
    setErrorMessage(null);
    setLastRepeat(null);
    setIsHistoryOpen(false);
  }, []);

  const handleClearHistory = useCallback(() => {
    setHistory([]);
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;

      const digit = normalizeDigitKey(event.key);
      if (digit !== null) {
        event.preventDefault();
        inputDigit(digit);
        return;
      }

      if (event.key === '.' || event.key === '٫') {
        event.preventDefault();
        inputDecimal();
        return;
      }

      const mappedOp = mapKeyToOperator(event.key);
      if (mappedOp) {
        event.preventDefault();
        handleOperator(mappedOp);
        return;
      }

      if (event.key === 'Enter' || event.key === '=') {
        event.preventDefault();
        handleEquals();
        return;
      }

      if (event.key === '%') {
        event.preventDefault();
        handlePercent();
        return;
      }

      if (event.key === 'Backspace') {
        event.preventDefault();
        handleBackspace();
        return;
      }

      if (event.key === 'Escape' || event.key === 'Delete') {
        event.preventDefault();
        clearAll();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    clearAll,
    handleBackspace,
    handleEquals,
    handleOperator,
    handlePercent,
    inputDecimal,
    inputDigit,
  ]);

  const formattedDisplay = errorMessage
    ? 'خطا'
    : formatRawNumber(displayValue, usePersianDigits);

  const formattedExpression = usePersianDigits
    ? toPersianDigits(expressionPreview)
    : expressionPreview;

  const showAC = errorMessage !== null || waitingForOperand || displayValue === '0';
  const numeralFontClass = usePersianDigits ? 'font-calc-persian' : 'font-calc-mono';
  const decimalLabel = usePersianDigits ? '٫' : '.';

  const digitBtnClass =
    'h-[62px] sm:h-[66px] rounded-2xl bg-[#F4F5F7] dark:bg-[#232730] text-[#14171F] dark:text-[#F1F3F7] text-[1.4rem] font-medium hover:bg-[#EAECEF] dark:hover:bg-[#2C313D] active:scale-[0.95] transition-all duration-100 select-none cursor-pointer flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5531B]';

  const fnBtnClass =
    'h-[62px] sm:h-[66px] rounded-2xl bg-[#E8EAEE] dark:bg-[#2B303B] text-[#14171F] dark:text-[#E5E7EB] text-[1.05rem] font-semibold hover:bg-[#DCE0E6] dark:hover:bg-[#353B48] active:scale-[0.95] transition-all duration-100 select-none cursor-pointer flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5531B]';

  const getOpBtnClass = (op: Operator) => {
    const isActive = operator === op && waitingForOperand;
    if (isActive) {
      return 'h-[62px] sm:h-[66px] rounded-2xl bg-[#14171F] dark:bg-[#F1F3F7] text-white dark:text-[#14171F] text-[1.5rem] font-medium active:scale-[0.95] transition-all duration-100 select-none cursor-pointer flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5531B]';
    }
    return 'h-[62px] sm:h-[66px] rounded-2xl bg-[#FBECE6] dark:bg-[#2E201B] text-[#C84312] dark:text-[#FF8559] text-[1.5rem] font-medium hover:bg-[#F7DFD5] dark:hover:bg-[#3B2821] active:scale-[0.95] transition-all duration-100 select-none cursor-pointer flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5531B]';
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F2F3F5] dark:bg-[#0E1014] text-[#14171F] dark:text-[#F1F3F7] transition-colors duration-200">
      <header className="w-full max-w-4xl mx-auto px-5 sm:px-8 pt-6 pb-4 flex items-center justify-between gap-4">
        <h1 className="text-lg font-bold tracking-tight text-[#14171F] dark:text-[#F1F3F7] whitespace-nowrap shrink-0">
          ماشین حساب
        </h1>

        <div className="flex items-center gap-2 shrink-0">
          <div
            className="flex items-center p-0.5 rounded-lg bg-black/[0.05] dark:bg-white/[0.07]"
            role="group"
            aria-label="نوع نمایش اعداد"
          >
            <button
              type="button"
              onClick={() => setUsePersianDigits(true)}
              className={`min-h-[32px] px-2.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5531B] ${
                usePersianDigits
                  ? 'bg-white dark:bg-[#232730] text-[#14171F] dark:text-[#F1F3F7] shadow-xs'
                  : 'text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#14171F] dark:hover:text-[#F1F3F7]'
              }`}
            >
              فارسی
            </button>
            <button
              type="button"
              onClick={() => setUsePersianDigits(false)}
              className={`min-h-[32px] px-2.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5531B] ${
                !usePersianDigits
                  ? 'bg-white dark:bg-[#232730] text-[#14171F] dark:text-[#F1F3F7] shadow-xs'
                  : 'text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#14171F] dark:hover:text-[#F1F3F7]'
              }`}
            >
              EN
            </button>
          </div>

          <button
            type="button"
            onClick={() => setIsHistoryOpen(true)}
            className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-lg text-[#4B5563] dark:text-[#D1D5DB] hover:bg-black/[0.05] dark:hover:bg-white/[0.07] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5531B]"
            aria-label="باز کردن تاریخچه"
          >
            <History className="w-4 h-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => setIsDark((prev) => !prev)}
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-[#4B5563] dark:text-[#D1D5DB] hover:bg-black/[0.05] dark:hover:bg-white/[0.07] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5531B]"
            aria-label={isDark ? 'تغییر به حالت روشن' : 'تغییر به حالت تاریک'}
          >
            {isDark ? (
              <Sun className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Moon className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </header>

      <main className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-8 pb-8 pt-2 flex items-start lg:items-center justify-center">
        <div className="w-full flex flex-col lg:flex-row items-stretch gap-8 lg:gap-10">
          {/* Primary Calculator Instrument */}
          <section
            aria-label="ماشین حساب"
            className="w-full max-w-[390px] mx-auto lg:mx-0 shrink-0 rounded-[28px] bg-white dark:bg-[#171A21] shadow-[0_18px_45px_-20px_rgba(15,23,42,0.16)] dark:shadow-[0_24px_55px_-22px_rgba(0,0,0,0.65)] p-5 sm:p-6 flex flex-col"
          >
            {/* Display Area */}
            <div className="flex flex-col justify-end min-h-[126px] pb-5 mb-5 border-b border-black/[0.07] dark:border-white/[0.07]">
              <div className="flex items-center justify-between gap-3 mb-2 min-h-[28px]">
                <button
                  type="button"
                  onClick={handleCopy}
                  disabled={Boolean(errorMessage)}
                  className="inline-flex items-center gap-1.5 min-h-[28px] px-2 -mr-2 rounded-md text-xs text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#14171F] dark:hover:text-[#F1F3F7] hover:bg-black/[0.04] dark:hover:bg-white/[0.05] disabled:opacity-40 disabled:cursor-default transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5531B]"
                  aria-label="کپی کردن نتیجه"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#16A34A] dark:text-[#4ADE80]" aria-hidden="true" />
                      <span className="text-[#16A34A] dark:text-[#4ADE80]">کپی شد</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>کپی</span>
                    </>
                  )}
                </button>

                <div
                  dir="ltr"
                  className={`text-sm text-[#6B7280] dark:text-[#9CA3AF] truncate text-left ${numeralFontClass}`}
                  aria-live="polite"
                >
                  {formattedExpression}
                </div>
              </div>

              <div
                dir="ltr"
                className={`text-right font-semibold leading-tight tracking-tight text-[#14171F] dark:text-[#F1F3F7] overflow-x-auto whitespace-nowrap ${numeralFontClass} ${getDisplayTextSize(
                  displayValue
                )}`}
                aria-live="polite"
                aria-atomic="true"
              >
                {formattedDisplay}
              </div>

              {errorMessage && (
                <p className="mt-1.5 text-xs font-medium text-[#DC2626] dark:text-[#F87171] text-right">
                  {errorMessage}
                </p>
              )}
            </div>

            {/* Keypad (LTR order to preserve standard physical calculator muscle memory) */}
            <div dir="ltr" className="grid grid-cols-4 gap-3">
              {/* Row 1 */}
              <button
                type="button"
                onClick={handleClearPress}
                className={`${fnBtnClass} font-calc-mono text-[#C84312] dark:text-[#FF8559]`}
                aria-label={showAC ? 'پاک کردن همه' : 'پاک کردن عدد فعلی'}
              >
                {showAC ? 'AC' : 'C'}
              </button>
              <button
                type="button"
                onClick={handleBackspace}
                className={fnBtnClass}
                aria-label="پاک کردن آخرین رقم"
              >
                <Delete className="w-5 h-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={handlePercent}
                className={`${fnBtnClass} ${numeralFontClass}`}
                aria-label="درصد"
              >
                %
              </button>
              <button
                type="button"
                onClick={() => handleOperator('÷')}
                className={getOpBtnClass('÷')}
                aria-label="تقسیم"
              >
                ÷
              </button>

              {/* Row 2 */}
              {(['7', '8', '9'] as const).map((digit) => (
                <button
                  key={digit}
                  type="button"
                  onClick={() => inputDigit(digit)}
                  className={`${digitBtnClass} ${numeralFontClass}`}
                >
                  {usePersianDigits ? toPersianDigits(digit) : digit}
                </button>
              ))}
              <button
                type="button"
                onClick={() => handleOperator('×')}
                className={getOpBtnClass('×')}
                aria-label="ضرب"
              >
                ×
              </button>

              {/* Row 3 */}
              {(['4', '5', '6'] as const).map((digit) => (
                <button
                  key={digit}
                  type="button"
                  onClick={() => inputDigit(digit)}
                  className={`${digitBtnClass} ${numeralFontClass}`}
                >
                  {usePersianDigits ? toPersianDigits(digit) : digit}
                </button>
              ))}
              <button
                type="button"
                onClick={() => handleOperator('−')}
                className={getOpBtnClass('−')}
                aria-label="تفریق"
              >
                −
              </button>

              {/* Row 4 */}
              {(['1', '2', '3'] as const).map((digit) => (
                <button
                  key={digit}
                  type="button"
                  onClick={() => inputDigit(digit)}
                  className={`${digitBtnClass} ${numeralFontClass}`}
                >
                  {usePersianDigits ? toPersianDigits(digit) : digit}
                </button>
              ))}
              <button
                type="button"
                onClick={() => handleOperator('+')}
                className={getOpBtnClass('+')}
                aria-label="جمع"
              >
                +
              </button>

              {/* Row 5 */}
              <button
                type="button"
                onClick={toggleSign}
                className={`${digitBtnClass} text-[1.25rem]`}
                aria-label="تغییر علامت مثبت و منفی"
              >
                ±
              </button>
              <button
                type="button"
                onClick={() => inputDigit('0')}
                className={`${digitBtnClass} ${numeralFontClass}`}
              >
                {usePersianDigits ? toPersianDigits('0') : '0'}
              </button>
              <button
                type="button"
                onClick={inputDecimal}
                className={`${digitBtnClass} ${numeralFontClass} font-semibold`}
                aria-label="ممیز اعشار"
              >
                {decimalLabel}
              </button>
              <button
                type="button"
                onClick={handleEquals}
                className="h-[62px] sm:h-[66px] rounded-2xl bg-[#E5531B] hover:bg-[#D14712] text-white text-[1.6rem] font-medium active:scale-[0.95] transition-all duration-100 select-none cursor-pointer flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#E5531B]"
                aria-label="مساوی"
              >
                =
              </button>
            </div>
          </section>

          {/* Desktop History Ledger */}
          <aside
            aria-label="تاریخچه محاسبات"
            className="hidden lg:flex flex-col flex-1 min-w-0 pt-2 pb-2 max-h-[540px]"
          >
            <HistoryPanel
              items={history}
              usePersian={usePersianDigits}
              onSelect={handleSelectHistory}
              onClear={handleClearHistory}
            />
          </aside>
        </div>
      </main>

      {/* Mobile History Bottom Sheet */}
      {isHistoryOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex flex-col justify-end bg-black/45 backdrop-blur-xs"
          onClick={() => setIsHistoryOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="تاریخچه محاسبات"
        >
          <div
            className="bg-white dark:bg-[#171A21] rounded-t-3xl px-5 pt-3 pb-6 max-h-[72vh] flex flex-col shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="w-10 h-1 rounded-full bg-black/15 dark:bg-white/20 mx-auto mb-3 shrink-0" />
            <HistoryPanel
              items={history}
              usePersian={usePersianDigits}
              onSelect={handleSelectHistory}
              onClear={handleClearHistory}
              onClose={() => setIsHistoryOpen(false)}
              isDrawer
            />
          </div>
        </div>
      )}
    </div>
  );
}
