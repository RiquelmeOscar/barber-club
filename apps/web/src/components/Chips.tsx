import type { ReactNode } from 'react';

interface Props<T> {
  label: string;
  options: { value: T; text: ReactNode }[];
  value: T | undefined;
  onChange: (value: T) => void;
  /** One line that scrolls sideways, for many options. */
  strip?: boolean;
}

/** One choice among a few, all in sight: one tap instead of the two of a list. */
export function Chips<T extends string | null>({ label, options, value, onChange, strip }: Props<T>) {
  return (
    <div className={`chips ${strip ? 'strip' : ''}`} role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.value ?? ''} type="button" className="chip" aria-pressed={o.value === value} onClick={() => onChange(o.value)}>
          {o.text}
        </button>
      ))}
    </div>
  );
}
