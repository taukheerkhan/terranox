import React, { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Copy,
  GitCompareArrows,
  MessageCircle,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { useTerranox } from '../context/TerranoxContext';
import { STATUS_META } from '../data/layouts';
import { calculatePlotCost, formatINR, formatLakhs, generatePassCode } from '../utils/cost';
import { BankLogo } from './Logos';

function useEscapeClose(isOpen: boolean, onClose: () => void) {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);
}

export const VisitPassModal: React.FC = () => {
  const { visitPassTarget, closeVisitPass, showToast } = useTerranox();
  const [name, setName] = useState('');
  const [buyerCity, setBuyerCity] = useState('Bidar');
  const [visitMode, setVisitMode] = useState<'in-person' | 'video'>('in-person');
  const [preferredSlot, setPreferredSlot] = useState('This Weekend · 10:30 AM');
  const [generatedPass, setGeneratedPass] = useState<{ code: string; timestamp: string } | null>(null);

  const layout = visitPassTarget?.layout ?? null;
  const plot = visitPassTarget?.plot ?? null;

  const handleClose = () => {
    setGeneratedPass(null);
    closeVisitPass();
  };

  useEscapeClose(Boolean(visitPassTarget), handleClose);

  const whatsappMessage = useMemo(() => {
    if (!layout) return '';
    const pass = generatedPass?.code ?? 'BDR-NEW';
    const plotText = plot
      ? `Plot #${plot.number} (${plot.widthFt}×${plot.depthFt} ft, ${plot.facing} facing)`
      : 'layout walkthrough';
    return encodeURIComponent(
      `Hi Terranox Desk, my Site Visit Pass is *${pass}*.\nLayout: ${layout.name} (${layout.area}, Bidar)\nInterest: ${plotText}\nMode: ${visitMode === 'video' ? 'Live Video Tour' : 'In-Person Gate Visit'}\nPreferred Slot: ${preferredSlot}\nBuyer: ${name.trim() || 'Prospective Buyer'} (${buyerCity}). Please share gate directions without sharing my number with brokers.`
    );
  }, [generatedPass, layout, plot, visitMode, preferredSlot, name, buyerCity]);

  if (!visitPassTarget || !layout) return null;

  const handleGenerate = (e: React.FormEvent) => {
    e.preventDefault();
    const code = generatePassCode('BDR');
    const timestamp = new Date().toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
    setGeneratedPass({ code, timestamp });
    showToast(`Visit Pass ${code} generated`, 'success');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="visit-pass-title"
      onClick={handleClose}
    >
      <div
        className="animate-modal-rise relative w-full max-w-lg rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-6 shadow-[var(--shadow-modal)] sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          id="visit-pass-close"
          type="button"
          onClick={handleClose}
          className="absolute top-4 right-4 inline-flex h-9 w-9 items-center justify-center rounded-full bg-[var(--bg-muted)] text-[var(--ink)] hover:opacity-80 cursor-pointer"
          aria-label="Close modal"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--brand)]">
          <ShieldCheck className="h-4 w-4" />
          Private Gate Visit Pass
        </div>
        <h3 id="visit-pass-title" className="mt-1.5 font-display text-2xl font-bold tracking-tight text-[var(--ink)]">
          {layout.name}
        </h3>
        <p className="mt-0.5 text-sm text-[var(--ink-secondary)]">
          {plot ? `Plot #${plot.number} (${plot.widthFt}×${plot.depthFt} ft, ${plot.facing})` : `Full layout tour · ${layout.area}`}
        </p>

        {!generatedPass ? (
          <form onSubmit={handleGenerate} className="mt-5 space-y-4">
            <div className="grid grid-cols-2 gap-2.5">
              {(['in-person', 'video'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setVisitMode(m)}
                  className={`rounded-xl border px-3.5 py-3 text-left text-sm transition cursor-pointer ${
                    visitMode === m
                      ? 'border-[var(--ink)] bg-[var(--bg-subtle)] text-[var(--ink)]'
                      : 'border-[var(--border-strong)] bg-[var(--bg)] text-[var(--ink-secondary)]'
                  }`}
                >
                  <span className="block font-bold">{m === 'in-person' ? 'In-person visit' : 'Live video tour'}</span>
                  <span className="text-[11px] text-[var(--ink-muted)]">
                    {m === 'in-person' ? 'Meet builder at gate' : 'For NRI & outstation'}
                  </span>
                </button>
              ))}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-xs font-semibold text-[var(--ink-secondary)]">
                Your name
                <input
                  required
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Arjun Kulkarni"
                  className="mt-1.5 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--ink)] outline-none focus:border-[var(--ink)]"
                />
              </label>
              <label className="block text-xs font-semibold text-[var(--ink-secondary)]">
                Your city
                <select
                  value={buyerCity}
                  onChange={(e) => setBuyerCity(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--ink)] outline-none focus:border-[var(--ink)]"
                >
                  <option>Bidar</option>
                  <option>Bengaluru</option>
                  <option>Hyderabad</option>
                  <option>Pune</option>
                  <option>Abroad (NRI)</option>
                </select>
              </label>
            </div>

            <label className="block text-xs font-semibold text-[var(--ink-secondary)]">
              Preferred slot
              <select
                value={preferredSlot}
                onChange={(e) => setPreferredSlot(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--ink)] outline-none focus:border-[var(--ink)]"
              >
                <option>This Weekend · 10:30 AM</option>
                <option>This Weekend · 4:30 PM (Golden Hour)</option>
                <option>Tomorrow · 11:00 AM</option>
                <option>Weekday · 5:00 PM</option>
              </select>
            </label>

            <p className="rounded-xl bg-[var(--bg-subtle)] p-3 text-xs leading-relaxed text-[var(--ink-secondary)]">
              Your phone number is never broadcast to random brokers. One timestamped pass connects you directly to {layout.developerName}.
            </p>

            <button
              id="visit-pass-submit"
              type="submit"
              className="w-full rounded-xl bg-[var(--brand)] py-3 text-sm font-bold text-white transition hover:bg-[var(--brand-hover)] cursor-pointer"
            >
              Generate Visit Pass
            </button>
          </form>
        ) : (
          <div className="mt-5 space-y-4">
            <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] p-5 text-center">
              <CheckCircle2 className="mx-auto h-7 w-7 text-[#0f8a5f]" />
              <p className="mt-2 text-xs font-bold uppercase tracking-wider text-[var(--ink-secondary)]">
                Verified Visit Pass Ready
              </p>
              <div className="mt-1 flex items-center justify-center gap-2">
                <span className="font-mono-tech text-3xl font-bold tracking-wider text-[var(--ink)]">
                  {generatedPass.code}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(generatedPass.code);
                    showToast(`Copied ${generatedPass.code}`, 'success');
                  }}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--bg)] text-[var(--ink)] cursor-pointer"
                  aria-label="Copy pass code"
                >
                  <Copy className="h-3.5 w-3.5" />
                </button>
              </div>
              <p className="mt-2 font-mono-tech text-[11px] text-[var(--ink-muted)]">
                Issued {generatedPass.timestamp} · {buyerCity}
              </p>
            </div>
            <a
              href={`https://wa.me/919000000000?text=${whatsappMessage}`}
              target="_blank"
              rel="noreferrer"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#16a34a] py-3 text-sm font-bold text-white hover:bg-[#15803d]"
            >
              <MessageCircle className="h-4 w-4" />
              Open WhatsApp Pass
            </a>
            <button
              type="button"
              onClick={handleClose}
              className="w-full rounded-xl border border-[var(--border-strong)] py-2.5 text-sm font-semibold text-[var(--ink)] cursor-pointer"
            >
              Done
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export const CompareModal: React.FC = () => {
  const {
    compareOpen,
    setCompareOpen,
    shortlist,
    layouts,
    statusMap,
    removeShortlist,
    navigate,
    setSelectedPlotId,
    openVisitPass,
  } = useTerranox();

  useEscapeClose(compareOpen, () => setCompareOpen(false));
  if (!compareOpen) return null;

  const entries = shortlist
    .map((entry) => {
      const layout = layouts.find((l) => l.id === entry.layoutId);
      const plot = layout?.plots.find((p) => p.id === entry.plotId);
      if (!layout || !plot) return null;
      return {
        layout,
        plot,
        status: statusMap[plot.id] ?? plot.defaultStatus,
        cost: calculatePlotCost(plot, layout.ratePerSqFt),
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      onClick={() => setCompareOpen(false)}
    >
      <div
        className="animate-modal-rise relative max-h-[88vh] w-full max-w-4xl overflow-y-auto rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-6 shadow-[var(--shadow-modal)] sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => setCompareOpen(false)}
          className="absolute top-4 right-4 inline-flex h-9 w-9 items-center justify-center rounded-full bg-[var(--bg-muted)] text-[var(--ink)] cursor-pointer"
          aria-label="Close compare modal"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--brand)]">
          <GitCompareArrows className="h-4 w-4" />
          Saved Shortlist ({entries.length}/3)
        </div>
        <h3 className="mt-1.5 font-display text-2xl font-bold text-[var(--ink)]">
          Compare plots side by side
        </h3>

        {entries.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-subtle)] p-10 text-center">
            <p className="font-display text-base font-bold text-[var(--ink)]">No plots saved yet</p>
            <p className="mt-1 text-sm text-[var(--ink-secondary)]">
              Open any layout&apos;s 3D Map and tap the heart icon on up to 3 plots to compare dimensions, facing, and all-in costs.
            </p>
            <button
              type="button"
              onClick={() => {
                setCompareOpen(false);
                navigate('masterplan');
              }}
              className="mt-5 rounded-full bg-[var(--brand)] px-6 py-2.5 text-sm font-bold text-white cursor-pointer"
            >
              Open 3D Map
            </button>
          </div>
        ) : (
          <div className="mt-6 overflow-x-auto">
            <div className="grid min-w-[560px] gap-4" style={{ gridTemplateColumns: `repeat(${entries.length}, minmax(180px, 1fr))` }}>
              {entries.map(({ layout, plot, status, cost }) => (
                <div key={plot.id} className="rounded-2xl border border-[var(--border)] bg-[var(--bg-subtle)] p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[11px] font-semibold text-[var(--ink-secondary)]">{layout.name}</span>
                      <h4 className="font-display text-xl font-bold text-[var(--ink)]">Plot #{plot.number}</h4>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeShortlist(plot.id)}
                      className="rounded-lg p-1.5 text-[var(--ink-muted)] hover:text-red-500 cursor-pointer"
                      aria-label="Remove plot"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <span
                    className="mt-2 inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                    style={{ backgroundColor: STATUS_META[status].softBg, color: STATUS_META[status].color }}
                  >
                    <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: STATUS_META[status].hex }} />
                    {STATUS_META[status].label}
                  </span>
                  <dl className="mt-4 space-y-2 border-t border-[var(--border)] pt-3 text-xs">
                    <div className="flex justify-between"><dt className="text-[var(--ink-muted)]">Dimensions</dt><dd className="font-mono-tech font-semibold text-[var(--ink)]">{plot.widthFt}×{plot.depthFt} ft</dd></div>
                    <div className="flex justify-between"><dt className="text-[var(--ink-muted)]">Area</dt><dd className="font-mono-tech font-semibold text-[var(--ink)]">{plot.areaSqFt.toLocaleString('en-IN')} sf</dd></div>
                    <div className="flex justify-between"><dt className="text-[var(--ink-muted)]">Facing</dt><dd className="font-semibold text-[var(--ink)]">{plot.facing}</dd></div>
                    <div className="flex justify-between"><dt className="text-[var(--ink-muted)]">Road</dt><dd className="font-semibold text-[var(--ink)]">{plot.roadWidthFt} ft</dd></div>
                    <div className="flex justify-between"><dt className="text-[var(--ink-muted)]">Rate</dt><dd className="font-mono-tech text-[var(--ink)]">{formatINR(layout.ratePerSqFt)}/sf</dd></div>
                    <div className="flex justify-between"><dt className="text-[var(--ink-muted)]">Stamp & Reg</dt><dd className="font-mono-tech text-[var(--ink)]">{formatINR(cost.govtChargesTotal)}</dd></div>
                    <div className="flex items-baseline justify-between border-t border-[var(--border)] pt-2">
                      <dt className="font-bold text-[var(--ink)]">All-In Est.</dt>
                      <dd className="font-mono-tech text-base font-extrabold text-[var(--ink)]">{formatLakhs(cost.totalEstimate)}</dd>
                    </div>
                  </dl>
                  <div className="mt-4 flex flex-col gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setCompareOpen(false);
                        navigate('masterplan', layout.id);
                        setTimeout(() => setSelectedPlotId(plot.id), 40);
                      }}
                      className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] py-2 text-xs font-semibold text-[var(--ink)] cursor-pointer"
                    >
                      View in 3D
                    </button>
                    <button
                      type="button"
                      disabled={status === 'sold'}
                      onClick={() => {
                        setCompareOpen(false);
                        openVisitPass(layout, plot);
                      }}
                      className={`rounded-xl py-2 text-xs font-bold ${
                        status === 'sold'
                          ? 'cursor-not-allowed border border-[var(--border-strong)] bg-[var(--bg-muted)] text-[var(--ink-muted)]'
                          : status === 'booked'
                            ? 'cursor-pointer bg-amber-600 text-white hover:bg-amber-700'
                            : 'cursor-pointer bg-[var(--brand)] text-white hover:bg-[var(--brand-hover)]'
                      }`}
                    >
                      {status === 'sold' ? 'Sold' : status === 'booked' ? 'Waitlist Visit' : 'Book Visit'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export const LoanCallbackModal: React.FC = () => {
  const { loanCallbackBank, setLoanCallbackBank, activeLayout, showToast } = useTerranox();
  const [fullName, setFullName] = useState('');
  const [employment, setEmployment] = useState('Salaried (Private / IT)');
  const [submitted, setSubmitted] = useState(false);

  const close = () => {
    setSubmitted(false);
    setLoanCallbackBank(null);
  };
  useEscapeClose(Boolean(loanCallbackBank), close);
  if (!loanCallbackBank) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs" role="dialog" aria-modal="true" onClick={close}>
      <div className="animate-modal-rise relative w-full max-w-md rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-6 shadow-[var(--shadow-modal)]" onClick={(e) => e.stopPropagation()}>
        <button type="button" onClick={close} className="absolute top-4 right-4 inline-flex h-9 w-9 items-center justify-center rounded-full bg-[var(--bg-muted)] text-[var(--ink)] cursor-pointer" aria-label="Close"><X className="h-4 w-4" /></button>
        <BankLogo id={loanCallbackBank.id} />
        <h3 className="mt-3 font-display text-xl font-bold text-[var(--ink)]">Request eligibility callback</h3>
        <p className="mt-1 text-xs text-[var(--ink-secondary)]">{loanCallbackBank.indicativeRate} · Max LTV {loanCallbackBank.maxLtv} · {activeLayout.name}</p>
        {!submitted ? (
          <form className="mt-5 space-y-3.5" onSubmit={(e) => { e.preventDefault(); setSubmitted(true); showToast(`Callback requested with ${loanCallbackBank.shortName}`, 'success'); }}>
            <label className="block text-xs font-semibold text-[var(--ink-secondary)]">
              Full name
              <input required type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="e.g., Priya Deshmukh" className="mt-1.5 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--ink)] outline-none focus:border-[var(--ink)]" />
            </label>
            <label className="block text-xs font-semibold text-[var(--ink-secondary)]">
              Employment type
              <select value={employment} onChange={(e) => setEmployment(e.target.value)} className="mt-1.5 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--ink)] outline-none">
                <option>Salaried (Private / IT)</option>
                <option>Government / PSU</option>
                <option>Self-Employed / Business</option>
                <option>NRI (Overseas Income)</option>
              </select>
            </label>
            <button type="submit" className="w-full rounded-xl bg-[var(--brand)] py-3 text-sm font-bold text-white cursor-pointer">Request callback</button>
          </form>
        ) : (
          <div className="mt-5 rounded-2xl bg-[var(--bg-subtle)] p-5 text-center">
            <CheckCircle2 className="mx-auto h-7 w-7 text-[#0f8a5f]" />
            <p className="mt-2 font-display text-base font-bold text-[var(--ink)]">Request logged</p>
            <p className="mt-1 text-xs text-[var(--ink-secondary)]">{fullName} ({employment}) queued for {loanCallbackBank.shortName} pre-check.</p>
            <button type="button" onClick={close} className="mt-4 w-full rounded-xl border border-[var(--border-strong)] py-2 text-xs font-semibold text-[var(--ink)] cursor-pointer">Close</button>
          </div>
        )}
      </div>
    </div>
  );
};

export const BuilderOnboardModal: React.FC = () => {
  const { builderModalOpen, setBuilderModalOpen, showToast } = useTerranox();
  const [company, setCompany] = useState('');
  const [project, setProject] = useState('');
  const [city, setCity] = useState('Bidar');
  const [approval, setApproval] = useState('BUDA');
  const [ticket, setTicket] = useState<string | null>(null);

  const close = () => {
    setTicket(null);
    setBuilderModalOpen(false);
  };
  useEscapeClose(builderModalOpen, close);
  if (!builderModalOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs" role="dialog" aria-modal="true" onClick={close}>
      <div className="animate-modal-rise relative w-full max-w-lg rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-6 shadow-[var(--shadow-modal)] sm:p-7" onClick={(e) => e.stopPropagation()}>
        <button type="button" onClick={close} className="absolute top-4 right-4 inline-flex h-9 w-9 items-center justify-center rounded-full bg-[var(--bg-muted)] text-[var(--ink)] cursor-pointer" aria-label="Close"><X className="h-4 w-4" /></button>
        <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--brand)]">
          <Building2 className="h-4 w-4" />
          Builder Partner Onboarding
        </div>
        <h3 className="mt-1.5 font-display text-2xl font-bold text-[var(--ink)]">List your layout</h3>
        <p className="mt-1 text-sm text-[var(--ink-secondary)]">Reach verified buyers with a live 3D plan built from your sanctioned blueprint.</p>
        {!ticket ? (
          <form className="mt-5 space-y-3.5" onSubmit={(e) => { e.preventDefault(); const c = generatePassCode('TXB'); setTicket(c); showToast(`Partner ticket ${c} created`, 'success'); }}>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-xs font-semibold text-[var(--ink-secondary)]">
                Company / Developer
                <input required type="text" value={company} onChange={(e) => setCompany(e.target.value)} placeholder="e.g., Deccan Estates" className="mt-1.5 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--ink)] outline-none focus:border-[var(--ink)]" />
              </label>
              <label className="block text-xs font-semibold text-[var(--ink-secondary)]">
                Project name
                <input required type="text" value={project} onChange={(e) => setProject(e.target.value)} placeholder="e.g., Palm Residency" className="mt-1.5 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--ink)] outline-none focus:border-[var(--ink)]" />
              </label>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-xs font-semibold text-[var(--ink-secondary)]">
                City
                <select value={city} onChange={(e) => setCity(e.target.value)} className="mt-1.5 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--ink)] outline-none">
                  <option>Bidar</option>
                  <option>Kalaburagi</option>
                  <option>Hyderabad</option>
                  <option>Pune</option>
                  <option>Bengaluru</option>
                </select>
              </label>
              <label className="block text-xs font-semibold text-[var(--ink-secondary)]">
                Approval authority
                <select value={approval} onChange={(e) => setApproval(e.target.value)} className="mt-1.5 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--ink)] outline-none">
                  <option>BUDA</option>
                  <option>DTCP</option>
                  <option>BMRDA</option>
                  <option>HMDA</option>
                </select>
              </label>
            </div>
            <button id="builder-submit-btn" type="submit" className="mt-2 w-full rounded-xl bg-[#1a1a1a] py-3 text-sm font-bold text-white hover:opacity-90 dark:bg-white dark:text-neutral-900 cursor-pointer">
              Submit for 7-point verification
            </button>
          </form>
        ) : (
          <div className="mt-5 space-y-4 text-center">
            <div className="rounded-2xl bg-[var(--bg-subtle)] p-5">
              <CheckCircle2 className="mx-auto h-7 w-7 text-[#0f8a5f]" />
              <p className="mt-2 text-xs font-bold uppercase text-[var(--ink-secondary)]">Onboarding Ticket</p>
              <p className="mt-1 font-mono-tech text-3xl font-bold text-[var(--ink)]">{ticket}</p>
              <p className="mt-1 text-xs text-[var(--ink-muted)]">{company} · {project} ({approval}, {city})</p>
            </div>
            <button type="button" onClick={close} className="w-full rounded-xl border border-[var(--border-strong)] py-2.5 text-sm font-semibold text-[var(--ink)] cursor-pointer">Done</button>
          </div>
        )}
      </div>
    </div>
  );
};
