import { BrandEntry, CounterState, HistoryEvent } from '../types';

export const STORAGE_KEY = 'the-brand-counter:v1';
export const ONE_HOUR_MS = 60 * 60 * 1000;
export const MAX_FLEX_LENGTH = 60;
export const MAX_BRAND_LENGTH = 40;

export function createSeedState(): CounterState {
  const now = Date.now();
  const twoMinAgo = now - 2 * 60 * 1000;
  const eighteenMinAgo = now - 18 * 60 * 1000;
  const fortyFiveMinAgo = now - 45 * 60 * 1000;

  const brands: BrandEntry[] = [
    {
      id: 'seed-nova',
      name: 'Nova AI',
      url: 'https://nova-ai.example.com',
      flex: 'Faster than your old workflow.',
      bid: 12,
      counterAtClaim: 3,
      createdAt: twoMinAgo,
    },
    {
      id: 'seed-quickcart',
      name: 'QuickCart',
      url: 'https://quickcart.example.com',
      flex: 'Shipping faster than the competition.',
      bid: 11,
      counterAtClaim: 2,
      createdAt: eighteenMinAgo,
    },
    {
      id: 'seed-pixellab',
      name: 'PixelLab',
      url: 'https://pixellab.example.com',
      flex: 'First on the board.',
      bid: 5,
      counterAtClaim: 1,
      createdAt: fortyFiveMinAgo,
    },
  ];

  const history: HistoryEvent[] = [
    {
      id: 'hist-seed-3',
      type: 'takeover',
      actorName: 'Nova AI',
      amount: 12,
      counterValue: 3,
      displacedName: 'QuickCart',
      displacedNewRank: 2,
      createdAt: twoMinAgo,
    },
    {
      id: 'hist-seed-2',
      type: 'takeover',
      actorName: 'QuickCart',
      amount: 11,
      counterValue: 2,
      displacedName: 'PixelLab',
      displacedNewRank: 2,
      createdAt: eighteenMinAgo,
    },
    {
      id: 'hist-seed-1',
      type: 'seed',
      actorName: 'PixelLab',
      amount: 5,
      counterValue: 1,
      createdAt: fortyFiveMinAgo,
    },
  ];

  return {
    counter: 3,
    brands,
    history,
    lockedUntil: null,
    lockedBy: null,
  };
}

function isValidBrand(value: unknown): value is BrandEntry {
  if (!value || typeof value !== 'object') return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.id === 'string' &&
    typeof item.name === 'string' &&
    typeof item.url === 'string' &&
    typeof item.flex === 'string' &&
    typeof item.bid === 'number' &&
    Number.isFinite(item.bid) &&
    typeof item.counterAtClaim === 'number' &&
    typeof item.createdAt === 'number'
  );
}

function isValidHistoryEvent(value: unknown): value is HistoryEvent {
  if (!value || typeof value !== 'object') return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.id === 'string' &&
    (item.type === 'takeover' || item.type === 'lock' || item.type === 'seed') &&
    typeof item.actorName === 'string' &&
    typeof item.amount === 'number' &&
    typeof item.counterValue === 'number' &&
    typeof item.createdAt === 'number'
  );
}

export function loadState(): CounterState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSeedState();
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (
      typeof parsed.counter !== 'number' ||
      !Number.isFinite(parsed.counter) ||
      !Array.isArray(parsed.brands) ||
      parsed.brands.length === 0 ||
      !parsed.brands.every(isValidBrand) ||
      !Array.isArray(parsed.history) ||
      !parsed.history.every(isValidHistoryEvent)
    ) {
      return createSeedState();
    }

    const lockedUntil =
      typeof parsed.lockedUntil === 'number' && Number.isFinite(parsed.lockedUntil)
        ? parsed.lockedUntil
        : null;
    const lockedBy = typeof parsed.lockedBy === 'string' ? parsed.lockedBy : null;

    // Clear expired lock on initial hydration.
    const isStillLocked = lockedUntil !== null && lockedUntil > Date.now();

    return {
      counter: parsed.counter,
      brands: parsed.brands,
      history: parsed.history,
      lockedUntil: isStillLocked ? lockedUntil : null,
      lockedBy: isStillLocked ? lockedBy : null,
    };
  } catch {
    return createSeedState();
  }
}

export function saveState(state: CounterState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or privacy-mode errors in demo prototype.
  }
}

export function resetStoredState(): CounterState {
  const seed = createSeedState();
  saveState(seed);
  return seed;
}

export function normalizeUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(withProtocol);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    if (!parsed.hostname || !parsed.hostname.includes('.')) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export function getSafeHref(url: string): string {
  try {
    const parsed = new URL(url);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return '#';
  } catch {
    return '#';
  }
}

export function formatCurrency(amount: number): string {
  return `$${amount.toLocaleString('en-US')}`;
}

export function formatCountdown(remainingMs: number): string {
  const clamped = Math.max(0, Math.floor(remainingMs / 1000));
  const minutes = Math.floor(clamped / 60);
  const seconds = clamped % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function formatUnlockTime(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function formatRelativeTime(timestamp: number, now: number): string {
  const diffSeconds = Math.max(0, Math.floor((now - timestamp) / 1000));
  if (diffSeconds < 10) return 'just now';
  if (diffSeconds < 60) return `${diffSeconds}s ago`;
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays}d ago`;
}
