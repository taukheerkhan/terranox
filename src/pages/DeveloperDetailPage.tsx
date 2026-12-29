import React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  Clock,
  FileCheck2,
  Layers,
  Map as MapIcon,
  MapPin,
  ShieldCheck,
  Star,
} from 'lucide-react';
import { useTerranox } from '../context/TerranoxContext';
import { formatINR, formatLakhs } from '../utils/cost';

export const DeveloperDetailPage: React.FC = () => {
  const { layouts, activeLayout, getLayoutCounts, openVisitPass, navigate } = useTerranox();

  const developerName = activeLayout.developerName;
  const devLayouts = layouts.filter((l) => l.developerName === developerName);
  const totalPlots = devLayouts.reduce((sum, l) => sum + l.plots.length, 0);
  const totalAvailable = devLayouts.reduce((sum, l) => sum + getLayoutCounts(l.id).available, 0);
  const avgRating =
    devLayouts.reduce((sum, l) => sum + l.rating, 0) / Math.max(1, devLayouts.length);
  const uniqueCities = Array.from(new Set(devLayouts.map((l) => `${l.city}, ${l.state}`)));
  const uniqueApprovals = Array.from(new Set(devLayouts.map((l) => l.approvalType)));
  const totalChecks = devLayouts.reduce((sum, l) => sum + l.reviewCount, 0);

  return (
    <main className="mx-auto max-w-[1380px] px-4 pt-6 pb-16 sm:px-6 lg:px-10">
      <button
        id="developer-detail-back"
        type="button"
        onClick={() => navigate('home')}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink)] cursor-pointer"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Explore
      </button>

      {/* Developer Hero Profile */}
      <section className="mt-5 rounded-[24px] border border-[var(--border)] bg-[var(--bg-elevated)] p-6 mp-shadow-card sm:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-4 sm:items-center">
            <span className="inline-flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[var(--bg-muted)] font-display text-2xl font-extrabold text-[var(--ink)] sm:h-20 sm:w-20">
              {activeLayout.builderInitials}
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--status-available-soft)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--status-available)]">
                  <BadgeCheck className="h-3.5 w-3.5" />
                  Verified Builder Partner
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-bold text-[var(--ink)]">
                  <Star className="h-3.5 w-3.5 fill-current" />
                  {avgRating.toFixed(1)} ({totalChecks} checks)
                </span>
              </div>
              <h1 className="mt-2 font-display text-2xl font-extrabold tracking-[-0.025em] text-[var(--ink)] sm:text-4xl">
                {developerName}
              </h1>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[var(--ink-secondary)]">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-4 w-4 text-[var(--brand)]" />
                  {uniqueCities.join(' · ')}
                </span>
                <span>·</span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-4 w-4" />
                  Replies {activeLayout.builderResponseTime}
                </span>
              </div>
            </div>
          </div>

          <button
            id="developer-book-visit"
            type="button"
            onClick={() => openVisitPass(activeLayout)}
            className="inline-flex h-12 shrink-0 items-center justify-center rounded-xl bg-[var(--brand)] px-6 text-sm font-bold text-white transition hover:bg-[var(--brand-hover)] cursor-pointer"
          >
            Book Direct Gate Visit
          </button>
        </div>

        {/* Key Developer Metrics */}
        <div className="mt-6 grid grid-cols-2 gap-3 border-t border-[var(--border)] pt-6 sm:grid-cols-4">
          <div className="rounded-2xl bg-[var(--bg-subtle)] p-4">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">Live on Terranox</div>
            <div className="mt-1 font-display text-2xl font-extrabold text-[var(--ink)]">
              {devLayouts.length} <span className="text-sm font-semibold text-[var(--ink-secondary)]">layout{devLayouts.length === 1 ? '' : 's'}</span>
            </div>
          </div>
          <div className="rounded-2xl bg-[var(--bg-subtle)] p-4">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">Total Delivered</div>
            <div className="mt-1 font-display text-2xl font-extrabold text-[var(--ink)]">
              {activeLayout.builderProjectsDelivered} <span className="text-sm font-semibold text-[var(--ink-secondary)]">projects</span>
            </div>
          </div>
          <div className="rounded-2xl bg-[var(--bg-subtle)] p-4">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">Sanctioned Plots</div>
            <div className="mt-1 font-display text-2xl font-extrabold text-[var(--ink)]">
              {totalPlots}
            </div>
          </div>
          <div className="rounded-2xl bg-[var(--bg-subtle)] p-4">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">Available Now</div>
            <div className="mt-1 font-display text-2xl font-extrabold text-[var(--status-available)]">
              {totalAvailable}
            </div>
          </div>
        </div>
      </section>

      {/* About & Verification Credentials */}
      <section className="mt-6 grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--brand)]">
            <ShieldCheck className="h-4 w-4" />
            Approvals & Compliance
          </div>
          <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
            All live layouts by {developerName} hold <strong className="text-[var(--ink)]">{uniqueApprovals.join(' / ')}</strong> approvals and pass Terranox&apos;s 7-point document folder check.
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--brand)]">
            <FileCheck2 className="h-4 w-4" />
            Direct Developer Desk
          </div>
          <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
            Zero broker syndicates. Your timestamped <strong className="font-mono-tech text-[var(--ink)]">BDR-XXXX</strong> pass connects directly with the builder&apos;s site desk.
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--brand)]">
            <MapPin className="h-4 w-4" />
            Operating Corridors
          </div>
          <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
            {devLayouts.map((l) => `${l.area} (${l.city})`).join(' · ')}.
          </p>
        </div>
      </section>

      {/* Layouts by This Developer */}
      <section className="mt-10">
        <h2 className="font-display text-2xl font-bold text-[var(--ink)]">
          Layouts by {developerName} ({devLayouts.length})
        </h2>
        <p className="mt-1 text-sm text-[var(--ink-secondary)]">
          Inspect full layout details and 7-point papers, or choose to open the 2D or 3D plot map.
        </p>

        <div className="mt-5 grid gap-6 md:grid-cols-2">
          {devLayouts.map((layout) => {
            const counts = getLayoutCounts(layout.id);
            const minArea = Math.min(...layout.plots.map((p) => p.areaSqFt));
            const fromLakhs = formatLakhs(minArea * layout.ratePerSqFt);

            return (
              <article
                key={layout.id}
                className="overflow-hidden rounded-[22px] border border-[var(--border)] bg-[var(--bg-elevated)] p-5 mp-shadow-card sm:p-6"
              >
                {/* Intentionally blank photo slot — no image added */}
                <div
                  data-blank-image-slot={layout.id}
                  className="mb-5 h-44 w-full rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-subtle)]"
                />

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--status-available-soft)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--status-available)]">
                    <BadgeCheck className="h-3.5 w-3.5" />
                    {layout.approvalLabel}
                  </span>
                  <span className="font-mono-tech text-xs font-semibold text-[var(--ink-secondary)]">
                    {counts.available} of {layout.plots.length} live
                  </span>
                </div>

                <h3 className="mt-3 font-display text-xl font-bold text-[var(--ink)]">{layout.name}</h3>
                <p className="mt-0.5 text-sm text-[var(--ink-secondary)]">
                  {layout.area}, {layout.city}, {layout.state} · {layout.totalAcres}
                </p>

                <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-[var(--bg-subtle)] p-3 text-center text-xs">
                  <div>
                    <div className="text-[10px] font-bold uppercase text-[var(--ink-muted)]">Rate</div>
                    <div className="mt-0.5 font-mono-tech font-bold text-[var(--ink)]">{formatINR(layout.ratePerSqFt)}/sf</div>
                  </div>
                  <div className="border-x border-[var(--border)]">
                    <div className="text-[10px] font-bold uppercase text-[var(--ink-muted)]">From</div>
                    <div className="mt-0.5 font-mono-tech font-bold text-[var(--ink)]">{fromLakhs}</div>
                  </div>
                  <div>
                    <div className="text-[10px] font-bold uppercase text-[var(--ink-muted)]">Sizes</div>
                    <div className="mt-0.5 font-mono-tech font-bold text-[var(--ink)]">{layout.sizeRangeLabel.split(' ')[0]} sf+</div>
                  </div>
                </div>

                <div className="mt-3 rounded-xl bg-[var(--bg-subtle)] px-3 py-2 font-mono-tech text-[11px] text-[var(--ink-secondary)] truncate">
                  K-RERA: {layout.reraNumber}
                </div>

                <ul className="mt-4 space-y-1.5">
                  {layout.highlights.slice(0, 3).map((h) => (
                    <li key={h} className="flex items-start gap-2 text-xs text-[var(--ink-secondary)]">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--status-available)]" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-[var(--border)] pt-4">
                  <button
                    id={`dev-layout-details-${layout.code.toLowerCase()}`}
                    type="button"
                    onClick={() => navigate('layout', layout.id)}
                    className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[var(--ink)] px-4 text-xs font-bold text-[var(--bg)] hover:opacity-90 cursor-pointer"
                  >
                    Details & Papers
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                  <button
                    id={`dev-layout-2d-${layout.code.toLowerCase()}`}
                    type="button"
                    onClick={() => navigate('masterplan', layout.id, undefined, '2d')}
                    className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] px-3.5 text-xs font-bold text-[var(--ink)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                  >
                    <MapIcon className="h-3.5 w-3.5 text-[var(--brand)]" />
                    2D
                  </button>
                  <button
                    id={`dev-layout-3d-${layout.code.toLowerCase()}`}
                    type="button"
                    onClick={() => navigate('masterplan', layout.id, undefined, '3d')}
                    className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] px-3.5 text-xs font-bold text-[var(--ink)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                  >
                    <Layers className="h-3.5 w-3.5 text-[var(--brand)]" />
                    3D
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </main>
  );
};
