import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Eye, FileCheck2, ShieldCheck, X } from 'lucide-react';
import { useTerranox } from '../context/TerranoxContext';
import type { DocumentItem } from '../types';

export const PapersPage: React.FC = () => {
  const { layouts, activeLayout, setActiveLayoutId, openVisitPass, navigate } = useTerranox();
  const [previewDoc, setPreviewDoc] = useState<DocumentItem | null>(null);

  useEffect(() => {
    if (!previewDoc) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPreviewDoc(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [previewDoc]);

  return (
    <main className="mx-auto max-w-[1380px] px-4 pt-8 pb-12 sm:px-6 lg:px-10">
      <div className="max-w-2xl">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--brand)]">
          <ShieldCheck className="h-4 w-4" />
          7-Point Legal Verification
        </span>
        <h1 className="mt-1.5 font-display text-3xl font-extrabold tracking-[-0.03em] text-[var(--ink)] sm:text-4xl">
          Legal check & papers
        </h1>
        <p className="mt-2 text-[15px] text-[var(--ink-secondary)]">
          Structured document readiness synced to <strong className="text-[var(--ink)]">{activeLayout.name}</strong> by {activeLayout.developerName}.
        </p>
      </div>

      {/* Dedicated wrapping pill selector — zero clipping */}
      <div className="mt-5 flex flex-wrap gap-2">
        {layouts.map((l) => {
          const active = l.id === activeLayout.id;
          return (
            <button
              key={l.id}
              type="button"
              onClick={() => setActiveLayoutId(l.id)}
              className={`rounded-full border px-4 py-2 text-xs font-bold transition cursor-pointer ${
                active
                  ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--bg)]'
                  : 'border-[var(--border-strong)] bg-[var(--bg)] text-[var(--ink-secondary)] hover:text-[var(--ink)]'
              }`}
            >
              {l.name}
            </button>
          );
        })}
      </div>

      {/* RERA Summary Row */}
      <div className="mt-6 flex flex-col justify-between gap-4 rounded-2xl border border-[var(--border)] bg-[var(--bg-subtle)] p-5 sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-lg font-bold text-[var(--ink)]">{activeLayout.name}</h2>
            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--status-available-soft)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--status-available)]">
              <CheckCircle2 className="h-3 w-3" /> 7/7 Verified
            </span>
          </div>
          <p className="mt-1 font-mono-tech text-xs text-[var(--ink-secondary)]">
            K-RERA: {activeLayout.reraNumber}
          </p>
        </div>
        <div className="flex gap-2.5">
          <button type="button" onClick={() => navigate('masterplan')} className="rounded-full border border-[var(--border-strong)] bg-[var(--bg)] px-4 py-2 text-xs font-bold text-[var(--ink)] cursor-pointer">
            Open 3D Map
          </button>
          <button type="button" onClick={() => openVisitPass(activeLayout)} className="rounded-full bg-[var(--brand)] px-4 py-2 text-xs font-bold text-white cursor-pointer">
            Request Originals
          </button>
        </div>
      </div>

      {/* 7 Cards */}
      <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {activeLayout.documents.map((doc) => (
          <article key={doc.id} className="flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-5 transition hover:border-[var(--border-strong)] hover:shadow-[var(--shadow-card)]">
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
              <div className="mt-3.5 rounded-xl bg-[var(--bg-subtle)] px-3 py-2 font-mono-tech text-[11px] font-semibold text-[var(--ink)] truncate">
                {doc.refNumber}
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-[var(--border)] pt-3.5">
              <span className="text-[11px] text-[var(--ink-muted)]">Verified {doc.verifiedDate}</span>
              <button
                id={`preview-doc-${doc.order}`}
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

      <div className="mt-8 flex items-start gap-3 rounded-2xl border border-amber-500/25 bg-amber-500/8 p-5 text-sm text-[var(--ink-secondary)]">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
        <p>
          <strong className="font-bold text-[var(--ink)]">Independent lawyer verification recommended:</strong>{' '}
          Always engage an independent advocate to inspect original mother deeds, Bhoomi RTC, K-RERA portal status, and latest Sub-Registrar EC before paying any token amount.
        </p>
      </div>

      {previewDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs" role="dialog" aria-modal="true" onClick={() => setPreviewDoc(null)}>
          <div className="animate-modal-rise relative w-full max-w-xl rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] p-6 shadow-[var(--shadow-modal)]" onClick={(e) => e.stopPropagation()}>
            <button type="button" onClick={() => setPreviewDoc(null)} className="absolute top-4 right-4 inline-flex h-9 w-9 items-center justify-center rounded-full bg-[var(--bg-muted)] text-[var(--ink)] cursor-pointer" aria-label="Close preview"><X className="h-4 w-4" /></button>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--brand)]"><FileCheck2 className="h-4 w-4" /> Sample Preview · Doc 0{previewDoc.order}</div>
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
              <p className="mt-4 border-t border-[var(--border)] pt-3 text-xs text-[var(--ink-secondary)]">{previewDoc.sampleNote}</p>
            </div>
            <div className="mt-5 flex justify-end gap-2.5">
              <button type="button" onClick={() => setPreviewDoc(null)} className="rounded-full border border-[var(--border-strong)] px-4 py-2 text-xs font-semibold text-[var(--ink)] cursor-pointer">Close</button>
              <button type="button" onClick={() => { setPreviewDoc(null); openVisitPass(activeLayout); }} className="rounded-full bg-[var(--brand)] px-5 py-2 text-xs font-bold text-white cursor-pointer">Book Visit</button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};
