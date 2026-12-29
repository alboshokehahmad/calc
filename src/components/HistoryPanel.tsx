import { Trash2, X } from 'lucide-react';
import {
  formatRawNumber,
  formatTimeLabel,
  toPersianDigits,
  type HistoryItem,
} from '../utils/calculator';

interface HistoryPanelProps {
  items: HistoryItem[];
  usePersian: boolean;
  onSelect: (item: HistoryItem) => void;
  onClear: () => void;
  onClose?: () => void;
  isDrawer?: boolean;
}

export function HistoryPanel({
  items,
  usePersian,
  onSelect,
  onClear,
  onClose,
  isDrawer = false,
}: HistoryPanelProps) {
  const formatExpression = (expr: string) =>
    usePersian ? toPersianDigits(expr) : expr;

  return (
    <div className="flex flex-col h-full min-h-0">
      <div className="flex items-center justify-between gap-4 pb-4 border-b border-black/[0.08] dark:border-white/[0.08]">
        <div className="flex items-baseline gap-2.5 min-w-0">
          <h2 className="text-base font-semibold text-[#14171F] dark:text-[#F1F3F7] whitespace-nowrap shrink-0">
            تاریخچه
          </h2>
          {items.length > 0 && (
            <span className="text-xs text-[#6B7280] dark:text-[#9CA3AF] whitespace-nowrap shrink-0 tabular-nums">
              {usePersian ? toPersianDigits(String(items.length)) : items.length} مورد
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {items.length > 0 && (
            <button
              type="button"
              onClick={onClear}
              className="inline-flex items-center gap-1.5 min-h-[36px] px-2.5 rounded-lg text-xs font-medium text-[#6B7280] hover:text-[#DC2626] dark:text-[#9CA3AF] dark:hover:text-[#F87171] hover:bg-black/[0.04] dark:hover:bg-white/[0.05] transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5531B]"
              aria-label="پاک کردن تاریخچه"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>پاک کردن</span>
            </button>
          )}
          {isDrawer && onClose && (
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-[#6B7280] hover:text-[#14171F] dark:text-[#9CA3AF] dark:hover:text-[#F1F3F7] hover:bg-black/[0.04] dark:hover:bg-white/[0.05] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5531B]"
              aria-label="بستن تاریخچه"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto calc-scroll pt-1 min-h-0">
        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center text-center py-16 px-4 select-none">
            <p className="text-sm font-medium text-[#6B7280] dark:text-[#9CA3AF]">
              هنوز محاسبه‌ای ثبت نشده است
            </p>
            <p className="mt-1.5 text-xs text-[#9CA3AF] dark:text-[#6B7280]">
              نتیجه محاسبات شما اینجا نمایش داده می‌شود و با لمس هر مورد دوباره بارگذاری می‌شود.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-black/[0.06] dark:divide-white/[0.06]">
            {items.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => onSelect(item)}
                  className="w-full text-right py-3.5 px-2 -mx-2 rounded-xl hover:bg-black/[0.035] dark:hover:bg-white/[0.04] active:scale-[0.99] transition-all cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5531B]"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span
                      dir="ltr"
                      className={`text-xs text-[#6B7280] dark:text-[#9CA3AF] truncate ${
                        usePersian ? 'font-calc-persian' : 'font-calc-mono'
                      }`}
                    >
                      {formatExpression(item.expression)}
                    </span>
                    <span
                      className={`text-[11px] text-[#9CA3AF] dark:text-[#6B7280] shrink-0 ${
                        usePersian ? 'font-calc-persian' : 'font-calc-mono'
                      }`}
                    >
                      {formatTimeLabel(item.timestamp, usePersian)}
                    </span>
                  </div>
                  <div
                    dir="ltr"
                    className={`mt-1 text-xl font-semibold text-[#14171F] dark:text-[#F1F3F7] group-hover:text-[#E5531B] dark:group-hover:text-[#FF7442] transition-colors truncate ${
                      usePersian ? 'font-calc-persian' : 'font-calc-mono'
                    }`}
                  >
                    = {formatRawNumber(item.result, usePersian)}
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
