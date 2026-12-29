import React, { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import type { LayoutData, PlotData, PlotStatus } from '../types';

export interface Masterplan2DHandle {
  zoomIn: () => void;
  zoomOut: () => void;
  resetView: () => void;
  focusPlot: (plot: PlotData) => void;
}

interface Masterplan2DProps {
  layout: LayoutData;
  statusMap: Record<string, PlotStatus>;
  filteredPlotIds: Set<string>;
  selectedPlotId: string | null;
  onSelectPlot: (plotId: string) => void;
  isDark: boolean;
}

const PLOT_FILL: Record<PlotStatus, string> = {
  available: '#2ba876',
  hold: '#dca032',
  booked: '#3b78ce',
  sold: '#c9605d',
};

const FACING_ARROW: Record<string, string> = {
  North: '↑ N',
  South: '↓ S',
  East: '→ E',
  West: '← W',
};

/**
 * Razor-sharp architectural CAD-style Interactive 2D Masterplan.
 * Renders directly from the exact same layout coordinates as the 3D scene with:
 * - HUGE, ultra-legible vector plot numbers (no overlap, infinite retina crispness)
 * - Full single-touch tap, single-finger pan, 2-finger pinch-zoom, and desktop drag/wheel zoom
 * - Day / Night theme support matching the single global toggle
 */
export const Masterplan2D = forwardRef<Masterplan2DHandle, Masterplan2DProps>(
  ({ layout, statusMap, filteredPlotIds, selectedPlotId, onSelectPlot, isDark }, ref) => {
    const svgRef = useRef<SVGSVGElement | null>(null);
    const [zoom, setZoom] = useState(1);
    const [pan, setPan] = useState({ x: 0, y: 0 });
    const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
    const lastDistRef = useRef<number | null>(null);
    const movedRef = useRef(false);

    useImperativeHandle(ref, () => ({
      zoomIn: () => setZoom((z) => Math.min(3.2, Number((z * 1.25).toFixed(2)))),
      zoomOut: () => setZoom((z) => Math.max(0.85, Number((z / 1.25).toFixed(2)))),
      resetView: () => {
        setZoom(1);
        setPan({ x: 0, y: 0 });
      },
      focusPlot: (plot: PlotData) => {
        const s = layout.planGeometry === 'lakefront' ? 8.2 : 9.2;
        setZoom(1.65);
        setPan({ x: -plot.x * s * 0.6, y: -plot.z * s * 0.6 });
      },
    }));

    // Coordinate conversion: world meters -> SVG viewBox centered at (500, 360)
    const cx = 500;
    const cy = 360;
    const scale = layout.planGeometry === 'lakefront' ? 8.2 : 9.2;
    const sx = (wx: number) => cx + wx * scale;
    const sy = (wz: number) => cy + wz * scale;
    const sw = (wm: number) => wm * scale;

    const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
      pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointersRef.current.size === 1) movedRef.current = false;
      if (pointersRef.current.size === 2) {
        const pts = Array.from(pointersRef.current.values());
        lastDistRef.current = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      }
    };

    const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
      const prev = pointersRef.current.get(e.pointerId);
      if (!prev) return;
      const dx = e.clientX - prev.x;
      const dy = e.clientY - prev.y;
      pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (pointersRef.current.size === 1) {
        if (Math.hypot(dx, dy) > 3 && !movedRef.current) {
          movedRef.current = true;
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            // ignore if capture is unavailable
          }
        }
        if (movedRef.current) {
          setPan((p) => ({
            x: Math.max(-360, Math.min(360, p.x + dx * (1.2 / zoom))),
            y: Math.max(-280, Math.min(280, p.y + dy * (1.2 / zoom))),
          }));
        }
      } else if (pointersRef.current.size === 2) {
        movedRef.current = true;
        const pts = Array.from(pointersRef.current.values());
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        if (lastDistRef.current && lastDistRef.current > 0) {
          const factor = dist / lastDistRef.current;
          setZoom((z) => Math.max(0.85, Math.min(3.2, z * factor)));
        }
        lastDistRef.current = dist;
      }
    };

    const handlePointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
      pointersRef.current.delete(e.pointerId);
      if (pointersRef.current.size < 2) lastDistRef.current = null;
      if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
        try {
          e.currentTarget.releasePointerCapture(e.pointerId);
        } catch {
          // ignore
        }
      }
    };

    const handleWheel = (e: React.WheelEvent<SVGSVGElement>) => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.12 : 0.89;
      setZoom((z) => Math.max(0.85, Math.min(3.2, Number((z * factor).toFixed(2)))));
    };

    // Theme-matched architectural palette
    const bgCanvas = isDark ? '#141922' : '#eef1ea';
    const plinthFill = isDark ? '#1d2621' : '#dce6d5';
    const roadFill = isDark ? '#323945' : '#4a515b';
    const sidewalkFill = isDark ? '#28303b' : '#e7e1d6';
    const parkFill = isDark ? '#223828' : '#b7d7b2';
    const labelColor = isDark ? '#cbd5e1' : '#475569';
    const roadLabelColor = isDark ? '#e2e8f0' : '#f8fafc';

    return (
      <div
        className="relative h-full w-full overflow-hidden select-none"
        style={{ backgroundColor: bgCanvas, touchAction: 'none' }}
      >
        <svg
          ref={svgRef}
          viewBox="0 -60 1000 820"
          className="h-full w-full cursor-grab active:cursor-grabbing"
          preserveAspectRatio="xMidYMid meet"
          aria-label={`Interactive 2D masterplan for ${layout.name}`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onWheel={handleWheel}
        >
          <g transform={`translate(${cx + pan.x}, ${cy + pan.y}) scale(${zoom}) translate(${-cx}, ${-cy})`}>
            {/* Plinth background matching each builder's unique shape */}
            <rect
              x={sx(layout.planGeometry === 'lakefront' ? -38 : -42)}
              y={sy(-32)}
              width={sw(layout.planGeometry === 'lakefront' ? 72 : 84)}
              height={sw(64)}
              rx="18"
              fill={plinthFill}
              stroke={isDark ? '#3b4656' : '#b9c4b0'}
              strokeWidth="3"
            />

            {/* External approach road */}
            <rect x="0" y={sy(35.0)} width="1000" height={sw(8.2)} fill={roadFill} />
            <line
              x1="0"
              y1={sy(39.1)}
              x2="1000"
              y2={sy(39.1)}
              stroke="#ffffff"
              strokeOpacity="0.65"
              strokeWidth="2.5"
              strokeDasharray="18 14"
            />

            {/* Gate connector */}
            <rect x={sx(-3.8)} y={sy(26.5)} width={sw(7.6)} height={sw(9.2)} fill={roadFill} />

            {/* UNIQUE ROADS, PARK & LANDMARKS PER BUILDER */}
            {layout.planGeometry === 'grid' && (
              <g>
                {/* Ring & internal avenues */}
                <rect x={sx(-38)} y={sy(-29)} width={sw(76)} height={sw(5)} fill={roadFill} />
                <rect x={sx(-38)} y={sy(24)} width={sw(76)} height={sw(5)} fill={roadFill} />
                <rect x={sx(-38)} y={sy(-29)} width={sw(5)} height={sw(58)} fill={roadFill} />
                <rect x={sx(33)} y={sy(-29)} width={sw(5)} height={sw(58)} fill={roadFill} />
                <rect x={sx(-38)} y={sy(-11)} width={sw(76)} height={sw(4.5)} fill={roadFill} />
                <rect x={sx(-38)} y={sy(6.5)} width={sw(76)} height={sw(4.5)} fill={roadFill} />
                <rect x={sx(-2.7)} y={sy(-29)} width={sw(5.4)} height={sw(58)} fill={roadFill} />

                {/* Block sidewalk pads */}
                {[-17.8, 17.8].map((bx) =>
                  [-17.0, 17.0].map((bz) => (
                    <rect
                      key={`${bx}-${bz}`}
                      x={sx(bx - 14.3)}
                      y={sy(bz - 5.3)}
                      width={sw(28.6)}
                      height={sw(10.6)}
                      rx="6"
                      fill={sidewalkFill}
                    />
                  ))
                )}

                {/* Central Park + Clubhouse + Sports Court */}
                <rect x={sx(-13.8)} y={sy(-5.6)} width={sw(27.6)} height={sw(11.2)} rx="10" fill={parkFill} stroke={sidewalkFill} strokeWidth="6" />
                <circle cx={sx(0)} cy={sy(0)} r={sw(3.2)} fill={sidewalkFill} />
                <text x={sx(0)} y={sy(0.5)} textAnchor="middle" fontSize="13" fontWeight="800" fill={isDark ? '#f8fafc' : '#1e3a2f'}>PARK</text>

                <rect x={sx(-31.2)} y={sy(-5.6)} width={sw(15.6)} height={sw(11.2)} rx="8" fill={sidewalkFill} />
                <rect x={sx(-28.4)} y={sy(-3.2)} width={sw(10)} height={sw(6.4)} rx="4" fill="#35a2ca" fillOpacity="0.28" stroke="#35a2ca" strokeWidth="2" />
                <text x={sx(-23.4)} y={sy(0.4)} textAnchor="middle" fontSize="11.5" fontWeight="700" fill={labelColor}>CLUBHOUSE</text>

                <rect x={sx(15.6)} y={sy(-5.6)} width={sw(15.6)} height={sw(11.2)} rx="8" fill={sidewalkFill} />
                <rect x={sx(18.6)} y={sy(-3)} width={sw(9.6)} height={sw(6)} rx="3" fill="#3d736b" stroke="#ffffff" strokeWidth="2" />
                <text x={sx(23.4)} y={sy(0.4)} textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#ffffff">COURT</text>

                <text x={sx(0)} y={sy(-26.0)} textAnchor="middle" fontSize="11" fontWeight="700" fill={roadLabelColor}>40 FT RING AVENUE</text>
                <text x={sx(0)} y={sy(27.0)} textAnchor="middle" fontSize="11" fontWeight="700" fill={roadLabelColor}>60 FT MAIN ENTRANCE ROAD</text>
              </g>
            )}

            {layout.planGeometry === 'courtyard' && (
              <g>
                <rect x={sx(-35)} y={sy(-28)} width={sw(70)} height={sw(4.8)} fill={roadFill} />
                <rect x={sx(-35)} y={sy(23)} width={sw(70)} height={sw(4.8)} fill={roadFill} />
                <rect x={sx(-35)} y={sy(-28)} width={sw(4.8)} height={sw(55.8)} fill={roadFill} />
                <rect x={sx(30.2)} y={sy(-28)} width={sw(4.8)} height={sw(55.8)} fill={roadFill} />
                <rect x={sx(-35)} y={sy(-10.2)} width={sw(70)} height={sw(4.8)} fill={roadFill} />
                <rect x={sx(-18.2)} y={sy(-5.4)} width={sw(4.4)} height={sw(28.4)} fill={roadFill} />
                <rect x={sx(13.8)} y={sy(-5.4)} width={sw(4.4)} height={sw(28.4)} fill={roadFill} />

                <rect x={sx(-29.5)} y={sy(-22.2)} width={sw(59)} height={sw(10.8)} rx="6" fill={sidewalkFill} />
                <rect x={sx(-29)} y={sy(-2.6)} width={sw(10.8)} height={sw(23.8)} rx="6" fill={sidewalkFill} />
                <rect x={sx(18.2)} y={sy(-2.6)} width={sw(10.8)} height={sw(23.8)} rx="6" fill={sidewalkFill} />

                {/* Domed Sandstone Chhatri Courtyard */}
                <rect x={sx(-13)} y={sy(-4)} width={sw(26)} height={sw(26)} rx="14" fill={parkFill} stroke={sidewalkFill} strokeWidth="7" />
                <circle cx={sx(0)} cy={sy(9)} r={sw(5.6)} fill="#c28a58" fillOpacity="0.28" stroke="#c28a58" strokeWidth="2.5" />
                <text x={sx(0)} y={sy(8.5)} textAnchor="middle" fontSize="13" fontWeight="800" fill={isDark ? '#f8fafc' : '#5c3c20'}>HERITAGE</text>
                <text x={sx(0)} y={sy(10.4)} textAnchor="middle" fontSize="11.5" fontWeight="700" fill={isDark ? '#e2e8f0' : '#734b28'}>COURTYARD PARK</text>
                <text x={sx(0)} y={sy(-7.2)} textAnchor="middle" fontSize="11" fontWeight="700" fill={roadLabelColor}>40 FT HERITAGE AVENUE</text>
              </g>
            )}

            {layout.planGeometry === 'lakefront' && (
              <g>
                {/* Karanja Reservoir on East */}
                <rect x={sx(34)} y={sy(-34)} width={sw(28)} height={sw(70)} rx="16" fill="#2692c2" fillOpacity="0.72" />
                <text x={sx(48.5)} y={sy(16.5)} textAnchor="middle" fontSize="13.5" fontWeight="800" fill="#ffffff" transform={`rotate(90 ${sx(48.5)} ${sy(16.5)})`}>
                  KARANJA RESERVOIR
                </text>
                {/* Wooden boardwalk pier */}
                <rect x={sx(31)} y={sy(-2.4)} width={sw(12)} height={sw(4.8)} rx="3" fill="#8d6342" />
                <rect x={sx(42)} y={sy(-2.8)} width={sw(4.8)} height={sw(5.6)} rx="3" fill="#6f4d32" />

                {/* Roads */}
                <rect x={sx(-32)} y={sy(-26.8)} width={sw(59)} height={sw(4.6)} fill={roadFill} />
                <rect x={sx(-32)} y={sy(22.2)} width={sw(59)} height={sw(4.6)} fill={roadFill} />
                <rect x={sx(-31.6)} y={sy(-26.8)} width={sw(4.6)} height={sw(53.6)} fill={roadFill} />
                <rect x={sx(-12.2)} y={sy(-26.8)} width={sw(4.4)} height={sw(53.6)} fill={roadFill} />
                <rect x={sx(7.5)} y={sy(-26.8)} width={sw(4.6)} height={sw(53.6)} fill={roadFill} />
                <rect x={sx(-27)} y={sy(-2.1)} width={sw(35)} height={sw(4.2)} fill={roadFill} />

                {/* Promenade strip */}
                <rect x={sx(25.8)} y={sy(-27)} width={sw(5.6)} height={sw(54)} rx="6" fill={parkFill} stroke={sidewalkFill} strokeWidth="4" />
                <text x={sx(28.6)} y={sy(-15)} textAnchor="middle" fontSize="9.5" fontWeight="800" fill={isDark ? '#e2e8f0' : '#1b4332'} transform={`rotate(90 ${sx(28.6)} ${sy(-15)})`}>
                  LAKE PROMENADE
                </text>

                {/* Column pads */}
                <rect x={sx(-26)} y={sy(-21.6)} width={sw(12.8)} height={sw(19.2)} rx="6" fill={sidewalkFill} />
                <rect x={sx(-26)} y={sy(2.4)} width={sw(12.8)} height={sw(19.2)} rx="6" fill={sidewalkFill} />
                <rect x={sx(-6.8)} y={sy(-21.6)} width={sw(12.8)} height={sw(19.2)} rx="6" fill={sidewalkFill} />
                <rect x={sx(-6.8)} y={sy(2.4)} width={sw(12.8)} height={sw(19.2)} rx="6" fill={sidewalkFill} />
                <rect x={sx(13)} y={sy(-21.4)} width={sw(11.6)} height={sw(42.8)} rx="6" fill={sidewalkFill} />
              </g>
            )}

            {layout.planGeometry === 'boulevard' && (
              <g>
                {/* Bidar Fort silhouette banner north — label pill cleanly ABOVE bastions */}
                <rect x={sx(-15)} y={sy(-42.2)} width={sw(30)} height={sw(3.6)} rx="10" fill={isDark ? '#1e293b' : '#1a1a1a'} />
                <text x={sx(0)} y={sy(-39.8)} textAnchor="middle" fontSize="11.5" fontWeight="800" fill="#ffffff">
                  BIDAR FORT VIEW CORRIDOR ↑
                </text>
                <rect x={sx(-24)} y={sy(-36.4)} width={sw(48)} height={sw(3.4)} rx="4" fill="#b17d60" />
                <circle cx={sx(-24)} cy={sy(-34.7)} r={sw(2.1)} fill="#9b6a4e" />
                <circle cx={sx(0)} cy={sy(-34.7)} r={sw(2.1)} fill="#9b6a4e" />
                <circle cx={sx(24)} cy={sy(-34.7)} r={sw(2.1)} fill="#9b6a4e" />

                {/* Roads */}
                <rect x={sx(-36.5)} y={sy(-27.8)} width={sw(73)} height={sw(4.8)} fill={roadFill} />
                <rect x={sx(-36.5)} y={sy(23)} width={sw(73)} height={sw(4.8)} fill={roadFill} />
                <rect x={sx(-36.4)} y={sy(-27.8)} width={sw(4.4)} height={sw(55.6)} fill={roadFill} />
                <rect x={sx(32)} y={sy(-27.8)} width={sw(4.4)} height={sw(55.6)} fill={roadFill} />
                <rect x={sx(-14.5)} y={sy(-27.8)} width={sw(4.6)} height={sw(55.6)} fill={roadFill} />
                <rect x={sx(9.9)} y={sy(-27.8)} width={sw(4.6)} height={sw(55.6)} fill={roadFill} />

                {/* Flanking block pads */}
                <rect x={sx(-32)} y={sy(-21.8)} width={sw(16.4)} height={sw(43.6)} rx="6" fill={sidewalkFill} />
                <rect x={sx(15.6)} y={sy(-21.8)} width={sw(16.4)} height={sw(43.6)} rx="6" fill={sidewalkFill} />

                {/* Grand Central Axial Vista Park */}
                <rect x={sx(-8.8)} y={sy(-22)} width={sw(17.6)} height={sw(44)} rx="10" fill={parkFill} stroke={sidewalkFill} strokeWidth="6" />
                <rect x={sx(-2.6)} y={sy(-15.8)} width={sw(5.2)} height={sw(16)} rx="4" fill="#38a3cc" fillOpacity="0.65" stroke="#ffffff" strokeWidth="2" />
                <text x={sx(0)} y={sy(-7.2)} textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#ffffff" transform={`rotate(-90 ${sx(0)} ${sy(-7.2)})`}>
                  VISTA POOL
                </text>
                <rect x={sx(-4.4)} y={sy(9)} width={sw(8.8)} height={sw(5.2)} rx="4" fill="#986d54" />
                <text x={sx(0)} y={sy(12)} textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#ffffff">CLUBHOUSE</text>
                <text x={sx(-12.2)} y={sy(0)} textAnchor="middle" fontSize="9.5" fontWeight="700" fill={roadLabelColor} transform={`rotate(-90 ${sx(-12.2)} ${sy(0)})`}>60 FT BOULEVARD</text>
                <text x={sx(12.2)} y={sy(0)} textAnchor="middle" fontSize="9.5" fontWeight="700" fill={roadLabelColor} transform={`rotate(-90 ${sx(12.2)} ${sy(0)})`}>60 FT BOULEVARD</text>
              </g>
            )}

            {/* Entrance gate label */}
            <rect x={sx(-6.5)} y={sy(30.4)} width={sw(13)} height={sw(2.5)} rx="5" fill="#1a1a1a" />
            <text x={sx(0)} y={sy(32.1)} textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#ffffff">
              MAIN GATE
            </text>

            {/* ALL SANCTIONED PLOTS WITH HUGE RAZOR-SHARP NUMBERS */}
            {layout.plots.map((plot) => {
              const st = statusMap[plot.id] ?? plot.defaultStatus;
              const match = filteredPlotIds.has(plot.id);
              const isSelected = plot.id === selectedPlotId;
              const x = sx(plot.x - plot.wM / 2);
              const y = sy(plot.z - plot.dM / 2);
              const w = sw(plot.wM);
              const h = sw(plot.dM);
              const px = sx(plot.x);
              const py = sy(plot.z);
              const badgeW = Math.min(w - 5, Math.max(36, Math.min(w * 0.86, 62)));
              const badgeH = Math.min(h - 4, Math.max(26, Math.min(h * 0.78, 50)));
              const numSize = badgeH < 30 ? 12.5 : badgeW < 42 ? 14.5 : 17.5;
              const showDims = badgeH >= 32 && badgeW >= 40;
              const showSideDims = !showDims && badgeW >= 54 && badgeH >= 24;

              return (
                <g
                  key={plot.id}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (!movedRef.current) onSelectPlot(plot.id);
                  }}
                  style={{ cursor: 'pointer', opacity: match ? 1 : 0.25 }}
                >
                  <rect
                    x={x}
                    y={y}
                    width={w}
                    height={h}
                    rx="5"
                    fill={PLOT_FILL[st]}
                    stroke={isSelected ? '#d93829' : '#ffffff'}
                    strokeWidth={isSelected ? 4.5 : 2}
                  />

                  {/* Crisp white high-contrast number badge */}
                  <rect
                    x={px - badgeW / 2}
                    y={py - badgeH / 2}
                    width={badgeW}
                    height={badgeH}
                    rx="6"
                    fill="#ffffff"
                    fillOpacity="0.97"
                  />
                  {showSideDims ? (
                    <text
                      x={px}
                      y={py + 0.5}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      style={{ fontFamily: '"DM Sans", Inter, sans-serif' }}
                    >
                      <tspan fontSize="13.5" fontWeight="900" fill="#0f172a">{plot.number}</tspan>
                      <tspan dx="3" fontSize="7.5" fontWeight="700" fill="#475569" style={{ fontFamily: '"JetBrains Mono", monospace' }}>{plot.widthFt}×{plot.depthFt}</tspan>
                    </text>
                  ) : (
                    <>
                      <text
                        x={px}
                        y={showDims ? py - 4 : py + 0.5}
                        textAnchor="middle"
                        dominantBaseline="middle"
                        fontSize={numSize}
                        fontWeight="900"
                        fill="#0f172a"
                        style={{ fontFamily: '"DM Sans", Inter, sans-serif' }}
                      >
                        {plot.number}
                      </text>
                      {showDims && (
                        <text
                          x={px}
                          y={py + 11.5}
                          textAnchor="middle"
                          dominantBaseline="middle"
                          fontSize="8"
                          fontWeight="700"
                          fill="#475569"
                          style={{ fontFamily: '"JetBrains Mono", monospace' }}
                        >
                          {plot.widthFt}×{plot.depthFt}
                        </text>
                      )}
                    </>
                  )}

                  {/* Facing micro-dot inside top of plot if tall enough */}
                  {h > 56 && (
                    <text
                      x={px}
                      y={y + 11}
                      textAnchor="middle"
                      fontSize="8.5"
                      fontWeight="800"
                      fill="#ffffff"
                    >
                      {FACING_ARROW[plot.facing]}{plot.isCorner ? ' · C' : ''}
                    </text>
                  )}
                </g>
              );
            })}
          </g>
        </svg>

        {/* Subtle zoom badge bottom-left on mobile/desktop */}
        <span className="pointer-events-none absolute bottom-3 left-3 rounded-full border border-[var(--border)] bg-[var(--bg)]/95 px-2.5 py-1 font-mono-tech text-[10.5px] font-bold text-[var(--ink)] shadow-xs">
          2D Plan · {Math.round(zoom * 100)}%
        </span>
      </div>
    );
  }
);

Masterplan2D.displayName = 'Masterplan2D';
