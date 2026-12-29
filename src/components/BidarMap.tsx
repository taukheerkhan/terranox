import React from 'react';
import { BadgeCheck, Box, MapPin, Star, X } from 'lucide-react';
import type { LayoutData } from '../types';
import { formatINR } from '../utils/cost';

interface BidarMapProps {
  layouts: LayoutData[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onOpenDetails: (id: string) => void;
  onOpen2D: (id: string) => void;
  onOpen3D: (id: string) => void;
  onOpenVisit: (layout: LayoutData) => void;
  getAvailable: (id: string) => number;
}

/** Realistic stylized Bidar locality coordinates mapped cleanly to percentage positions */
const PIN_POSITIONS: Record<string, { x: string; y: string }> = {
  'surya-green-enclave': { x: '68%', y: '34%' },     // Mailoor Ring Road (NE)
  'basava-heritage-meadows': { x: '38%', y: '31%' }, // Naubad–Gumpa Rd (NW)
  'karanja-lakefront-greens': { x: '30%', y: '68%' },// Near Karanja Reservoir (SW)
  'bidar-fort-view-estates': { x: '63%', y: '58%' }, // Udgir Highway Corridor (E)
};

export const BidarMap: React.FC<BidarMapProps> = ({
  layouts,
  selectedId,
  onSelect,
  onOpenDetails,
  onOpen2D,
  onOpen3D,
  onOpenVisit,
  getAvailable,
}) => {
  const active = layouts.find((l) => l.id === selectedId) ?? null;

  return (
    <div className="relative h-full min-h-[440px] w-full overflow-hidden rounded-[20px] border border-[var(--border)] bg-[#ebeae2] dark:bg-[#191d24]">
      {/* Stylized architectural street map of Bidar, Karnataka (zero external API keys!) */}
      <svg
        viewBox="0 0 800 600"
        className="h-full w-full object-cover"
        preserveAspectRatio="xMidYMid slice"
        aria-label="Interactive Bidar locality map with plot rate pins"
      >
        {/* Subtle terrain blocks */}
        <rect width="800" height="600" fill="currentColor" className="text-[#ebeae2] dark:text-[#181c23]" />
        <ellipse cx="200" cy="468" rx="115" ry="70" fill="#bcdbf0" className="dark:fill-[#1d3549]" />
        <text x="192" y="476" textAnchor="middle" fontSize="12" fontWeight="600" fill="#2d668f" className="dark:fill-[#7dbbe6]">
          Karanja Reservoir
        </text>

        {/* Green parkland areas */}
        <rect x="490" y="130" width="95" height="62" rx="18" fill="#d3e3c9" className="dark:fill-[#1e3123]" />
        <rect x="260" y="210" width="76" height="50" rx="16" fill="#d3e3c9" className="dark:fill-[#1e3123]" />
        <rect x="520" y="340" width="82" height="58" rx="16" fill="#d3e3c9" className="dark:fill-[#1e3123]" />

        {/* Subtle grid neighborhood lines */}
        <g stroke="currentColor" strokeOpacity="0.35" strokeWidth="1" className="text-[#d2d0c5] dark:text-[#2a313d]">
          <line x1="0" y1="120" x2="800" y2="120" />
          <line x1="0" y1="240" x2="800" y2="240" />
          <line x1="0" y1="360" x2="800" y2="360" />
          <line x1="0" y1="480" x2="800" y2="480" />
          <line x1="160" y1="0" x2="160" y2="600" />
          <line x1="320" y1="0" x2="320" y2="600" />
          <line x1="480" y1="0" x2="480" y2="600" />
          <line x1="640" y1="0" x2="640" y2="600" />
        </g>

        {/* Major Highways & Ring Road */}
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M-20 310 Q 240 280 420 290 T 820 230" stroke="#f7cf7d" strokeWidth="9" className="dark:stroke-[#5c4a26]" />
          <path d="M-20 310 Q 240 280 420 290 T 820 230" stroke="#ffffff" strokeWidth="1.5" strokeDasharray="8 8" className="dark:stroke-[#8a7038]" />
          <path d="M220 -20 Q 340 160 440 290 T 590 620" stroke="#f7cf7d" strokeWidth="8" className="dark:stroke-[#5c4a26]" />
          <path d="M510 10 C 620 120, 680 280, 560 450 C 440 530, 290 480, 250 320 C 210 190, 330 70, 510 10" stroke="#ffffff" strokeWidth="6" className="dark:stroke-[#2f3644]" />
        </g>

        {/* Landmark Labels */}
        <g fontSize="11.5" fontWeight="600" className="fill-[#64625a] dark:fill-[#949ca8]">
          <circle cx="430" cy="295" r="5" fill="#767676" />
          <text x="440" y="299">Bidar Fort</text>

          <circle cx="395" cy="395" r="4.5" fill="#767676" />
          <text x="405" y="399">Bidar Rly Station</text>

          <circle cx="538" cy="242" r="4" fill="#767676" />
          <text x="548" y="246">Mailoor Ring Rd</text>

          <circle cx="242" cy="112" r="4" fill="#767676" />
          <text x="252" y="116">Naubad</text>

          <text x="690" y="246" fontSize="10.5" fill="#9a6b17" className="dark:fill-[#d6a951]">NH-65 → Hyd</text>
          <text x="520" y="45" fontSize="10.5" fill="#9a6b17" className="dark:fill-[#d6a951]">Udgir Hwy</text>
        </g>
      </svg>

      {/* Top-left subtle city label */}
      <div className="pointer-events-none absolute top-3.5 left-3.5 inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--bg)] px-3.5 py-1.5 text-xs font-bold text-[var(--ink)] shadow-sm">
        <MapPin className="h-3.5 w-3.5" style={{ color: 'var(--brand)' }} />
        Bidar, Karnataka · {layouts.length} verified layouts
      </div>

      {/* Interactive Price-Pill Pins (high-contrast active coral in both Day & Night modes) */}
      {layouts.map((layout) => {
        const pos = PIN_POSITIONS[layout.id] ?? { x: '50%', y: '50%' };
        const isSelected = layout.id === selectedId;
        return (
          <button
            key={layout.id}
            id={`map-pin-${layout.code.toLowerCase()}`}
            type="button"
            onClick={() => onSelect(layout.id)}
            style={{
              left: pos.x,
              top: pos.y,
              transform: isSelected ? 'translate(-50%, -50%) scale(1.12)' : 'translate(-50%, -50%)',
              zIndex: isSelected ? 20 : 10,
            }}
            className={`absolute inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-3 py-1.5 font-mono-tech text-[12.5px] font-bold transition hover:scale-110 cursor-pointer ${
              isSelected
                ? 'border-white/80 bg-[#d93829] text-white shadow-[0_6px_20px_rgba(217,56,41,0.48)] ring-2 ring-[#d93829]/30 dark:bg-[#f25f4c] dark:text-white'
                : 'border-black/10 bg-white text-neutral-900 shadow-[0_4px_14px_rgba(0,0,0,0.18)] dark:border-white/20 dark:bg-[#1f2633] dark:text-neutral-100'
            }`}
          >
            {formatINR(layout.ratePerSqFt)}
            <span className="font-sans text-[10px] font-medium opacity-75">/sf</span>
          </button>
        );
      })}

      {/* Floating Preview Mini-Card docked bottom-right so Karanja Reservoir label stays completely unobstructed */}
      {active && (
        <div className="animate-modal-rise absolute right-3.5 bottom-3.5 z-30 w-[356px] max-w-[calc(100%-28px)] overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] shadow-2xl">
          <button
            type="button"
            onClick={() => onSelect('')}
            className="absolute top-2 right-2 z-10 inline-flex h-6 w-6 items-center justify-center rounded-full bg-[var(--bg-muted)] text-[var(--ink)] hover:opacity-80 cursor-pointer"
            aria-label="Close map preview card"
          >
            <X className="h-3.5 w-3.5" />
          </button>
          <div className="grid grid-cols-12">
            <div className="col-span-4 h-28">
              <img
                src={active.heroImage}
                alt={active.name}
                className="h-full w-full object-cover"
              />
            </div>
            <div className="col-span-8 flex flex-col justify-between p-2.5 pr-8">
              <div>
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[var(--status-available)]">
                    <BadgeCheck className="h-3 w-3" />
                    {active.approvalType}
                  </span>
                  <span className="inline-flex items-center gap-0.5 text-[10.5px] font-bold text-[var(--ink)]">
                    <Star className="h-3 w-3 fill-current" />
                    {active.rating.toFixed(1)}
                  </span>
                </div>
                <h4 className="mt-0.5 truncate font-display text-[13.5px] font-bold text-[var(--ink)]">
                  {active.name}
                </h4>
                <p className="truncate text-[10.5px] text-[var(--ink-secondary)]">
                  {getAvailable(active.id)} plots left · {active.area}
                </p>
              </div>
              <div className="mt-2 flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onOpenDetails(active.id)}
                  className="inline-flex flex-1 items-center justify-center rounded-lg px-2 py-1.5 text-[10.5px] font-bold text-white cursor-pointer"
                  style={{ backgroundColor: 'var(--brand)' }}
                >
                  Details
                </button>
                <button
                  type="button"
                  onClick={() => onOpen2D(active.id)}
                  className="shrink-0 rounded-lg border border-[var(--border-strong)] px-2 py-1.5 text-[10.5px] font-bold text-[var(--ink)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                  aria-label="Open 2D Map"
                >
                  2D
                </button>
                <button
                  type="button"
                  onClick={() => onOpen3D(active.id)}
                  className="inline-flex shrink-0 items-center gap-0.5 rounded-lg border border-[var(--border-strong)] px-2 py-1.5 text-[10.5px] font-bold text-[var(--ink)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                  aria-label="Open 3D Map"
                >
                  <Box className="h-3 w-3" />
                  3D
                </button>
                <button
                  type="button"
                  onClick={() => onOpenVisit(active)}
                  className="shrink-0 rounded-lg border border-[var(--border-strong)] px-2 py-1.5 text-[10.5px] font-semibold text-[var(--ink)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                >
                  Visit
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
