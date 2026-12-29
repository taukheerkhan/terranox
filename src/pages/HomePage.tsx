import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BadgeCheck,
  Box,
  Building2,
  CheckCircle2,
  Clock,
  Heart,
  Landmark,
  LayoutGrid,
  Map as MapIcon,
  MapPin,
  RotateCcw,
  Route,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Tag,
  Waves,
  X,
} from 'lucide-react';
import heroAerial from '../assets/terranox-hero.jpg';
import { BidarMap } from '../components/BidarMap';
import { useTerranox } from '../context/TerranoxContext';
import { formatINR, formatLakhs } from '../utils/cost';

type CategoryKey = 'all' | 'saved' | 'buda' | 'dtcp' | 'value' | 'lakefront' | 'heritage' | 'highway' | 'luxury';
type SortKey = 'featured' | 'price_asc' | 'price_desc' | 'plots_desc' | 'rating_desc';

const CATEGORIES: Array<{ id: CategoryKey; label: string; icon: React.FC<{ className?: string }> }> = [
  { id: 'all', label: 'All layouts', icon: LayoutGrid },
  { id: 'saved', label: 'Saved', icon: Heart },
  { id: 'buda', label: 'BUDA', icon: ShieldCheck },
  { id: 'dtcp', label: 'DTCP', icon: CheckCircle2 },
  { id: 'value', label: 'Under ₹1,200', icon: Tag },
  { id: 'lakefront', label: 'Lakefront', icon: Waves },
  { id: 'heritage', label: 'Heritage', icon: Landmark },
  { id: 'highway', label: 'Highway', icon: Route },
  { id: 'luxury', label: 'Premium', icon: Sparkles },
];

export const HomePage: React.FC = () => {
  const {
    layouts,
    navigate,
    getLayoutCounts,
    openVisitPass,
    savedLayoutIds,
    toggleSaveLayout,
    setBuilderModalOpen,
  } = useTerranox();

  const [query, setQuery] = useState('');
  const [selectedCity, setSelectedCity] = useState<string>('All');
  const [selectedArea, setSelectedArea] = useState<string>('All');
  const [approvalFilter, setApprovalFilter] = useState<'All' | 'BUDA' | 'DTCP'>('All');
  const [maxRate, setMaxRate] = useState<number>(1600);
  const [category, setCategory] = useState<CategoryKey>('all');
  const [sortBy, setSortBy] = useState<SortKey>('featured');
  const [showSplitMap, setShowSplitMap] = useState(false);
  const [mapSelectedId, setMapSelectedId] = useState<string | null>(layouts[0].id);
  const [suggestOpen, setSuggestOpen] = useState(false);
  const searchWrapRef = useRef<HTMLDivElement | null>(null);

  // Dynamically derive available Cities and cascading Areas inside the selected City
  const cities = useMemo(
    () => Array.from(new Set(layouts.map((l) => l.city))).sort(),
    [layouts]
  );

  const areasForCity = useMemo(() => {
    const base = selectedCity === 'All' ? layouts : layouts.filter((l) => l.city === selectedCity);
    return Array.from(new Set(base.map((l) => l.area)));
  }, [layouts, selectedCity]);

  const handleCityChange = (nextCity: string) => {
    setSelectedCity(nextCity);
    setSelectedArea('All');
  };

  // Global live search suggestions across Layouts, Developers, and Areas (scoped by City if selected)
  const suggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return { layouts: [], developers: [], areas: [] };

    const matchingLayouts = layouts.filter((l) => {
      if (selectedCity !== 'All' && l.city !== selectedCity) return false;
      return `${l.name} ${l.area} ${l.city} ${l.state} ${l.developerName} ${l.approvalType}`
        .toLowerCase()
        .includes(q);
    });

    const devMap = new Map<string, typeof layouts[number]>();
    for (const l of layouts) {
      if (l.developerName.toLowerCase().includes(q) && !devMap.has(l.developerName)) {
        devMap.set(l.developerName, l);
      }
    }

    const matchingAreas = Array.from(
      new Set(
        layouts
          .filter((l) => (selectedCity === 'All' || l.city === selectedCity) && `${l.area} ${l.city}`.toLowerCase().includes(q))
          .map((l) => `${l.area}|||${l.city}`)
      )
    ).map((entry) => {
      const [area, city] = entry.split('|||');
      return { area, city };
    });

    return {
      layouts: matchingLayouts.slice(0, 4),
      developers: Array.from(devMap.values()).slice(0, 3),
      areas: matchingAreas.slice(0, 4),
    };
  }, [layouts, query, selectedCity]);

  const hasAnySuggestion =
    suggestions.layouts.length > 0 ||
    suggestions.developers.length > 0 ||
    suggestions.areas.length > 0;

  const filteredLayouts = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = layouts.filter((l) => {
      if (selectedCity !== 'All' && l.city !== selectedCity) return false;
      if (selectedArea !== 'All' && l.area !== selectedArea) return false;
      if (approvalFilter !== 'All' && l.approvalType !== approvalFilter) return false;
      if (l.ratePerSqFt > maxRate) return false;
      if (q) {
        const hay = `${l.name} ${l.area} ${l.city} ${l.state} ${l.developerName} ${l.approvalType}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      switch (category) {
        case 'saved': return savedLayoutIds.includes(l.id);
        case 'buda': return l.approvalType === 'BUDA';
        case 'dtcp': return l.approvalType === 'DTCP';
        case 'value': return l.ratePerSqFt < 1200;
        case 'lakefront': return l.categoryTags.includes('lakefront');
        case 'heritage': return l.categoryTags.includes('heritage');
        case 'highway': return l.categoryTags.includes('highway');
        case 'luxury': return l.categoryTags.includes('luxury');
        default: return true;
      }
    });

    const sorted = [...list];
    if (sortBy === 'price_asc') sorted.sort((a, b) => a.ratePerSqFt - b.ratePerSqFt);
    else if (sortBy === 'price_desc') sorted.sort((a, b) => b.ratePerSqFt - a.ratePerSqFt);
    else if (sortBy === 'rating_desc') sorted.sort((a, b) => b.rating - a.rating);
    else if (sortBy === 'plots_desc') sorted.sort((a, b) => b.plots.length - a.plots.length);
    return sorted;
  }, [layouts, query, selectedCity, selectedArea, approvalFilter, maxRate, category, sortBy, savedLayoutIds]);

  // Unique developer directory derived from live layouts
  const developerSummaries = useMemo(() => {
    const map = new Map<
      string,
      {
        developerName: string;
        initials: string;
        representativeLayoutId: string;
        rating: number;
        responseTime: string;
        projectsDelivered: number;
        layoutsCount: number;
        totalPlots: number;
        availablePlots: number;
      }
    >();
    for (const l of layouts) {
      const avail = getLayoutCounts(l.id).available;
      const existing = map.get(l.developerName);
      if (existing) {
        existing.layoutsCount += 1;
        existing.totalPlots += l.plots.length;
        existing.availablePlots += avail;
      } else {
        map.set(l.developerName, {
          developerName: l.developerName,
          initials: l.builderInitials,
          representativeLayoutId: l.id,
          rating: l.rating,
          responseTime: l.builderResponseTime,
          projectsDelivered: l.builderProjectsDelivered,
          layoutsCount: 1,
          totalPlots: l.plots.length,
          availablePlots: avail,
        });
      }
    }
    return Array.from(map.values());
  }, [layouts, getLayoutCounts]);

  const totalPlots = layouts.reduce((acc, l) => acc + l.plots.length, 0);
  const totalAvailable = layouts.reduce((acc, l) => acc + getLayoutCounts(l.id).available, 0);
  const hasFilters =
    query !== '' ||
    selectedCity !== 'All' ||
    selectedArea !== 'All' ||
    approvalFilter !== 'All' ||
    maxRate < 1600 ||
    category !== 'all' ||
    sortBy !== 'featured';

  const resetFilters = () => {
    setQuery('');
    setSelectedCity('All');
    setSelectedArea('All');
    setApprovalFilter('All');
    setMaxRate(1600);
    setCategory('all');
    setSortBy('featured');
    setSuggestOpen(false);
  };

  const scrollToListings = () => {
    setSuggestOpen(false);
    document.getElementById('marketplace-feed')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <main>
      {/* Full-Bleed Editorial Marketplace Hero */}
      <section className="relative z-[35] flex min-h-[480px] w-full items-center overflow-visible bg-[#141414] sm:min-h-[540px]">
        <div className="absolute inset-0 overflow-hidden">
          <img
            src={heroAerial}
            alt="Aerial view of verified residential plotted community in Bidar plateau greenery"
            className="h-full w-full object-cover object-center"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(12,12,14,0.46) 0%, rgba(12,12,14,0.52) 55%, rgba(12,12,14,0.72) 100%)',
            }}
          />
        </div>

        <div className="relative z-20 mx-auto w-full max-w-[1160px] px-4 py-14 text-center sm:px-6 lg:px-10">
          <h1 className="mx-auto max-w-3xl font-display text-[2.35rem] font-extrabold leading-[1.06] tracking-[-0.035em] text-white drop-shadow-sm sm:text-[3.75rem]">
            Find verified land. Direct from trusted builders.
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-[15.5px] font-medium leading-relaxed text-white/90 sm:text-[18px]">
            A transparent marketplace connecting families directly with sanctioned layout developers — complete papers, clear details, and optional 2D/3D masterplans.
          </p>

          {/* Global Search Pill with Cascading City -> Area Selector + Auto-Suggest */}
          <div ref={searchWrapRef} className="relative mx-auto mt-8 max-w-4xl text-left">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                scrollToListings();
              }}
              className="rounded-[24px] bg-white p-2 shadow-[0_18px_50px_rgba(0,0,0,0.32)] sm:rounded-full dark:border dark:border-white/15 dark:bg-[#1a1f28]"
            >
              <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-0">
                {/* Global Search Input */}
                <label className="relative flex min-w-0 flex-[1.55] flex-col rounded-full px-5 py-2.5 transition hover:bg-neutral-100 focus-within:bg-neutral-100 dark:hover:bg-white/8 dark:focus-within:bg-white/10 cursor-text">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-900 dark:text-neutral-200">
                    Global Search
                  </span>
                  <div className="mt-0.5 flex items-center gap-2">
                    <input
                      id="hero-search-input"
                      type="text"
                      value={query}
                      onFocus={() => setSuggestOpen(true)}
                      onBlur={() => setTimeout(() => setSuggestOpen(false), 180)}
                      onChange={(e) => {
                        setQuery(e.target.value);
                        setSuggestOpen(true);
                      }}
                      placeholder="Layout, developer, city, or area..."
                      className="w-full bg-transparent text-[14px] font-medium text-neutral-900 placeholder:text-neutral-500 focus:outline-none dark:text-neutral-100 dark:placeholder:text-neutral-400"
                    />
                    {query && (
                      <button
                        type="button"
                        onClick={() => setQuery('')}
                        className="rounded-full p-0.5 text-neutral-500 hover:bg-neutral-200 dark:hover:bg-white/15 cursor-pointer"
                        aria-label="Clear search text"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </label>

                <span className="hidden h-8 w-px shrink-0 bg-neutral-200 dark:bg-white/12 sm:block" />

                {/* City Selector */}
                <label className="flex min-w-0 flex-1 flex-col rounded-full px-4 py-2.5 transition hover:bg-neutral-100 focus-within:bg-neutral-100 dark:hover:bg-white/8 dark:focus-within:bg-white/10 cursor-pointer">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-900 dark:text-neutral-200">
                    City
                  </span>
                  <select
                    id="hero-filter-city"
                    value={selectedCity}
                    onChange={(e) => handleCityChange(e.target.value)}
                    className="mt-0.5 w-full bg-transparent text-[14px] font-medium text-neutral-900 focus:outline-none dark:text-neutral-100 cursor-pointer"
                  >
                    <option value="All" className="dark:bg-[#1a1f28] dark:text-neutral-100">All Cities</option>
                    {cities.map((city) => (
                      <option key={city} value={city} className="dark:bg-[#1a1f28] dark:text-neutral-100">
                        {city}
                      </option>
                    ))}
                  </select>
                </label>

                <span className="hidden h-8 w-px shrink-0 bg-neutral-200 dark:bg-white/12 sm:block" />

                {/* Cascading Area Selector (shows exact areas located inside selected city!) */}
                <label className="flex min-w-0 flex-[1.2] flex-col rounded-full px-4 py-2.5 transition hover:bg-neutral-100 focus-within:bg-neutral-100 dark:hover:bg-white/8 dark:focus-within:bg-white/10 cursor-pointer">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-900 dark:text-neutral-200">
                    {selectedCity === 'All' ? 'Area' : `Area in ${selectedCity}`}
                  </span>
                  <select
                    id="hero-filter-area"
                    value={selectedArea}
                    onChange={(e) => setSelectedArea(e.target.value)}
                    className="mt-0.5 w-full bg-transparent text-[14px] font-medium text-neutral-900 focus:outline-none dark:text-neutral-100 cursor-pointer"
                  >
                    <option value="All" className="dark:bg-[#1a1f28] dark:text-neutral-100">
                      {selectedCity === 'All' ? 'All Areas' : `All areas in ${selectedCity}`}
                    </option>
                    {areasForCity.map((area) => (
                      <option key={area} value={area} className="dark:bg-[#1a1f28] dark:text-neutral-100">
                        {area}
                      </option>
                    ))}
                  </select>
                </label>

                <div className="shrink-0 p-1">
                  <button
                    id="hero-search-submit"
                    type="submit"
                    className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#d93829] px-7 text-[14.5px] font-bold text-white shadow-sm transition hover:bg-[#be2b1e] active:scale-[0.98] sm:w-auto cursor-pointer"
                  >
                    <Search className="h-4 w-4 stroke-[2.5]" />
                    <span>Search</span>
                  </button>
                </div>
              </div>
            </form>

            {/* Instant Global Auto-Suggest Dropdown (Layouts, Developers, Areas) */}
            {suggestOpen && query.trim() !== '' && (
              <div
                id="global-search-suggestions"
                className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-white p-2 shadow-2xl dark:bg-[#1a1f28]"
              >
                {!hasAnySuggestion ? (
                  <p className="px-4 py-4 text-center text-sm text-[var(--ink-secondary)]">
                    No layouts, developers, or areas match &ldquo;{query}&rdquo;.
                  </p>
                ) : (
                  <div className="divide-y divide-[var(--border)]">
                    {suggestions.layouts.length > 0 && (
                      <div className="py-1">
                        <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                          Layouts
                        </div>
                        {suggestions.layouts.map((l) => (
                          <button
                            key={l.id}
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => {
                              setSuggestOpen(false);
                              navigate('layout', l.id);
                            }}
                            className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left transition hover:bg-[var(--bg-subtle)] cursor-pointer"
                          >
                            <div className="min-w-0">
                              <div className="truncate text-sm font-bold text-[var(--ink)]">{l.name}</div>
                              <div className="truncate text-xs text-[var(--ink-secondary)]">
                                {l.area}, {l.city} · {l.developerName}
                              </div>
                            </div>
                            <span className="shrink-0 font-mono-tech text-xs font-bold text-[var(--brand)]">
                              {formatINR(l.ratePerSqFt)}/sf
                            </span>
                          </button>
                        ))}
                      </div>
                    )}

                    {suggestions.developers.length > 0 && (
                      <div className="py-1">
                        <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                          Developers
                        </div>
                        {suggestions.developers.map((d) => (
                          <button
                            key={d.developerName}
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => {
                              setSuggestOpen(false);
                              navigate('developer', d.id);
                            }}
                            className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition hover:bg-[var(--bg-subtle)] cursor-pointer"
                          >
                            <Building2 className="h-4 w-4 shrink-0 text-[var(--brand)]" />
                            <div className="min-w-0">
                              <div className="truncate text-sm font-bold text-[var(--ink)]">{d.developerName}</div>
                              <div className="truncate text-xs text-[var(--ink-secondary)]">
                                View developer profile &amp; all layouts
                              </div>
                            </div>
                          </button>
                        ))}
                      </div>
                    )}

                    {suggestions.areas.length > 0 && (
                      <div className="py-1">
                        <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                          Areas
                        </div>
                        {suggestions.areas.map((a) => (
                          <button
                            key={`${a.area}-${a.city}`}
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => {
                              setSelectedCity(a.city);
                              setSelectedArea(a.area);
                              setQuery('');
                              scrollToListings();
                            }}
                            className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition hover:bg-[var(--bg-subtle)] cursor-pointer"
                          >
                            <MapPin className="h-4 w-4 shrink-0 text-[var(--status-available)]" />
                            <div className="text-sm font-semibold text-[var(--ink)]">
                              {a.area} <span className="font-normal text-[var(--ink-secondary)]">· {a.city}</span>
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          <p className="mt-5 text-xs font-medium text-white/85">
            Live now in <strong className="font-bold text-white">Bidar, Karnataka</strong> · {totalAvailable} of {totalPlots} verified plots available
          </p>
        </div>
      </section>

      {/* Solid Category Bar + Split Map Toggle */}
      <div className="sticky top-[72px] z-30 border-b border-[var(--border)] bg-[var(--bg)]">
        <div className="mx-auto flex max-w-[1380px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
          <div className="no-scrollbar flex items-center gap-7 overflow-x-auto py-3.5">
            {CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              const active = category === cat.id;
              const label = cat.id === 'saved' && savedLayoutIds.length > 0 ? `Saved (${savedLayoutIds.length})` : cat.label;
              return (
                <button
                  key={cat.id}
                  id={`cat-tab-${cat.id}`}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  className={`relative flex shrink-0 flex-col items-center gap-1.5 text-[12px] font-semibold transition cursor-pointer ${
                    active ? 'text-[var(--ink)]' : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  <span className="whitespace-nowrap">{label}</span>
                  {active && (
                    <span className="absolute -bottom-[14px] left-0 right-0 h-[2px] bg-[var(--ink)]" />
                  )}
                </button>
              );
            })}
          </div>

          <button
            id="toggle-split-map"
            type="button"
            onClick={() => setShowSplitMap((v) => !v)}
            className="hidden shrink-0 items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] px-4 py-2 text-[13px] font-semibold text-[var(--ink)] transition hover:bg-[var(--bg-subtle)] md:inline-flex cursor-pointer"
          >
            {showSplitMap ? (
              <>
                <LayoutGrid className="h-4 w-4" />
                Show grid
              </>
            ) : (
              <>
                <MapIcon className="h-4 w-4" />
                Split map
              </>
            )}
          </button>
        </div>
      </div>

      {/* Listings Feed (Grid or Split Map) */}
      <section id="marketplace-feed" className="mx-auto max-w-[1380px] scroll-mt-36 px-4 pt-8 pb-6 sm:px-6 lg:px-10">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-[1.6rem] font-bold tracking-[-0.025em] text-[var(--ink)] sm:text-[1.85rem]">
              {selectedArea !== 'All'
                ? `Verified layouts in ${selectedArea}`
                : selectedCity !== 'All'
                  ? `Verified layouts in ${selectedCity}`
                  : 'Verified layouts in Bidar'}
            </h2>
            <p className="mt-0.5 text-sm text-[var(--ink-secondary)]">
              {filteredLayouts.length} direct-from-builder layout{filteredLayouts.length === 1 ? '' : 's'} · Click any layout for details &amp; papers
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              id="hero-filter-approval"
              value={approvalFilter}
              onChange={(e) => setApprovalFilter(e.target.value as 'All' | 'BUDA' | 'DTCP')}
              aria-label="Filter by approval"
              className="rounded-full border border-[var(--border-strong)] bg-[var(--bg)] px-3.5 py-1.5 text-xs font-semibold text-[var(--ink)] outline-none cursor-pointer"
            >
              <option value="All">All Approvals</option>
              <option value="BUDA">BUDA Approved</option>
              <option value="DTCP">DTCP Approved</option>
            </select>

            <select
              id="hero-filter-rate"
              value={maxRate}
              onChange={(e) => setMaxRate(Number(e.target.value))}
              aria-label="Filter by max rate"
              className="rounded-full border border-[var(--border-strong)] bg-[var(--bg)] px-3.5 py-1.5 text-xs font-semibold text-[var(--ink)] outline-none cursor-pointer"
            >
              <option value={1600}>Any rate</option>
              <option value={1450}>Up to ₹1,450/sf</option>
              <option value={1250}>Up to ₹1,250/sf</option>
              <option value={1150}>Up to ₹1,150/sf</option>
              <option value={1050}>Up to ₹1,050/sf</option>
            </select>

            <select
              id="sort-layouts"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              aria-label="Sort layouts"
              className="rounded-full border border-[var(--border-strong)] bg-[var(--bg)] px-3.5 py-1.5 text-xs font-semibold text-[var(--ink)] outline-none cursor-pointer"
            >
              <option value="featured">Sort: Featured</option>
              <option value="price_asc">Rate: Low to High</option>
              <option value="price_desc">Rate: High to Low</option>
              <option value="plots_desc">Most Plots</option>
              <option value="rating_desc">Highest Rated</option>
            </select>

            {hasFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-strong)] px-3.5 py-1.5 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--bg-subtle)] cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Clear
              </button>
            )}
          </div>
        </div>

        {filteredLayouts.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-subtle)] px-6 py-16 text-center">
            <h3 className="font-display text-xl font-bold text-[var(--ink)]">
              {category === 'saved' ? 'No saved layouts yet' : 'No layouts match your search'}
            </h3>
            <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
              {category === 'saved'
                ? 'Tap the heart icon on any layout card to save it here for quick comparison.'
                : 'Clear your filters to browse all 4 verified plotted layouts in Bidar.'}
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-5 rounded-full bg-[#1a1a1a] px-6 py-2.5 text-sm font-semibold text-white hover:opacity-90 dark:bg-white dark:text-neutral-900 cursor-pointer"
            >
              Show all layouts
            </button>
          </div>
        ) : showSplitMap ? (
          <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
            <div className="grid gap-6 sm:grid-cols-2 lg:col-span-6">
              {filteredLayouts.map((layout) => {
                const counts = getLayoutCounts(layout.id);
                const isFav = savedLayoutIds.includes(layout.id);
                const isHighlighted = mapSelectedId === layout.id;
                const minArea = Math.min(...layout.plots.map((p) => p.areaSqFt));
                const fromLakhs = formatLakhs(minArea * layout.ratePerSqFt);

                return (
                  <article
                    key={layout.id}
                    onMouseEnter={() => setMapSelectedId(layout.id)}
                    onClick={() => navigate('layout', layout.id)}
                    className={`group flex flex-col cursor-pointer rounded-2xl transition ${
                      isHighlighted ? 'ring-2 ring-[var(--ink)] ring-offset-4 ring-offset-[var(--bg)]' : ''
                    }`}
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-[var(--bg-muted)]">
                      <img
                        src={layout.heroImage}
                        alt={layout.name}
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      />
                      <span className="absolute top-3 left-3 rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-neutral-900 shadow-sm">
                        {layout.approvalType} · {layout.plots.length} plots
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleSaveLayout(layout.id);
                        }}
                        className="absolute top-3 right-3 text-white drop-shadow cursor-pointer"
                        aria-label={`Save ${layout.name}`}
                      >
                        <Heart className="h-5 w-5" style={{ fill: isFav ? '#d93829' : 'rgba(0,0,0,0.42)', strokeWidth: 2 }} />
                      </button>
                    </div>
                    <div className="mt-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="truncate font-display text-[15px] font-bold text-[var(--ink)]">
                          {layout.name}
                        </h3>
                        <span className="inline-flex shrink-0 items-center gap-0.5 text-[13px] font-semibold text-[var(--ink)]">
                          <Star className="h-3.5 w-3.5 fill-current" />
                          {layout.rating.toFixed(1)}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate('developer', layout.id);
                        }}
                        className="max-w-full truncate text-left text-[13px] text-[var(--ink-secondary)] hover:text-[var(--brand)] hover:underline cursor-pointer"
                      >
                        {layout.developerName}
                      </button>
                      <p className="text-[12.5px] text-[var(--ink-muted)]">{counts.available} of {layout.plots.length} live · {layout.area}</p>
                      <p className="mt-1 text-[14px] text-[var(--ink)]">
                        <strong className="font-mono-tech font-bold">{formatINR(layout.ratePerSqFt)}</strong>
                        <span className="text-[var(--ink-secondary)]"> / sq.ft · from {fromLakhs}</span>
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>
            <div className="lg:sticky lg:top-[152px] lg:col-span-6 lg:h-[520px]">
              <BidarMap
                layouts={filteredLayouts}
                selectedId={mapSelectedId}
                onSelect={setMapSelectedId}
                onOpenDetails={(id) => navigate('layout', id)}
                onOpen2D={(id) => navigate('masterplan', id, undefined, '2d')}
                onOpen3D={(id) => navigate('masterplan', id, undefined, '3d')}
                onOpenVisit={(l) => openVisitPass(l)}
                getAvailable={(id) => getLayoutCounts(id).available}
              />
            </div>
          </div>
        ) : (
          <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {filteredLayouts.map((layout) => {
              const counts = getLayoutCounts(layout.id);
              const isFav = savedLayoutIds.includes(layout.id);
              const minArea = Math.min(...layout.plots.map((p) => p.areaSqFt));
              const fromLakhs = formatLakhs(minArea * layout.ratePerSqFt);

              return (
                <article
                  key={layout.id}
                  id={`layout-card-${layout.id}`}
                  className="group flex flex-col cursor-pointer"
                  onClick={() => navigate('layout', layout.id)}
                >
                  <div className="relative aspect-[4/3.6] w-full overflow-hidden rounded-[18px] bg-[var(--bg-muted)]">
                    <img
                      src={layout.heroImage}
                      alt={`${layout.name} — verified plotted layout in ${layout.area}, Bidar`}
                      className="h-full w-full object-cover transition duration-700 ease-out group-hover:scale-[1.05]"
                    />
                    <div className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-black/25 to-transparent" />
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/45 to-transparent" />

                    <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-neutral-900 shadow-sm">
                      <BadgeCheck className="h-3.5 w-3.5 text-[#0f8a5f]" />
                      Verified · {layout.approvalType}
                    </span>

                    <button
                      id={`fav-${layout.code.toLowerCase()}`}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleSaveLayout(layout.id);
                      }}
                      className="absolute top-3 right-3 text-white drop-shadow transition hover:scale-110 cursor-pointer"
                      aria-label={isFav ? `Remove ${layout.name} from favorites` : `Save ${layout.name}`}
                    >
                      <Heart
                        className="h-6 w-6"
                        style={{
                          fill: isFav ? '#d93829' : 'rgba(0,0,0,0.38)',
                          stroke: '#ffffff',
                          strokeWidth: 2,
                        }}
                      />
                    </button>

                    <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-black/62 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-sm tabular-nums">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#34d399]" />
                      {counts.available} of {layout.plots.length} live
                    </span>
                  </div>

                  <div className="mt-3 flex flex-1 flex-col">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="truncate font-display text-[15.5px] font-bold text-[var(--ink)]">
                        {layout.name}
                      </h3>
                      <span className="inline-flex shrink-0 items-center gap-1 text-[13.5px] font-semibold text-[var(--ink)] tabular-nums">
                        <Star className="h-3.5 w-3.5 fill-current" />
                        {layout.rating.toFixed(1)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate('developer', layout.id);
                      }}
                      className="mt-0.5 max-w-full truncate text-left text-[13.5px] text-[var(--ink-secondary)] hover:text-[var(--brand)] hover:underline cursor-pointer"
                    >
                      {layout.developerName}
                    </button>
                    <p className="text-[13px] text-[var(--ink-muted)]">
                      {layout.area} · {layout.sizeRangeLabel}
                    </p>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <p className="text-[14.5px] text-[var(--ink)]">
                        <strong className="font-mono-tech font-bold">{formatINR(layout.ratePerSqFt)}</strong>
                        <span className="text-[var(--ink-secondary)]"> / sq.ft</span>
                        <span className="ml-1.5 text-[12px] text-[var(--ink-muted)]">· from {fromLakhs}</span>
                      </p>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Clean Editorial Trust Metrics */}
      <section className="mx-auto max-w-[1380px] px-4 py-10 sm:px-6 lg:px-10">
        <div className="grid grid-cols-2 divide-y divide-[var(--border)] border-y border-[var(--border)] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
          {[
            { num: '4', label: 'Unique builder layouts' },
            { num: String(totalPlots), label: 'Interactive 3D plots' },
            { num: '7-Pt', label: 'Legal document check' },
            { num: '75%', label: 'Max partner bank loan' },
          ].map((stat) => (
            <div key={stat.label} className="py-6 text-center sm:py-8">
              <div className="font-display text-3xl font-extrabold tracking-tight text-[var(--ink)] tabular-nums sm:text-4xl">
                {stat.num}
              </div>
              <div className="mt-1 text-xs font-medium text-[var(--ink-secondary)] sm:text-sm">
                {stat.label}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Verified Builder Partners (clicking opens Developer Profile, NOT 3D Map!) */}
      <section className="mx-auto max-w-[1380px] px-4 py-8 sm:px-6 lg:px-10">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-[1.5rem] font-bold tracking-[-0.025em] text-[var(--ink)] sm:text-[1.75rem]">
              Verified builder partners
            </h2>
            <p className="mt-0.5 text-sm text-[var(--ink-secondary)]">
              Click any developer to view their profile, layout count, and project details.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('how')}
            className="inline-flex items-center gap-1 text-sm font-semibold text-[var(--ink)] underline underline-offset-4 hover:opacity-75 cursor-pointer"
          >
            How verification works
          </button>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {developerSummaries.map((dev) => (
            <button
              key={dev.developerName}
              id={`developer-card-${dev.initials.toLowerCase()}`}
              type="button"
              onClick={() => navigate('developer', dev.representativeLayoutId)}
              className="flex flex-col rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5 text-left transition hover:border-[var(--border-strong)] hover:shadow-[var(--shadow-card)] cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--bg-muted)] font-display text-sm font-extrabold text-[var(--ink)]">
                  {dev.initials}
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-bold text-[var(--ink)]">
                  <Star className="h-3.5 w-3.5 fill-current" />
                  {dev.rating.toFixed(1)}
                </span>
              </div>
              <div className="mt-3.5 flex items-center gap-1.5">
                <h3 className="truncate font-display text-[15px] font-bold text-[var(--ink)]">
                  {dev.developerName}
                </h3>
                <BadgeCheck className="h-4 w-4 shrink-0 text-[#0f8a5f]" />
              </div>
              <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                {dev.layoutsCount} live layout{dev.layoutsCount === 1 ? '' : 's'} · {dev.projectsDelivered} delivered
              </p>
              <div className="mt-4 flex items-center justify-between border-t border-[var(--border)] pt-3 text-xs text-[var(--ink-secondary)]">
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" />
                  {dev.responseTime}
                </span>
                <span className="font-semibold text-[var(--ink)]">{dev.availablePlots} plots live</span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Two-Sided Partner CTA */}
      <section className="mx-auto max-w-[1380px] px-4 py-10 sm:px-6 lg:px-10">
        <div className="grid overflow-hidden rounded-[24px] border border-[var(--border)] bg-[var(--bg-subtle)] lg:grid-cols-12">
          <div className="flex flex-col justify-center p-8 sm:p-12 lg:col-span-6">
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-[var(--brand-soft)] px-3 py-1 text-xs font-bold text-[var(--brand)]">
              <Building2 className="h-3.5 w-3.5" />
              For builders & layout owners
            </span>
            <h2 className="mt-4 font-display text-2xl font-extrabold leading-tight tracking-tight text-[var(--ink)] sm:text-4xl">
              List your sanctioned layout on Terranox.
            </h2>
            <p className="mt-3 max-w-lg text-[15px] leading-relaxed text-[var(--ink-secondary)]">
              Turn your approved layout blueprint into a live interactive 3D masterplan and connect
              directly with local, Bengaluru, Hyderabad, and NRI buyers ready to book gate visits.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <button
                id="cta-builder-list"
                type="button"
                onClick={() => setBuilderModalOpen(true)}
                className="inline-flex h-12 items-center gap-2 rounded-full bg-[#1a1a1a] px-7 text-sm font-bold text-white transition hover:opacity-90 dark:bg-white dark:text-neutral-900 cursor-pointer"
              >
                Partner with us
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => navigate('masterplan')}
                className="inline-flex h-12 items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--bg)] px-6 text-sm font-semibold text-[var(--ink)] hover:bg-[var(--bg-muted)] cursor-pointer"
              >
                <Box className="h-4 w-4" />
                Explore live 3D
              </button>
            </div>
          </div>

          <div className="relative h-72 lg:col-span-6 lg:h-auto lg:min-h-[380px]">
            <img
              src={layouts[3].heroImage}
              alt="Bidar Fort View Estates overlooking historic fort wall"
              className="h-full w-full object-cover"
            />
          </div>
        </div>
      </section>
    </main>
  );
};
