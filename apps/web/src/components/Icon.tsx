import type { ReactNode } from 'react';
import type { EventType } from '../lib/types.ts';

const PATHS = {
  cut: <><circle cx="6" cy="6" r="3" /><circle cx="6" cy="18" r="3" /><path d="M8.5 7.8 20 18M8.5 16.2 20 6" /></>,
  calendar: <><rect x="4" y="5" width="16" height="15" rx="3" /><path d="M4 10h16M8 3v4M16 3v4" /></>,
  book: <><rect x="4" y="5" width="16" height="15" rx="3" /><path d="M4 10h16M8 3v4M16 3v4M12 12.5v5M9.5 15h5" /></>,
  activity: <path d="M3 12h4l3-7 4 14 3-7h4" />,
  shop: <path d="M4 11v9h16v-9M3 9.5 5 4h14l2 5.5a3 3 0 0 1-6 .5 3 3 0 0 1-6 0 3 3 0 0 1-6-.5ZM10 20v-5h4v5" />,
  user: <><circle cx="12" cy="8" r="4" /><path d="M4.5 20.5c.8-4 3.7-6 7.5-6s6.7 2 7.5 6" /></>,
  team: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 19.5c.6-3.5 3-5 6.5-5s5.9 1.5 6.5 5M15.5 4.8a3.5 3.5 0 0 1 0 6.4M18 14.8c2 .6 3.2 2.2 3.5 4.7" /></>,
  gift: <><rect x="4" y="11" width="16" height="9" rx="2" /><path d="M3 7.5h18V11H3zM12 7.5V20M12 7.5C9 7.5 7 6.5 7 4.8 7 2.5 11 2.5 12 7.5c1-5 5-5 5-2.7 0 1.7-2 2.7-5 2.7Z" /></>,
  star: <path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.5 9.7l5.9-.8Z" />,
  clock: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>,
  price: <><path d="M4 4h8l8.5 8.5-8 8L4 12Z" /><circle cx="8.5" cy="8.5" r="1.2" /></>,
  qr: <><rect x="4" y="4" width="6" height="6" rx="1" /><rect x="14" y="4" width="6" height="6" rx="1" /><rect x="4" y="14" width="6" height="6" rx="1" /><path d="M14 14h2.5v2.5M20 14v2M14 20h2.5M20 19v1" /></>,
  pause: <><circle cx="12" cy="12" r="8.5" /><path d="M10 9v6M14 9v6" /></>,
  search: <><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></>,
  next: <path d="m9 5 7 7-7 7" />,
  back: <path d="m15 5-7 7 7 7" />,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  alert: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5v5.5M12 16.2v.1" /></>,
  edit: <path d="M4 20l1-4.5L16 4.5l3.5 3.5L8.5 19Z" />,
  undo: <path d="M8 5 4 9l4 4M4 9h10a5.5 5.5 0 0 1 0 11H9" />,
} satisfies Record<string, ReactNode>;
export type IconName = keyof typeof PATHS;

export const EVENT_ICON: Record<EventType, IconName> = { visit: 'cut', referral: 'team', welcome: 'user', redeem: 'gift', adjust: 'star', void: 'undo' };

/** Always next to its text: it never says anything on its own. */
export const Icon = ({ name, className }: { name: IconName; className?: string }) => (
  <svg className={className ? `i ${className}` : 'i'} viewBox="0 0 24 24" aria-hidden="true">{PATHS[name]}</svg>
);

/** The icon on its own ground, at the start of a row or a tile. */
export const IconBox = ({ name }: { name: IconName }) => <span className="ico"><Icon name={name} /></span>;

export const Chevron = () => <Icon name="next" className="chevron" />;

/** First letter of a person. There are no photos: the club only keeps a first name. */
export const Avatar = ({ name, big }: { name: string; big?: boolean }) => (
  <span className={`avatar ${big ? 'big' : ''}`} aria-hidden="true">{[...name][0]?.toUpperCase()}</span>
);
