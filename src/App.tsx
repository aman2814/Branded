import { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, Crown, Lock } from 'lucide-react';
import { ConfettiCanvas } from './components/ConfettiCanvas';
import { HeroOrbit } from './components/HeroOrbit';
import { OutbidModal } from './components/OutbidModal';
import {
  formatCountdown,
  formatCurrency,
  formatRelativeTime,
  formatUnlockTime,
  getSafeHref,
  loadState,
  ONE_HOUR_MS,
  resetStoredState,
  saveState,
} from './lib/storage';
import { BidMode, BrandEntry, ClaimSubmission, CounterState, HistoryEvent } from './types';

function createId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

const AVATAR_TONES = [
  { bg: 'bg-[#F0FDFA]', text: 'text-[#0F766E]', border: 'border-[#99F6E4]' }, // teal
  { bg: 'bg-[#F0F9FF]', text: 'text-[#0369A1]', border: 'border-[#BAE6FD]' }, // sky cobalt
  { bg: 'bg-[#ECFDF5]', text: 'text-[#047857]', border: 'border-[#A7F3D0]' }, // emerald
  { bg: 'bg-[#F1F5F9]', text: 'text-[#334155]', border: 'border-[#CBD5E1]' }, // cool slate
  { bg: 'bg-[#FEF3C7]', text: 'text-[#B45309]', border: 'border-[#FDE68A]' }, // champagne gold
  { bg: 'bg-[#ECFEFF]', text: 'text-[#0E7490]', border: 'border-[#A5F3FC]' }, // cyan
];

function getAvatarTone(name: string) {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) | 0;
  }
  return AVATAR_TONES[Math.abs(hash) % AVATAR_TONES.length];
}

export default function App() {
  const [state, setState] = useState<CounterState>(() => loadState());
  const [now, setNow] = useState<number>(() => Date.now());
  const [modalMode, setModalMode] = useState<BidMode | null>(null);
  const [celebrationKey, setCelebrationKey] = useState(0);
  const [confirmingReset, setConfirmingReset] = useState(false);

  const leader = state.brands[0];
  const runnerUp = state.brands[1];
  const nextCounter = state.counter + 1;
  const nextMinBid = leader.bid + 1;
  const lockMinBid = nextMinBid * 2;

  const isLocked = state.lockedUntil !== null && state.lockedUntil > now;
  const remainingLockMs = isLocked && state.lockedUntil !== null ? state.lockedUntil - now : 0;

  // Persist every state change to localStorage.
  useEffect(() => {
    saveState(state);
  }, [state]);

  // Keep dynamic browser tab title synced with the current #1 brand and counter.
  useEffect(() => {
    const lockPrefix = isLocked ? '🔒 ' : '';
    document.title = `${lockPrefix}[#${state.counter}] ${leader.name} owns this page`;
  }, [state.counter, leader.name, isLocked]);

  // Live 1-second tick when locked (updates countdown & auto-unlocks), else gentle 30s tick for relative timestamps.
  useEffect(() => {
    const intervalMs = isLocked ? 1000 : 30000;
    const id = window.setInterval(() => {
      const current = Date.now();
      setNow(current);
      if (state.lockedUntil !== null && current >= state.lockedUntil) {
        setState((prev) => ({
          ...prev,
          lockedUntil: null,
          lockedBy: null,
        }));
      }
    }, intervalMs);

    return () => window.clearInterval(id);
  }, [isLocked, state.lockedUntil]);

  const handleClaim = (submission: ClaimSubmission) => {
    const timestamp = Date.now();
    const newCounter = state.counter + 1;
    const previousLeader = state.brands[0];

    const newBrand: BrandEntry = {
      id: createId('brand'),
      name: submission.name,
      url: submission.url,
      flex: submission.flex,
      bid: submission.amount,
      counterAtClaim: newCounter,
      createdAt: timestamp,
      lockedForHour: submission.mode === 'lock',
    };

    const newEvent: HistoryEvent =
      submission.mode === 'lock'
        ? {
            id: createId('hist'),
            type: 'lock',
            actorName: submission.name,
            amount: submission.amount,
            counterValue: newCounter,
            displacedName: previousLeader?.name,
            displacedNewRank: previousLeader ? 2 : undefined,
            createdAt: timestamp,
          }
        : {
            id: createId('hist'),
            type: 'takeover',
            actorName: submission.name,
            amount: submission.amount,
            counterValue: newCounter,
            displacedName: previousLeader?.name,
            displacedNewRank: previousLeader ? 2 : undefined,
            createdAt: timestamp,
          };

    setState((prev) => ({
      counter: prev.counter + 1,
      brands: [newBrand, ...prev.brands],
      history: [newEvent, ...prev.history],
      lockedUntil: submission.mode === 'lock' ? timestamp + ONE_HOUR_MS : null,
      lockedBy: submission.mode === 'lock' ? submission.name : null,
    }));

    setNow(timestamp);
    setModalMode(null);
    setConfirmingReset(false);
    setCelebrationKey((k) => k + 1);
  };

  const handleFastForwardUnlock = () => {
    setState((prev) => ({
      ...prev,
      lockedUntil: null,
      lockedBy: null,
    }));
    setNow(Date.now());
  };

  const handleResetDemo = () => {
    const seed = resetStoredState();
    setState(seed);
    setNow(Date.now());
    setModalMode(null);
    setConfirmingReset(false);
  };

  const activeMinBid = modalMode === 'lock' ? lockMinBid : nextMinBid;

  // Prepare ticker items repeated twice for a seamless infinite CSS marquee.
  const tickerItems = useMemo(() => {
    const base = state.brands.slice(0, 6).map((brand, idx) => ({
      key: brand.id,
      rank: idx + 1,
      name: brand.name,
      bid: brand.bid,
      flex: brand.flex,
    }));
    const padded = base.length >= 3 ? base : [...base, ...base];
    return [...padded, ...padded];
  }, [state.brands]);

  const spotlightLine = useMemo(() => {
    const hasFlex = leader.flex.trim().length > 0;
    if (runnerUp && hasFlex) {
      return (
        <>
          <span className="font-bold text-[#0F172A]">{leader.name}</span>{' '}
          just outspent{' '}
          <span className="font-semibold text-[#334155]">{runnerUp.name}</span> —{' '}
          <span className="font-semibold text-[#0F766E]">“{leader.flex}”</span>
        </>
      );
    }
    if (runnerUp) {
      return (
        <>
          <span className="font-bold text-[#0F172A]">{leader.name}</span>{' '}
          just outspent{' '}
          <span className="font-semibold text-[#334155]">{runnerUp.name}</span> with{' '}
          <span className="font-mono font-semibold tabular-nums text-[#0F766E]">
            {formatCurrency(leader.bid)}
          </span>
          .
        </>
      );
    }
    if (hasFlex) {
      return (
        <>
          <span className="font-bold text-[#0F172A]">{leader.name}</span> —{' '}
          <span className="font-semibold text-[#0F766E]">“{leader.flex}”</span>
        </>
      );
    }
    return (
      <>
        <span className="font-bold text-[#0F172A]">{leader.name}</span> holds
        the top spot.
      </>
    );
  }, [leader.name, leader.flex, leader.bid, runnerUp]);

  return (
    <div className="relative min-h-screen overflow-x-clip bg-[#F8FAFC] text-[#0F172A]">
      {/* Architectural faint grid backdrop */}
      <div
        aria-hidden="true"
        className="studio-grid pointer-events-none fixed inset-x-0 top-0 h-[560px]"
      />

      {celebrationKey > 0 && (
        <div
          key={`flash-${celebrationKey}`}
          aria-hidden="true"
          className="animate-page-pulse pointer-events-none fixed inset-0 z-30 bg-[#CCFBF1]"
        />
      )}

      <ConfettiCanvas triggerKey={celebrationKey} />

      <main className="relative z-10 mx-auto max-w-2xl px-6 py-10 sm:py-14">
        {/* Refined Wordmark */}
        <header className="flex items-center justify-center">
          <h1 className="text-xs font-semibold tracking-[0.2em] text-[#64748B] uppercase">
            The Brand Counter
          </h1>
        </header>

        {/* Hero Section: Kinetic Orbital Ring + Giant Counter & Spotlight */}
        <section className="mt-4 text-center sm:mt-6" aria-label="Current counter and leader">
          <HeroOrbit isLocked={isLocked}>
            <div
              key={`counter-${state.counter}`}
              className="animate-counter-bump counter-gradient select-none font-extrabold leading-none tracking-[-0.06em] tabular-nums"
              style={{ fontSize: 'clamp(5.75rem, 22vw, 9.75rem)' }}
            >
              {state.counter}
            </div>
          </HeroOrbit>

          {/* Current #1 Brand Spotlight Card */}
          <div className="mx-auto mt-3 flex max-w-xl flex-col items-center gap-3 rounded-2xl border border-[#E2E8F0] bg-white/85 px-6 py-5 shadow-[0_12px_32px_-22px_rgba(15,23,42,0.18)] backdrop-blur-md">
            {isLocked && state.lockedBy ? (
              <div
                className="inline-flex items-center gap-2 rounded-full border border-[#FDE68A] bg-[#FEF3C7] px-3.5 py-1 text-xs font-semibold text-[#92400E]"
                role="status"
                aria-live="polite"
              >
                <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="font-mono tabular-nums">
                  Locked for {formatCountdown(remainingLockMs)}
                </span>
                <span className="font-normal text-[#B45309]">by {state.lockedBy}</span>
              </div>
            ) : (
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B45309]">
                <Crown className="h-3.5 w-3.5 fill-[#FDE68A] text-[#D97706]" aria-hidden="true" />
                <span>Current #1 Ruler</span>
              </div>
            )}

            <p className="max-w-md text-base leading-relaxed text-[#475569] [text-wrap:balance] sm:text-[17px]">
              {spotlightLine}
            </p>

            <a
              href={getSafeHref(leader.url)}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-0.5 inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-1.5 text-xs font-semibold text-[#0F172A] transition-colors hover:border-[#99F6E4] hover:bg-[#F0FDFA] hover:text-[#0F766E] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
            >
              <span>Visit Brand</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-[#64748B]" aria-hidden="true" />
            </a>
          </div>

          {/* Action Buttons (Zero Friction) */}
          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              disabled={isLocked}
              onClick={() => setModalMode('outbid')}
              className="flex min-h-12 w-full items-center justify-center whitespace-nowrap rounded-xl bg-[#0F766E] px-5 py-3 text-sm font-semibold text-white shadow-[0_8px_20px_-8px_rgba(15,118,110,0.5)] transition-all hover:-translate-y-px hover:bg-[#115E59] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E] disabled:translate-y-0 disabled:cursor-not-allowed disabled:bg-[#E2E8F0] disabled:text-[#64748B] disabled:shadow-none"
            >
              Outbid to #{nextCounter} — Pay {formatCurrency(nextMinBid)}
            </button>

            <button
              type="button"
              disabled={isLocked}
              onClick={() => setModalMode('lock')}
              className="flex min-h-12 w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-[#BAE6FD] bg-[#F0F9FF] px-5 py-3 text-sm font-semibold text-[#0369A1] transition-all hover:-translate-y-px hover:border-[#7DD3FC] hover:bg-[#E0F2FE] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0369A1] disabled:translate-y-0 disabled:cursor-not-allowed disabled:border-[#E2E8F0] disabled:bg-[#F8FAFC] disabled:text-[#94A3B8]"
            >
              <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Lock #1 for 1 Hour — Pay {formatCurrency(lockMinBid)}</span>
            </button>
          </div>

          {isLocked && state.lockedUntil !== null && (
            <p className="mt-3 text-xs text-[#64748B]">
              Arena unlocks at {formatUnlockTime(state.lockedUntil)} ·{' '}
              <button
                type="button"
                onClick={handleFastForwardUnlock}
                className="font-medium text-[#0369A1] underline decoration-[#BAE6FD] underline-offset-2 transition-colors hover:text-[#075985] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0369A1]"
              >
                (Demo: Fast-forward unlock)
              </button>
            </p>
          )}
        </section>

        {/* Kinetic Infinite Leaderboard Ribbon */}
        <div
          className="marquee-wrapper marquee-mask mt-11 overflow-hidden border-y border-[#E2E8F0] py-3"
          aria-label="Scrolling leaderboard highlights"
        >
          <div className="animate-marquee flex w-max items-center gap-8 pr-8">
            {tickerItems.map((item, idx) => (
              <div
                key={`${item.key}-${idx}`}
                className="flex shrink-0 items-center gap-2 text-xs text-[#475569]"
              >
                <span className="font-mono font-semibold tabular-nums text-[#0F766E]">
                  #{item.rank}
                </span>
                <span className="font-semibold text-[#0F172A]">{item.name}</span>
                <span className="font-mono tabular-nums text-[#64748B]">
                  {formatCurrency(item.bid)}
                </span>
                {item.flex && (
                  <>
                    <span className="text-[#CBD5E1]" aria-hidden="true">
                      /
                    </span>
                    <span className="max-w-[180px] truncate text-[#64748B]">
                      “{item.flex}”
                    </span>
                  </>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Live Outspent Scorecard */}
        <section
          className="mt-10 rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-[0_10px_30px_-24px_rgba(15,23,42,0.18)] sm:p-6"
          aria-labelledby="scorecard-heading"
        >
          <div className="mb-4 flex items-baseline justify-between gap-4">
            <h2
              id="scorecard-heading"
              className="text-sm font-bold tracking-tight text-[#0F172A]"
            >
              Live Scorecard
            </h2>
            <span className="font-mono text-xs tabular-nums text-[#64748B]">
              {state.brands.length} {state.brands.length === 1 ? 'brand' : 'brands'}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-[#F1F5F9] text-xs font-medium text-[#64748B]">
                  <th scope="col" className="w-16 pb-2.5 pl-2.5 pr-3 font-medium">
                    Rank
                  </th>
                  <th scope="col" className="pb-2.5 pr-4 font-medium">
                    Brand &amp; Flex
                  </th>
                  <th scope="col" className="w-24 pb-2.5 pr-2.5 text-right font-medium">
                    Paid
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {state.brands.map((brand, index) => {
                  const rank = index + 1;
                  const isTop = rank === 1;
                  const tone = getAvatarTone(brand.name);
                  const initial = brand.name.trim().charAt(0).toUpperCase() || '?';

                  return (
                    <tr
                      key={brand.id}
                      className={
                        isTop
                          ? celebrationKey > 0
                            ? 'animate-leader-flash bg-[#F0FDFA]'
                            : 'bg-[#F0FDFA]'
                          : 'bg-transparent transition-colors hover:bg-[#F8FAFC]'
                      }
                    >
                      <td className="py-3.5 pl-2.5 pr-3 align-top">
                        <span
                          className={`inline-flex items-center gap-1 font-mono text-sm tabular-nums ${
                            isTop
                              ? 'font-bold text-[#B45309]'
                              : rank === 2
                                ? 'font-semibold text-[#0369A1]'
                                : rank === 3
                                  ? 'font-semibold text-[#0F766E]'
                                  : 'text-[#64748B]'
                          }`}
                        >
                          {isTop && (
                            <Crown
                              className="h-3.5 w-3.5 shrink-0 fill-[#FDE68A] text-[#D97706]"
                              aria-hidden="true"
                            />
                          )}
                          <span>#{rank}</span>
                        </span>
                      </td>

                      <td className="py-3.5 pr-4 align-top">
                        <div className="flex items-start gap-3">
                          <span
                            aria-hidden="true"
                            className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border text-xs font-bold ${tone.bg} ${tone.text} ${tone.border}`}
                          >
                            {initial}
                          </span>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                              <a
                                href={getSafeHref(brand.url)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={`group inline-flex items-center gap-1 text-sm transition-colors hover:text-[#0F766E] hover:underline ${
                                  isTop
                                    ? 'font-bold text-[#0F172A]'
                                    : 'font-semibold text-[#0F172A]'
                                }`}
                              >
                                <span>{brand.name}</span>
                                <ArrowUpRight
                                  className="h-3.5 w-3.5 text-[#94A3B8] transition-colors group-hover:text-[#0F766E]"
                                  aria-hidden="true"
                                />
                              </a>
                              {brand.lockedForHour && (
                                <span className="inline-flex items-center gap-1 text-xs text-[#0369A1]">
                                  <Lock className="h-3 w-3" aria-hidden="true" />
                                  <span>1h lock</span>
                                </span>
                              )}
                            </div>
                            {brand.flex && (
                              <p
                                className={`mt-0.5 text-sm leading-snug ${
                                  isTop ? 'font-medium text-[#334155]' : 'text-[#64748B]'
                                }`}
                              >
                                {brand.flex}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>

                      <td
                        className={`py-3.5 pr-2.5 text-right align-top font-mono text-sm tabular-nums ${
                          isTop ? 'font-bold text-[#0F766E]' : 'font-medium text-[#334155]'
                        }`}
                      >
                        {formatCurrency(brand.bid)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Permanent Wall of History */}
        <footer className="mt-10 px-1 pt-2">
          <div className="mb-4 flex items-baseline justify-between gap-4">
            <h2 className="text-sm font-bold tracking-tight text-[#0F172A]">
              Wall of History
            </h2>
            <span className="font-mono text-xs tabular-nums text-[#64748B]">
              {state.history.length} {state.history.length === 1 ? 'event' : 'events'}
            </span>
          </div>

          <ul className="space-y-2.5 text-sm leading-relaxed text-[#475569]">
            {state.history.map((event) => {
              const relTime = formatRelativeTime(event.createdAt, now);

              if (event.type === 'lock') {
                return (
                  <li key={event.id} className="flex items-start gap-2.5">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[#E0F2FE] text-[#0369A1]">
                      <Lock className="h-3 w-3" aria-hidden="true" />
                    </span>
                    <span>
                      <span className="font-mono text-xs tabular-nums text-[#64748B]">
                        {relTime}
                      </span>{' '}
                      —{' '}
                      <span className="font-semibold text-[#0F172A]">
                        @{event.actorName}
                      </span>{' '}
                      locked the counter for 1 hour (
                      <span className="font-mono font-medium tabular-nums text-[#0369A1]">
                        {formatCurrency(event.amount)}
                      </span>
                      )
                    </span>
                  </li>
                );
              }

              if (event.type === 'seed') {
                return (
                  <li key={event.id} className="flex items-start gap-2.5">
                    <span
                      className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center"
                      aria-hidden="true"
                    >
                      <span className="h-2 w-2 rounded-full bg-[#10B981]" />
                    </span>
                    <span>
                      <span className="font-mono text-xs tabular-nums text-[#64748B]">
                        {relTime}
                      </span>{' '}
                      —{' '}
                      <span className="font-semibold text-[#0F172A]">
                        @{event.actorName}
                      </span>{' '}
                      opened the board at #1 (
                      <span className="font-mono tabular-nums text-[#047857]">
                        {formatCurrency(event.amount)}
                      </span>
                      )
                    </span>
                  </li>
                );
              }

              return (
                <li key={event.id} className="flex items-start gap-2.5">
                  <span
                    className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center"
                    aria-hidden="true"
                  >
                    <span className="h-2 w-2 rounded-full bg-[#0D9488]" />
                  </span>
                  <span>
                    <span className="font-mono text-xs tabular-nums text-[#64748B]">
                      {relTime}
                    </span>{' '}
                    —{' '}
                    <span className="font-semibold text-[#0F172A]">
                      @{event.actorName}
                    </span>{' '}
                    paid{' '}
                    <span className="font-mono font-medium tabular-nums text-[#0F766E]">
                      {formatCurrency(event.amount)}
                    </span>{' '}
                    to knock down{' '}
                    {event.displacedName ? (
                      <>
                        <span className="font-medium text-[#0F172A]">
                          @{event.displacedName}
                        </span>{' '}
                        <span className="font-mono text-xs tabular-nums text-[#64748B]">
                          (#{event.displacedNewRank ?? 2})
                        </span>
                      </>
                    ) : (
                      'the previous leader'
                    )}
                  </span>
                </li>
              );
            })}
          </ul>

          <div className="mt-10 flex items-center justify-between border-t border-[#E2E8F0] pt-6 text-xs text-[#64748B]">
            <span>Demo prototype · State saved locally</span>

            {confirmingReset ? (
              <span className="inline-flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleResetDemo}
                  className="font-semibold text-[#0F766E] underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
                >
                  Confirm reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmingReset(false)}
                  className="transition-colors hover:text-[#0F172A]"
                >
                  Cancel
                </button>
              </span>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmingReset(true)}
                className="underline decoration-[#CBD5E1] underline-offset-2 transition-colors hover:text-[#0F172A] hover:decoration-[#0F766E] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
              >
                Reset Demo Data
              </button>
            )}
          </div>
        </footer>
      </main>

      <OutbidModal
        isOpen={modalMode !== null}
        mode={modalMode ?? 'outbid'}
        nextCounter={nextCounter}
        minBid={activeMinBid}
        currentLeaderName={leader.name}
        onClose={() => setModalMode(null)}
        onSubmit={handleClaim}
      />
    </div>
  );
}
