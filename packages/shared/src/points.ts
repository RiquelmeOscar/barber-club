export interface RewardLike {
  name: string;
  cost: number;
}

export interface Progress {
  next: { name: string; missing: number } | null;
  /** 0 to 100, towards the next reward. */
  percent: number;
}

/** Progress towards the cheapest reward that is still out of reach. Null without rewards. */
export function progress(points: number, rewards: RewardLike[]): Progress | null {
  if (rewards.length === 0) return null;
  const next = rewards.filter((r) => r.cost > points).sort((a, b) => a.cost - b.cost)[0];
  if (!next) return { next: null, percent: 100 };
  return {
    next: { name: next.name, missing: next.cost - points },
    percent: Math.floor((points / next.cost) * 100),
  };
}
