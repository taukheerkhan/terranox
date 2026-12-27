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
  navigate: (page: PageId, layoutId?: string) => void;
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
  masterplan: '#/masterplan',
  papers: '#/papers',
  loans: '#/loans',
  how: '#/how',
};

function parseHashToPage(): PageId {
  const hash = (window.location.hash || '').replace(/^#\/?/, '').split('?')[0].toLowerCase();
  if (hash === 'masterplan' || hash === '3d') return 'masterplan';
  if (hash === 'papers' || hash === 'documents') return 'papers';
  if (hash === 'loans' || hash === 'emi') return 'loans';
  if (hash === 'how' || hash === 'faq') return 'how';
  return 'home';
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
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_THEME);
      if (saved === 'light' || saved === 'dark') return saved;
    } catch {
      // ignore storage errors
    }
    return 'light';
  });

  const [activePage, setActivePage] = useState<PageId>(() => parseHashToPage());
  const [activeLayoutId, setActiveLayoutIdState] = useState<string>(LAYOUTS[0].id);
  const [selectedPlotId, setSelectedPlotId] = useState<string | null>(LAYOUTS[0].plots[0].id);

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
    }, 2900);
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
    const onHash = () => setActivePage(parseHashToPage());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const setActiveLayoutId = useCallback((id: string) => {
    const target = LAYOUTS.find((l) => l.id === id);
    if (!target) return;
    setActiveLayoutIdState(target.id);
    // Select first available plot cleanly
    const firstPlot = target.plots[0];
    setSelectedPlotId(firstPlot ? firstPlot.id : null);
  }, []);

  const navigate = useCallback(
    (page: PageId, layoutId?: string) => {
      if (layoutId) {
        const target = LAYOUTS.find((l) => l.id === layoutId);
        if (target) {
          setActiveLayoutIdState(target.id);
          setSelectedPlotId(target.plots[0]?.id ?? null);
        }
      }
      setActivePage(page);
      const nextHash = PAGE_HASH_MAP[page];
      if (window.location.hash !== nextHash) {
        window.location.hash = nextHash;
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    []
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
    showToast('All 80 plot statuses reset to default live snapshot', 'info');
  }, [showToast]);

  const isShortlisted = useCallback(
    (layoutId: string, plotId: string) =>
      shortlist.some((item) => item.layoutId === layoutId && item.plotId === plotId),
    [shortlist]
  );

  const toggleShortlist = useCallback(
    (layoutId: string, plotId: string) => {
      setShortlist((prev) => {
        const exists = prev.some((i) => i.layoutId === layoutId && i.plotId === plotId);
        if (exists) {
          showToast('Removed plot from shortlist', 'info');
          return prev.filter((i) => !(i.layoutId === layoutId && i.plotId === plotId));
        }
        if (prev.length >= 3) {
          showToast('You can compare up to 3 plots side by side', 'warn');
          return prev;
        }
        const layout = LAYOUTS.find((l) => l.id === layoutId);
        const plot = layout?.plots.find((p) => p.id === plotId);
        showToast(
          `Saved Plot #${plot?.number ?? ''} to shortlist (${prev.length + 1}/3)`,
          'success'
        );
        return [...prev, { layoutId, plotId }];
      });
    },
    [showToast]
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
      setSavedLayoutIds((prev) => {
        const exists = prev.includes(layoutId);
        const layout = LAYOUTS.find((l) => l.id === layoutId);
        if (exists) {
          showToast(`Removed ${layout?.name ?? 'layout'} from favorites`, 'info');
          return prev.filter((id) => id !== layoutId);
        }
        showToast(`Saved ${layout?.name ?? 'layout'} to favorites`, 'success');
        return [...prev, layoutId];
      });
    },
    [showToast]
  );

  const value: TerranoxContextValue = {
    theme,
    toggleTheme,
    activePage,
    navigate,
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
