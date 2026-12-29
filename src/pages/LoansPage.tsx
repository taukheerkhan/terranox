import React, { useMemo, useState } from 'react';
import { CheckCircle2, Landmark, PhoneCall } from 'lucide-react';
import { BankLogo } from '../components/Logos';
import { useTerranox } from '../context/TerranoxContext';
import { BANK_PARTNERS } from '../data/layouts';
import { calculateEmi, formatINR, formatLakhs } from '../utils/cost';

export const LoansPage: React.FC = () => {
  const { setLoanCallbackBank, activeLayout } = useTerranox();
  const [loanAmount, setLoanAmount] = useState(1200000);
  const [interestRate, setInterestRate] = useState(9.0);
  const [tenureYears, setTenureYears] = useState(10);

  const emiData = useMemo(
    () => calculateEmi(loanAmount, interestRate, tenureYears),
    [loanAmount, interestRate, tenureYears]
  );

  const principalPct = Math.round((loanAmount / Math.max(1, emiData.totalPayable)) * 100);
  const interestPct = 100 - principalPct;

  return (
    <main className="mx-auto max-w-[1380px] px-4 pt-8 pb-12 sm:px-6 lg:px-10">
      <div className="max-w-2xl">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--brand)]">
          <Landmark className="h-4 w-4" />
          Plot Financing
        </span>
        <h1 className="mt-1.5 font-display text-3xl font-extrabold tracking-[-0.03em] text-[var(--ink)] sm:text-4xl">
          Loans & EMI calculator
        </h1>
        <p className="mt-2 text-[15px] text-[var(--ink-secondary)]">
          Compare indicative plot loan terms across partner banks financing BUDA and DTCP layouts in Bidar — up to 75% LTV.
        </p>
      </div>

      {/* Interactive Calculator */}
      <section className="mt-7 grid gap-8 rounded-[24px] border border-[var(--border)] bg-[var(--bg-elevated)] p-6 mp-shadow-card lg:grid-cols-12 lg:p-8">
        <div className="space-y-6 lg:col-span-7">
          <div>
            <div className="flex items-center justify-between text-sm">
              <label htmlFor="emi-loan" className="font-bold text-[var(--ink)]">Loan amount</label>
              <span className="font-mono-tech text-base font-extrabold text-[var(--ink)]">{formatINR(loanAmount)}</span>
            </div>
            <input id="emi-loan" type="range" min={300000} max={6000000} step={50000} value={loanAmount} onChange={(e) => setLoanAmount(Number(e.target.value))} className="mp-slider mt-3 w-full" />
            <div className="mt-1 flex justify-between text-[11px] text-[var(--ink-muted)]"><span>₹3L</span><span>₹30L</span><span>₹60L</span></div>
          </div>

          <div>
            <div className="flex items-center justify-between text-sm">
              <label htmlFor="emi-rate" className="font-bold text-[var(--ink)]">Interest rate (p.a.)</label>
              <span className="font-mono-tech text-base font-extrabold text-[var(--ink)]">{interestRate.toFixed(2)}%</span>
            </div>
            <input id="emi-rate" type="range" min={7.5} max={12.5} step={0.05} value={interestRate} onChange={(e) => setInterestRate(Number(e.target.value))} className="mp-slider mt-3 w-full" />
            <div className="mt-1 flex justify-between text-[11px] text-[var(--ink-muted)]"><span>7.5%</span><span>10.0%</span><span>12.5%</span></div>
          </div>

          <div>
            <div className="flex items-center justify-between text-sm">
              <label htmlFor="emi-tenure" className="font-bold text-[var(--ink)]">Tenure</label>
              <span className="font-mono-tech text-base font-extrabold text-[var(--ink)]">{tenureYears} years</span>
            </div>
            <input id="emi-tenure" type="range" min={3} max={20} step={1} value={tenureYears} onChange={(e) => setTenureYears(Number(e.target.value))} className="mp-slider mt-3 w-full" />
            <div className="mt-1 flex justify-between text-[11px] text-[var(--ink-muted)]"><span>3 yrs</span><span>10 yrs</span><span>20 yrs</span></div>
          </div>
          <div>
            <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">
              Quick plot presets (75% LTV · {activeLayout.name.split(' ')[0]})
            </div>
            <div className="flex flex-wrap gap-2">
              {[
                { label: '30×40 (1,200 sf)', area: 1200 },
                { label: '30×50 (1,500 sf)', area: 1500 },
                { label: '40×50 (2,000 sf)', area: 2000 },
              ].map((preset) => {
                const rawLoan = Math.round((preset.area * activeLayout.ratePerSqFt * 0.75) / 50000) * 50000;
                const clampedLoan = Math.min(6000000, Math.max(300000, rawLoan));
                const active = loanAmount === clampedLoan;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => setLoanAmount(clampedLoan)}
                    className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                      active
                        ? 'border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand)]'
                        : 'border-[var(--border-strong)] bg-[var(--bg)] text-[var(--ink-secondary)] hover:text-[var(--ink)]'
                    }`}
                  >
                    {preset.label} · {formatLakhs(clampedLoan)}
                  </button>
                );
              })}
            </div>
          </div>
          <p className="text-xs text-[var(--ink-muted)]">
            Reference: a 30×40 plot at {activeLayout.name} starts around {formatLakhs(1200 * activeLayout.ratePerSqFt)}.
          </p>
        </div>

        <div className="flex flex-col justify-between rounded-2xl bg-[var(--bg-subtle)] p-6 lg:col-span-5">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">Monthly EMI</span>
            <div id="emi-monthly-output" className="mt-1 font-mono-tech text-4xl font-extrabold text-[var(--ink)]">
              {formatINR(emiData.monthlyEmi)}
            </div>
            <div className="mt-5 flex h-3 overflow-hidden rounded-full bg-[var(--border-strong)]">
              <div className="h-full bg-[var(--brand)] transition-all duration-300" style={{ width: `${principalPct}%` }} />
              <div className="h-full bg-neutral-400/70 transition-all duration-300" style={{ width: `${interestPct}%` }} />
            </div>
            <div className="mt-2 flex justify-between text-xs font-medium text-[var(--ink-secondary)]">
              <span>Principal ({principalPct}%)</span>
              <span>Interest ({interestPct}%)</span>
            </div>
            <dl className="mt-5 space-y-2.5 border-t border-[var(--border)] pt-4 text-sm">
              <div className="flex justify-between"><dt className="text-[var(--ink-secondary)]">Principal</dt><dd className="font-mono-tech font-semibold text-[var(--ink)]">{formatLakhs(loanAmount)}</dd></div>
              <div className="flex justify-between"><dt className="text-[var(--ink-secondary)]">Total Interest</dt><dd className="font-mono-tech font-semibold text-[var(--ink)]">{formatLakhs(emiData.totalInterest)}</dd></div>
              <div className="flex justify-between border-t border-[var(--border)] pt-2.5"><dt className="font-bold text-[var(--ink)]">Total Payable</dt><dd className="font-mono-tech font-bold text-[var(--ink)]">{formatLakhs(emiData.totalPayable)}</dd></div>
            </dl>
          </div>
          <p className="mt-4 text-[11px] text-[var(--ink-muted)]">Indicative calculation only. Final terms set by lending bank.</p>
        </div>
      </section>

      {/* Bank Partners */}
      <h2 className="mt-12 font-display text-2xl font-bold text-[var(--ink)]">Banking partners</h2>
      <div className="mt-5 grid gap-5 md:grid-cols-2">
        {BANK_PARTNERS.map((bank) => (
          <article key={bank.id} className="flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] p-6 transition hover:border-[var(--border-strong)] hover:shadow-[var(--shadow-card)]">
            <div>
              <div className="flex items-center justify-between gap-2">
                <BankLogo id={bank.id} />
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--status-available-soft)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--status-available)]">
                  <CheckCircle2 className="h-3 w-3" /> {bank.approvedLayoutsCount}/4 layouts
                </span>
              </div>
              <div className="mt-5 grid grid-cols-3 gap-2 rounded-xl bg-[var(--bg-subtle)] p-3 text-center">
                <div><div className="text-[10.5px] text-[var(--ink-muted)]">Rate</div><div className="font-mono-tech text-xs font-bold text-[var(--ink)]">{bank.indicativeRate}</div></div>
                <div className="border-x border-[var(--border)]"><div className="text-[10.5px] text-[var(--ink-muted)]">Max LTV</div><div className="font-mono-tech text-xs font-bold text-[var(--ink)]">{bank.maxLtv}</div></div>
                <div><div className="text-[10.5px] text-[var(--ink-muted)]">Tenure</div><div className="font-mono-tech text-xs font-bold text-[var(--ink)]">{bank.maxTenureYears} Yrs</div></div>
              </div>
              <p className="mt-3 text-sm text-[var(--ink-secondary)]">{bank.processingNote}</p>
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setInterestRate(bank.rateNum);
                  setTenureYears(Math.min(tenureYears, bank.maxTenureYears));
                  if (window.scrollY > 240) window.scrollTo({ top: 100, behavior: 'instant' });
                }}
                className="rounded-full border border-[var(--border-strong)] px-4 py-2 text-xs font-bold text-[var(--ink)] hover:bg-[var(--bg-subtle)] cursor-pointer"
              >
                Use {bank.rateNum.toFixed(2)}%
              </button>
              <button type="button" onClick={() => setLoanCallbackBank(bank)} className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[var(--ink)] px-4 py-2 text-xs font-bold text-[var(--bg)] hover:opacity-90 cursor-pointer">
                <PhoneCall className="h-3.5 w-3.5" />
                Request callback
              </button>
            </div>
          </article>
        ))}
      </div>
    </main>
  );
};
