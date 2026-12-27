import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  Building2,
  ChevronDown,
  Compass,
  ExternalLink,
  Eye,
  GraduationCap,
  Heart,
  Landmark,
  LayoutGrid,
  List,
  MapPin,
  Maximize2,
  MessageCircle,
  Minimize2,
  Minus,
  Moon,
  Navigation,
  Plus,
  RotateCcw,
  Route,
  ShoppingBag,
  Star,
  Sun,
  Sunrise,
  Sunset,
  TrainFront,
  X,
} from 'lucide-react';
import { MasterplanScene, type MasterplanSceneHandle } from '../components/MasterplanScene';
import { useTerranox } from '../context/TerranoxContext';
import { STATUS_META } from '../data/layouts';
import type { LandmarkItem, PlotStatus } from '../types';
import { calculatePlotCost, formatINR, formatLakhs } from '../utils/cost';

type PlotFilter = 'all' | 'available' | 'hold' | 'booked' | 'sold' | 'east' | 'corner';

const FILTERS: Array<{ id: PlotFilter; label: string }> = [
  { id: 'all', label: 'All (20)' },
  { id: 'available', label: 'Available' },
  { id: 'hold', label: 'Hold' },
  { id: 'booked', label: 'Booked' },
  { id: 'sold', label: 'Sold' },
  { id: 'east', label: 'East Facing' },
  { id: 'corner', label: 'Corner' },
];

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

function sunLabel(sunTime: number) {
  if (sunTime < 28) return { label: 'Morning', time: '7:30 AM', Icon: Sunrise };
  if (sunTime < 60) return { label: 'Midday', time: '12:30 PM', Icon: Sun };
  if (sunTime < 82) return { label: 'Golden Hour', time: '5:15 PM', Icon: Sunset };
  return { label: 'Evening', time: '6:50 PM', Icon: Moon };
}

export const MasterplanPage: React.FC = () => {
  const {
    theme,
    layouts,
    activeLayout,
    setActiveLayoutId,
    selectedPlot,
    setSelectedPlotId,
    statusMap,
    setPlotStatus,
    resetDemoStatuses,
    isShortlisted,
    toggleShortlist,
    openVisitPass,
    navigate,
    getLayoutCounts,
  } = useTerranox();

  const sceneRef = useRef<MasterplanSceneHandle | null>(null);
  const [viewMode, setViewMode] = useState<'map' | 'list'>('map');
  const [filter, setFilter] = useState<PlotFilter>('all');
  const [sunTime, setSunTime] = useState(38);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showDemoFlip, setShowDemoFlip] = useState(false);
  const [showVillas, setShowVillas] = useState(true);
  const [compassDeg, setCompassDeg] = useState(0);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isFullscreen) setIsFullscreen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isFullscreen]);

  useEffect(() => {
    document.body.style.overflow = isFullscreen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [isFullscreen]);

  const counts = getLayoutCounts(activeLayout.id);
  const filteredPlots = useMemo(() => {
    return activeLayout.plots.filter((p) => {
      const st = statusMap[p.id] ?? p.defaultStatus;
      switch (filter) {
        case 'available': return st === 'available';
        case 'hold': return st === 'hold';
        case 'booked': return st === 'booked';
        case 'sold': return st === 'sold';
        case 'east': return p.facing === 'East';
        case 'corner': return p.isCorner;
        default: return true;
      }
    });
  }, [activeLayout.plots, filter, statusMap]);

  const filteredIds = useMemo(() => new Set(filteredPlots.map((p) => p.id)), [filteredPlots]);
  const activePlot = selectedPlot ?? activeLayout.plots[0];
  const activeStatus: PlotStatus = statusMap[activePlot.id] ?? activePlot.defaultStatus;
  const cost = useMemo(
    () => calculatePlotCost(activePlot, activeLayout.ratePerSqFt),
    [activePlot, activeLayout.ratePerSqFt]
  );
  const saved = isShortlisted(activeLayout.id, activePlot.id);
  const sunMeta = sunLabel(sunTime);
  const SunIcon = sunMeta.Icon;

  const waUrl = `https://wa.me/919000000000?text=${encodeURIComponent(
    `Hi Terranox, I'm interested in *${activeLayout.name}* (${activeLayout.area}, Bidar) — Plot #${activePlot.number} (${activePlot.widthFt}×${activePlot.depthFt} ft, ${activePlot.facing}, All-in Est. ${formatINR(cost.totalEstimate)}). Please share Visit Pass details.`
  )}`;
  const gpsUrl = `https://www.google.com/maps/search/?api=1&query=${activeLayout.gpsCoords.lat},${activeLayout.gpsCoords.lng}`;

  return (
    <main className="mx-auto max-w-[1380px] px-4 pt-6 pb-12 sm:px-6 lg:px-10">
      {/* Airbnb Listing Header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <button
            type="button"
            onClick={() => navigate('home')}
            className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink)] cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            All Bidar layouts
          </button>
          <h1 className="font-display text-2xl font-extrabold tracking-[-0.025em] text-[var(--ink)] sm:text-[2rem]">
            {activeLayout.name}
          </h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-[var(--ink-secondary)]">
            <span className="inline-flex items-center gap-1 font-bold text-[var(--ink)]">
              <Star className="h-4 w-4 fill-current" />
              {activeLayout.rating.toFixed(1)}
            </span>
            <span className="text-[var(--ink-muted)]">({activeLayout.reviewCount} checks)</span>
            <span>·</span>
            <span className="inline-flex items-center gap-1 font-semibold text-[var(--status-available)]">
              <BadgeCheck className="h-4 w-4" />
              {activeLayout.approvalLabel}
            </span>
            <span>·</span>
            <span className="font-medium text-[var(--ink)]">{activeLayout.developerName}</span>
            <span>·</span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5" />
              {activeLayout.area}, Bidar
            </span>
          </div>
        </div>

        {/* Clean Layout Switcher Pills */}
        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
          {layouts.map((l) => {
            const active = l.id === activeLayout.id;
            return (
              <button
                key={l.id}
                type="button"
                onClick={() => {
                  setActiveLayoutId(l.id);
                  setFilter('all');
                }}
                className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  active
                    ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--bg)]'
                    : 'border-[var(--border-strong)] bg-[var(--bg)] text-[var(--ink-secondary)] hover:text-[var(--ink)]'
                }`}
              >
                {l.name.split(' ')[0]} {l.code === 'BFE' ? 'Fort' : ''}
              </button>
            );
          })}
        </div>
      </div>

      {/* Filter Strip + 3D / List Toggle */}
      <div className="mt-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-0.5">
          {FILTERS.map((opt) => {
            const active = filter === opt.id;
            const suffix =
              opt.id === 'available' ? ` (${counts.available})`
              : opt.id === 'hold' ? ` (${counts.hold})`
              : opt.id === 'booked' ? ` (${counts.booked})`
              : opt.id === 'sold' ? ` (${counts.sold})`
              : '';
            return (
              <button
                key={opt.id}
                id={`plot-filter-${opt.id}`}
                type="button"
                onClick={() => setFilter(opt.id)}
                className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer tabular-nums ${
                  active
                    ? 'border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand)]'
                    : 'border-[var(--border-strong)] bg-[var(--bg)] text-[var(--ink-secondary)] hover:text-[var(--ink)]'
                }`}
              >
                {opt.label}{suffix}
              </button>
            );
          })}
        </div>

        <div className="inline-flex w-fit items-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-subtle)] p-1">
          <button
            id="toggle-map-view"
            type="button"
            onClick={() => setViewMode('map')}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
              viewMode === 'map'
                ? 'bg-[var(--bg)] text-[var(--ink)] shadow-xs'
                : 'text-[var(--ink-secondary)]'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            3D Map
          </button>
          <button
            id="toggle-list-view"
            type="button"
            onClick={() => setViewMode('list')}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
              viewMode === 'list'
                ? 'bg-[var(--bg)] text-[var(--ink)] shadow-xs'
                : 'text-[var(--ink-secondary)]'
            }`}
          >
            <List className="h-3.5 w-3.5" />
            List View
          </button>
        </div>
      </div>

      {/* Main Split: 3D Explorer (8 cols) + Airbnb Sticky Booking/Inspector Card (4 cols) */}
      <div className="mt-5 grid gap-6 lg:grid-cols-12 lg:items-start">
        <div className="min-w-0 lg:col-span-8">
          {viewMode === 'map' ? (
            <div
              className={
                isFullscreen
                  ? 'fixed inset-0 z-50 flex flex-col bg-[var(--bg)]'
                  : 'flex flex-col overflow-hidden rounded-[22px] border border-[var(--border)] bg-[var(--bg-elevated)] mp-shadow-card'
              }
            >
              {/* Crisp Single-Row 3D Toolbar */}
              <div className="flex items-center justify-between gap-1.5 border-b border-[var(--border)] bg-[var(--bg)] px-2.5 py-2 sm:px-4 sm:py-2.5">
                <div className="flex items-center gap-1 sm:gap-1.5">
                  <button type="button" onClick={() => sceneRef.current?.set3DView()} className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-2 py-1.5 text-[11px] font-bold text-[var(--ink)] cursor-pointer sm:px-2.5 sm:text-[11.5px]">3D</button>
                  <button type="button" onClick={() => sceneRef.current?.setTopPlan()} className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-2 py-1.5 text-[11px] font-bold text-[var(--ink)] cursor-pointer sm:px-2.5 sm:text-[11.5px]">Top</button>
                  <button
                    id="btn-toggle-villas"
                    type="button"
                    onClick={() => setShowVillas((v) => !v)}
                    className={`rounded-lg border px-2 py-1.5 text-[11px] font-bold transition cursor-pointer sm:px-2.5 sm:text-[11.5px] ${
                      showVillas
                        ? 'border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand)]'
                        : 'border-[var(--border-strong)] bg-[var(--bg-subtle)] text-[var(--ink-secondary)]'
                    }`}
                  >
                    Villas
                  </button>
                  <div className="hidden overflow-hidden rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] sm:inline-flex">
                    <button type="button" onClick={() => sceneRef.current?.zoomOut()} className="px-2 py-1.5 text-[var(--ink)] hover:bg-[var(--border)] cursor-pointer" aria-label="Zoom out"><Minus className="h-3.5 w-3.5" /></button>
                    <span className="w-px bg-[var(--border-strong)]" />
                    <button type="button" onClick={() => sceneRef.current?.zoomIn()} className="px-2 py-1.5 text-[var(--ink)] hover:bg-[var(--border)] cursor-pointer" aria-label="Zoom in"><Plus className="h-3.5 w-3.5" /></button>
                  </div>
                  <button type="button" onClick={() => sceneRef.current?.resetView()} className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-2 py-1.5 text-[11px] font-bold text-[var(--ink)] cursor-pointer sm:px-2.5 sm:text-[11.5px]" aria-label="Reset camera">
                    <RotateCcw className="h-3 w-3" />
                    <span className="hidden sm:inline">Reset</span>
                  </button>
                </div>

                <button
                  id="btn-fullscreen-3d"
                  type="button"
                  onClick={() => setIsFullscreen((f) => !f)}
                  className="shrink-0 inline-flex items-center gap-1 rounded-lg bg-[var(--ink)] px-2.5 py-1.5 text-[11px] font-bold text-[var(--bg)] transition hover:opacity-90 cursor-pointer sm:gap-1.5 sm:px-3 sm:text-[11.5px]"
                >
                  {isFullscreen ? (
                    <>
                      <Minimize2 className="h-3.5 w-3.5" />
                      <span>Exit</span>
                      <span className="hidden sm:inline"> Fullscreen</span>
                    </>
                  ) : (
                    <>
                      <Maximize2 className="h-3.5 w-3.5" />
                      <span>Fullscreen</span>
                      <span className="hidden sm:inline"> 3D</span>
                    </>
                  )}
                </button>
              </div>

              {/* Three.js Canvas */}
              <div className={isFullscreen ? 'relative flex-1 min-h-0' : 'relative h-[400px] sm:h-[490px] lg:h-[520px]'}>
                <MasterplanScene
                  ref={sceneRef}
                  layout={activeLayout}
                  statusMap={statusMap}
                  filteredPlotIds={filteredIds}
                  selectedPlotId={activePlot.id}
                  onSelectPlot={(id) => setSelectedPlotId(id)}
                  sunTime={sunTime}
                  isFullscreen={isFullscreen}
                  isDark={theme === 'dark'}
                  showVillas={showVillas}
                  onAzimuthChange={setCompassDeg}
                />

                {/* Top-left refined status legend */}
                <div className="pointer-events-none absolute top-3 left-3 flex flex-wrap items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--bg)]/95 px-3 py-1.5 text-[10.5px] font-semibold text-[var(--ink)] shadow-sm sm:text-[11px]">
                  {([
                    ['available', '#2ba876'],
                    ['hold', '#dca032'],
                    ['booked', '#3b78ce'],
                    ['sold', '#c9605d'],
                  ] as Array<[PlotStatus, string]>).map(([st, hex]) => (
                    <span key={st} className="inline-flex items-center gap-1">
                      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: hex }} />
                      {STATUS_META[st].label}
                    </span>
                  ))}
                </div>

                {/* Top-right live rotating Vastu Compass Rose */}
                <div
                  className="pointer-events-none absolute top-3 right-3 flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--bg)]/95 shadow-sm"
                  aria-label="Vastu compass showing North direction"
                >
                  <div
                    className="relative flex h-8 w-8 items-center justify-center transition-transform duration-100"
                    style={{ transform: `rotate(${-compassDeg}deg)` }}
                  >
                    <span className="absolute -top-0.5 text-[9px] font-extrabold text-[var(--brand)]">N</span>
                    <span className="h-3.5 w-[2px] -translate-y-0.5 rounded-full bg-[var(--brand)]" />
                    <span className="h-2.5 w-[2px] translate-y-1.5 -ml-[2px] rounded-full bg-[var(--ink-muted)]/60" />
                  </div>
                </div>

                {!isFullscreen && (
                  <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2">
                    <span className="whitespace-nowrap rounded-full bg-[var(--bg)]/95 px-3 py-1 text-[10.5px] font-semibold text-[var(--ink)] shadow-sm sm:hidden">
                      Swipe to scroll · Fullscreen to orbit
                    </span>
                    <span className="hidden rounded-full bg-[var(--bg)]/95 px-3 py-1 text-[11px] font-semibold text-[var(--ink)] shadow-sm sm:inline-flex">
                      Drag to orbit · Scroll to zoom inside Fullscreen · Click any plot
                    </span>
                    <span className="shrink-0 whitespace-nowrap rounded-full bg-[var(--bg)]/95 px-2.5 py-1 font-mono-tech text-[10.5px] font-bold text-[var(--ink)] shadow-sm">
                      {filteredPlots.length}/20
                    </span>
                  </div>
                )}

                {isFullscreen && (
                  <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--bg)]/95 p-3.5 shadow-2xl sm:left-auto sm:w-80">
                    <div>
                      <div className="font-display text-base font-bold text-[var(--ink)]">
                        Plot #{activePlot.number} · {STATUS_META[activeStatus].label}
                      </div>
                      <div className="font-mono-tech text-xs text-[var(--ink-secondary)]">
                        {activePlot.widthFt}×{activePlot.depthFt} ft · {activePlot.facing} · {formatLakhs(cost.totalEstimate)}
                      </div>
                    </div>
                    <button type="button" onClick={() => setIsFullscreen(false)} className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[var(--bg-muted)] text-[var(--ink)] cursor-pointer" aria-label="Exit fullscreen">
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>

              {/* Sunlight & Vastu Slider */}
              <div className="flex flex-col gap-2 border-t border-[var(--border)] bg-[var(--bg)] px-4 py-3 sm:flex-row sm:items-center sm:gap-4">
                <div className="flex shrink-0 items-center gap-2 text-xs font-bold text-[var(--ink)]">
                  <SunIcon className="h-4 w-4 text-[var(--brand)]" />
                  <span>Sunlight & Vastu:</span>
                  <span className="font-mono-tech font-semibold text-[var(--ink-secondary)]">{sunMeta.label} · {sunMeta.time}</span>
                </div>
                <div className="flex flex-1 items-center gap-3">
                  <span className="text-[11px] font-medium text-[var(--ink-muted)]">Morning</span>
                  <input type="range" min={0} max={100} value={sunTime} onChange={(e) => setSunTime(Number(e.target.value))} className="mp-slider flex-1" aria-label="Sunlight time slider" />
                  <span className="text-[11px] font-medium text-[var(--ink-muted)]">Evening</span>
                </div>
              </div>

              {/* Quick Plot Jump Strip (ultra-convenient on mobile & desktop!) */}
              <div className="flex items-center gap-1.5 overflow-x-auto border-t border-[var(--border)] bg-[var(--bg-subtle)] px-3 py-2.5 no-scrollbar">
                <span className="shrink-0 pr-1 text-[10.5px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                  Plots:
                </span>
                {activeLayout.plots.map((p) => {
                  const st = statusMap[p.id] ?? p.defaultStatus;
                  const isActive = p.id === activePlot.id;
                  const dotHex =
                    st === 'available' ? '#2ba876'
                    : st === 'hold' ? '#dca032'
                    : st === 'booked' ? '#3b78ce'
                    : '#c9605d';
                  return (
                    <button
                      key={p.id}
                      id={`quick-plot-${p.number}`}
                      type="button"
                      onClick={() => {
                        setSelectedPlotId(p.id);
                        sceneRef.current?.focusPlot(p);
                      }}
                      className={`shrink-0 inline-flex items-center gap-1 rounded-full border px-2.5 py-1 font-mono-tech text-[11px] font-bold transition cursor-pointer ${
                        isActive
                          ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--bg)]'
                          : 'border-[var(--border-strong)] bg-[var(--bg)] text-[var(--ink-secondary)] hover:text-[var(--ink)]'
                      }`}
                    >
                      <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: dotHex }} />
                      {p.number}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="overflow-hidden rounded-[22px] border border-[var(--border)] bg-[var(--bg-elevated)] mp-shadow-card">
              <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
                <div>
                  <h2 className="font-display text-base font-bold text-[var(--ink)]">Live Plot Inventory</h2>
                  <p className="text-xs text-[var(--ink-muted)]">{filteredPlots.length} of 20 sanctioned plots</p>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[600px] text-left text-sm">
                  <thead className="border-b border-[var(--border)] bg-[var(--bg-subtle)] text-[11px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                    <tr>
                      <th className="px-4 py-3">Plot</th>
                      <th className="px-4 py-3">Block</th>
                      <th className="px-4 py-3">Size</th>
                      <th className="px-4 py-3">Facing</th>
                      <th className="px-4 py-3">Road</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">All-In Est.</th>
                      <th className="px-4 py-3 text-right">3D</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]">
                    {filteredPlots.map((p) => {
                      const st = statusMap[p.id] ?? p.defaultStatus;
                      const pc = calculatePlotCost(p, activeLayout.ratePerSqFt);
                      return (
                        <tr
                          key={p.id}
                          onClick={() => setSelectedPlotId(p.id)}
                          className={`cursor-pointer transition hover:bg-[var(--bg-subtle)] ${p.id === activePlot.id ? 'bg-[var(--brand-soft)]' : ''}`}
                        >
                          <td className="px-4 py-3 font-display font-bold text-[var(--ink)]">
                            #{p.number}{p.isCorner && <span className="ml-1.5 rounded bg-[var(--bg-muted)] px-1.5 py-0.5 text-[9.5px] font-semibold">CORNER</span>}
                          </td>
                          <td className="px-4 py-3 text-xs text-[var(--ink-secondary)]">{p.block}</td>
                          <td className="px-4 py-3 font-mono-tech text-xs text-[var(--ink)]">{p.widthFt}×{p.depthFt} ({p.areaSqFt})</td>
                          <td className="px-4 py-3 text-xs font-semibold text-[var(--ink)]">{p.facing}</td>
                          <td className="px-4 py-3 text-xs text-[var(--ink-secondary)]">{p.roadWidthFt} ft</td>
                          <td className="px-4 py-3">
                            <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold" style={{ backgroundColor: STATUS_META[st].softBg, color: STATUS_META[st].color }}>
                              <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: STATUS_META[st].hex }} />
                              {STATUS_META[st].label}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right font-mono-tech text-xs font-bold text-[var(--ink)]">{formatLakhs(pc.totalEstimate)}</td>
                          <td className="px-4 py-3 text-right">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedPlotId(p.id);
                                setViewMode('map');
                                setTimeout(() => sceneRef.current?.focusPlot(p), 80);
                              }}
                              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-strong)] px-2.5 py-1 text-[11px] font-bold text-[var(--ink)] cursor-pointer"
                            >
                              <Eye className="h-3 w-3" />
                              3D
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Nearby Landmarks directly below 3D plan */}
          <section className="mt-8">
            <h2 className="font-display text-lg font-bold text-[var(--ink)]">Nearby landmarks</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
              {activeLayout.landmarks.map((lm) => {
                const Icon = landmarkIcon(lm.category);
                return (
                  <div key={lm.id} className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-3.5">
                    <Icon className="h-4.5 w-4.5 text-[var(--brand)]" />
                    <div className="mt-2 text-[13px] font-semibold leading-snug text-[var(--ink)]">{lm.name}</div>
                    <div className="mt-0.5 font-mono-tech text-[11px] text-[var(--ink-muted)]">{lm.distanceKm} · {lm.driveMin} min</div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* RIGHT (4 cols): Airbnb-style Sticky Plot Booking & All-In Cost Card */}
        <aside className="rounded-[22px] border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-6 mp-shadow-float lg:col-span-4 lg:sticky lg:top-[96px]">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="text-xs font-semibold text-[var(--ink-muted)]">
                {activePlot.block} · {activePlot.isCorner ? 'Corner plot' : 'Regular plot'}
              </span>
              <h2 className="font-display text-2xl font-extrabold tracking-tight text-[var(--ink)]">
                Plot #{activePlot.number}
              </h2>
            </div>
            <button
              id="btn-save-shortlist"
              type="button"
              onClick={() => toggleShortlist(activeLayout.id, activePlot.id)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border-strong)] hover:bg-[var(--bg-subtle)] cursor-pointer"
              aria-label="Save plot to compare"
            >
              <Heart className="h-5 w-5" style={{ color: saved ? 'var(--brand)' : 'var(--ink-secondary)', fill: saved ? 'var(--brand)' : 'none' }} />
            </button>
          </div>

          <div className="mt-2 flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-bold" style={{ backgroundColor: STATUS_META[activeStatus].softBg, color: STATUS_META[activeStatus].color }}>
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: STATUS_META[activeStatus].hex }} />
              {STATUS_META[activeStatus].label}
            </span>
            <span className="text-xs text-[var(--ink-muted)]">
              {formatINR(cost.baseRate)} / sq.ft
            </span>
          </div>

          {/* Airbnb-style unified specs grid */}
          <div className="mt-4 grid grid-cols-2 overflow-hidden rounded-xl border border-[var(--border-strong)] text-sm">
            <div className="border-r border-b border-[var(--border-strong)] p-3">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">Dimensions</div>
              <div className="mt-0.5 font-mono-tech font-bold text-[var(--ink)]">{activePlot.widthFt}×{activePlot.depthFt} ft</div>
            </div>
            <div className="border-b border-[var(--border-strong)] p-3">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">Area</div>
              <div className="mt-0.5 font-mono-tech font-bold text-[var(--ink)]">{activePlot.areaSqFt.toLocaleString('en-IN')} sf</div>
            </div>
            <div className="border-r border-[var(--border-strong)] p-3">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">Facing</div>
              <div className="mt-0.5 flex items-center gap-1 font-semibold text-[var(--ink)]">
                <Compass className="h-3.5 w-3.5 text-[var(--brand)]" />
                {activePlot.facing}
              </div>
            </div>
            <div className="p-3">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">Road Width</div>
              <div className="mt-0.5 font-semibold text-[var(--ink)]">{activePlot.roadWidthFt} ft BT</div>
            </div>
          </div>

          {/* Primary Terracotta CTA */}
          <button
            id="inspector-book-visit"
            type="button"
            onClick={() => openVisitPass(activeLayout, activePlot)}
            className="mt-4 h-12 w-full rounded-xl bg-[var(--brand)] text-[15px] font-bold text-white shadow-sm transition hover:bg-[var(--brand-hover)] cursor-pointer"
          >
            Book Site Visit Pass
          </button>

          <p className="mt-2 text-center text-[11.5px] text-[var(--ink-muted)]">
            No broker spam · Direct builder pass
          </p>

          {/* Secondary actions */}
          <div className="mt-3 grid grid-cols-2 gap-2">
            <a href={waUrl} target="_blank" rel="noreferrer" className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] text-xs font-bold text-[var(--ink)] hover:bg-[var(--bg-subtle)]">
              <MessageCircle className="h-3.5 w-3.5 text-[#16a34a]" />
              WhatsApp
            </a>
            <a href={gpsUrl} target="_blank" rel="noreferrer" className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] text-xs font-bold text-[var(--ink)] hover:bg-[var(--bg-subtle)]">
              <Navigation className="h-3.5 w-3.5" />
              Directions
              <ExternalLink className="h-3 w-3 opacity-50" />
            </a>
          </div>

          {/* Transparent Cost Breakdown */}
          <dl className="mt-5 space-y-2.5 border-t border-[var(--border)] pt-4 text-[13.5px]">
            <div className="flex justify-between">
              <dt className="text-[var(--ink-secondary)] underline decoration-dotted underline-offset-4">
                Base cost ({activePlot.areaSqFt.toLocaleString('en-IN')} sf)
              </dt>
              <dd className="font-mono-tech text-[var(--ink)]">{formatINR(cost.baseCost)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[var(--ink-secondary)]">{cost.plcLabel}</dt>
              <dd className="font-mono-tech text-[var(--ink)]">{formatINR(cost.plcCost)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[var(--ink-secondary)]">Karnataka Stamp & Reg (~6.6%)</dt>
              <dd className="font-mono-tech text-[var(--ink)]">{formatINR(cost.govtChargesTotal)}</dd>
            </div>
            <div className="flex items-baseline justify-between border-t border-[var(--border)] pt-3">
              <dt className="font-display text-[15px] font-bold text-[var(--ink)]">All-In Estimate</dt>
              <dd className="font-mono-tech text-lg font-extrabold text-[var(--ink)]">{formatINR(cost.totalEstimate)}</dd>
            </div>
          </dl>

          <button
            type="button"
            onClick={() => navigate('papers')}
            className="mt-3 w-full text-center text-xs font-semibold text-[var(--ink)] underline underline-offset-4 hover:opacity-75 cursor-pointer"
          >
            Inspect 7-point legal checklist
          </button>

          {/* Subtle collapsed developer demo toggle so buyer UI stays pure */}
          <div className="mt-4 border-t border-[var(--border)] pt-3">
            <button
              id="toggle-demo-controls"
              type="button"
              onClick={() => setShowDemoFlip((v) => !v)}
              className="flex w-full items-center justify-between text-[11px] font-semibold text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
            >
              <span>Developer demo status flip</span>
              <ChevronDown className={`h-3.5 w-3.5 transition ${showDemoFlip ? 'rotate-180' : ''}`} />
            </button>
            {showDemoFlip && (
              <div className="mt-2.5 space-y-2">
                <div className="grid grid-cols-4 gap-1.5">
                  {(['available', 'hold', 'booked', 'sold'] as PlotStatus[]).map((st) => (
                    <button
                      key={st}
                      id={`demo-flip-${st}`}
                      type="button"
                      onClick={() => setPlotStatus(activePlot.id, st)}
                      className="rounded-lg border py-1.5 text-[11px] font-bold cursor-pointer"
                      style={{
                        borderColor: activeStatus === st ? STATUS_META[st].hex : 'var(--border)',
                        backgroundColor: activeStatus === st ? STATUS_META[st].hex : 'var(--bg-muted)',
                        color: activeStatus === st ? '#ffffff' : 'var(--ink-secondary)',
                      }}
                    >
                      {STATUS_META[st].shortLabel}
                    </button>
                  ))}
                </div>
                <button type="button" onClick={resetDemoStatuses} className="w-full text-center text-[10.5px] font-medium text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer">
                  Reset all 80 plots
                </button>
              </div>
            )}
          </div>
        </aside>
      </div>
    </main>
  );
};
