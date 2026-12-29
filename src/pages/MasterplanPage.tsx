import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Building2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Compass,
  ExternalLink,
  Eye,
  GraduationCap,
  Heart,
  Landmark,
  Layers,
  List,
  Map as MapIcon,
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
  Share2,
  ShoppingBag,
  Star,
  Sun,
  TrainFront,
  X,
} from 'lucide-react';
import { Masterplan2D, type Masterplan2DHandle } from '../components/Masterplan2D';
import { MasterplanScene, type MasterplanSceneHandle } from '../components/MasterplanScene';
import { useTerranox } from '../context/TerranoxContext';
import { STATUS_META } from '../data/layouts';
import type { LandmarkItem, PlotStatus } from '../types';
import { calculateEmi, calculatePlotCost, formatINR, formatLakhs } from '../utils/cost';

type PlotFilter = 'all' | 'available' | 'hold' | 'booked' | 'sold' | 'east' | 'corner';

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

export const MasterplanPage: React.FC = () => {
  const {
    theme,
    toggleTheme,
    preferredMapDim,
    setPreferredMapDim,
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
    showToast,
  } = useTerranox();

  const sceneRef = useRef<MasterplanSceneHandle | null>(null);
  const map2dRef = useRef<Masterplan2DHandle | null>(null);
  const [viewMode, setViewMode] = useState<'map' | 'list'>('map');
  const mapDim = preferredMapDim;
  const selectMapDim = setPreferredMapDim;
  const [filter, setFilter] = useState<PlotFilter>('all');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showDemoFlip, setShowDemoFlip] = useState(false);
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

  const totalPlots = activeLayout.plots.length;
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
  const emiPreview = useMemo(
    () => calculateEmi(Math.round(cost.subtotal * 0.75), 9.0, 10),
    [cost.subtotal]
  );
  const saved = isShortlisted(activeLayout.id, activePlot.id);
  const activePlotIdx = Math.max(0, activeLayout.plots.findIndex((p) => p.id === activePlot.id));

  const focusOnMap = (plot: typeof activePlot, targetDim: '2d' | '3d' = mapDim) => {
    setTimeout(() => {
      if (targetDim === '2d') map2dRef.current?.focusPlot(plot);
      else sceneRef.current?.focusPlot(plot);
    }, 60);
  };

  const stepPlot = (delta: number) => {
    const len = activeLayout.plots.length;
    const nextPlot = activeLayout.plots[(activePlotIdx + delta + len) % len];
    setSelectedPlotId(nextPlot.id);
    if (viewMode === 'map') {
      if (mapDim === '2d') map2dRef.current?.focusPlot(nextPlot);
      else sceneRef.current?.focusPlot(nextPlot);
    }
  };

  const handleZoomIn = () => {
    if (mapDim === '2d') map2dRef.current?.zoomIn();
    else sceneRef.current?.zoomIn();
  };

  const handleZoomOut = () => {
    if (mapDim === '2d') map2dRef.current?.zoomOut();
    else sceneRef.current?.zoomOut();
  };

  const handleResetView = () => {
    if (mapDim === '2d') map2dRef.current?.resetView();
    else sceneRef.current?.resetView();
  };

  const filterPills: Array<{ id: PlotFilter; label: string }> = [
    { id: 'all', label: `All (${totalPlots})` },
    { id: 'available', label: `Available (${counts.available})` },
    { id: 'hold', label: `Hold (${counts.hold})` },
    { id: 'booked', label: `Booked (${counts.booked})` },
    { id: 'sold', label: `Sold (${counts.sold})` },
    { id: 'east', label: 'East Facing' },
    { id: 'corner', label: 'Corner' },
  ];

  const shareLayout = () => {
    const shareUrl = `${window.location.origin}${window.location.pathname}#/masterplan?layout=${activeLayout.id}`;
    navigator.clipboard?.writeText(shareUrl).catch(() => undefined);
    showToast(`Copied link to ${activeLayout.name}`, 'success');
  };

  const waUrl = `https://wa.me/919000000000?text=${encodeURIComponent(
    `Hi Terranox, I'm interested in *${activeLayout.name}* (${activeLayout.area}, Bidar) — Plot #${activePlot.number} (${activePlot.widthFt}×${activePlot.depthFt} ft, ${activePlot.facing}, All-in Est. ${formatINR(cost.totalEstimate)}). Please share Visit Pass details.`
  )}`;
  const gpsUrl = `https://www.google.com/maps/search/?api=1&query=${activeLayout.gpsCoords.lat},${activeLayout.gpsCoords.lng}`;

  return (
    <main className="mx-auto max-w-[1380px] px-4 pt-6 pb-12 sm:px-6 lg:px-10">
      {/* Listing Header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="mb-2 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => navigate('home')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink)] cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              All Bidar layouts
            </button>
            <button
              id="masterplan-layout-details"
              type="button"
              onClick={() => navigate('layout', activeLayout.id)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--ink-secondary)] underline decoration-[var(--border-strong)] underline-offset-4 hover:text-[var(--brand)] cursor-pointer"
            >
              Layout details &amp; papers
            </button>
            <button
              id="btn-share-layout"
              type="button"
              onClick={shareLayout}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink)] cursor-pointer"
            >
              <Share2 className="h-3.5 w-3.5" />
              Share
            </button>
          </div>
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
            <button
              type="button"
              onClick={() => navigate('developer', activeLayout.id)}
              className="font-medium text-[var(--ink)] underline decoration-[var(--border-strong)] underline-offset-4 hover:text-[var(--brand)] cursor-pointer"
            >
              {activeLayout.developerName}
            </button>
            <span>·</span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5" />
              {activeLayout.area} · {totalPlots} plots
            </span>
          </div>
        </div>

        {/* Layout Switcher Pills showing each builder's unique plot count */}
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
                {l.name.split(' ')[0]} {l.code === 'BFE' ? 'Fort' : ''} ({l.plots.length})
              </button>
            );
          })}
        </div>
      </div>

      {/* Filter Strip + 3D / List Toggle */}
      <div className="mt-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-0.5">
          {filterPills.map((opt) => {
            const active = filter === opt.id;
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
                {opt.label}
              </button>
            );
          })}
        </div>

        <div className="inline-flex w-fit items-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-subtle)] p-1">
          <button
            id="toggle-map-2d"
            type="button"
            onClick={() => {
              setViewMode('map');
              selectMapDim('2d');
            }}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
              viewMode === 'map' && mapDim === '2d'
                ? 'bg-[var(--bg)] text-[var(--ink)] shadow-xs'
                : 'text-[var(--ink-secondary)]'
            }`}
          >
            <MapIcon className="h-3.5 w-3.5" />
            2D Map
          </button>
          <button
            id="toggle-map-view"
            type="button"
            onClick={() => {
              setViewMode('map');
              selectMapDim('3d');
            }}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
              viewMode === 'map' && mapDim === '3d'
                ? 'bg-[var(--bg)] text-[var(--ink)] shadow-xs'
                : 'text-[var(--ink-secondary)]'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            3D Map
          </button>
          <button
            id="toggle-list-view"
            type="button"
            onClick={() => setViewMode('list')}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
              viewMode === 'list'
                ? 'bg-[var(--bg)] text-[var(--ink)] shadow-xs'
                : 'text-[var(--ink-secondary)]'
            }`}
          >
            <List className="h-3.5 w-3.5" />
            List
          </button>
        </div>
      </div>

      {/* Full-Width 2D / 3D Masterplan Stage */}
      <section className="mt-5">
        <div className="min-w-0">
          {viewMode === 'map' ? (
            <div
              className={
                isFullscreen
                  ? 'fixed inset-0 z-[60] flex flex-col bg-[var(--bg)]'
                  : 'flex flex-col overflow-hidden rounded-[22px] border border-[var(--border)] bg-[var(--bg-elevated)] mp-shadow-card'
              }
            >
              {/* Crisp Single-Row Map Toolbar: 2D | 3D | Top (3D) | Zoom | Reset | Day/Night | Fullscreen */}
              <div className="flex items-center justify-between gap-1.5 border-b border-[var(--border)] bg-[var(--bg)] px-2.5 py-2 sm:px-4 sm:py-2.5">
                <div className="flex items-center gap-1 sm:gap-1.5">
                  <div className="inline-flex overflow-hidden rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] p-0.5">
                    <button
                      id="btn-mode-2d"
                      type="button"
                      onClick={() => selectMapDim('2d')}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-extrabold transition cursor-pointer sm:px-3 sm:text-[11.5px] ${
                        mapDim === '2d'
                          ? 'bg-[var(--ink)] text-[var(--bg)] shadow-xs'
                          : 'text-[var(--ink-secondary)] hover:text-[var(--ink)]'
                      }`}
                    >
                      2D
                    </button>
                    <button
                      id="btn-mode-3d"
                      type="button"
                      onClick={() => selectMapDim('3d')}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-extrabold transition cursor-pointer sm:px-3 sm:text-[11.5px] ${
                        mapDim === '3d'
                          ? 'bg-[var(--ink)] text-[var(--bg)] shadow-xs'
                          : 'text-[var(--ink-secondary)] hover:text-[var(--ink)]'
                      }`}
                    >
                      3D
                    </button>
                  </div>

                  {mapDim === '3d' && (
                    <button
                      id="btn-top-plan"
                      type="button"
                      onClick={() => sceneRef.current?.setTopPlan()}
                      className="hidden rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-2.5 py-1.5 text-[11.5px] font-bold text-[var(--ink)] hover:bg-[var(--border)] cursor-pointer sm:inline-flex"
                    >
                      Top
                    </button>
                  )}

                  <div className="hidden overflow-hidden rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] sm:inline-flex">
                    <button type="button" onClick={handleZoomOut} className="px-2 py-1.5 text-[var(--ink)] hover:bg-[var(--border)] cursor-pointer" aria-label="Zoom out"><Minus className="h-3.5 w-3.5" /></button>
                    <span className="w-px bg-[var(--border-strong)]" />
                    <button type="button" onClick={handleZoomIn} className="px-2 py-1.5 text-[var(--ink)] hover:bg-[var(--border)] cursor-pointer" aria-label="Zoom in"><Plus className="h-3.5 w-3.5" /></button>
                  </div>

                  <button
                    id="btn-reset-map"
                    type="button"
                    onClick={handleResetView}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-2 py-1.5 text-[11px] font-bold text-[var(--ink)] hover:bg-[var(--border)] cursor-pointer sm:px-2.5 sm:text-[11.5px]"
                    aria-label="Reset view"
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span className="hidden sm:inline">Reset</span>
                  </button>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    id="btn-map-theme-toggle"
                    type="button"
                    onClick={toggleTheme}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-2.5 py-1.5 text-[11px] font-bold text-[var(--ink)] hover:bg-[var(--border)] cursor-pointer sm:text-[11.5px]"
                    aria-label={`Switch to ${theme === 'light' ? 'Night' : 'Day'} mode`}
                  >
                    {theme === 'light' ? (
                      <>
                        <Sun className="h-3.5 w-3.5 text-amber-500" />
                        <span>Day</span>
                      </>
                    ) : (
                      <>
                        <Moon className="h-3.5 w-3.5 text-indigo-300" />
                        <span>Night</span>
                      </>
                    )}
                  </button>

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
                        <span className="hidden sm:inline"> Full</span>
                      </>
                    ) : (
                      <>
                        <Maximize2 className="h-3.5 w-3.5" />
                        <span>Full</span>
                        <span className="hidden sm:inline">screen</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Interactive 2D CAD SVG or Three.js 3D Canvas */}
              <div className={isFullscreen ? 'relative flex-1 min-h-0' : 'relative h-[420px] sm:h-[490px] lg:h-[520px]'}>
                {mapDim === '2d' ? (
                  <Masterplan2D
                    key={activeLayout.id}
                    ref={map2dRef}
                    layout={activeLayout}
                    statusMap={statusMap}
                    filteredPlotIds={filteredIds}
                    selectedPlotId={activePlot.id}
                    onSelectPlot={(id) => setSelectedPlotId(id)}
                    isDark={theme === 'dark'}
                  />
                ) : (
                  <MasterplanScene
                    ref={sceneRef}
                    layout={activeLayout}
                    statusMap={statusMap}
                    filteredPlotIds={filteredIds}
                    selectedPlotId={activePlot.id}
                    onSelectPlot={(id) => setSelectedPlotId(id)}
                    isFullscreen={isFullscreen}
                    isDark={theme === 'dark'}
                    onAzimuthChange={setCompassDeg}
                  />
                )}

                {/* Top-left legend */}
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

                {/* Top-right rotating Vastu Compass (fixed North in 2D) */}
                <div
                  className="pointer-events-none absolute top-3 right-3 flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--bg)]/95 shadow-sm"
                  aria-label="Compass showing North"
                >
                  <div
                    className="relative flex h-8 w-8 items-center justify-center transition-transform duration-100"
                    style={{ transform: `rotate(${mapDim === '2d' ? 0 : -compassDeg}deg)` }}
                  >
                    <span className="absolute -top-0.5 text-[9px] font-extrabold text-[var(--brand)]">N</span>
                    <span className="h-3.5 w-[2px] -translate-y-0.5 rounded-full bg-[var(--brand)]" />
                    <span className="h-2.5 w-[2px] translate-y-1.5 -ml-[2px] rounded-full bg-[var(--ink-muted)]/60" />
                  </div>
                </div>

                {!isFullscreen && (
                  <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2">
                    <span className={mapDim === '2d' ? 'ml-28 whitespace-nowrap rounded-full bg-[var(--bg)]/95 px-2.5 py-1 text-[10.5px] font-semibold text-[var(--ink)] shadow-sm sm:ml-0 sm:px-3 sm:text-[11px]' : 'whitespace-nowrap rounded-full bg-[var(--bg)]/95 px-2.5 py-1 text-[10.5px] font-semibold text-[var(--ink)] shadow-sm sm:px-3 sm:text-[11px]'}>
                      <span className="sm:hidden">{mapDim === '2d' ? 'Pinch · Tap plot' : 'Orbit · Pinch · Tap'}</span>
                      <span className="hidden sm:inline">
                        {mapDim === '2d'
                          ? 'Drag or pinch to zoom · Click any plot'
                          : '1-finger orbit · 2-finger pinch · Click any plot'}
                      </span>
                    </span>
                    <span className="shrink-0 whitespace-nowrap rounded-full bg-[var(--bg)]/95 px-2.5 py-1 font-mono-tech text-[10.5px] font-bold text-[var(--ink)] shadow-sm">
                      {filteredPlots.length}/{totalPlots}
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

              {/* Quick Plot Jump Strip (adapts to each layout's unique plot count!) */}
              <div className="flex items-center gap-1.5 overflow-x-auto border-t border-[var(--border)] bg-[var(--bg-subtle)] px-3 py-2.5 no-scrollbar">
                <span className="shrink-0 pr-1 text-[10.5px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                  Plots ({totalPlots}):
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
                        if (mapDim === '2d') map2dRef.current?.focusPlot(p);
                        else sceneRef.current?.focusPlot(p);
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
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] px-5 py-4">
                <div>
                  <h2 className="font-display text-base font-bold text-[var(--ink)]">Live Plot Inventory</h2>
                  <p className="text-xs text-[var(--ink-muted)]">{filteredPlots.length} of {totalPlots} sanctioned plots</p>
                </div>
                <button
                  id="list-reset-demo"
                  type="button"
                  onClick={resetDemoStatuses}
                  className="inline-flex items-center gap-1 rounded-full border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3 py-1 text-[11px] font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink)] cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset demo
                </button>
              </div>
              {/* Mobile Stacked Plot Cards (zero horizontal cutoff on 390px!) */}
              <div className="divide-y divide-[var(--border)] md:hidden">
                {filteredPlots.map((p) => {
                  const st = statusMap[p.id] ?? p.defaultStatus;
                  const pc = calculatePlotCost(p, activeLayout.ratePerSqFt);
                  return (
                    <div
                      key={p.id}
                      onClick={() => setSelectedPlotId(p.id)}
                      className={`p-4 transition cursor-pointer ${p.id === activePlot.id ? 'bg-[var(--brand-soft)]' : 'hover:bg-[var(--bg-subtle)]'}`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="font-display text-base font-bold text-[var(--ink)]">Plot #{p.number}</span>
                            {p.isCorner && (
                              <span className="rounded bg-[var(--bg-muted)] px-1.5 py-0.5 text-[9.5px] font-bold text-[var(--ink-secondary)]">
                                CORNER
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                            {p.block} · {p.widthFt}×{p.depthFt} ft ({p.areaSqFt} sf)
                          </div>
                        </div>
                        <span
                          className="inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                          style={{ backgroundColor: STATUS_META[st].softBg, color: STATUS_META[st].color }}
                        >
                          <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: STATUS_META[st].hex }} />
                          {STATUS_META[st].label}
                        </span>
                      </div>

                      <div className="mt-3 flex items-center justify-between gap-2 border-t border-[var(--border)] pt-3">
                        <div className="flex items-center gap-3 text-xs text-[var(--ink-secondary)]">
                          <span><strong className="text-[var(--ink)]">{p.facing}</strong> facing</span>
                          <span>{p.roadWidthFt} ft rd</span>
                          <span className="font-mono-tech font-bold text-[var(--ink)]">{formatLakhs(pc.totalEstimate)}</span>
                        </div>
                        <div className="inline-flex shrink-0 items-center gap-1.5">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedPlotId(p.id);
                              selectMapDim('2d');
                              setViewMode('map');
                              focusOnMap(p, '2d');
                            }}
                            className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] px-2.5 py-1 text-[11px] font-bold text-[var(--ink)] cursor-pointer"
                          >
                            2D
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedPlotId(p.id);
                              selectMapDim('3d');
                              setViewMode('map');
                              focusOnMap(p, '3d');
                            }}
                            className="inline-flex items-center gap-1 rounded-lg bg-[var(--ink)] px-2.5 py-1 text-[11px] font-bold text-[var(--bg)] cursor-pointer"
                          >
                            <Eye className="h-3 w-3" />
                            3D
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Desktop Full Inventory Table */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[640px] text-left text-sm">
                  <thead className="border-b border-[var(--border)] bg-[var(--bg-subtle)] text-[11px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                    <tr>
                      <th className="px-4 py-3">Plot</th>
                      <th className="px-4 py-3">Block</th>
                      <th className="px-4 py-3">Size</th>
                      <th className="px-4 py-3">Facing</th>
                      <th className="px-4 py-3">Road</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">All-In Est.</th>
                      <th className="px-4 py-3 text-right">View</th>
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
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedPlotId(p.id);
                                  selectMapDim('2d');
                                  setViewMode('map');
                                  focusOnMap(p, '2d');
                                }}
                                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-strong)] px-2 py-1 text-[11px] font-bold text-[var(--ink)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                              >
                                2D
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedPlotId(p.id);
                                  selectMapDim('3d');
                                  setViewMode('map');
                                  focusOnMap(p, '3d');
                                }}
                                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-strong)] px-2 py-1 text-[11px] font-bold text-[var(--ink)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                              >
                                <Eye className="h-3 w-3" />
                                3D
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

        </div>
      </section>

      {/* Selected Plot Details — Full-Width Bento Panel Immediately Below the 2D/3D Map */}
      <section
        id="plot-details-section"
        aria-label={`Details for Plot #${activePlot.number}`}
        className="mt-6 rounded-[24px] border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-5 mp-shadow-card sm:p-7"
      >
        <div className="grid gap-6 lg:grid-cols-12 lg:gap-8 lg:items-start">
          {/* Left (7 cols): Identity, Specs, Actions & Demo Controls */}
          <div className="min-w-0 lg:col-span-7">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-[var(--ink-muted)]">
                    {activePlot.block} · {activePlot.isCorner ? 'Corner plot' : 'Regular plot'}
                  </span>
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                    style={{ backgroundColor: STATUS_META[activeStatus].softBg, color: STATUS_META[activeStatus].color }}
                  >
                    <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: STATUS_META[activeStatus].hex }} />
                    {STATUS_META[activeStatus].label}
                  </span>
                </div>
                <div className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <h2 className="font-display text-2xl font-extrabold tracking-tight text-[var(--ink)] sm:text-3xl">
                    Plot #{activePlot.number}
                  </h2>
                  <span className="font-mono-tech text-sm font-semibold text-[var(--ink-secondary)]">
                    {formatINR(cost.baseRate)} / sq.ft
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  id="btn-prev-plot"
                  type="button"
                  onClick={() => stepPlot(-1)}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border-strong)] text-[var(--ink-secondary)] transition hover:bg-[var(--bg-subtle)] hover:text-[var(--ink)] cursor-pointer"
                  aria-label="Previous plot"
                >
                  <ChevronLeft className="h-4.5 w-4.5" />
                </button>
                <button
                  id="btn-next-plot"
                  type="button"
                  onClick={() => stepPlot(1)}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border-strong)] text-[var(--ink-secondary)] transition hover:bg-[var(--bg-subtle)] hover:text-[var(--ink)] cursor-pointer"
                  aria-label="Next plot"
                >
                  <ChevronRight className="h-4.5 w-4.5" />
                </button>
                <button
                  id="btn-save-shortlist"
                  type="button"
                  onClick={() => toggleShortlist(activeLayout.id, activePlot.id)}
                  className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[var(--border-strong)] px-3.5 text-xs font-bold text-[var(--ink)] transition hover:bg-[var(--bg-subtle)] cursor-pointer"
                  aria-label="Save plot to compare"
                >
                  <Heart
                    className="h-4 w-4"
                    style={{ color: saved ? 'var(--brand)' : 'var(--ink-secondary)', fill: saved ? 'var(--brand)' : 'none' }}
                  />
                  <span className="hidden sm:inline">{saved ? 'Saved' : 'Save'}</span>
                </button>
              </div>
            </div>

            {/* 4-Card Horizontal Spec Strip */}
            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-subtle)] p-3.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">Dimensions</div>
                <div className="mt-1 font-mono-tech text-sm font-bold text-[var(--ink)]">{activePlot.widthFt}×{activePlot.depthFt} ft</div>
              </div>
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-subtle)] p-3.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">Total Area</div>
                <div className="mt-1 font-mono-tech text-sm font-bold text-[var(--ink)]">{activePlot.areaSqFt.toLocaleString('en-IN')} sq.ft</div>
              </div>
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-subtle)] p-3.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">Vastu Facing</div>
                <div className="mt-1 flex items-center gap-1.5 text-sm font-bold text-[var(--ink)]">
                  <Compass className="h-4 w-4 text-[var(--brand)]" />
                  {activePlot.facing}
                </div>
              </div>
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-subtle)] p-3.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">Road Width</div>
                <div className="mt-1 text-sm font-bold text-[var(--ink)]">{activePlot.roadWidthFt} ft BT</div>
              </div>
            </div>

            {/* Booked Warning Banner */}
            {activeStatus === 'booked' && (
              <div
                id="inspector-booked-warning"
                className="mt-4 flex items-start gap-2 rounded-xl border border-amber-500/35 bg-amber-500/10 p-3.5 text-xs leading-relaxed text-[var(--ink)] dark:border-amber-400/30 dark:bg-amber-500/12"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                <span>
                  <strong className="font-bold">Already booked:</strong> Site visits for Plot #{activePlot.number} are waitlist-only. Consider selecting an available plot.
                </span>
              </div>
            )}

            {/* Primary + Secondary Buyer Actions */}
            <div className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <button
                id="inspector-book-visit"
                type="button"
                disabled={activeStatus === 'sold'}
                onClick={() => openVisitPass(activeLayout, activePlot)}
                className={`h-12 w-full shrink-0 rounded-xl px-6 text-[14.5px] font-bold transition sm:w-auto sm:flex-1 ${
                  activeStatus === 'sold'
                    ? 'cursor-not-allowed border border-[var(--border-strong)] bg-[var(--bg-muted)] text-[var(--ink-muted)]'
                    : activeStatus === 'booked'
                      ? 'cursor-pointer bg-amber-600 text-white shadow-sm hover:bg-amber-700'
                      : 'cursor-pointer bg-[var(--brand)] text-white shadow-sm hover:bg-[var(--brand-hover)]'
                }`}
              >
                {activeStatus === 'sold'
                  ? 'Plot Sold — Unavailable'
                  : activeStatus === 'booked'
                    ? 'Book Waitlist Visit Pass'
                    : 'Book Site Visit Pass'}
              </button>

              <div className="grid grid-cols-2 gap-2.5 sm:flex">
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-12 items-center justify-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] px-4 text-xs font-bold text-[var(--ink)] transition hover:bg-[var(--bg-subtle)]"
                >
                  <MessageCircle className="h-4 w-4 text-[#16a34a]" />
                  WhatsApp
                </a>
                <a
                  href={gpsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-12 items-center justify-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] px-4 text-xs font-bold text-[var(--ink)] transition hover:bg-[var(--bg-subtle)]"
                >
                  <Navigation className="h-4 w-4" />
                  Directions
                  <ExternalLink className="h-3 w-3 opacity-50" />
                </a>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              {activeStatus === 'sold' ? (
                <button
                  id="btn-pick-next-available"
                  type="button"
                  onClick={() => {
                    const avail = activeLayout.plots.find(
                      (p) => (statusMap[p.id] ?? p.defaultStatus) === 'available'
                    );
                    if (avail) {
                      setSelectedPlotId(avail.id);
                      if (viewMode === 'map') {
                        if (mapDim === '2d') map2dRef.current?.focusPlot(avail);
                        else sceneRef.current?.focusPlot(avail);
                      }
                    }
                  }}
                  className="font-bold text-[var(--brand)] hover:underline cursor-pointer"
                >
                  Select next available plot →
                </button>
              ) : (
                <span className="text-[var(--ink-muted)]">No broker spam · Direct builder pass</span>
              )}

              <button
                type="button"
                onClick={() => navigate('papers')}
                className="font-semibold text-[var(--ink)] underline underline-offset-4 hover:opacity-75 cursor-pointer"
              >
                Inspect 7-point legal checklist
              </button>
            </div>

            {/* Collapsible Developer Demo Status Flip */}
            <div className="mt-5 border-t border-[var(--border)] pt-3.5">
              <button
                id="toggle-demo-controls"
                type="button"
                onClick={() => setShowDemoFlip((v) => !v)}
                className="flex w-full items-center justify-between text-[11px] font-semibold text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer sm:w-auto sm:gap-2"
              >
                <span>Developer demo status flip</span>
                <ChevronDown className={`h-3.5 w-3.5 transition ${showDemoFlip ? 'rotate-180' : ''}`} />
              </button>
              {showDemoFlip && (
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  <div className="grid flex-1 grid-cols-4 gap-1.5 sm:max-w-xs">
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
                  <button
                    type="button"
                    onClick={resetDemoStatuses}
                    className="text-[11px] font-semibold text-[var(--ink-muted)] underline underline-offset-2 hover:text-[var(--ink)] cursor-pointer"
                  >
                    Reset all 72 plots
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Right (5 cols): Transparent All-In Cost Breakdown + Indicative EMI */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-subtle)] p-5 sm:p-6 lg:col-span-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                Transparent Cost Estimate
              </span>
              <span className="rounded-full bg-[var(--bg)] px-2.5 py-0.5 font-mono-tech text-[10.5px] font-semibold text-[var(--ink-secondary)]">
                {activeLayout.approvalType}
              </span>
            </div>

            <dl className="mt-4 space-y-2.5 text-[13.5px]">
              <div className="flex justify-between gap-2">
                <dt className="text-[var(--ink-secondary)]">
                  Base cost ({activePlot.areaSqFt.toLocaleString('en-IN')} sf × {formatINR(cost.baseRate)})
                </dt>
                <dd className="shrink-0 font-mono-tech font-medium text-[var(--ink)]">{formatINR(cost.baseCost)}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[var(--ink-secondary)]">{cost.plcLabel}</dt>
                <dd className="shrink-0 font-mono-tech font-medium text-[var(--ink)]">{formatINR(cost.plcCost)}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[var(--ink-secondary)]">Karnataka Stamp & Reg (~6.6%)</dt>
                <dd className="shrink-0 font-mono-tech font-medium text-[var(--ink)]">{formatINR(cost.govtChargesTotal)}</dd>
              </div>
              <div className="flex items-baseline justify-between gap-2 border-t border-[var(--border-strong)] pt-3.5">
                <dt className="font-display text-base font-bold text-[var(--ink)]">All-In Estimate</dt>
                <dd className="font-mono-tech text-xl font-extrabold text-[var(--ink)]">{formatINR(cost.totalEstimate)}</dd>
              </div>
            </dl>

            <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-3">
              <div>
                <div className="text-[10.5px] font-semibold text-[var(--ink-muted)]">Est. Loan EMI (75% LTV · 10y · 9%)</div>
                <div className="font-mono-tech text-sm font-bold text-[var(--ink)]">
                  {formatINR(emiPreview.monthlyEmi)} / mo
                </div>
              </div>
              <button
                type="button"
                onClick={() => navigate('loans')}
                className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--brand-soft)] px-3 py-1.5 text-[11px] font-bold text-[var(--brand)] transition hover:opacity-85 cursor-pointer"
              >
                Loans
                <ArrowRight className="h-3 w-3" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Nearby Landmarks — Positioned Cleanly at the End Below Plot Details */}
      <section id="nearby-landmarks-section" className="mt-10 border-t border-[var(--border)] pt-8">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-bold tracking-tight text-[var(--ink)] sm:text-2xl">
              Nearby landmarks
            </h2>
            <p className="mt-0.5 text-sm text-[var(--ink-secondary)]">
              Distances from {activeLayout.name}, {activeLayout.area}, Bidar
            </p>
          </div>
          <a
            href={gpsUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-xs font-bold text-[var(--brand)] hover:underline"
          >
            Open in Google Maps
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {activeLayout.landmarks.map((lm) => {
            const Icon = landmarkIcon(lm.category);
            return (
              <div
                key={lm.id}
                className="rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-4 transition hover:border-[var(--border-strong)] hover:shadow-[var(--shadow-card)]"
              >
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--brand-soft)] text-[var(--brand)]">
                  <Icon className="h-4.5 w-4.5" />
                </span>
                <div className="mt-3 text-[13.5px] font-bold leading-snug text-[var(--ink)]">{lm.name}</div>
                <div className="mt-1 font-mono-tech text-[11.5px] text-[var(--ink-muted)]">
                  {lm.distanceKm} · {lm.driveMin} min
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </main>
  );
};
