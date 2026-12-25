import { FormEvent, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Check, Loader2, Lock, X } from 'lucide-react';
import {
  formatCurrency,
  MAX_BRAND_LENGTH,
  MAX_FLEX_LENGTH,
  normalizeUrl,
} from '../lib/storage';
import { BidMode, ClaimSubmission } from '../types';

interface OutbidModalProps {
  isOpen: boolean;
  mode: BidMode;
  nextCounter: number;
  minBid: number;
  currentLeaderName: string;
  onClose: () => void;
  onSubmit: (submission: ClaimSubmission) => void;
}

type ModalStep = 'details' | 'confirm';

export function OutbidModal({
  isOpen,
  mode,
  nextCounter,
  minBid,
  currentLeaderName,
  onClose,
  onSubmit,
}: OutbidModalProps) {
  const [step, setStep] = useState<ModalStep>('details');
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [flex, setFlex] = useState('');
  const [bidInput, setBidInput] = useState(String(minBid));
  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const nameInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setStep('details');
    setName('');
    setUrl('');
    setFlex('');
    setBidInput(String(minBid));
    setError(null);
    setIsProcessing(false);

    const focusTimer = window.setTimeout(() => {
      nameInputRef.current?.focus();
    }, 40);

    return () => window.clearTimeout(focusTimer);
  }, [isOpen, minBid, mode]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isProcessing) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isProcessing, onClose]);

  if (!isOpen) return null;

  const parsedBid = Math.floor(Number(bidInput));
  const displayAmount = Number.isFinite(parsedBid) && parsedBid > 0 ? parsedBid : minBid;
  const isLockMode = mode === 'lock';

  const handleDetailsSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Enter your brand name.');
      return;
    }

    const normalized = normalizeUrl(url);
    if (!normalized) {
      setError('Enter a valid website URL (for example, https://notion.so).');
      return;
    }

    if (!Number.isFinite(parsedBid) || parsedBid < minBid) {
      setError(`Minimum bid for this action is ${formatCurrency(minBid)}.`);
      return;
    }

    setError(null);
    setStep('confirm');
  };

  const handleConfirmPay = () => {
    const trimmedName = name.trim();
    const normalized = normalizeUrl(url);
    if (!trimmedName || !normalized || parsedBid < minBid) {
      setStep('details');
      setError('Please check your details and try again.');
      return;
    }

    setIsProcessing(true);
    window.setTimeout(() => {
      setIsProcessing(false);
      onSubmit({
        name: trimmedName,
        url: normalized,
        flex: flex.trim().slice(0, MAX_FLEX_LENGTH),
        amount: parsedBid,
        mode,
      });
    }, 550);
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="outbid-modal-title"
    >
      <div
        className="animate-backdrop-in absolute inset-0 bg-[#0F172A]/35 backdrop-blur-[3px]"
        onClick={() => {
          if (!isProcessing) onClose();
        }}
      />

      <div className="animate-modal-in relative z-10 w-full max-w-md rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-[0_24px_60px_-20px_rgba(15,23,42,0.24)] sm:p-7">
        <div className="flex items-start justify-between gap-4 border-b border-[#F1F5F9] pb-4">
          <div>
            <p className="text-xs font-medium text-[#64748B]">
              {isLockMode ? 'Claim #1 & freeze for 60 min' : `Outbid ${currentLeaderName}`}
            </p>
            <h2
              id="outbid-modal-title"
              className="mt-1 flex items-center gap-2 text-lg font-bold tracking-tight text-[#0F172A]"
            >
              {isLockMode && (
                <Lock className="h-4 w-4 shrink-0 text-[#0369A1]" aria-hidden="true" />
              )}
              <span>
                {step === 'details'
                  ? `Claim #${nextCounter}`
                  : 'Confirm & Pay (Demo Mode)'}
              </span>
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isProcessing}
            aria-label="Close modal"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#64748B] transition-colors hover:bg-[#F1F5F9] hover:text-[#0F172A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F172A] disabled:opacity-40"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {step === 'details' ? (
          <form onSubmit={handleDetailsSubmit} className="mt-5 space-y-4" noValidate>
            <div>
              <label
                htmlFor="brand-name"
                className="block text-xs font-semibold text-[#0F172A]"
              >
                Brand Name <span className="font-normal text-[#64748B]">(required)</span>
              </label>
              <input
                ref={nameInputRef}
                id="brand-name"
                type="text"
                required
                maxLength={MAX_BRAND_LENGTH}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Notion"
                className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-[#94A3B8] transition-colors focus:border-[#0D9488] focus:bg-white focus:outline-none focus:ring-3 focus:ring-[#CCFBF1]"
              />
            </div>

            <div>
              <label
                htmlFor="brand-url"
                className="block text-xs font-semibold text-[#0F172A]"
              >
                Website URL <span className="font-normal text-[#64748B]">(required)</span>
              </label>
              <input
                id="brand-url"
                type="url"
                required
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://notion.so"
                className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-[#94A3B8] transition-colors focus:border-[#0D9488] focus:bg-white focus:outline-none focus:ring-3 focus:ring-[#CCFBF1]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="brand-flex"
                  className="block text-xs font-semibold text-[#0F172A]"
                >
                  1-Line Flex / Roast{' '}
                  <span className="font-normal text-[#64748B]">(optional)</span>
                </label>
                <span className="font-mono text-xs tabular-nums text-[#64748B]">
                  {flex.length}/{MAX_FLEX_LENGTH}
                </span>
              </div>
              <input
                id="brand-flex"
                type="text"
                maxLength={MAX_FLEX_LENGTH}
                value={flex}
                onChange={(e) => setFlex(e.target.value)}
                placeholder="Still using spreadsheets?"
                className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-[#94A3B8] transition-colors focus:border-[#0D9488] focus:bg-white focus:outline-none focus:ring-3 focus:ring-[#CCFBF1]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="bid-amount"
                  className="block text-xs font-semibold text-[#0F172A]"
                >
                  Bid Amount (USD)
                </label>
                <span className="font-mono text-xs tabular-nums text-[#64748B]">
                  Min {formatCurrency(minBid)}
                </span>
              </div>
              <div className="relative mt-1.5">
                <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 font-mono text-sm text-[#64748B]">
                  $
                </span>
                <input
                  id="bid-amount"
                  type="number"
                  min={minBid}
                  step={1}
                  inputMode="numeric"
                  value={bidInput}
                  onChange={(e) => setBidInput(e.target.value)}
                  className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] py-2.5 pl-8 pr-3.5 font-mono text-sm font-medium tabular-nums text-[#0F172A] transition-colors focus:border-[#0D9488] focus:bg-white focus:outline-none focus:ring-3 focus:ring-[#CCFBF1]"
                />
              </div>
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2 text-xs font-medium text-[#B91C1C]"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              className={`mt-2 flex min-h-11 w-full items-center justify-center rounded-xl px-5 py-3 text-sm font-semibold text-white shadow-sm transition-all hover:-translate-y-px focus-visible:outline-2 focus-visible:outline-offset-2 ${
                isLockMode
                  ? 'bg-[#0369A1] hover:bg-[#075985] focus-visible:outline-[#0369A1]'
                  : 'bg-[#0F766E] hover:bg-[#115E59] focus-visible:outline-[#0F766E]'
              }`}
            >
              Pay {formatCurrency(displayAmount)} &amp; Claim #1 (Demo)
            </button>

            <p className="text-center text-xs text-[#64748B]">
              No account required · Prototype demo mode (no real payment)
            </p>
          </form>
        ) : (
          <div className="mt-5 space-y-5">
            <dl className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-sm">
              <div className="flex items-center justify-between gap-4 border-b border-[#E2E8F0] px-4 py-2.5">
                <dt className="text-[#64748B]">Brand</dt>
                <dd className="truncate font-semibold text-[#0F172A]">{name.trim()}</dd>
              </div>
              <div className="flex items-center justify-between gap-4 border-b border-[#E2E8F0] px-4 py-2.5">
                <dt className="text-[#64748B]">Link</dt>
                <dd className="truncate font-mono text-xs text-[#0F172A]">
                  {normalizeUrl(url)}
                </dd>
              </div>
              {flex.trim() && (
                <div className="flex items-start justify-between gap-4 border-b border-[#E2E8F0] px-4 py-2.5">
                  <dt className="shrink-0 text-[#64748B]">Flex</dt>
                  <dd className="text-right text-[#0F172A]">“{flex.trim()}”</dd>
                </div>
              )}
              <div className="flex items-center justify-between gap-4 border-b border-[#E2E8F0] px-4 py-2.5">
                <dt className="text-[#64748B]">Position</dt>
                <dd className="font-mono text-xs font-medium tabular-nums text-[#0F172A]">
                  #1 · Counter #{nextCounter}
                </dd>
              </div>
              {isLockMode && (
                <div className="flex items-center justify-between gap-4 border-b border-[#E2E8F0] px-4 py-2.5">
                  <dt className="text-[#64748B]">Freeze</dt>
                  <dd className="font-medium text-[#0369A1]">Locked for 60 minutes</dd>
                </div>
              )}
              <div
                className={`flex items-center justify-between gap-4 px-4 py-3 ${
                  isLockMode ? 'bg-[#F0F9FF]' : 'bg-[#F0FDFA]'
                }`}
              >
                <dt className="font-semibold text-[#0F172A]">Total Due (Demo)</dt>
                <dd className="font-mono text-base font-semibold tabular-nums text-[#0F172A]">
                  {formatCurrency(parsedBid)}
                </dd>
              </div>
            </dl>

            <p className="text-xs leading-relaxed text-[#64748B]">
              Simulated checkout step. Confirming updates the live counter and saves your
              brand in this browser’s local storage without charging any card.
            </p>

            <div className="flex flex-col-reverse gap-2.5 sm:flex-row">
              <button
                type="button"
                onClick={() => setStep('details')}
                disabled={isProcessing}
                className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-4 py-2.5 text-sm font-medium text-[#0F172A] transition-colors hover:bg-[#F8FAFC] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F172A] disabled:opacity-50"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Back</span>
              </button>

              <button
                type="button"
                onClick={handleConfirmPay}
                disabled={isProcessing}
                className={`flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:-translate-y-px focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-85 ${
                  isLockMode
                    ? 'bg-[#0369A1] hover:bg-[#075985] focus-visible:outline-[#0369A1]'
                    : 'bg-[#0F766E] hover:bg-[#115E59] focus-visible:outline-[#0F766E]'
                }`}
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Processing demo payment…</span>
                  </>
                ) : (
                  <>
                    <Check className="h-4 w-4" aria-hidden="true" />
                    <span>Confirm &amp; Pay (Demo Mode)</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
