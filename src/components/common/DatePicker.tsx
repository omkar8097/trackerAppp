import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { Calendar, ChevronLeft, ChevronRight, X } from 'lucide-react';

interface DatePickerProps {
  value: string; // ISO YYYY-MM-DD or ''
  onChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
  clearable?: boolean;
  min?: string;
  max?: string;
  size?: 'sm' | 'md';
  id?: string;
  ariaLabel?: string;
}

type ViewMode = 'days' | 'months' | 'years';

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_LONG = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function parseLocalISO(iso: string): Date | null {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [y, m, d] = iso.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  if (date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d) {
    return null;
  }
  return date;
}

function toLocalISO(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatDisplayDate(iso: string): string {
  const date = parseLocalISO(iso);
  if (!date) return '';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

export const DatePicker: React.FC<DatePickerProps> = ({
  value,
  onChange,
  placeholder = 'Select date',
  required = false,
  clearable = false,
  min,
  max,
  size = 'md',
  id,
  ariaLabel,
}) => {
  const today = useMemo(() => new Date(), []);
  const todayISO = useMemo(() => toLocalISO(today), [today]);

  const parsedValue = useMemo(() => parseLocalISO(value), [value]);

  const [isOpen, setIsOpen] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>('days');
  const [viewYear, setViewYear] = useState<number>(() => (parsedValue ?? today).getFullYear());
  const [viewMonth, setViewMonth] = useState<number>(() => (parsedValue ?? today).getMonth());
  const [coords, setCoords] = useState<{ top: number; left: number; width: number }>({
    top: 0,
    left: 0,
    width: 288,
  });

  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  const POPOVER_WIDTH = 288;
  const POPOVER_EST_HEIGHT = 336;

  const updatePosition = useCallback(() => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    const popoverH = popoverRef.current?.offsetHeight || POPOVER_EST_HEIGHT;
    const spaceBelow = vh - rect.bottom - 8;
    const spaceAbove = rect.top - 8;

    let top = rect.bottom + 6;
    if (spaceBelow < popoverH && spaceAbove > spaceBelow) {
      top = Math.max(8, rect.top - popoverH - 6);
    } else if (spaceBelow < popoverH) {
      top = Math.max(8, vh - popoverH - 8);
    }

    let left = rect.left;
    if (left + POPOVER_WIDTH > vw - 8) {
      left = Math.max(8, vw - POPOVER_WIDTH - 8);
    }
    if (left < 8) {
      left = 8;
    }

    setCoords({ top, left, width: POPOVER_WIDTH });
  }, []);

  const openPicker = () => {
    const base = parsedValue ?? today;
    setViewYear(base.getFullYear());
    setViewMonth(base.getMonth());
    setViewMode('days');
    setIsOpen(true);
  };

  useEffect(() => {
    if (!isOpen) return;
    updatePosition();
    const raf = requestAnimationFrame(updatePosition);

    const handleScrollOrResize = () => updatePosition();
    window.addEventListener('resize', handleScrollOrResize);
    window.addEventListener('scroll', handleScrollOrResize, true);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', handleScrollOrResize);
      window.removeEventListener('scroll', handleScrollOrResize, true);
    };
  }, [isOpen, viewMode, updatePosition]);

  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        popoverRef.current?.contains(target)
      ) {
        return;
      }
      setIsOpen(false);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const isDateDisabled = (iso: string): boolean => {
    if (min && iso < min) return true;
    if (max && iso > max) return true;
    return false;
  };

  const handleSelectISO = (iso: string) => {
    if (isDateDisabled(iso)) return;
    onChange(iso);
    setIsOpen(false);
  };

  const handlePrev = () => {
    if (viewMode === 'days') {
      if (viewMonth === 0) {
        setViewMonth(11);
        setViewYear((y) => y - 1);
      } else {
        setViewMonth((m) => m - 1);
      }
    } else if (viewMode === 'months') {
      setViewYear((y) => y - 1);
    } else {
      setViewYear((y) => y - 12);
    }
  };

  const handleNext = () => {
    if (viewMode === 'days') {
      if (viewMonth === 11) {
        setViewMonth(0);
        setViewYear((y) => y + 1);
      } else {
        setViewMonth((m) => m + 1);
      }
    } else if (viewMode === 'months') {
      setViewYear((y) => y + 1);
    } else {
      setViewYear((y) => y + 12);
    }
  };

  // Build 42-day grid for current viewYear / viewMonth
  const calendarDays = useMemo(() => {
    const firstOfMonth = new Date(viewYear, viewMonth, 1);
    const startWeekday = firstOfMonth.getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const daysInPrevMonth = new Date(viewYear, viewMonth, 0).getDate();

    const cells: { date: Date; iso: string; day: number; inCurrentMonth: boolean }[] = [];

    for (let i = startWeekday - 1; i >= 0; i--) {
      const d = new Date(viewYear, viewMonth - 1, daysInPrevMonth - i);
      cells.push({ date: d, iso: toLocalISO(d), day: d.getDate(), inCurrentMonth: false });
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const d = new Date(viewYear, viewMonth, day);
      cells.push({ date: d, iso: toLocalISO(d), day, inCurrentMonth: true });
    }

    const remaining = 42 - cells.length;
    for (let day = 1; day <= remaining; day++) {
      const d = new Date(viewYear, viewMonth + 1, day);
      cells.push({ date: d, iso: toLocalISO(d), day, inCurrentMonth: false });
    }

    return cells;
  }, [viewYear, viewMonth]);

  const yearBlockStart = Math.floor(viewYear / 12) * 12;
  const yearsList = useMemo(
    () => Array.from({ length: 12 }, (_, i) => yearBlockStart + i),
    [yearBlockStart]
  );

  const displayText = formatDisplayDate(value);
  const showClear = clearable && Boolean(value) && !required;

  const triggerClasses =
    size === 'sm'
      ? 'w-full pl-3 pr-8 py-1.5 bg-[#0c0e12] border border-white/[0.07] rounded-xl text-xs text-left transition-colors focus:outline-none focus:border-emerald-400/50 hover:border-white/[0.14]'
      : 'w-full pl-9 pr-8 py-2 bg-[#0c0e12] border border-white/[0.08] rounded-xl text-sm text-left transition-colors focus:outline-none focus:border-emerald-400/50 hover:border-white/[0.15]';

  return (
    <div className="relative">
      <button
        ref={triggerRef}
        id={id}
        type="button"
        aria-label={ariaLabel || 'Choose date'}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        onClick={() => (isOpen ? setIsOpen(false) : openPicker())}
        className={`${triggerClasses} flex items-center justify-between ${
          isOpen ? 'border-emerald-400/50 ring-1 ring-emerald-400/20' : ''
        }`}
      >
        {size === 'md' && (
          <Calendar className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none" />
        )}
        <span className={`truncate ${displayText ? 'text-zinc-100' : 'text-zinc-500'}`}>
          {displayText || placeholder}
        </span>
      </button>

      {showClear ? (
        <button
          type="button"
          aria-label="Clear date"
          onClick={(e) => {
            e.stopPropagation();
            onChange('');
          }}
          className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-md text-zinc-500 hover:text-zinc-200 hover:bg-white/[0.06] transition-colors"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      ) : (
        <Calendar
          className={`pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 ${
            size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4 opacity-60'
          }`}
        />
      )}

      {isOpen &&
        createPortal(
          <div
            ref={popoverRef}
            role="dialog"
            aria-label="Date picker"
            style={{
              position: 'fixed',
              top: coords.top,
              left: coords.left,
              width: coords.width,
            }}
            className="z-[100] bg-[#14171f] border border-white/[0.1] rounded-2xl shadow-2xl p-3.5 text-zinc-100 select-none animate-in fade-in duration-150"
          >
            {/* Header Navigation */}
            <div className="flex items-center justify-between mb-3">
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Previous"
                className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.07] transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-1">
                {viewMode === 'days' && (
                  <>
                    <button
                      type="button"
                      onClick={() => setViewMode('months')}
                      className="px-2 py-1 rounded-lg text-xs font-semibold text-zinc-100 hover:bg-white/[0.07] transition-colors"
                    >
                      {MONTHS_LONG[viewMonth]}
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode('years')}
                      className="px-2 py-1 rounded-lg text-xs font-semibold text-zinc-300 hover:text-zinc-100 hover:bg-white/[0.07] transition-colors"
                    >
                      {viewYear}
                    </button>
                  </>
                )}

                {viewMode === 'months' && (
                  <button
                    type="button"
                    onClick={() => setViewMode('years')}
                    className="px-2.5 py-1 rounded-lg text-xs font-semibold text-zinc-100 hover:bg-white/[0.07] transition-colors"
                  >
                    {viewYear}
                  </button>
                )}

                {viewMode === 'years' && (
                  <span className="px-2.5 py-1 text-xs font-semibold text-zinc-200">
                    {yearBlockStart} – {yearBlockStart + 11}
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={handleNext}
                aria-label="Next"
                className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.07] transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Days Grid */}
            {viewMode === 'days' && (
              <>
                <div className="grid grid-cols-7 gap-1 mb-1">
                  {WEEKDAYS.map((wd) => (
                    <div
                      key={wd}
                      className="text-center text-[10px] font-medium uppercase tracking-wider text-zinc-500 py-1"
                    >
                      {wd}
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-7 gap-1">
                  {calendarDays.map((cell) => {
                    const isSelected = value === cell.iso;
                    const isToday = todayISO === cell.iso;
                    const disabled = isDateDisabled(cell.iso);

                    return (
                      <button
                        key={cell.iso}
                        type="button"
                        disabled={disabled}
                        onClick={() => handleSelectISO(cell.iso)}
                        aria-label={formatDisplayDate(cell.iso)}
                        aria-pressed={isSelected}
                        className={`h-8 w-full rounded-lg text-xs font-medium transition-all flex items-center justify-center ${
                          isSelected
                            ? 'bg-emerald-400/90 text-zinc-950 font-semibold shadow-sm'
                            : isToday
                            ? 'border border-emerald-400/50 text-emerald-300 hover:bg-emerald-400/15'
                            : cell.inCurrentMonth
                            ? 'text-zinc-200 hover:bg-white/[0.08]'
                            : 'text-zinc-600 hover:bg-white/[0.04] hover:text-zinc-400'
                        } ${disabled ? 'opacity-30 cursor-not-allowed hover:bg-transparent' : ''}`}
                      >
                        {cell.day}
                      </button>
                    );
                  })}
                </div>
              </>
            )}

            {/* Months Grid */}
            {viewMode === 'months' && (
              <div className="grid grid-cols-3 gap-1.5 py-2">
                {MONTHS_SHORT.map((mName, idx) => {
                  const isCurrentMonth = idx === viewMonth;
                  return (
                    <button
                      key={mName}
                      type="button"
                      onClick={() => {
                        setViewMonth(idx);
                        setViewMode('days');
                      }}
                      className={`py-2.5 rounded-xl text-xs font-medium transition-colors ${
                        isCurrentMonth
                          ? 'bg-emerald-400/20 text-emerald-300 border border-emerald-400/35'
                          : 'text-zinc-300 hover:bg-white/[0.07] hover:text-zinc-100'
                      }`}
                    >
                      {mName}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Years Grid */}
            {viewMode === 'years' && (
              <div className="grid grid-cols-3 gap-1.5 py-2">
                {yearsList.map((yr) => {
                  const isCurrentYear = yr === viewYear;
                  return (
                    <button
                      key={yr}
                      type="button"
                      onClick={() => {
                        setViewYear(yr);
                        setViewMode('months');
                      }}
                      className={`py-2.5 rounded-xl text-xs font-medium transition-colors ${
                        isCurrentYear
                          ? 'bg-emerald-400/20 text-emerald-300 border border-emerald-400/35'
                          : 'text-zinc-300 hover:bg-white/[0.07] hover:text-zinc-100'
                      }`}
                    >
                      {yr}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Footer */}
            <div className="flex items-center justify-between pt-2.5 mt-2.5 border-t border-white/[0.07]">
              <button
                type="button"
                disabled={isDateDisabled(todayISO)}
                onClick={() => handleSelectISO(todayISO)}
                className="px-2.5 py-1 rounded-lg text-[11px] font-medium text-emerald-300 hover:bg-emerald-400/10 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Today
              </button>

              {showClear ? (
                <button
                  type="button"
                  onClick={() => {
                    onChange('');
                    setIsOpen(false);
                  }}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-medium text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.06] transition-colors"
                >
                  Clear
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-medium text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.06] transition-colors"
                >
                  Close
                </button>
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
