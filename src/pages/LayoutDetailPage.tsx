import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Compass,
  Droplets,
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
  Sparkles,
  Star,
  TrainFront,
  Trees,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { useTerranox } from '../context/TerranoxContext';
import { STATUS_META } from '../data/layouts';
import { DEVELOPER_EXTENDED_PROFILES, LAYOUT_EXTENDED_DETAILS } from '../data/profiles';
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

  const extended = LAYOUT_EXTENDED_DETAILS[activeLayout.id];
  const devProfile = DEVELOPER_EXTENDED_PROFILES[activeLayout.developerName];

  // Dynamic Plot Configuration Breakdown computed from live inventory
  const plotSummary = useMemo(() => {
    const sizeMap = new Map<string, { label: string; areaSqFt: number; count: number }>();
    const facingMap: Record<string, number> = { East: 0, North: 0, West: 0, South: 0 };
    let cornerCount = 0;
    for (const p of activeLayout.plots) {
      const key = `${p.widthFt}×${p.depthFt}`;
      const existing = sizeMap.get(key);
      if (existing) existing.count += 1;
      else sizeMap.set(key, { label: `${key} ft`, areaSqFt: p.areaSqFt, count: 1 });
      facingMap[p.facing] = (facingMap[p.facing] ?? 0) + 1;
      if (p.isCorner) cornerCount += 1;
    }
    return {
      sizes: Array.from(sizeMap.values()).sort((a, b) => a.areaSqFt - b.areaSqFt),
      facing: facingMap,
      cornerCount,
    };
  }, [activeLayout.plots]);

  const shareLayout = () => {
    const shareUrl = `${window.location.origin}${window.location.pathname}#/layout?layout=${activeLayout.id}`;
    navigator.clipboard?.writeText(shareUrl).catch(() => undefined);
    showToast(`Copied link to ${activeLayout.name}`, 'success');
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY - 132;
    window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
  };

  return (
    <main className="mx-auto w-full max-w-[1320px] px-4 pt-5 pb-20 sm:px-6 sm:pt-7 lg:px-10">
      {/* Top Breadcrumb Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 sm:gap-4">
          <button
            id="layout-detail-back"
            type="button"
            onClick={() => navigate('home')}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--ink)] transition hover:bg-[var(--bg-muted)] cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Explore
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
          <span>{isFav ? 'Saved' : 'Save layout'}</span>
        </button>
      </div>

      {/* Layout Identity Hero Card */}
      <section className="mt-5 rounded-[24px] border border-[var(--border)] bg-[var(--bg-elevated)] p-5 mp-shadow-card sm:p-7">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--status-available-soft)] px-3 py-1 text-[11px] font-bold text-[var(--status-available)] sm:text-xs">
                <BadgeCheck className="h-3.5 w-3.5" />
                {activeLayout.approvalLabel}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-subtle)] px-2.5 py-1 text-[11px] font-semibold text-[var(--ink)] sm:text-xs">
                <Star className="h-3.5 w-3.5 fill-current" />
                {activeLayout.rating.toFixed(1)} ({activeLayout.reviewCount} checks)
              </span>
              {extended && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--brand-soft)] px-2.5 py-1 text-[11px] font-bold text-[var(--brand)] sm:text-xs">
                  {extended.possessionStatus}
                </span>
              )}
            </div>

            <h1 className="mt-3 font-display text-2xl font-extrabold leading-tight tracking-[-0.03em] text-[var(--ink)] sm:text-4xl">
              {activeLayout.name}
            </h1>
            <p className="mt-1.5 text-[14.5px] leading-relaxed text-[var(--ink-secondary)] sm:text-base">
              {activeLayout.tagline}
            </p>

            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-[var(--ink-secondary)] sm:text-sm">
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-4 w-4 shrink-0 text-[var(--brand)]" />
                <strong className="font-semibold text-[var(--ink)]">{activeLayout.area}</strong>, {activeLayout.city}, {activeLayout.state}
              </span>
              <span className="hidden sm:inline">·</span>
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

          <div className="shrink-0 rounded-2xl border border-[var(--border)] bg-[var(--bg-subtle)] px-5 py-4 lg:min-w-[240px] lg:text-right">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">Base rate</div>
            <div className="mt-0.5 font-mono-tech text-2xl font-extrabold text-[var(--ink)] sm:text-[1.75rem]">
              {formatINR(activeLayout.ratePerSqFt)}
              <span className="font-sans text-xs font-medium text-[var(--ink-secondary)]"> / sq.ft</span>
            </div>
            <div className="mt-0.5 text-xs text-[var(--ink-secondary)]">
              Plots from <strong className="font-mono-tech text-[var(--ink)]">{fromLakhs}</strong> · {totalPlots} plots
            </div>
          </div>
        </div>

        {/* Explicit 2D / 3D Map Choice Bar + Visit Pass Action (Mobile-Friendly 2x2 Grid -> Desktop Row) */}
        <div className="mt-5 grid grid-cols-2 gap-2.5 border-t border-[var(--border)] pt-5 sm:flex sm:flex-wrap sm:items-center">
          <button
            id="layout-book-visit"
            type="button"
            onClick={() => openVisitPass(activeLayout)}
            className="col-span-2 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[var(--brand)] px-5 text-sm font-bold text-white transition hover:bg-[var(--brand-hover)] sm:w-auto sm:flex-none cursor-pointer"
          >
            Book Site Visit Pass
          </button>
          <button
            id="layout-open-2d-map"
            type="button"
            onClick={() => navigate('masterplan', activeLayout.id, undefined, '2d')}
            className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] px-4 text-xs font-bold text-[var(--ink)] transition hover:bg-[var(--bg-subtle)] sm:px-5 sm:text-sm cursor-pointer"
          >
            <MapIcon className="h-4 w-4 shrink-0 text-[var(--brand)]" />
            <span>Open 2D Map</span>
          </button>
          <button
            id="layout-open-3d-map"
            type="button"
            onClick={() => navigate('masterplan', activeLayout.id, undefined, '3d')}
            className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl bg-[var(--ink)] px-4 text-xs font-bold text-[var(--bg)] transition hover:opacity-90 sm:px-5 sm:text-sm cursor-pointer"
          >
            <Layers className="h-4 w-4 shrink-0" />
            <span>Open 3D Map</span>
          </button>
          <a
            href={gpsUrl}
            target="_blank"
            rel="noreferrer"
            className="col-span-2 inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] px-4 text-xs font-bold text-[var(--ink)] transition hover:bg-[var(--bg-subtle)] sm:ml-auto sm:w-auto"
          >
            <Navigation className="h-3.5 w-3.5" />
            Google Maps Directions
            <ExternalLink className="h-3 w-3 opacity-60" />
          </a>
        </div>

        {/* Live Plot Status Strip */}
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-2.5">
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

      {/* Sticky Section Anchor Bar */}
      <nav
        aria-label="Layout sections"
        className="no-scrollbar sticky top-[72px] z-30 -mx-4 mt-5 flex items-center gap-2 overflow-x-auto border-b border-[var(--border)] bg-[var(--bg)]/95 px-4 py-3 backdrop-blur-xs sm:mx-0 sm:px-1"
      >
        {[
          { id: 'layout-details-section', label: 'Overview & Specs' },
          { id: 'layout-infra-section', label: 'Amenities & Infra' },
          { id: 'layout-gallery-section', label: 'Gallery' },
          { id: 'layout-developer-section', label: 'Developer' },
          { id: 'layout-documents-section', label: '7-Pt Papers' },
          { id: 'layout-landmarks-section', label: 'Landmarks' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => scrollToSection(tab.id)}
            className="shrink-0 whitespace-nowrap rounded-full border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3.5 py-1.5 text-xs font-semibold text-[var(--ink)] transition hover:border-[var(--brand)] hover:text-[var(--brand)] cursor-pointer"
          >
            {tab.label}
          </button>
        ))}
      </nav>

      {/* 1. ABOUT & DETAILED SPECIFICATIONS */}
      <section id="layout-details-section" className="mt-7 scroll-mt-36 grid gap-6 lg:grid-cols-12">
        <div className="min-w-0 rounded-[22px] border border-[var(--border)] bg-[var(--bg-elevated)] p-5 sm:p-6 lg:col-span-8">
          <h2 className="font-display text-xl font-bold text-[var(--ink)] sm:text-2xl">
            About {activeLayout.name}
          </h2>
          {extended && (
            <p className="mt-3 text-[14.5px] leading-relaxed text-[var(--ink-secondary)]">
              {extended.about}
            </p>
          )}

          {extended && (
            <div className="mt-4 flex flex-wrap gap-2">
              {extended.idealFor.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-subtle)] px-3 py-1 text-xs font-semibold text-[var(--ink)]"
                >
                  <Sparkles className="h-3 w-3 text-[var(--brand)]" />
                  {tag}
                </span>
              ))}
            </div>
          )}

          {/* 8-Card Responsive Spec Grid */}
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-2xl bg-[var(--bg-subtle)] p-3.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">Total Area</div>
              <div className="mt-1 font-mono-tech text-sm font-bold text-[var(--ink)]">{activeLayout.totalAcres}</div>
            </div>
            <div className="rounded-2xl bg-[var(--bg-subtle)] p-3.5">
              <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                <Trees className="h-3 w-3 text-[#0f8a5f]" /> Park & Civic
              </div>
              <div className="mt-1 font-mono-tech text-sm font-bold text-[var(--ink)]">{activeLayout.parkPercent}</div>
            </div>
            <div className="rounded-2xl bg-[var(--bg-subtle)] p-3.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">Road Widths</div>
              <div className="mt-1 text-sm font-bold text-[var(--ink)]">{activeLayout.roadWidths}</div>
            </div>
            <div className="rounded-2xl bg-[var(--bg-subtle)] p-3.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">Plot Sizes</div>
              <div className="mt-1 font-mono-tech text-sm font-bold text-[var(--ink)]">{activeLayout.sizeRangeLabel}</div>
            </div>
            <div className="rounded-2xl bg-[var(--bg-subtle)] p-3.5">
              <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                <Calendar className="h-3 w-3" /> Sanctioned
              </div>
              <div className="mt-1 text-sm font-bold text-[var(--ink)]">{activeLayout.sanctionDate}</div>
            </div>
            <div className="rounded-2xl bg-[var(--bg-subtle)] p-3.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">Authority</div>
              <div className="mt-1 text-sm font-bold text-[var(--ink)]">{activeLayout.approvalType}</div>
            </div>
            <div className="rounded-2xl bg-[var(--bg-subtle)] p-3.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">Total Plots</div>
              <div className="mt-1 font-mono-tech text-sm font-bold text-[var(--ink)]">{totalPlots} plots</div>
            </div>
            <div className="rounded-2xl bg-[var(--bg-subtle)] p-3.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">Corner Plots</div>
              <div className="mt-1 font-mono-tech text-sm font-bold text-[var(--ink)]">{plotSummary.cornerCount} plots</div>
            </div>
          </div>

          <div className="mt-4 overflow-x-auto rounded-xl bg-[var(--bg-subtle)] px-4 py-3 font-mono-tech text-xs text-[var(--ink-secondary)]">
            <strong className="text-[var(--ink)]">K-RERA Registration:</strong> {activeLayout.reraNumber}
          </div>

          <h3 className="mt-6 font-display text-base font-bold text-[var(--ink)]">Key layout highlights</h3>
          <ul className="mt-3 grid gap-2.5 sm:grid-cols-2">
            {activeLayout.highlights.map((h) => (
              <li key={h} className="flex items-start gap-2 text-sm text-[var(--ink-secondary)]">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--status-available)]" />
                <span>{h}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Right Side: Live Plot Configuration & Facing Breakdown */}
        <aside className="min-w-0 rounded-[22px] border border-[var(--border)] bg-[var(--bg-elevated)] p-5 sm:p-6 lg:col-span-4">
          <h3 className="font-display text-lg font-bold text-[var(--ink)]">Plot configuration</h3>
          <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
            Live size &amp; Vastu facing distribution across {totalPlots} plots.
          </p>

          <div className="mt-4 space-y-2">
            {plotSummary.sizes.map((s) => (
              <div key={s.label} className="flex items-center justify-between rounded-xl bg-[var(--bg-subtle)] px-3.5 py-2.5 text-xs">
                <div>
                  <span className="font-mono-tech font-bold text-[var(--ink)]">{s.label}</span>
                  <span className="ml-1.5 text-[var(--ink-muted)]">({s.areaSqFt.toLocaleString('en-IN')} sf)</span>
                </div>
                <span className="font-mono-tech font-bold text-[var(--ink)]">
                  {s.count} plot{s.count === 1 ? '' : 's'}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-5 border-t border-[var(--border)] pt-4">
            <div className="mb-2.5 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">
              <Compass className="h-3.5 w-3.5 text-[var(--brand)]" />
              Vastu Facing Mix
            </div>
            <div className="grid grid-cols-2 gap-2">
              {Object.entries(plotSummary.facing).map(([dir, cnt]) => (
                <div key={dir} className="flex items-center justify-between rounded-xl bg-[var(--bg-subtle)] px-3 py-2 text-xs">
                  <span className="font-semibold text-[var(--ink-secondary)]">{dir}</span>
                  <span className="font-mono-tech font-bold text-[var(--ink)]">{cnt}</span>
                </div>
              ))}
            </div>
          </div>

          {extended && (
            <div className="mt-5 rounded-2xl border border-[var(--border)] bg-[var(--bg-subtle)] p-4">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">Bank Financing</div>
              <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">{extended.bankLoanNote}</p>
              <button
                type="button"
                onClick={() => navigate('loans')}
                className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-[var(--brand)] hover:underline cursor-pointer"
              >
                Open EMI Calculator <ArrowRight className="h-3 w-3" />
              </button>
            </div>
          )}
        </aside>
      </section>

      {/* 2. INFRASTRUCTURE, AMENITIES & BUYING STEPS */}
      {extended && (
        <section id="layout-infra-section" className="mt-10 scroll-mt-36 border-t border-[var(--border)] pt-8">
          <h2 className="font-display text-xl font-bold text-[var(--ink)] sm:text-2xl">
            Infrastructure &amp; amenities
          </h2>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">
            Civic utilities and shared spaces planned for {activeLayout.name}.
          </p>

          {/* 4 Utility Highlights */}
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-4">
              <Droplets className="h-5 w-5 text-sky-500" />
              <div className="mt-2.5 text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">Water Supply</div>
              <div className="mt-1 text-sm font-semibold text-[var(--ink)]">{extended.waterSupply}</div>
            </div>
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-4">
              <Zap className="h-5 w-5 text-amber-500" />
              <div className="mt-2.5 text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">Electricity</div>
              <div className="mt-1 text-sm font-semibold text-[var(--ink)]">{extended.electricity}</div>
            </div>
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-4">
              <Route className="h-5 w-5 text-[#0f8a5f]" />
              <div className="mt-2.5 text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">Drainage</div>
              <div className="mt-1 text-sm font-semibold text-[var(--ink)]">{extended.drainage}</div>
            </div>
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-4">
              <ShieldCheck className="h-5 w-5 text-[var(--brand)]" />
              <div className="mt-2.5 text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">Boundary &amp; Gate</div>
              <div className="mt-1 text-sm font-semibold text-[var(--ink)]">{extended.fencing}</div>
            </div>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {extended.amenities.map((am) => (
              <div key={am.name} className="rounded-2xl border border-[var(--border)] bg-[var(--bg-subtle)] p-4">
                <div className="flex items-center gap-2 text-sm font-bold text-[var(--ink)]">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--status-available)]" />
                  {am.name}
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">{am.detail}</p>
              </div>
            ))}
          </div>

          {/* 4-Step Buying & Registration Guide */}
          <div className="mt-8 rounded-[22px] border border-[var(--border)] bg-[var(--bg-elevated)] p-5 sm:p-6">
            <h3 className="font-display text-lg font-bold text-[var(--ink)]">Buying &amp; registration process</h3>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {extended.registrationSteps.map((rs) => (
                <div key={rs.step} className="rounded-2xl bg-[var(--bg-subtle)] p-4">
                  <span className="font-mono-tech text-xs font-bold text-[var(--brand)]">STEP {rs.step}</span>
                  <div className="mt-1.5 text-sm font-bold text-[var(--ink)]">{rs.title}</div>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">{rs.note}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 3. GALLERY / IMAGES — Moved BELOW Details & Kept Completely Blank (No Images Added) */}
      <section id="layout-gallery-section" aria-label="Layout photos" className="mt-10 scroll-mt-36 border-t border-[var(--border)] pt-8">
        <h2 className="font-display text-xl font-bold text-[var(--ink)] sm:text-2xl">Gallery</h2>
        <p className="mt-1 text-sm text-[var(--ink-secondary)]">
          Reserved photo spaces for {activeLayout.name}.
        </p>

        <div className="mt-5 grid gap-3 md:grid-cols-12">
          <div
            data-blank-image-slot="primary"
            className="min-h-[220px] rounded-[22px] border border-dashed border-[var(--border-strong)] bg-[var(--bg-subtle)] sm:min-h-[300px] md:col-span-7"
          />
          <div className="grid grid-cols-2 gap-3 md:col-span-5">
            <div data-blank-image-slot="2" className="min-h-[110px] rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-subtle)] sm:min-h-[144px]" />
            <div data-blank-image-slot="3" className="min-h-[110px] rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-subtle)] sm:min-h-[144px]" />
            <div data-blank-image-slot="4" className="min-h-[110px] rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-subtle)] sm:min-h-[144px]" />
            <div data-blank-image-slot="5" className="min-h-[110px] rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-subtle)] sm:min-h-[144px]" />
          </div>
        </div>
      </section>

      {/* 4. ABOUT THE DEVELOPER */}
      <section id="layout-developer-section" className="mt-10 scroll-mt-36 border-t border-[var(--border)] pt-8">
        <div className="rounded-[24px] border border-[var(--border)] bg-[var(--bg-elevated)] p-5 mp-shadow-card sm:p-7">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
            <div className="min-w-0 flex-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--brand)]">About the Developer</span>
              <div className="mt-3 flex items-center gap-3.5">
                <span className="inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[var(--bg-muted)] font-display text-lg font-extrabold text-[var(--ink)]">
                  {activeLayout.builderInitials}
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h2 className="truncate font-display text-xl font-bold text-[var(--ink)] sm:text-2xl">
                      {activeLayout.developerName}
                    </h2>
                    <BadgeCheck className="h-5 w-5 shrink-0 text-[#0f8a5f]" />
                  </div>
                  <p className="text-xs text-[var(--ink-secondary)] sm:text-sm">
                    {devLayoutsCount} live layout{devLayoutsCount === 1 ? '' : 's'} on Terranox · {activeLayout.builderProjectsDelivered} projects delivered
                  </p>
                </div>
              </div>

              {devProfile && (
                <p className="mt-4 max-w-3xl text-sm leading-relaxed text-[var(--ink-secondary)]">
                  {devProfile.about}
                </p>
              )}

              <div className="mt-4 flex flex-wrap gap-3 text-xs text-[var(--ink-secondary)]">
                {devProfile && (
                  <>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-subtle)] px-3 py-1.5 font-semibold text-[var(--ink)]">
                      <Calendar className="h-3.5 w-3.5 text-[var(--brand)]" /> Est. {devProfile.foundedYear}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-subtle)] px-3 py-1.5 font-semibold text-[var(--ink)]">
                      <Users className="h-3.5 w-3.5 text-[var(--brand)]" /> {devProfile.familiesServed}
                    </span>
                  </>
                )}
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-subtle)] px-3 py-1.5 font-semibold text-[var(--ink)]">
                  <Clock className="h-3.5 w-3.5 text-[var(--brand)]" /> Replies {activeLayout.builderResponseTime}
                </span>
              </div>
            </div>

            <button
              id="layout-view-developer-btn"
              type="button"
              onClick={() => navigate('developer', activeLayout.id)}
              className="inline-flex h-11 w-full shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[var(--ink)] px-5 text-sm font-bold text-[var(--bg)] transition hover:opacity-90 lg:w-auto cursor-pointer"
            >
              View Developer Profile
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      {/* 5. 7-POINT VERIFICATION DOCUMENTS */}
      <section id="layout-documents-section" className="mt-10 scroll-mt-36 border-t border-[var(--border)] pt-8">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--brand)]">
              <ShieldCheck className="h-4 w-4" />
              7-Point Document Folder
            </span>
            <h2 className="mt-1 font-display text-xl font-bold text-[var(--ink)] sm:text-2xl">
              Verified papers for {activeLayout.name}
            </h2>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--status-available-soft)] px-3 py-1 text-xs font-bold text-[var(--status-available)]">
            <CheckCircle2 className="h-3.5 w-3.5" /> 7/7 Verified
          </span>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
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

      {/* 6. NEARBY LANDMARKS */}
      <section id="layout-landmarks-section" className="mt-10 scroll-mt-36 border-t border-[var(--border)] pt-8">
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
            className="animate-modal-rise relative max-h-[88vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5 shadow-[var(--shadow-modal)] sm:p-6"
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
            <h3 className="mt-1.5 pr-10 font-display text-xl font-bold text-[var(--ink)]">{previewDoc.title}</h3>
            <p className="text-xs text-[var(--ink-muted)]">{previewDoc.authority}</p>
            <div className="mt-4 rounded-2xl border border-[var(--border)] bg-[var(--bg-subtle)] p-4 sm:p-5">
              <dl className="grid gap-3 sm:grid-cols-2">
                {previewDoc.keyFields.map((f) => (
                  <div key={f.label}>
                    <dt className="text-[11px] font-medium text-[var(--ink-muted)]">{f.label}</dt>
                    <dd className="mt-0.5 font-mono-tech text-xs font-bold text-[var(--ink)] break-all">{f.value}</dd>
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
