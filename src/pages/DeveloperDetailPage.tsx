import React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Globe2,
  Layers,
  Map as MapIcon,
  MapPin,
  Share2,
  ShieldCheck,
  Star,
  Users,
} from 'lucide-react';
import { useTerranox } from '../context/TerranoxContext';
import { LAYOUT_EXTENDED_DETAILS, DEVELOPER_EXTENDED_PROFILES } from '../data/profiles';
import { formatINR, formatLakhs } from '../utils/cost';

export const DeveloperDetailPage: React.FC = () => {
  const { layouts, activeLayout, getLayoutCounts, openVisitPass, navigate, showToast } = useTerranox();

  const developerName = activeLayout.developerName;
  const devLayouts = layouts.filter((l) => l.developerName === developerName);
  const devProfile = DEVELOPER_EXTENDED_PROFILES[developerName];

  const totalPlots = devLayouts.reduce((sum, l) => sum + l.plots.length, 0);
  const totalAvailable = devLayouts.reduce((sum, l) => sum + getLayoutCounts(l.id).available, 0);
  const avgRating =
    devLayouts.reduce((sum, l) => sum + l.rating, 0) / Math.max(1, devLayouts.length);
  const uniqueCities = Array.from(new Set(devLayouts.map((l) => `${l.city}, ${l.state}`)));
  const uniqueApprovals = Array.from(new Set(devLayouts.map((l) => l.approvalType)));
  const totalChecks = devLayouts.reduce((sum, l) => sum + l.reviewCount, 0);

  const shareDeveloper = () => {
    const shareUrl = `${window.location.origin}${window.location.pathname}#/developer?layout=${activeLayout.id}`;
    navigator.clipboard?.writeText(shareUrl).catch(() => undefined);
    showToast(`Copied link to ${developerName}`, 'success');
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
            id="developer-detail-back"
            type="button"
            onClick={() => navigate('home')}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--ink)] transition hover:bg-[var(--bg-muted)] cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Explore
          </button>
          <button
            id="developer-detail-share"
            type="button"
            onClick={shareDeveloper}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink)] cursor-pointer"
          >
            <Share2 className="h-3.5 w-3.5" />
            Share
          </button>
        </div>
      </div>

      {/* Developer Hero Profile */}
      <section className="mt-5 rounded-[24px] border border-[var(--border)] bg-[var(--bg-elevated)] p-5 mp-shadow-card sm:p-8">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-4 sm:items-center">
            <span className="inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[var(--bg-muted)] font-display text-xl font-extrabold text-[var(--ink)] sm:h-20 sm:w-20 sm:text-2xl">
              {activeLayout.builderInitials}
            </span>
            <div className="min-w-0">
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
              <h1 className="mt-2 font-display text-2xl font-extrabold leading-tight tracking-[-0.025em] text-[var(--ink)] sm:text-4xl">
                {developerName}
              </h1>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--ink-secondary)] sm:text-sm">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-4 w-4 shrink-0 text-[var(--brand)]" />
                  {uniqueCities.join(' · ')}
                </span>
                <span className="hidden sm:inline">·</span>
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
            className="inline-flex h-12 w-full shrink-0 items-center justify-center rounded-xl bg-[var(--brand)] px-6 text-sm font-bold text-white transition hover:bg-[var(--brand-hover)] lg:w-auto cursor-pointer"
          >
            Book Direct Gate Visit
          </button>
        </div>

        {/* 4-Stat KPI Strip */}
        <div className="mt-6 grid grid-cols-2 gap-3 border-t border-[var(--border)] pt-6 sm:grid-cols-4">
          <div className="rounded-2xl bg-[var(--bg-subtle)] p-4">
            <div className="text-[10.5px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">Live on Terranox</div>
            <div className="mt-1 font-display text-xl font-extrabold text-[var(--ink)] sm:text-2xl">
              {devLayouts.length} <span className="text-xs font-semibold text-[var(--ink-secondary)] sm:text-sm">layout{devLayouts.length === 1 ? '' : 's'}</span>
            </div>
          </div>
          <div className="rounded-2xl bg-[var(--bg-subtle)] p-4">
            <div className="text-[10.5px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">Projects Delivered</div>
            <div className="mt-1 font-display text-xl font-extrabold text-[var(--ink)] sm:text-2xl">
              {activeLayout.builderProjectsDelivered} <span className="text-xs font-semibold text-[var(--ink-secondary)] sm:text-sm">projects</span>
            </div>
          </div>
          <div className="rounded-2xl bg-[var(--bg-subtle)] p-4">
            <div className="text-[10.5px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">Sanctioned Plots</div>
            <div className="mt-1 font-display text-xl font-extrabold text-[var(--ink)] sm:text-2xl">
              {totalPlots}
            </div>
          </div>
          <div className="rounded-2xl bg-[var(--bg-subtle)] p-4">
            <div className="text-[10.5px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">Available Now</div>
            <div className="mt-1 font-display text-xl font-extrabold text-[var(--status-available)] sm:text-2xl">
              {totalAvailable}
            </div>
          </div>
        </div>
      </section>

      {/* Sticky Section Anchor Bar */}
      <nav
        aria-label="Developer sections"
        className="no-scrollbar sticky top-[72px] z-30 -mx-4 mt-5 flex items-center gap-2 overflow-x-auto border-b border-[var(--border)] bg-[var(--bg)]/95 px-4 py-3 backdrop-blur-xs sm:mx-0 sm:px-1"
      >
        {[
          { id: 'dev-about-section', label: 'About Developer' },
          { id: 'dev-track-section', label: 'Track Record' },
          { id: 'dev-layouts-section', label: `Layouts (${devLayouts.length})` },
          { id: 'dev-gallery-section', label: 'Gallery' },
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

      {/* 1. ABOUT DEVELOPER */}
      <section id="dev-about-section" className="mt-7 scroll-mt-36 grid gap-6 lg:grid-cols-12">
        <div className="min-w-0 rounded-[22px] border border-[var(--border)] bg-[var(--bg-elevated)] p-5 sm:p-6 lg:col-span-8">
          <h2 className="font-display text-xl font-bold text-[var(--ink)] sm:text-2xl">
            About {developerName}
          </h2>
          {devProfile && (
            <p className="mt-3 text-[14.5px] leading-relaxed text-[var(--ink-secondary)]">
              {devProfile.about}
            </p>
          )}

          {devProfile && (
            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div className="rounded-2xl bg-[var(--bg-subtle)] p-3.5">
                <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                  <Calendar className="h-3 w-3" /> Founded
                </div>
                <div className="mt-1 font-mono-tech text-sm font-bold text-[var(--ink)]">{devProfile.foundedYear}</div>
              </div>
              <div className="rounded-2xl bg-[var(--bg-subtle)] p-3.5">
                <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                  <Building2 className="h-3 w-3" /> Entity Type
                </div>
                <div className="mt-1 text-sm font-bold text-[var(--ink)]">{devProfile.entityType}</div>
              </div>
              <div className="rounded-2xl bg-[var(--bg-subtle)] p-3.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">Developed Area</div>
                <div className="mt-1 font-mono-tech text-sm font-bold text-[var(--ink)]">{devProfile.totalAcresDeveloped}</div>
              </div>
              <div className="rounded-2xl bg-[var(--bg-subtle)] p-3.5">
                <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                  <Users className="h-3 w-3" /> Families Served
                </div>
                <div className="mt-1 font-mono-tech text-sm font-bold text-[var(--ink)]">{devProfile.familiesServed}</div>
              </div>
              <div className="col-span-2 rounded-2xl bg-[var(--bg-subtle)] p-3.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">Office Headquarters</div>
                <div className="mt-1 text-sm font-bold text-[var(--ink)]">{devProfile.headquarters}</div>
              </div>
            </div>
          )}

          {devProfile && (
            <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-[var(--border)] pt-4">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--ink-muted)]">
                <Globe2 className="h-3.5 w-3.5 text-[var(--brand)]" /> Languages:
              </span>
              {devProfile.languages.map((lang) => (
                <span key={lang} className="rounded-full bg-[var(--bg-subtle)] px-3 py-1 text-xs font-semibold text-[var(--ink)]">
                  {lang}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Right Card: Desk Hours & Direct Support Promise */}
        <aside className="flex flex-col justify-between gap-4 rounded-[22px] border border-[var(--border)] bg-[var(--bg-elevated)] p-5 sm:p-6 lg:col-span-4">
          <div className="space-y-4">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--brand)]">
                <ShieldCheck className="h-4 w-4" />
                Direct Sales Desk
              </div>
              <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
                {devProfile?.supportPromise ??
                  'Direct zero-broker site visits arranged with your timestamped BDR-XXXX pass.'}
              </p>
            </div>

            <div className="space-y-2.5 border-t border-[var(--border)] pt-4 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--ink-muted)]">Approvals</span>
                <strong className="text-[var(--ink)]">{uniqueApprovals.join(' / ')}</strong>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--ink-muted)]">Avg. response</span>
                <strong className="text-[var(--ink)]">{activeLayout.builderResponseTime}</strong>
              </div>
              {devProfile && (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[var(--ink-muted)]">Desk hours</span>
                  <strong className="text-right text-[var(--ink)]">{devProfile.deskHours}</strong>
                </div>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => openVisitPass(activeLayout)}
            className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-[var(--ink)] px-4 text-xs font-bold text-[var(--bg)] transition hover:opacity-90 cursor-pointer"
          >
            Schedule Site Walkthrough
          </button>
        </aside>
      </section>

      {/* 2. TRACK RECORD, STRENGTHS & MILESTONES */}
      {devProfile && (
        <section id="dev-track-section" className="mt-8 scroll-mt-36 grid gap-6 lg:grid-cols-12">
          <div className="rounded-[22px] border border-[var(--border)] bg-[var(--bg-elevated)] p-5 sm:p-6 lg:col-span-6">
            <h2 className="font-display text-lg font-bold text-[var(--ink)] sm:text-xl">
              Why buyers trust {developerName}
            </h2>
            <ul className="mt-4 space-y-3">
              {devProfile.strengths.map((s) => (
                <li key={s} className="flex items-start gap-2.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                  <CheckCircle2 className="mt-0.5 h-4.5 w-4.5 shrink-0 text-[var(--status-available)]" />
                  <span>{s}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-[22px] border border-[var(--border)] bg-[var(--bg-elevated)] p-5 sm:p-6 lg:col-span-6">
            <h2 className="font-display text-lg font-bold text-[var(--ink)] sm:text-xl">
              Company milestones
            </h2>
            <div className="mt-4 space-y-4">
              {devProfile.milestones.map((m) => (
                <div key={m.year} className="flex gap-4">
                  <span className="shrink-0 rounded-xl bg-[var(--brand-soft)] px-3 py-1 font-mono-tech text-xs font-extrabold text-[var(--brand)] h-fit">
                    {m.year}
                  </span>
                  <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">{m.event}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 3. LAYOUTS BY THIS DEVELOPER (Details First, NO Image Block Above Details) */}
      <section id="dev-layouts-section" className="mt-10 scroll-mt-36 border-t border-[var(--border)] pt-8">
        <h2 className="font-display text-xl font-bold text-[var(--ink)] sm:text-2xl">
          Layouts by {developerName} ({devLayouts.length})
        </h2>
        <p className="mt-1 text-sm text-[var(--ink-secondary)]">
          Review full layout specifications and 7-point papers, or open an interactive 2D or 3D plot map.
        </p>

        <div className="mt-5 grid gap-6 md:grid-cols-2">
          {devLayouts.map((layout) => {
            const counts = getLayoutCounts(layout.id);
            const minArea = Math.min(...layout.plots.map((p) => p.areaSqFt));
            const fromLakhs = formatLakhs(minArea * layout.ratePerSqFt);
            const ext = LAYOUT_EXTENDED_DETAILS[layout.id];

            return (
              <article
                key={layout.id}
                className="flex flex-col justify-between rounded-[22px] border border-[var(--border)] bg-[var(--bg-elevated)] p-5 mp-shadow-card sm:p-6"
              >
                <div>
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
                  {ext && (
                    <p className="mt-2.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                      {ext.about}
                    </p>
                  )}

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
                      <div className="text-[10px] font-bold uppercase text-[var(--ink-muted)]">Roads</div>
                      <div className="mt-0.5 text-[11px] font-bold text-[var(--ink)]">{layout.roadWidths}</div>
                    </div>
                  </div>

                  <div className="mt-3 truncate rounded-xl bg-[var(--bg-subtle)] px-3 py-2 font-mono-tech text-[11px] text-[var(--ink-secondary)]">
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
                </div>

                {/* Responsive Action Buttons (clean on 390px and desktop!) */}
                <div className="mt-5 grid grid-cols-2 gap-2 border-t border-[var(--border)] pt-4 sm:flex sm:items-center">
                  <button
                    id={`dev-layout-details-${layout.code.toLowerCase()}`}
                    type="button"
                    onClick={() => navigate('layout', layout.id)}
                    className="col-span-2 inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-[var(--ink)] px-4 text-xs font-bold text-[var(--bg)] hover:opacity-90 sm:w-auto sm:flex-1 cursor-pointer"
                  >
                    Details &amp; Papers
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

      {/* 4. PROJECT GALLERY — Moved BELOW All Details & Layouts (Blank Frames, Zero Images) */}
      <section id="dev-gallery-section" aria-label="Developer gallery" className="mt-10 scroll-mt-36 border-t border-[var(--border)] pt-8">
        <h2 className="font-display text-xl font-bold text-[var(--ink)] sm:text-2xl">Gallery</h2>
        <p className="mt-1 text-sm text-[var(--ink-secondary)]">
          Reserved photo spaces for {developerName} projects.
        </p>

        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {devLayouts.map((layout) => (
            <React.Fragment key={layout.id}>
              <div
                data-blank-image-slot={`${layout.id}-1`}
                className="min-h-[180px] rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-subtle)] sm:min-h-[210px]"
              />
              <div
                data-blank-image-slot={`${layout.id}-2`}
                className="min-h-[180px] rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-subtle)] sm:min-h-[210px]"
              />
              <div
                data-blank-image-slot={`${layout.id}-3`}
                className="min-h-[180px] rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-subtle)] sm:col-span-2 sm:min-h-[210px] lg:col-span-1"
              />
            </React.Fragment>
          ))}
        </div>
      </section>
    </main>
  );
};
