import React, { useEffect } from 'react';
import { AlertCircle, CheckCircle2, Info } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import {
  BuilderOnboardModal,
  CompareModal,
  LoanCallbackModal,
  VisitPassModal,
} from './components/Modals';
import { Footer, Header } from './components/Shell';
import { TerranoxProvider, useTerranox } from './context/TerranoxContext';
import { DeveloperDetailPage } from './pages/DeveloperDetailPage';
import { HomePage } from './pages/HomePage';
import { HowItWorksPage } from './pages/HowItWorksPage';
import { LayoutDetailPage } from './pages/LayoutDetailPage';
import { LoansPage } from './pages/LoansPage';
import { MasterplanPage } from './pages/MasterplanPage';
import { PapersPage } from './pages/PapersPage';
import { prewarmMapTextures } from './three/textures';

const ToastBanner: React.FC = () => {
  const { toast } = useTerranox();
  if (!toast) return null;
  const Icon = toast.tone === 'success' ? CheckCircle2 : toast.tone === 'warn' ? AlertCircle : Info;
  return (
    <div role="status" aria-live="polite" className="pointer-events-none fixed bottom-20 left-1/2 z-[70] -translate-x-1/2 lg:bottom-6">
      <div className="animate-modal-rise inline-flex items-center gap-2 rounded-full bg-[#1a1a1a] px-4 py-2.5 text-xs font-semibold text-white shadow-xl dark:bg-white dark:text-neutral-900">
        <Icon className="h-4 w-4 shrink-0" />
        <span>{toast.message}</span>
      </div>
    </div>
  );
};

const TerranoxShell: React.FC = () => {
  const { activePage } = useTerranox();

  useEffect(() => {
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (win.requestIdleCallback) {
      const id = win.requestIdleCallback(() => prewarmMapTextures(), { timeout: 1200 });
      return () => win.cancelIdleCallback?.(id);
    }
    const timer = window.setTimeout(() => prewarmMapTextures(), 500);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg)] text-[var(--ink)]">
      <Header />
      <div key={activePage} className="flex-1 animate-page-in">
        {activePage === 'home' && <HomePage />}
        {activePage === 'layout' && <LayoutDetailPage />}
        {activePage === 'developer' && <DeveloperDetailPage />}
        {activePage === 'masterplan' && <MasterplanPage />}
        {activePage === 'papers' && <PapersPage />}
        {activePage === 'loans' && <LoansPage />}
        {activePage === 'how' && <HowItWorksPage />}
      </div>
      <Footer />
      <VisitPassModal />
      <CompareModal />
      <LoanCallbackModal />
      <BuilderOnboardModal />
      <ToastBanner />
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <TerranoxProvider>
        <TerranoxShell />
      </TerranoxProvider>
    </ErrorBoundary>
  );
}
