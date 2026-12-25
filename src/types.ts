export type BidMode = 'outbid' | 'lock';

export interface BrandEntry {
  id: string;
  name: string;
  url: string;
  flex: string;
  bid: number;
  counterAtClaim: number;
  createdAt: number;
  lockedForHour?: boolean;
}

export interface HistoryEvent {
  id: string;
  type: 'takeover' | 'lock' | 'seed';
  actorName: string;
  amount: number;
  counterValue: number;
  displacedName?: string;
  displacedNewRank?: number;
  createdAt: number;
}

export interface CounterState {
  counter: number;
  brands: BrandEntry[];
  history: HistoryEvent[];
  lockedUntil: number | null;
  lockedBy: string | null;
}

export interface ClaimSubmission {
  name: string;
  url: string;
  flex: string;
  amount: number;
  mode: BidMode;
}
