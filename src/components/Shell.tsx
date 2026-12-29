import React from 'react';
import {
  Box,
  Building2,
  Compass,
  FileCheck2,
  Heart,
  Landmark,
  Moon,
  Sun,
} from 'lucide-react';
import { useTerranox } from '../context/TerranoxContext';
import type { PageId } from '../types';
import { TerranoxLogo } from './Logos';

const NAV_TABS: Array<{
  id: PageId;
  label: string;
  shortLabel: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'home', label: 'Explore', shortLabel: 'Explore', icon: Compass },
  { id: 'masterplan', label: '3D Map', shortLabel: '3D Map', icon: Box },
  { id: 'papers', label: 'Legal Check', shortLabel: 'Legal', icon: FileCheck2 },
  { id: 'loans', label: 'Loans', shortLabel: 'Loans', icon: Landmark },
  { id: 'how', label: 'For Builders', shortLabel: 'Builders', icon: Building2 },
];

export const Header: React.FC = () => {
  const {
    theme,
    toggleTheme,
    activePage,
    navigate,
    shortlist,
    setCompareOpen,
    setBuilderModalOpen,
  } = useTerranox();

  return (
    <>
      {/* Solid pure crisp sticky header */}
      <header className="sticky top-0 z-40 w-full border-b border-[var(--border)] bg-[var(--bg)]">
        <div className="mx-auto flex h-[72px] max-w-[1380px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
          {/* Brand Wordmark */}
          <button
            id="nav-brand-home"
            type="button"
            onClick={() => navigate('home')}
            className="flex shrink-0 items-center gap-2 rounded-lg py-1 cursor-pointer hover:opacity-85 transition"
            aria-label="terranox home"
          >
            <TerranoxLogo />
          </button>

          {/* Center horizontal navigation tabs */}
          <nav aria-label="Main navigation" className="hidden items-center gap-1 lg:flex">
            {NAV_TABS.map((tab) => {
              const active =
                activePage === tab.id ||
                (tab.id === 'home' && (activePage === 'layout' || activePage === 'developer'));
              return (
                <button
                  key={tab.id}
                  id={`nav-desktop-${tab.id}`}
                  type="button"
                  onClick={() => navigate(tab.id)}
                  className={`relative whitespace-nowrap rounded-full px-4 py-2 text-[14px] transition cursor-pointer ${
                    active
                      ? 'font-bold text-[var(--ink)]'
                      : 'font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink)]'
                  }`}
                >
                  {tab.label}
                  {active && (
                    <span
                      className="absolute bottom-0 left-1/2 h-[2px] w-6 -translate-x-1/2 rounded-full"
                      style={{ backgroundColor: 'var(--brand)' }}
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right Utilities — single unified Day/Night button across the entire app & 3D maps */}
          <div className="flex shrink-0 items-center gap-2">
            <button
              id="nav-list-layout-btn"
              type="button"
              onClick={() => setBuilderModalOpen(true)}
              className="hidden whitespace-nowrap rounded-full px-4 py-2 text-[13.5px] font-semibold text-[var(--ink)] transition hover:bg-[var(--bg-subtle)] sm:inline-flex cursor-pointer"
            >
              List your layout
            </button>

            <button
              id="nav-compare-btn"
              type="button"
              onClick={() => setCompareOpen(true)}
              className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg)] px-3.5 text-[13px] font-semibold text-[var(--ink)] transition hover:shadow-sm cursor-pointer"
              aria-label="Open saved plot shortlist and compare"
            >
              <Heart
                className="h-4 w-4"
                style={{
                  color: shortlist.length > 0 ? 'var(--brand)' : 'var(--ink-secondary)',
                  fill: shortlist.length > 0 ? 'var(--brand)' : 'none',
                }}
              />
              <span className="hidden md:inline">Saved</span>
              <span className="font-mono-tech text-xs font-bold tabular-nums">{shortlist.length}</span>
            </button>

            <button
              id="nav-theme-toggle"
              type="button"
              onClick={toggleTheme}
              className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg)] px-3 text-[12.5px] font-semibold text-[var(--ink)] transition hover:bg-[var(--bg-subtle)] cursor-pointer"
              aria-label={`Switch to ${theme === 'light' ? 'Night' : 'Day'} mode`}
              title={`Switch to ${theme === 'light' ? 'Night' : 'Day'} mode`}
            >
              {theme === 'light' ? (
                <>
                  <Sun className="h-4 w-4 text-amber-500" />
                  <span className="hidden sm:inline">Day</span>
                </>
              ) : (
                <>
                  <Moon className="h-4 w-4 text-indigo-300" />
                  <span className="hidden sm:inline">Night</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Solid mobile native bottom tab bar */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-[var(--border)] bg-[var(--bg)] pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        <div className="mx-auto grid max-w-lg grid-cols-5">
          {NAV_TABS.map((tab) => {
            const Icon = tab.icon;
            const active =
              activePage === tab.id ||
              (tab.id === 'home' && (activePage === 'layout' || activePage === 'developer'));
            return (
              <button
                key={tab.id}
                id={`nav-mobile-${tab.id}`}
                type="button"
                onClick={() => navigate(tab.id)}
                className="flex flex-col items-center justify-center gap-0.5 py-2.5 text-[10.5px] font-medium transition-transform duration-75 active:scale-95 touch-manipulation cursor-pointer"
                style={{ color: active ? 'var(--brand)' : 'var(--ink-muted)' }}
              >
                <Icon className={`h-5 w-5 ${active ? 'stroke-[2.3]' : 'stroke-[1.75]'}`} />
                <span className={active ? 'font-bold' : ''}>{tab.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
};

export const Footer: React.FC = () => {
  const { navigate, setBuilderModalOpen } = useTerranox();
  return (
    <footer className="mt-16 bg-[#141414] text-neutral-300 pb-24 lg:pb-12">
      <div className="mx-auto max-w-[1380px] px-4 py-14 sm:px-6 lg:px-10">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <TerranoxLogo inverted />
            <p className="mt-4 max-w-md text-sm leading-relaxed text-neutral-400">
              A verified two-sided land marketplace connecting plot buyers directly with sanctioned
              developers — live interactive 3D masterplans, clear 7-point legal checks, and
              spam-free gate visits.
            </p>
            <p className="mt-4 max-w-lg text-xs leading-relaxed text-neutral-500">
              Disclaimer: All plot prices, Karnataka stamp duty estimates, indicative bank rates,
              and sample legal document previews are informational demo data. Always consult an
              independent real-estate advocate to verify original deeds before paying any token.
            </p>
          </div>
          <div>
            <h4 className="font-display text-xs font-bold uppercase tracking-wider text-neutral-400">
              Explore
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li><button type="button" onClick={() => navigate('home')} className="hover:text-white cursor-pointer">Bidar Layouts</button></li>
              <li><button type="button" onClick={() => navigate('masterplan')} className="hover:text-white cursor-pointer">3D Masterplan Explorer</button></li>
              <li><button type="button" onClick={() => navigate('papers')} className="hover:text-white cursor-pointer">7-Point Legal Check</button></li>
              <li><button type="button" onClick={() => navigate('loans')} className="hover:text-white cursor-pointer">Plot Loans & EMI</button></li>
            </ul>
          </div>
          <div>
            <h4 className="font-display text-xs font-bold uppercase tracking-wider text-neutral-400">
              Partner with us
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => setBuilderModalOpen(true)}
                  className="font-semibold text-[#f25f4c] hover:text-[#ff7b6a] cursor-pointer"
                >
                  List your layout →
                </button>
              </li>
              <li><button type="button" onClick={() => navigate('how')} className="hover:text-white cursor-pointer">How Terranox Works</button></li>
              <li className="text-neutral-500">Bidar · Live Now</li>
              <li className="text-neutral-500">Kalaburagi & Hyderabad · Soon</li>
            </ul>
          </div>
        </div>
        <div className="mt-12 flex flex-col items-start justify-between gap-2 border-t border-white/10 pt-6 text-xs text-neutral-500 sm:flex-row sm:items-center">
          <span>© 2026 Terranox. Verified plotted-layout marketplace.</span>
          <span>Launching from Bidar, Karnataka</span>
        </div>
      </div>
    </footer>
  );
};
