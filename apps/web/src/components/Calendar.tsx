import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { addDays, addMonths, daysBetween, longDay, monthName, monthWeeks, weekday, weekStart } from '../lib/format.ts';
import { Icon } from './Icon.tsx';

/** Weeks drawn on each side of the one in sight: the rest is empty space until it gets near. */
const NEAR = 2;
const WEEK = [0, 1, 2, 3, 4, 5, 6];

interface Props {
  /** First and last day that can be chosen. */
  first: string;
  last: string;
  today: string;
  value: string;
  /** Days with something, and what to say about them. They get a dot. */
  marks: ReadonlyMap<string, string>;
  /** Only the days with a mark can be chosen. */
  onlyMarked?: boolean;
  onPick: (day: string) => void;
  /** The first day of each week or month that comes into sight. */
  onView?: (day: string) => void;
  /** Stays at the top while the page moves. */
  sticky?: boolean;
  /** Next to the name of the month. */
  children?: ReactNode;
}

const smooth = (): ScrollBehavior => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth');

/** One week that slides sideways; the name of the month opens the whole month, to go further. */
export function Calendar({ first, last, today, value, marks, onlyMarked, onPick, onView, sticky, children }: Props) {
  const start = weekStart(first);
  const weeks = Math.floor(daysBetween(start, last) / 7) + 1;
  const weekOf = (day: string) => Math.floor(daysBetween(start, day) / 7);
  const strip = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(() => weekOf(value));
  const [month, setMonth] = useState<string>(); // the one open, if any
  const box = useRef<HTMLDivElement>(null);
  const drawn = useRef(false);
  const width = useRef(0);

  const slideTo = (week: number, behavior: ScrollBehavior) => {
    const el = strip.current;
    if (el) el.scrollTo({ left: week * el.clientWidth, behavior });
  };
  const chosenWeek = weekOf(value);
  // Follows the chosen day. The first time, and after closing the month, it is just there.
  useLayoutEffect(() => {
    if (month) {
      drawn.current = false;
      return;
    }
    slideTo(chosenWeek, drawn.current ? smooth() : 'instant');
    drawn.current = true;
  }, [chosenWeek, month]);

  // The month is taller than the week: all of it comes into sight.
  const opened = !!month;
  useEffect(() => {
    if (opened) box.current?.scrollIntoView({ block: 'nearest', behavior: smooth() });
  }, [opened]);

  // Turning the phone changes the width of a week: the one in sight stays.
  const latest = useRef(seen);
  useEffect(() => {
    latest.current = seen;
  });
  useEffect(() => {
    const el = strip.current;
    if (!el) return;
    width.current = el.clientWidth;
    const observer = new ResizeObserver(() => {
      if (el.clientWidth === width.current) return;
      width.current = el.clientWidth;
      slideTo(latest.current, 'instant');
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [month]);

  const see = (week: number) => {
    if (!(week >= 0 && week < weeks) || week === seen) return; // not a number while it has no width
    setSeen(week);
    onView?.(addDays(start, week * 7));
  };
  const openMonth = (m: string | undefined) => {
    setMonth(m);
    if (m) onView?.(`${m}-01`);
  };
  const pick = (day: string) => {
    setMonth(undefined);
    setSeen(weekOf(day));
    if (!month) slideTo(weekOf(day), smooth());
    onPick(day);
  };

  // The month of a week is the one of the chosen day, or the one most of its days are in.
  const shown = month ?? (seen === chosenWeek ? value : addDays(start, seen * 7 + 3)).slice(0, 7);
  const Day = (day: string) => {
    if (month && !day.startsWith(month)) return <span key={day} />;
    const mark = marks.get(day);
    return (
      <button key={day} type="button" className={`cday ${mark ? 'has' : ''}`} aria-pressed={day === value} aria-current={day === today ? 'date' : undefined}
        aria-label={`${longDay(day)}${mark ? `, ${mark}` : ''}`} disabled={day < first || day > last || (onlyMarked && !mark)} onClick={() => pick(day)}>
        {!month && <small>{weekday(day)}</small>}
        {Number(day.slice(8))}
      </button>
    );
  };
  const step = (n: number) => (month ? openMonth(addMonths(month, n)) : slideTo(seen + n, smooth()));
  const unit = month ? 'Mes' : 'Semana';
  const arrows = {
    back: month ? month > first.slice(0, 7) : seen > 0,
    next: month ? month < last.slice(0, 7) : seen < weeks - 1,
  };

  return (
    <>
      <div className="calhead">
        <button type="button" className="month" aria-expanded={!!month} aria-label={`${monthName(shown)}. Elegir otro mes`} onClick={() => openMonth(month ? undefined : shown)}>
          <span className="capital">{monthName(shown)}</span><Icon name="next" />
        </button>
        {!onlyMarked && (value !== today || seen !== weekOf(today) || month) && <button type="button" className="btn ghost" onClick={() => pick(today)}>Hoy</button>}
        {children}
      </div>
      <div className={`cal ${sticky ? 'sticky' : ''} ${month ? 'open' : ''}`} ref={box}>
        <button type="button" className="round" aria-label={`${unit} anterior`} disabled={!arrows.back} onClick={() => step(-1)}><Icon name="back" /></button>
        {month && <b className="capital" aria-live="polite">{monthName(month, true)}</b>}
        <button type="button" className="round" aria-label={`${unit} siguiente`} disabled={!arrows.next} onClick={() => step(1)}><Icon name="next" /></button>
        {month ? (
          <div className="weeks" role="group" aria-label="Día">
            <div className="week names" aria-hidden="true">{WEEK.map((n) => <small key={n}>{weekday(addDays(start, n))}</small>)}</div>
            {monthWeeks(month).map((monday) => <div className="week" key={monday}>{WEEK.map((n) => Day(addDays(monday, n)))}</div>)}
          </div>
        ) : (
          <div className="weeks strip" role="group" aria-label="Día" ref={strip} onScroll={({ currentTarget: el }) => el.clientWidth === width.current && see(Math.round(el.scrollLeft / el.clientWidth))}>
            {Array.from({ length: weeks }, (_, w) => (
              <div className="week" key={w} inert={w !== seen}>{Math.abs(w - seen) <= NEAR && WEEK.map((n) => Day(addDays(start, w * 7 + n)))}</div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
