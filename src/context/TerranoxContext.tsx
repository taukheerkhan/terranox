import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { LAYOUTS } from '../data/layouts';
import type { BankPartner, LayoutData, PageId, PlotData, PlotStatus, ShortlistEntry } from '../types';

interface ToastState {
  id: number;
  message: string;
  tone?: 'info' | 'success' | 'warn';
}

interface TerranoxContextValue {
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  activePage: PageId;
  navigate: (page: PageId, layoutId?: string, plotId?: string, mapDim?: '2d' | '3d') => void;
  preferredMapDim: '2d' | '3d';
  setPreferredMapDim: (dim: '2d' | '3d') => void;
  layouts: LayoutData[];
  activeLayout: LayoutData;
  setActiveLayoutId: (id: string) => void;
  selectedPlotId: string | null;
  selectedPlot: PlotData | null;
  setSelectedPlotId: (id: string | null) => void;
  statusMap: Record<string, PlotStatus>;
  getPlotStatus: (plotId: string) => PlotStatus;
  setPlotStatus: (plotId: string, status: PlotStatus) => void;
  resetDemoStatuses: () => void;
  shortlist: ShortlistEntry[];
  isShortlisted: (layoutId: string, plotId: string) => boolean;
  toggleShortlist: (layoutId: string, plotId: string) => void;
  removeShortlist: (plotId: string) => void;
  compareOpen: boolean;
  setCompareOpen: (open: boolean) => void;
  visitPassTarget: { layout: LayoutData; plot?: PlotData | null } | null;
  openVisitPass: (layout: LayoutData, plot?: PlotData | null) => void;
  closeVisitPass: () => void;
  loanCallbackBank: BankPartner | null;
  setLoanCallbackBank: (bank: BankPartner | null) => void;
  builderModalOpen: boolean;
  setBuilderModalOpen: (open: boolean) => void;
  savedLayoutIds: string[];
  toggleSaveLayout: (layoutId: string) => void;
  toast: ToastState | null;
  showToast: (message: string, tone?: ToastState['tone']) => void;
  getLayoutCounts: (layoutId: string) => Record<PlotStatus, number>;
}

const STORAGE_THEME = 'terranox_theme_v1';
const STORAGE_STATUSES = 'terranox_statuses_v1';
const STORAGE_SHORTLIST = 'terranox_shortlist_v1';

const PAGE_HASH_MAP: Record<PageId, string> = {
  home: '#/',
  layout: '#/layout',
  developer: '#/developer',
  masterplan: '#/masterplan',
  papers: '#/papers',
  loans: '#/loans',
  how: '#/how',
};

function parseHashState(): {
  page: PageId;
  layoutId?: string;
  plotId?: string;
  mapDim?: '2d' | '3d';
} {
  const raw = (window.location.hash || '').replace(/^#\/?/, '');
  const [pathPart, queryPart] = raw.split('?');
  const path = (pathPart || '').toLowerCase();
  const params = new URLSearchParams(queryPart || '');
  const layoutId = params.get('layout') || params.get('id') || undefined;
  const plotId = params.get('plot') || undefined;
  const rawDim = (params.get('dim') || '').toLowerCase();
  const mapDim: '2d' | '3d' | undefined = rawDim === '2d' ? '2d' : rawDim === '3d' ? '3d' : undefined;
  let page: PageId = 'home';
  if (path === 'layout') page = 'layout';
  else if (path === 'developer' || path === 'builder') page = 'developer';
  else if (path === 'masterplan' || path === '3d') page = 'masterplan';
  else if (path === 'papers' || path === 'documents') page = 'papers';
  else if (path === 'loans' || path === 'emi') page = 'loans';
  else if (path === 'how' || path === 'faq' || path === 'builders') page = 'how';
  return { page, layoutId, plotId, mapDim };
}

function buildDefaultStatusMap(): Record<string, PlotStatus> {
  const map: Record<string, PlotStatus> = {};
  for (const layout of LAYOUTS) {
    for (const plot of layout.plots) {
      map[plot.id] = plot.defaultStatus;
    }
  }
  return map;
}

const TerranoxContext = createContext<TerranoxContextValue | null>(null);

export const TerranoxProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initialHash = useMemo(() => parseHashState(), []);

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_THEME);
      if (saved === 'light' || saved === 'dark') return saved;
    } catch {
      // ignore storage errors
    }
    return 'light';
  });

  const [activePage, setActivePage] = useState<PageId>(initialHash.page);
  const [activeLayoutId, setActiveLayoutIdState] = useState<string>(() => {
    if (initialHash.layoutId && LAYOUTS.some((l) => l.id === initialHash.layoutId)) {
      return initialHash.layoutId;
    }
    return LAYOUTS[0].id;
  });
  const [selectedPlotId, setSelectedPlotId] = useState<string | null>(() => {
    const start = LAYOUTS.find((l) => l.id === initialHash.layoutId) ?? LAYOUTS[0];
    if (initialHash.plotId && start.plots.some((p) => p.id === initialHash.plotId)) {
      return initialHash.plotId;
    }
    return start.plots[0]?.id ?? null;
  });
  const [preferredMapDim, setPreferredMapDim] = useState<'2d' | '3d'>(
    initialHash.mapDim ?? '3d'
  );

  const [statusMap, setStatusMap] = useState<Record<string, PlotStatus>>(() => {
    const defaults = buildDefaultStatusMap();
    try {
      const raw = localStorage.getItem(STORAGE_STATUSES);
      if (raw) {
        const parsed = JSON.parse(raw) as Record<string, PlotStatus>;
        return { ...defaults, ...parsed };
      }
    } catch {
      // ignore
    }
    return defaults;
  });

  const [shortlist, setShortlist] = useState<ShortlistEntry[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_SHORTLIST);
      if (raw) return JSON.parse(raw) as ShortlistEntry[];
    } catch {
      // ignore
    }
    return [];
  });

  const [compareOpen, setCompareOpen] = useState(false);
  const [visitPassTarget, setVisitPassTarget] = useState<{ layout: LayoutData; plot?: PlotData | null } | null>(null);
  const [loanCallbackBank, setLoanCallbackBank] = useState<BankPartner | null>(null);
  const [builderModalOpen, setBuilderModalOpen] = useState(false);
  const [savedLayoutIds, setSavedLayoutIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('terranox_saved_layouts_v1');
      if (raw) return JSON.parse(raw) as string[];
    } catch {
      // ignore
    }
    return [];
  });
  const [toast, setToast] = useState<ToastState | null>(null);

  const activeLayout = useMemo(
    () => LAYOUTS.find((l) => l.id === activeLayoutId) ?? LAYOUTS[0],
    [activeLayoutId]
  );

  const selectedPlot = useMemo(() => {
    if (!selectedPlotId) return null;
    return activeLayout.plots.find((p) => p.id === selectedPlotId) ?? null;
  }, [activeLayout, selectedPlotId]);

  const showToast = useCallback((message: string, tone: ToastState['tone'] = 'info') => {
    const id = Date.now() + Math.floor(Math.random() * 100);
    setToast({ id, message, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev && prev.id === id ? null : prev));
    }, 2600);
  }, []);

  // Sync dark mode and layout accent theme on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.setAttribute('data-layout-theme', activeLayout.themeKey);
    try {
      localStorage.setItem(STORAGE_THEME, theme);
    } catch {
      // ignore
    }
  }, [theme, activeLayout.themeKey]);

  // Persist plot statuses & shortlist
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_STATUSES, JSON.stringify(statusMap));
    } catch {
      // ignore
    }
  }, [statusMap]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SHORTLIST, JSON.stringify(shortlist));
    } catch {
      // ignore
    }
  }, [shortlist]);

  // Browser hash navigation support
  useEffect(() => {
    const onHash = () => {
      const parsed = parseHashState();
      setActivePage(parsed.page);
      if (parsed.mapDim) {
        setPreferredMapDim(parsed.mapDim);
      }
      if (parsed.layoutId) {
        const target = LAYOUTS.find((l) => l.id === parsed.layoutId);
        if (target) {
          setActiveLayoutIdState(target.id);
          if (parsed.plotId && target.plots.some((p) => p.id === parsed.plotId)) {
            setSelectedPlotId(parsed.plotId);
          } else {
            setSelectedPlotId(target.plots[0]?.id ?? null);
          }
        }
      }
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const setActiveLayoutId = useCallback((id: string) => {
    const target = LAYOUTS.find((l) => l.id === id);
    if (!target) return;
    setActiveLayoutIdState(target.id);
    setSelectedPlotId(target.plots[0]?.id ?? null);
    if (window.location.hash.startsWith('#/masterplan')) {
      window.history.replaceState(null, '', `#/masterplan?layout=${target.id}`);
    } else if (window.location.hash.startsWith('#/layout')) {
      window.history.replaceState(null, '', `#/layout?layout=${target.id}`);
    } else if (window.location.hash.startsWith('#/developer')) {
      window.history.replaceState(null, '', `#/developer?layout=${target.id}`);
    }
  }, []);

  const navigate = useCallback(
    (page: PageId, layoutId?: string, plotId?: string, mapDim?: '2d' | '3d') => {
      const nextLayoutId = layoutId ?? activeLayoutId;
      if (layoutId) {
        const target = LAYOUTS.find((l) => l.id === layoutId);
        if (target) {
          setActiveLayoutIdState(target.id);
          if (plotId && target.plots.some((p) => p.id === plotId)) {
            setSelectedPlotId(plotId);
          } else {
            setSelectedPlotId(target.plots[0]?.id ?? null);
          }
        }
      } else if (plotId) {
        setSelectedPlotId(plotId);
      }
      if (mapDim) {
        setPreferredMapDim(mapDim);
      }
      setActivePage(page);
      const baseHash = PAGE_HASH_MAP[page];
      const nextHash =
        page === 'masterplan'
          ? `${baseHash}?layout=${nextLayoutId}${mapDim ? `&dim=${mapDim}` : ''}${plotId ? `&plot=${plotId}` : ''}`
          : page === 'layout' || page === 'developer'
            ? `${baseHash}?layout=${nextLayoutId}`
            : baseHash;
      if (window.location.hash !== nextHash) {
        window.location.hash = nextHash;
      }
      // Instant jump eliminates sluggish scroll animation while transitioning pages
      window.scrollTo({ top: 0, behavior: 'instant' });
    },
    [activeLayoutId]
  );

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const getPlotStatus = useCallback(
    (plotId: string): PlotStatus => {
      return statusMap[plotId] ?? 'available';
    },
    [statusMap]
  );

  const setPlotStatus = useCallback(
    (plotId: string, status: PlotStatus) => {
      setStatusMap((prev) => ({ ...prev, [plotId]: status }));
      const label =
        status === 'available'
          ? 'Available'
          : status === 'hold'
            ? 'On Hold'
            : status === 'booked'
              ? 'Booked'
              : 'Sold';
      showToast(`Demo inventory updated → ${label}`, 'success');
    },
    [showToast]
  );

  const resetDemoStatuses = useCallback(() => {
    setStatusMap(buildDefaultStatusMap());
    const totalPlots = LAYOUTS.reduce((acc, l) => acc + l.plots.length, 0);
    showToast(`All ${totalPlots} plot statuses reset to default live snapshot`, 'info');
  }, [showToast]);

  const isShortlisted = useCallback(
    (layoutId: string, plotId: string) =>
      shortlist.some((item) => item.layoutId === layoutId && item.plotId === plotId),
    [shortlist]
  );

  const toggleShortlist = useCallback(
    (layoutId: string, plotId: string) => {
      const exists = shortlist.some((i) => i.layoutId === layoutId && i.plotId === plotId);
      if (exists) {
        setShortlist((prev) => prev.filter((i) => !(i.layoutId === layoutId && i.plotId === plotId)));
        showToast('Removed plot from shortlist', 'info');
        return;
      }
      if (shortlist.length >= 3) {
        showToast('You can compare up to 3 plots side by side', 'warn');
        return;
      }
      const layout = LAYOUTS.find((l) => l.id === layoutId);
      const plot = layout?.plots.find((p) => p.id === plotId);
      setShortlist((prev) => [...prev, { layoutId, plotId }]);
      showToast(`Saved Plot #${plot?.number ?? ''} to shortlist (${shortlist.length + 1}/3)`, 'success');
    },
    [shortlist, showToast]
  );

  const removeShortlist = useCallback((plotId: string) => {
    setShortlist((prev) => prev.filter((i) => i.plotId !== plotId));
  }, []);

  const openVisitPass = useCallback((layout: LayoutData, plot?: PlotData | null) => {
    setVisitPassTarget({ layout, plot: plot ?? null });
  }, []);

  const closeVisitPass = useCallback(() => setVisitPassTarget(null), []);

  const getLayoutCounts = useCallback(
    (layoutId: string): Record<PlotStatus, number> => {
      const layout = LAYOUTS.find((l) => l.id === layoutId);
      const counts: Record<PlotStatus, number> = { available: 0, hold: 0, booked: 0, sold: 0 };
      if (!layout) return counts;
      for (const plot of layout.plots) {
        const st = statusMap[plot.id] ?? plot.defaultStatus;
        counts[st]++;
      }
      return counts;
    },
    [statusMap]
  );

  useEffect(() => {
    try {
      localStorage.setItem('terranox_saved_layouts_v1', JSON.stringify(savedLayoutIds));
    } catch {
      // ignore
    }
  }, [savedLayoutIds]);

  const toggleSaveLayout = useCallback(
    (layoutId: string) => {
      const exists = savedLayoutIds.includes(layoutId);
      const layout = LAYOUTS.find((l) => l.id === layoutId);
      if (exists) {
        setSavedLayoutIds((prev) => prev.filter((id) => id !== layoutId));
        showToast(`Removed ${layout?.name ?? 'layout'} from favorites`, 'info');
      } else {
        setSavedLayoutIds((prev) => [...prev, layoutId]);
        showToast(`Saved ${layout?.name ?? 'layout'} to favorites`, 'success');
      }
    },
    [savedLayoutIds, showToast]
  );

  const value: TerranoxContextValue = {
    theme,
    toggleTheme,
    activePage,
    navigate,
    preferredMapDim,
    setPreferredMapDim,
    layouts: LAYOUTS,
    activeLayout,
    setActiveLayoutId,
    selectedPlotId,
    selectedPlot,
    setSelectedPlotId,
    statusMap,
    getPlotStatus,
    setPlotStatus,
    resetDemoStatuses,
    shortlist,
    isShortlisted,
    toggleShortlist,
    removeShortlist,
    compareOpen,
    setCompareOpen,
    visitPassTarget,
    openVisitPass,
    closeVisitPass,
    loanCallbackBank,
    setLoanCallbackBank,
    builderModalOpen,
    setBuilderModalOpen,
    savedLayoutIds,
    toggleSaveLayout,
    toast,
    showToast,
    getLayoutCounts,
  };

  return <TerranoxContext.Provider value={value}>{children}</TerranoxContext.Provider>;
};

export function useTerranox(): TerranoxContextValue {
  const ctx = useContext(TerranoxContext);
  if (!ctx) throw new Error('useTerranox must be used inside TerranoxProvider');
  return ctx;
}
