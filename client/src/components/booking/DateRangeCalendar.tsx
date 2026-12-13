import { useEffect, useMemo, useState } from 'react';

const FRENCH_MONTHS = [
  'Janvier',
  'Février',
  'Mars',
  'Avril',
  'Mai',
  'Juin',
  'Juillet',
  'Août',
  'Septembre',
  'Octobre',
  'Novembre',
  'Décembre',
] as const;

const FRENCH_SHORT_MONTHS = [
  'janv.',
  'févr.',
  'mars',
  'avr.',
  'mai',
  'juin',
  'juil.',
  'août',
  'sept.',
  'oct.',
  'nov.',
  'déc.',
] as const;

const WEEKDAYS = ['Lu', 'Ma', 'Me', 'Je', 'Ve', 'Sa', 'Di'] as const;

export function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseIsoDate(iso: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const date = new Date(year, month, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month ||
    date.getDate() !== day
  ) {
    return null;
  }
  return date;
}

export function addDaysIso(iso: string, daysToAdd: number): string {
  const base = parseIsoDate(iso) ?? new Date();
  const next = new Date(base.getFullYear(), base.getMonth(), base.getDate() + daysToAdd);
  return toIsoDate(next);
}

export function diffDays(startIso: string, endIso: string): number {
  const start = parseIsoDate(startIso);
  const end = parseIsoDate(endIso);
  if (!start || !end) return 0;
  const utcStart = Date.UTC(start.getFullYear(), start.getMonth(), start.getDate());
  const utcEnd = Date.UTC(end.getFullYear(), end.getMonth(), end.getDate());
  const diff = Math.round((utcEnd - utcStart) / 86_400_000);
  return diff > 0 ? diff : 0;
}

export function formatFrenchShortDate(iso: string): string {
  const parsed = parseIsoDate(iso);
  if (!parsed) return 'Choisir';
  return `${parsed.getDate()} ${FRENCH_SHORT_MONTHS[parsed.getMonth()]} ${parsed.getFullYear()}`;
}

export function getDefaultDateRange(durationDays = 3): { startDate: string; endDate: string } {
  const today = new Date();
  const safeDays = Math.max(1, durationDays);
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
  const end = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1 + safeDays);
  return {
    startDate: toIsoDate(start),
    endDate: toIsoDate(end),
  };
}

interface DateRangeCalendarProps {
  startDate: string;
  endDate: string;
  onChange: (next: { startDate: string; endDate: string }) => void;
  unitLabel: 'jour' | 'nuit';
  minDays?: number;
  defaultOpen?: boolean;
}

export function DateRangeCalendar({
  startDate,
  endDate,
  onChange,
  unitLabel,
  minDays = 1,
  defaultOpen = false,
}: DateRangeCalendarProps) {
  const todayIso = useMemo(() => toIsoDate(new Date()), []);
  const initialDate = parseIsoDate(startDate) ?? new Date();

  const [isOpen, setIsOpen] = useState(defaultOpen);
  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth());
  const [selectingEnd, setSelectingEnd] = useState(false);
  const [hoverIso, setHoverIso] = useState<string | null>(null);

  useEffect(() => {
    const parsed = parseIsoDate(startDate);
    if (parsed) {
      setViewYear(parsed.getFullYear());
      setViewMonth(parsed.getMonth());
    }
  }, [startDate]);

  const currentDays = Math.max(1, diffDays(startDate, endDate));
  const now = new Date();
  const isAtCurrentMonth = viewYear === now.getFullYear() && viewMonth === now.getMonth();

  const presets = useMemo(() => {
    const base = [minDays, 3, 5, 7, 14].filter((v, idx, arr) => v >= minDays && arr.indexOf(v) === idx);
    return base.slice(0, 4);
  }, [minDays]);

  const calendarCells = useMemo(() => {
    const firstOfMonth = new Date(viewYear, viewMonth, 1);
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    // Monday-first offset: Sun (0) -> 6, Mon (1) -> 0 ...
    const leadingEmpty = (firstOfMonth.getDay() + 6) % 7;

    const cells: Array<{ iso: string; day: number } | null> = [];
    for (let i = 0; i < leadingEmpty; i++) cells.push(null);
    for (let day = 1; day <= daysInMonth; day++) {
      cells.push({
        iso: toIsoDate(new Date(viewYear, viewMonth, day)),
        day,
      });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const goPrevMonth = () => {
    if (isAtCurrentMonth) return;
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleDayClick = (clickedIso: string) => {
    if (clickedIso < todayIso) return;

    if (!selectingEnd || clickedIso <= startDate) {
      const autoEnd = addDaysIso(clickedIso, Math.max(1, minDays));
      onChange({ startDate: clickedIso, endDate: autoEnd });
      setSelectingEnd(true);
      setHoverIso(null);
      return;
    }

    onChange({ startDate, endDate: clickedIso });
    setSelectingEnd(false);
    setHoverIso(null);
    setIsOpen(false);
  };

  const handlePresetClick = (presetDays: number) => {
    const baseStart = startDate >= todayIso ? startDate : addDaysIso(todayIso, 1);
    onChange({
      startDate: baseStart,
      endDate: addDaysIso(baseStart, presetDays),
    });
    setSelectingEnd(false);
  };

  const effectivePreviewEnd =
    selectingEnd && hoverIso && hoverIso > startDate ? hoverIso : endDate;

  return (
    <div className="space-y-2.5">
      {/* 2-Column Modern Trigger Bar */}
      <button
        type="button"
        onClick={() => setIsOpen((o) => !o)}
        aria-expanded={isOpen}
        aria-label="Choisir les dates de réservation"
        className="w-full text-left rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface-container-low hover:border-terracotta dark:hover:border-dark-secondary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta dark:focus-visible:ring-dark-secondary"
      >
        <div className="grid grid-cols-2 divide-x divide-light-outline-variant dark:divide-dark-outline-variant">
          <div className="px-3.5 py-2.5">
            <span className="block font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Début
            </span>
            <span className="mt-0.5 flex items-center gap-1.5 font-title text-title-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
              <span
                className="material-symbols-outlined text-title-md text-terracotta dark:text-dark-secondary shrink-0"
                aria-hidden="true"
              >
                calendar_today
              </span>
              <span className="truncate">{formatFrenchShortDate(startDate)}</span>
            </span>
          </div>

          <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <span className="block font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Fin
              </span>
              <span className="mt-0.5 block font-title text-title-md text-light-on-surface dark:text-dark-on-surface tabular-nums truncate">
                {formatFrenchShortDate(endDate)}
              </span>
            </div>

            <span className="rounded-full bg-sand-tint dark:bg-dark-secondary/15 px-2.5 py-1 font-label text-label-sm text-on-sand-tint dark:text-dark-secondary tabular-nums shrink-0">
              {currentDays} {unitLabel}
              {currentDays > 1 ? 's' : ''}
            </span>
          </div>
        </div>
      </button>

      {/* Expanded Modern French Range Calendar */}
      {isOpen && (
        <div className="rounded-xl bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-4 shadow-xl space-y-3.5">
          {/* Quick Duration Presets */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {selectingEnd ? 'Choisissez la date de fin' : 'Durée rapide'}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {presets.map((d) => {
                const isSelected = currentDays === d && !selectingEnd;
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => handlePresetClick(d)}
                    className={`rounded-full px-2.5 py-1 font-label text-label-sm tabular-nums transition-colors ${
                      isSelected
                        ? 'bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary'
                        : 'bg-light-surface-container-low dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                    }`}
                  >
                    {d} {unitLabel}
                    {d > 1 ? 's' : ''}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Month Switcher */}
          <div className="flex items-center justify-between border-t border-light-outline-variant/80 dark:border-dark-outline-variant pt-3">
            <button
              type="button"
              disabled={isAtCurrentMonth}
              onClick={goPrevMonth}
              aria-label="Mois précédent"
              className="w-8 h-8 rounded-full border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                chevron_left
              </span>
            </button>

            <span className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
              {FRENCH_MONTHS[viewMonth]} {viewYear}
            </span>

            <button
              type="button"
              onClick={goNextMonth}
              aria-label="Mois suivant"
              className="w-8 h-8 rounded-full border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                chevron_right
              </span>
            </button>
          </div>

          {/* 7-Column Calendar Grid */}
          <div className="grid grid-cols-7 gap-1 text-center">
            {WEEKDAYS.map((wd) => (
              <span
                key={wd}
                className="py-1 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant"
              >
                {wd}
              </span>
            ))}

            {calendarCells.map((cell, idx) => {
              if (!cell) {
                return <div key={`empty-${idx}`} aria-hidden="true" />;
              }

              const isPast = cell.iso < todayIso;
              const isToday = cell.iso === todayIso;
              const isStart = cell.iso === startDate;
              const isEnd = !selectingEnd && cell.iso === endDate;
              const isHoverEnd = selectingEnd && hoverIso && hoverIso > startDate && cell.iso === hoverIso;
              const isEndpoint = isStart || isEnd || isHoverEnd;
              const isInRange =
                cell.iso > startDate &&
                effectivePreviewEnd > startDate &&
                cell.iso < effectivePreviewEnd;

              return (
                <button
                  key={cell.iso}
                  type="button"
                  disabled={isPast}
                  onMouseEnter={() => {
                    if (selectingEnd && !isPast) setHoverIso(cell.iso);
                  }}
                  onMouseLeave={() => {
                    if (selectingEnd) setHoverIso(null);
                  }}
                  onClick={() => handleDayClick(cell.iso)}
                  aria-label={formatFrenchShortDate(cell.iso)}
                  aria-pressed={Boolean(isEndpoint)}
                  className={`relative h-9 rounded-lg font-label text-label-sm tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta dark:focus-visible:ring-dark-secondary ${
                    isPast
                      ? 'text-light-outline/50 dark:text-dark-outline/50 cursor-not-allowed'
                      : isEndpoint
                        ? 'bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary font-semibold'
                        : isInRange
                          ? 'bg-sand-tint text-on-sand-tint dark:bg-dark-secondary/20 dark:text-dark-secondary'
                          : 'text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container'
                  }`}
                >
                  <span>{cell.day}</span>
                  {isToday && (
                    <span
                      aria-hidden="true"
                      className={`absolute bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full ${
                        isEndpoint
                          ? 'bg-light-on-primary dark:bg-dark-on-primary'
                          : 'bg-terracotta dark:bg-dark-secondary'
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between border-t border-light-outline-variant/80 dark:border-dark-outline-variant pt-3">
            <button
              type="button"
              onClick={() => {
                onChange(getDefaultDateRange(Math.max(minDays, 3)));
                setSelectingEnd(false);
              }}
              className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
            >
              Réinitialiser
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectingEnd(false);
                setIsOpen(false);
              }}
              className="rounded-full bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary px-4 py-1.5 font-label text-label-sm"
            >
              Fermer
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
