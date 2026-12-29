import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  FileCheck2,
  GraduationCap,
  Heart,
  Landmark,
  Layers,
  Map as MapIcon,
  MapPin,
  Navigation,
  Route,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Star,
  TrainFront,
  Trees,
  X,
} from 'lucide-react';
import { useTerranox } from '../context/TerranoxContext';
import { STATUS_META } from '../data/layouts';
import type { DocumentItem, LandmarkItem, PlotStatus } from '../types';
import { formatINR, formatLakhs } from '../utils/cost';

function landmarkIcon(cat: LandmarkItem['category']) {
  switch (cat) {
    case 'Transit': return TrainFront;
    case 'Healthcare': return Building2;
    case 'Education': return GraduationCap;
    case 'Highway': return Route;
    case 'Market': return ShoppingBag;
    case 'Heritage': return Landmark;
  }
}

export const LayoutDetailPage: React.FC = () => {
  const {
    layouts,
    activeLayout,
    getLayoutCounts,
    savedLayoutIds,
    toggleSaveLayout,
    openVisitPass,
    navigate,
    showToast,
  } = useTerranox();

  const [previewDoc, setPreviewDoc] = useState<DocumentItem | null>(null);

  useEffect(() => {
    if (!previewDoc) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPreviewDoc(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [previewDoc]);

  const counts = getLayoutCounts(activeLayout.id);
  const totalPlots = activeLayout.plots.length;
  const minArea = Math.min(...activeLayout.plots.map((p) => p.areaSqFt));
  const fromLakhs = formatLakhs(minArea * activeLayout.ratePerSqFt);
  const isFav = savedLayoutIds.includes(activeLayout.id);
  const devLayoutsCount = layouts.filter((l) => l.developerName === activeLayout.developerName).length;
  const gpsUrl = `https://www.google.com/maps/search/?api=1&query=${activeLayout.gpsCoords.lat},${activeLayout.gpsCoords.lng}`;

  const shareLayout = () => {
    const shareUrl = `${window.location.origin}${window.location.pathname}#/layout?layout=${activeLayout.id}`;
    navigator.clipboard?.writeText(shareUrl).catch(() => undefined);
    showToast(`Copied link to ${activeLayout.name}`, 'success');
  };

  return (
    <main className="mx-auto max-w-[1380px] px-4 pt-6 pb-16 sm:px-6 lg:px-10">
      {/* Top Breadcrumb Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-4">
          <button
            id="layout-detail-back"
            type="button"
            onClick={() => navigate('home')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink)] cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Explore
          </button>
          <button
            id="layout-detail-share"
            type="button"
            onClick={shareLayout}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink)] cursor-pointer"
          >
            <Share2 className="h-3.5 w-3.5" />
            Share
          </button>
        </div>

        <button
          id="layout-detail-save"
          type="button"
          onClick={() => toggleSaveLayout(activeLayout.id)}
          className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg)] px-3.5 py-1.5 text-xs font-bold text-[var(--ink)] transition hover:bg-[var(--bg-subtle)] cursor-pointer"
        >
          <Heart
            className="h-4 w-4"
            style={{
              color: isFav ? 'var(--brand)' : 'var(--ink-secondary)',
              fill: isFav ? 'var(--brand)' : 'none',
            }}
          />
          {isFav ? 'Saved' : 'Save layout'}
        </button>
      </div>

      {/* Layout Identity Header */}
      <section className="mt-5 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-3xl">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--status-available-soft)] px-3 py-1 text-xs font-bold text-[var(--status-available)]">
              <BadgeCheck className="h-3.5 w-3.5" />
              {activeLayout.approvalLabel}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-subtle)] px-3 py-1 text-xs font-semibold text-[var(--ink)]">
              <Star className="h-3.5 w-3.5 fill-current" />
              {activeLayout.rating.toFixed(1)} ({activeLayout.reviewCount} checks)
            </span>
          </div>

          <h1 className="mt-3 font-display text-3xl font-extrabold tracking-[-0.03em] text-[var(--ink)] sm:text-4xl">
            {activeLayout.name}
          </h1>
          <p className="mt-1.5 text-[15.5px] leading-relaxed text-[var(--ink-secondary)]">
            {activeLayout.tagline}
          </p>

          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-[var(--ink-secondary)]">
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-4 w-4 text-[var(--brand)]" />
              <strong className="font-semibold text-[var(--ink)]">{activeLayout.area}</strong>, {activeLayout.city}, {activeLayout.state}
            </span>
            <span>·</span>
            <button
              id="layout-detail-dev-link"
              type="button"
              onClick={() => navigate('developer', activeLayout.id)}
              className="inline-flex items-center gap-1 font-semibold text-[var(--ink)] underline decoration-[var(--border-strong)] underline-offset-4 hover:text-[var(--brand)] cursor-pointer"
            >
              <Building2 className="h-3.5 w-3.5" />
              {activeLayout.developerName}
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-subtle)] px-5 py-4 lg:text-right">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">Base rate</div>
          <div className="mt-0.5 font-mono-tech text-2xl font-extrabold text-[var(--ink)]">
            {formatINR(activeLayout.ratePerSqFt)}
            <span className="font-sans text-xs font-medium text-[var(--ink-secondary)]"> / sq.ft</span>
          </div>
          <div className="mt-0.5 text-xs text-[var(--ink-secondary)]">
            Plots from <strong className="font-mono-tech text-[var(--ink)]">{fromLakhs}</strong> · {totalPlots} total plots
          </div>
        </div>
      </section>

      {/* Blank Image Gallery Space (intentionally left empty — no images added) */}
      <section aria-label="Layout photos" className="mt-7">
        <div className="grid gap-3 md:grid-cols-12">
          <div
            data-blank-image-slot="primary"
            className="min-h-[260px] rounded-[22px] border border-dashed border-[var(--border-strong)] bg-[var(--bg-subtle)] sm:min-h-[340px] md:col-span-7"
          />
          <div className="grid grid-cols-2 gap-3 md:col-span-5">
            <div data-blank-image-slot="2" className="min-h-[120px] rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-subtle)] sm:min-h-[164px]" />
            <div data-blank-image-slot="3" className="min-h-[120px] rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-subtle)] sm:min-h-[164px]" />
            <div data-blank-image-slot="4" className="min-h-[120px] rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-subtle)] sm:min-h-[164px]" />
            <div data-blank-image-slot="5" className="min-h-[120px] rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-subtle)] sm:min-h-[164px]" />
          </div>
        </div>
      </section>

      {/* Explicit 2D / 3D Map Choice Bar + Visit Pass Action */}
      <section className="mt-6 rounded-[22px] border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-5 mp-shadow-card sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-[var(--ink)]">Explore interactive plot map</h2>
            <p className="mt-0.5 text-sm text-[var(--ink-secondary)]">
              Choose whether to inspect this layout in flat 2D plan view or interactive 3D masterplan view.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              id="layout-open-2d-map"
              type="button"
              onClick={() => navigate('masterplan', activeLayout.id, undefined, '2d')}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] px-5 text-sm font-bold text-[var(--ink)] transition hover:bg-[var(--bg-subtle)] cursor-pointer"
            >
              <MapIcon className="h-4 w-4 text-[var(--brand)]" />
              Open 2D Map
            </button>
            <button
              id="layout-open-3d-map"
              type="button"
              onClick={() => navigate('masterplan', activeLayout.id, undefined, '3d')}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[var(--ink)] px-5 text-sm font-bold text-[var(--bg)] transition hover:opacity-90 cursor-pointer"
            >
              <Layers className="h-4 w-4" />
              Open 3D Map
            </button>
            <button
              id="layout-book-visit"
              type="button"
              onClick={() => openVisitPass(activeLayout)}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[var(--brand)] px-5 text-sm font-bold text-white transition hover:bg-[var(--brand-hover)] cursor-pointer"
            >
              Book Site Visit
            </button>
          </div>
        </div>

        {/* Live Plot Status Summary */}
        <div className="mt-5 grid grid-cols-2 gap-2.5 border-t border-[var(--border)] pt-4 sm:grid-cols-4">
          {(['available', 'hold', 'booked', 'sold'] as PlotStatus[]).map((st) => (
            <div key={st} className="flex items-center justify-between rounded-xl bg-[var(--bg-subtle)] px-3.5 py-2.5 text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--ink-secondary)]">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: STATUS_META[st].hex }} />
                {STATUS_META[st].label}
              </span>
              <span className="font-mono-tech text-sm font-bold text-[var(--ink)]">{counts[st]}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Layout Overview & Developer Card */}
      <section className="mt-8 grid gap-6 lg:grid-cols-12">
        <div className="rounded-[22px] border border-[var(--border)] bg-[var(--bg-elevated)] p-6 lg:col-span-8">
          <h2 className="font-display text-xl font-bold text-[var(--ink)]">Layout details & highlights</h2>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="rounded-2xl bg-[var(--bg-subtle)] p-4">
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">Total Area</div>
              <div className="mt-1 font-mono-tech text-sm font-bold text-[var(--ink)]">{activeLayout.totalAcres}</div>
            </div>
            <div className="rounded-2xl bg-[var(--bg-subtle)] p-4">
              <div className="flex items-center gap-1 text-[10.5px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                <Trees className="h-3 w-3 text-[#0f8a5f]" /> Park & Civic
              </div>
              <div className="mt-1 font-mono-tech text-sm font-bold text-[var(--ink)]">{activeLayout.parkPercent}</div>
            </div>
            <div className="rounded-2xl bg-[var(--bg-subtle)] p-4">
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">Road Widths</div>
              <div className="mt-1 text-sm font-bold text-[var(--ink)]">{activeLayout.roadWidths}</div>
            </div>
            <div className="rounded-2xl bg-[var(--bg-subtle)] p-4">
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">Plot Sizes</div>
              <div className="mt-1 font-mono-tech text-sm font-bold text-[var(--ink)]">{activeLayout.sizeRangeLabel}</div>
            </div>
            <div className="rounded-2xl bg-[var(--bg-subtle)] p-4">
              <div className="flex items-center gap-1 text-[10.5px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                <Calendar className="h-3 w-3" /> Sanctioned
              </div>
              <div className="mt-1 text-sm font-bold text-[var(--ink)]">{activeLayout.sanctionDate}</div>
            </div>
            <div className="rounded-2xl bg-[var(--bg-subtle)] p-4">
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">Approval Body</div>
              <div className="mt-1 text-sm font-bold text-[var(--ink)]">{activeLayout.approvalType}</div>
            </div>
          </div>

          <div className="mt-4 rounded-xl bg-[var(--bg-subtle)] px-4 py-3 font-mono-tech text-xs text-[var(--ink-secondary)]">
            <strong className="text-[var(--ink)]">K-RERA:</strong> {activeLayout.reraNumber}
          </div>

          <ul className="mt-5 grid gap-2.5 sm:grid-cols-2">
            {activeLayout.highlights.map((h) => (
              <li key={h} className="flex items-start gap-2 text-sm text-[var(--ink-secondary)]">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--status-available)]" />
                <span>{h}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Developer Mini Card */}
        <aside className="flex flex-col justify-between rounded-[22px] border border-[var(--border)] bg-[var(--bg-elevated)] p-6 lg:col-span-4">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--brand)]">Verified Developer</span>
            <div className="mt-4 flex items-center gap-3.5">
              <span className="inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[var(--bg-muted)] font-display text-lg font-extrabold text-[var(--ink)]">
                {activeLayout.builderInitials}
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h3 className="truncate font-display text-lg font-bold text-[var(--ink)]">{activeLayout.developerName}</h3>
                  <BadgeCheck className="h-4.5 w-4.5 shrink-0 text-[#0f8a5f]" />
                </div>
                <p className="text-xs text-[var(--ink-secondary)]">
                  {devLayoutsCount} layout{devLayoutsCount === 1 ? '' : 's'} on Terranox · {activeLayout.builderProjectsDelivered} delivered
                </p>
              </div>
            </div>

            <div className="mt-5 space-y-2.5 border-t border-[var(--border)] pt-4 text-sm text-[var(--ink-secondary)]">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5"><Clock className="h-4 w-4" /> Avg. response</span>
                <strong className="text-[var(--ink)]">{activeLayout.builderResponseTime}</strong>
              </div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5"><Star className="h-4 w-4" /> Buyer rating</span>
                <strong className="text-[var(--ink)]">{activeLayout.rating.toFixed(1)} / 5.0</strong>
              </div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5"><MapPin className="h-4 w-4" /> Primary city</span>
                <strong className="text-[var(--ink)]">{activeLayout.city}, {activeLayout.state}</strong>
              </div>
            </div>
          </div>

          <div className="mt-6 space-y-2">
            <button
              id="layout-view-developer-btn"
              type="button"
              onClick={() => navigate('developer', activeLayout.id)}
              className="inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-[var(--ink)] px-4 text-xs font-bold text-[var(--bg)] transition hover:opacity-90 cursor-pointer"
            >
              View Developer Profile
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <a
              href={gpsUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] text-xs font-bold text-[var(--ink)] hover:bg-[var(--bg-subtle)]"
            >
              <Navigation className="h-3.5 w-3.5" />
              Directions on Google Maps
              <ExternalLink className="h-3 w-3 opacity-50" />
            </a>
          </div>
        </aside>
      </section>

      {/* 7-Point Verification Documents */}
      <section id="layout-documents-section" className="mt-10 border-t border-[var(--border)] pt-8">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--brand)]">
              <ShieldCheck className="h-4 w-4" />
              7-Point Document Folder
            </span>
            <h2 className="mt-1 font-display text-2xl font-bold text-[var(--ink)]">
              Verified papers for {activeLayout.name}
            </h2>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--status-available-soft)] px-3 py-1 text-xs font-bold text-[var(--status-available)]">
            <CheckCircle2 className="h-3.5 w-3.5" /> 7/7 Verified
          </span>
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {activeLayout.documents.map((doc) => (
            <article
              key={doc.id}
              className="flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5 transition hover:border-[var(--border-strong)] hover:shadow-[var(--shadow-card)]"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-mono-tech text-xs font-bold text-[var(--ink-muted)]">0{doc.order}</span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--status-available-soft)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--status-available)]">
                    <CheckCircle2 className="h-3 w-3" /> {doc.status}
                  </span>
                </div>
                <h3 className="mt-3 font-display text-base font-bold text-[var(--ink)]">{doc.title}</h3>
                <p className="mt-0.5 text-xs text-[var(--ink-muted)]">{doc.authority}</p>
                <p className="mt-2.5 text-sm leading-relaxed text-[var(--ink-secondary)]">{doc.summary}</p>
                <div className="mt-3.5 truncate rounded-xl bg-[var(--bg-subtle)] px-3 py-2 font-mono-tech text-[11px] font-semibold text-[var(--ink)]">
                  {doc.refNumber}
                </div>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-[var(--border)] pt-3.5">
                <span className="text-[11px] text-[var(--ink-muted)]">Verified {doc.verifiedDate}</span>
                <button
                  type="button"
                  onClick={() => setPreviewDoc(doc)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-strong)] px-3 py-1.5 text-xs font-bold text-[var(--ink)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                >
                  <Eye className="h-3.5 w-3.5 text-[var(--brand)]" />
                  Preview
                </button>
              </div>
            </article>
          ))}
        </div>

        <div className="mt-6 flex items-start gap-3 rounded-2xl border border-amber-500/25 bg-amber-500/8 p-4 text-sm text-[var(--ink-secondary)]">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
          <p>
            <strong className="font-bold text-[var(--ink)]">Independent lawyer verification recommended:</strong>{' '}
            Always inspect original mother deeds, Bhoomi RTC, K-RERA portal records, and latest Sub-Registrar EC with an independent advocate before paying any token.
          </p>
        </div>
      </section>

      {/* Nearby Landmarks */}
      <section className="mt-10 border-t border-[var(--border)] pt-8">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-bold text-[var(--ink)] sm:text-2xl">Nearby landmarks</h2>
            <p className="mt-0.5 text-sm text-[var(--ink-secondary)]">
              Distances from {activeLayout.name}, {activeLayout.area}, {activeLayout.city}
            </p>
          </div>
          <a href={gpsUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-bold text-[var(--brand)] hover:underline">
            Open in Google Maps <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {activeLayout.landmarks.map((lm) => {
            const Icon = landmarkIcon(lm.category);
            return (
              <div key={lm.id} className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-4">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--brand-soft)] text-[var(--brand)]">
                  <Icon className="h-4.5 w-4.5" />
                </span>
                <div className="mt-3 text-[13.5px] font-bold leading-snug text-[var(--ink)]">{lm.name}</div>
                <div className="mt-1 font-mono-tech text-[11.5px] text-[var(--ink-muted)]">{lm.distanceKm} · {lm.driveMin} min</div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Document Preview Modal */}
      {previewDoc && (
        <div
          className="fixed inset-0 z-[65] flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={() => setPreviewDoc(null)}
        >
          <div
            className="animate-modal-rise relative w-full max-w-xl rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-6 shadow-[var(--shadow-modal)]"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setPreviewDoc(null)}
              className="absolute top-4 right-4 inline-flex h-9 w-9 items-center justify-center rounded-full bg-[var(--bg-muted)] text-[var(--ink)] cursor-pointer"
              aria-label="Close preview"
            >
              <X className="h-4 w-4" />
            </button>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--brand)]">
              <FileCheck2 className="h-4 w-4" /> Sample Preview · Doc 0{previewDoc.order}
            </div>
            <h3 className="mt-1.5 font-display text-xl font-bold text-[var(--ink)]">{previewDoc.title}</h3>
            <p className="text-xs text-[var(--ink-muted)]">{previewDoc.authority}</p>
            <div className="mt-4 rounded-2xl border border-[var(--border)] bg-[var(--bg-subtle)] p-5">
              <dl className="grid gap-3 sm:grid-cols-2">
                {previewDoc.keyFields.map((f) => (
                  <div key={f.label}>
                    <dt className="text-[11px] font-medium text-[var(--ink-muted)]">{f.label}</dt>
                    <dd className="mt-0.5 font-mono-tech text-xs font-bold text-[var(--ink)]">{f.value}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-4 border-t border-[var(--border)] pt-3 text-xs text-[var(--ink-secondary)]">
                {previewDoc.sampleNote}
              </p>
            </div>
            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                className="rounded-full border border-[var(--border-strong)] px-4 py-2 text-xs font-semibold text-[var(--ink)] cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  setPreviewDoc(null);
                  openVisitPass(activeLayout);
                }}
                className="rounded-full bg-[var(--brand)] px-5 py-2 text-xs font-bold text-white cursor-pointer"
              >
                Book Visit
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};
