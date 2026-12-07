import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { Language } from '../types/studio';
import {
  buildCalendarMonthGrid,
  formatCalendarMonthTitle,
  parseIsoDateParts,
  shiftCalendarMonth,
} from '../utils/studioLogic';

interface AvailabilityCalendarProps {
  selectedDate: string;
  todayIso: string;
  busyDates: string[];
  lang: Language;
  onSelectDate: (isoDate: string) => void;
}

const WEEKDAYS_EN = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
const WEEKDAYS_FR = ['Lu', 'Ma', 'Me', 'Je', 'Ve', 'Sa', 'Di'];

export function AvailabilityCalendar({
  selectedDate,
  todayIso,
  busyDates,
  lang,
  onSelectDate,
}: AvailabilityCalendarProps) {
  const initialParts = parseIsoDateParts(selectedDate) ?? parseIsoDateParts(todayIso) ?? {
    year: 2026,
    monthIndex: 11,
    day: 1,
  };

  const [viewYear, setViewYear] = useState(initialParts.year);
  const [viewMonth, setViewMonth] = useState(initialParts.monthIndex);

  useEffect(() => {
    const parsed = parseIsoDateParts(selectedDate);
    if (parsed) {
      setViewYear(parsed.year);
      setViewMonth(parsed.monthIndex);
    }
  }, [selectedDate]);

  const cells = useMemo(
    () =>
      buildCalendarMonthGrid(viewYear, viewMonth, {
        todayIso,
        busyDates,
        selectedDate,
      }),
    [viewYear, viewMonth, todayIso, busyDates, selectedDate]
  );

  const todayParts = parseIsoDateParts(todayIso);
  const canGoPrev =
    !todayParts ||
    viewYear > todayParts.year ||
    (viewYear === todayParts.year && viewMonth > todayParts.monthIndex);

  const monthTitle = formatCalendarMonthTitle(viewYear, viewMonth, lang);
  const weekdays = lang === 'fr' ? WEEKDAYS_FR : WEEKDAYS_EN;
  const isFr = lang === 'fr';

  const handleShiftMonth = (delta: number) => {
    const next = shiftCalendarMonth(viewYear, viewMonth, delta);
    setViewYear(next.year);
    setViewMonth(next.monthIndex);
  };

  return (
    <div
      data-testid="availability-calendar"
      className="rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4"
    >
      <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
        <div>
          <p className="font-display text-sm font-bold text-[var(--text-primary)]">{monthTitle}</p>
          <p className="text-[11px] text-[var(--text-muted)]">
            {isFr
              ? 'Cliquez sur un jour disponible pour le sélectionner'
              : 'Tap an open day to select your session date'}
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={!canGoPrev}
            onClick={() => handleShiftMonth(-1)}
            aria-label={isFr ? 'Mois précédent' : 'Previous month'}
            data-testid="cal-prev-month"
            className="inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-35"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => handleShiftMonth(1)}
            aria-label={isFr ? 'Mois suivant' : 'Next month'}
            data-testid="cal-next-month"
            className="inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-btn)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-7 gap-1 text-center">
        {weekdays.map((wd) => (
          <span
            key={wd}
            className="py-1 font-mono text-[11px] font-semibold uppercase text-[var(--text-muted)]"
          >
            {wd}
          </span>
        ))}
      </div>

      <div className="mt-1 grid grid-cols-7 gap-1">
        {cells.map((cell) => {
          const statusDesc = cell.isBusy
            ? isFr
              ? 'Déjà réservé'
              : 'Booked'
            : cell.isPast
              ? isFr
                ? 'Passé'
                : 'Past'
              : cell.isSelected
                ? isFr
                  ? 'Sélectionné'
                  : 'Selected'
                : isFr
                  ? 'Disponible'
                  : 'Available';

          return (
            <button
              key={cell.isoDate}
              type="button"
              disabled={!cell.isSelectable}
              data-testid={`cal-day-${cell.isoDate}`}
              aria-label={`${cell.isoDate} (${statusDesc})`}
              aria-pressed={cell.isSelected}
              onClick={() => onSelectDate(cell.isoDate)}
              className={`relative flex h-10 items-center justify-center rounded-[var(--radius-btn)] border font-mono text-xs transition-colors tabular-nums ${
                !cell.inCurrentMonth ? 'opacity-40 ' : ''
              }${
                cell.isSelected
                  ? 'border-[var(--accent)] bg-[var(--accent)] font-bold text-[var(--accent-contrast)] shadow-sm'
                  : cell.isBusy
                    ? 'cursor-not-allowed border-[var(--status-err)]/45 bg-[var(--status-err)]/12 text-[var(--status-err)] line-through'
                    : cell.isPast
                      ? 'cursor-not-allowed border-transparent bg-transparent text-[var(--text-muted)] opacity-35'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent)]'
              } ${cell.isToday && !cell.isSelected ? 'ring-1 ring-[var(--accent)]/60' : ''}`}
            >
              <span>{cell.dayNumber}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-4 border-t border-[var(--border-subtle)] pt-2.5 text-[11px] text-[var(--text-secondary)]">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-xs border border-[var(--border-subtle)] bg-[var(--bg-surface)]" />
          {isFr ? 'Disponible' : 'Available'}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-xs border border-[var(--status-err)]/60 bg-[var(--status-err)]/20" />
          {isFr ? 'Complet / Bloqué' : 'Booked'}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-xs bg-[var(--accent)]" />
          {isFr ? 'Sélectionné' : 'Selected'}
        </span>
      </div>
    </div>
  );
}
