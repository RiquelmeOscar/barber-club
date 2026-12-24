import { Chips } from './Chips.tsx';

const NOON = '13:00';

/** Free times of a day, split so nobody has to read them all. */
export function Times({ times, value, onChange }: { times: string[]; value: string | undefined; onChange: (time: string) => void }) {
  const parts = [['Mañana', times.filter((t) => t < NOON)], ['Tarde', times.filter((t) => t >= NOON)]] as const;
  return parts.map(([name, some]) => some.length > 0 && (
    <div key={name}>
      <p className="muted small">{name}</p>
      <Chips label={name} value={value} onChange={onChange} options={some.map((t) => ({ value: t, text: t }))} />
    </div>
  ));
}
