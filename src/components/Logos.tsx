import React from 'react';
import type { BankPartner } from '../types';

export const TerranoxLogo: React.FC<{ inverted?: boolean }> = ({ inverted = false }) => (
  <span className="inline-flex items-center gap-2 select-none">
    <svg width="30" height="30" viewBox="0 0 36 36" fill="none" aria-hidden="true">
      <rect width="36" height="36" rx="10" fill={inverted ? '#F25F4C' : 'var(--brand)'} />
      <path
        d="M9.5 17.2L18 9.8L26.5 17.2V26H9.5V17.2Z"
        stroke="#FFFFFF"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <path
        d="M14.5 26V19.6H21.5V26"
        stroke="#FFFFFF"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
    <span
      className="font-display text-[1.28rem] font-extrabold tracking-[-0.04em]"
      style={{ color: inverted ? '#FFFFFF' : 'var(--ink)' }}
    >
      terranox
    </span>
  </span>
);

export const BankLogo: React.FC<{ id: BankPartner['id']; className?: string }> = ({
  id,
  className = 'h-9',
}) => {
  switch (id) {
    case 'sbi':
      return (
        <span className={`inline-flex items-center gap-2.5 ${className}`}>
          <svg width="30" height="30" viewBox="0 0 36 36" fill="none" aria-hidden="true">
            <circle cx="18" cy="18" r="16" fill="#1d4ed8" />
            <circle cx="18" cy="15.5" r="5" fill="#ffffff" />
            <rect x="15.6" y="18" width="4.8" height="16" fill="#ffffff" />
          </svg>
          <span className="font-display text-base font-bold tracking-tight text-[var(--ink)]">SBI</span>
        </span>
      );
    case 'hdfc':
      return (
        <span className={`inline-flex items-center gap-2.5 ${className}`}>
          <svg width="30" height="30" viewBox="0 0 36 36" fill="none" aria-hidden="true">
            <rect x="2" y="2" width="32" height="32" rx="6" fill="#dc2626" />
            <rect x="9" y="9" width="18" height="18" fill="#ffffff" />
            <rect x="13" y="13" width="10" height="10" fill="#1e3a8a" />
            <path d="M18 2V9M18 27V34M2 18H9M27 18H34" stroke="#ffffff" strokeWidth="2.6" />
          </svg>
          <span className="font-display text-base font-bold tracking-tight text-[var(--ink)]">HDFC Bank</span>
        </span>
      );
    case 'canara':
      return (
        <span className={`inline-flex items-center gap-2.5 ${className}`}>
          <svg width="30" height="30" viewBox="0 0 36 36" fill="none" aria-hidden="true">
            <rect x="2" y="2" width="32" height="32" rx="8" fill="#0284c7" />
            <path d="M10 26L18 9L26 26L18 21L10 26Z" fill="#facc15" />
            <path d="M18 9L26 26L18 21V9Z" fill="#fef08a" fillOpacity="0.85" />
          </svg>
          <span className="font-display text-base font-bold tracking-tight text-[var(--ink)]">Canara Bank</span>
        </span>
      );
    case 'icici':
      return (
        <span className={`inline-flex items-center gap-2.5 ${className}`}>
          <svg width="30" height="30" viewBox="0 0 36 36" fill="none" aria-hidden="true">
            <rect x="2" y="2" width="32" height="32" rx="8" fill="#ea580c" />
            <circle cx="22" cy="11.5" r="3" fill="#fef3c7" />
            <path d="M12 26C13.5 18 17.5 15 24 15.5C21.5 19 20 22 19 26H12Z" fill="#ffffff" />
            <path d="M11 26H25" stroke="#9a3412" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
          <span className="font-display text-base font-bold tracking-tight text-[var(--ink)]">ICICI Bank</span>
        </span>
      );
  }
};
