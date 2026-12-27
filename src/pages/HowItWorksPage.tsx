import React, { useState } from 'react';
import { ArrowRight, Box, Building2, ChevronDown, FileCheck2, ShieldCheck, Users } from 'lucide-react';
import { useTerranox } from '../context/TerranoxContext';
import { FAQS } from '../data/layouts';

export const HowItWorksPage: React.FC = () => {
  const { navigate, activeLayout, openVisitPass, setBuilderModalOpen } = useTerranox();
  const [track, setTrack] = useState<'builders' | 'buyers'>('builders');
  const [openIdx, setOpenIdx] = useState(0);

  const builderSteps = [
    { num: '01', Icon: Building2, title: 'Submit sanctioned plan', body: 'Share your BUDA/DTCP approved blueprint and 7-point document folder. No expensive drone flyovers required.', cta: 'Start onboarding', action: () => setBuilderModalOpen(true) },
    { num: '02', Icon: Box, title: 'Go live in interactive 3D', body: 'We convert your layout into a crisp, mobile-friendly 3D masterplan synced live with plot availability.', cta: 'View live 3D plan', action: () => navigate('masterplan') },
    { num: '03', Icon: Users, title: 'Host verified gate visits', body: 'Local, Bengaluru, Hyderabad, and NRI buyers book timestamped BDR-XXXX passes directly to your desk.', cta: 'List your layout', action: () => setBuilderModalOpen(true) },
  ];

  const buyerSteps = [
    { num: '01', Icon: FileCheck2, title: 'Compare verified builders', body: 'Filter approved layouts in Bidar by authority, budget, and builder ratings — zero random broker listings.', cta: 'Check 7-point papers', action: () => navigate('papers') },
    { num: '02', Icon: Box, title: 'Inspect every plot in 3D', body: 'Check road widths, Vastu sunlight, nearby landmarks, and transparent Karnataka stamp duty estimates.', cta: 'Open 3D Explorer', action: () => navigate('masterplan') },
    { num: '03', Icon: ShieldCheck, title: 'Book private Visit Pass', body: 'Get a timestamped BDR-XXXX pass for an in-person walkthrough or live NRI video tour without spam calls.', cta: 'Generate Visit Pass', action: () => openVisitPass(activeLayout) },
  ];

  const steps = track === 'builders' ? builderSteps : buyerSteps;

  return (
    <main className="mx-auto max-w-[1100px] px-4 pt-10 pb-12 sm:px-6 lg:px-10">
      <section className="text-center">
        <span className="text-xs font-bold uppercase tracking-wider text-[var(--brand)]">
          The Marketplace Model
        </span>
        <h1 className="mt-2 font-display text-3xl font-extrabold tracking-[-0.03em] text-[var(--ink)] sm:text-5xl">
          Built for builders & buyers alike.
        </h1>
        <p className="mx-auto mt-3 max-w-2xl text-[15.5px] leading-relaxed text-[var(--ink-secondary)]">
          Like Swiggy & Zomato connect restaurants with hungry diners, Terranox connects sanctioned layout developers directly with ready families — transparently and spam-free.
        </p>

        <div className="mt-7 inline-flex rounded-full border border-[var(--border-strong)] bg-[var(--bg-subtle)] p-1">
          <button
            type="button"
            onClick={() => setTrack('builders')}
            className={`rounded-full px-5 py-2 text-xs font-bold transition cursor-pointer ${track === 'builders' ? 'bg-[var(--bg)] text-[var(--ink)] shadow-xs' : 'text-[var(--ink-secondary)]'}`}
          >
            For Builders
          </button>
          <button
            type="button"
            onClick={() => setTrack('buyers')}
            className={`rounded-full px-5 py-2 text-xs font-bold transition cursor-pointer ${track === 'buyers' ? 'bg-[var(--bg)] text-[var(--ink)] shadow-xs' : 'text-[var(--ink-secondary)]'}`}
          >
            For Plot Buyers
          </button>
        </div>
      </section>

      <section className="mt-10 grid gap-5 md:grid-cols-3">
        {steps.map(({ num, Icon, title, body, cta, action }) => (
          <div key={`${track}-${num}`} className="flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-6 mp-shadow-card">
            <div>
              <div className="flex items-center justify-between">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--brand-soft)] text-[var(--brand)]">
                  <Icon className="h-5 w-5" />
                </span>
                <span className="font-mono-tech text-2xl font-bold text-[var(--border-strong)]">{num}</span>
              </div>
              <h2 className="mt-5 font-display text-lg font-bold text-[var(--ink)]">{title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">{body}</p>
            </div>
            <button type="button" onClick={action} className="mt-6 inline-flex items-center gap-1.5 text-sm font-bold text-[var(--brand)] hover:opacity-80 cursor-pointer">
              {cta}
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        ))}
      </section>

      <section className="mt-14">
        <h2 className="font-display text-2xl font-bold text-[var(--ink)]">Frequently asked questions</h2>
        <div className="mt-5 divide-y divide-[var(--border)] border-y border-[var(--border)]">
          {FAQS.map((item, i) => {
            const open = openIdx === i;
            return (
              <div key={item.q}>
                <button
                  type="button"
                  onClick={() => setOpenIdx(open ? -1 : i)}
                  aria-expanded={open}
                  className="flex w-full items-center justify-between gap-4 py-4 text-left cursor-pointer"
                >
                  <span className="font-display text-[15.5px] font-bold text-[var(--ink)]">{item.q}</span>
                  <ChevronDown className={`h-4.5 w-4.5 shrink-0 text-[var(--ink-secondary)] transition ${open ? 'rotate-180' : ''}`} />
                </button>
                {open && <p className="pb-4 pr-8 text-sm leading-relaxed text-[var(--ink-secondary)]">{item.a}</p>}
              </div>
            );
          })}
        </div>
      </section>
    </main>
  );
};
