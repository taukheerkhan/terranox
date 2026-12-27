# terranox

A verified, two-sided plotted-layout marketplace connecting buyers directly with sanctioned layout developers — starting with **Bidar, Karnataka, India**.

Built with **React 19**, **TypeScript**, **Tailwind CSS v4**, and **Three.js**.

## Key Features

- **Marketplace Discovery (`Layouts`)**: Full-bleed editorial hero, pill search bar (`Location or builder`, `Approval`, `Max budget`), category filter ribbon, borderless listing cards with bespoke aerial photography, and an interactive **Bidar Split Map** with clickable price-pill pins.
- **Architectural 3D Masterplan (`3D Map`)**: Real-time Three.js viewer built directly from sanctioned dimensions (no drone footage required) featuring:
  - Atmospheric GLSL gradient sky dome & seamless rolling Deccan hills
  - Warm-slate asphalt avenues, raised limestone sidewalks, cantilevered gatehouse, glass clubhouse with reflecting pool, sports court, multi-species foliage, and cruising cars
  - 4 layout-specific environments (`Surya Green Enclave`, `Basava Heritage Meadows`, `Karanja Lakefront Greens` with reservoir & boardwalk, `Bidar Fort View Estates` with fort wall & bastions)
  - Interactive **Villas** massing toggle, **Sunlight & Vastu** slider (`Morning` → `Evening` with glowing lamps/windows), live rotating **N Compass Rose HUD**, and **Quick Plot Jump Strip** (`01`–`20`)
  - Mobile-first scroll safety (`touch-action: pan-y`) with dedicated **Fullscreen 3D** orbit & pinch-zoom mode
  - Synced `3D Map ↔ List View` toggle, transparent Karnataka all-in cost calculator (`Base + PLC + ~6.6% Stamp Duty & Reg`), and collapsible demo status flip
- **Legal Check (`Legal Check`)**: 7-point document verification checklist per layout (`BUDA/DTCP Approval`, `K-RERA`, `DC Conversion`, `RTC/Pahani`, `E-Khata Form 9 & 11B`, `Encumbrance Certificate`, `Survey Sketch`) with sample previews and independent-lawyer disclaimer.
- **Loans & EMI (`Loans`)**: Partner cards (`SBI`, `HDFC Bank`, `Canara Bank`, `ICICI Bank` inline SVG logos) and interactive Plot Loan EMI Calculator.
- **Two-Sided Builder Hub (`For Builders`)**: Anti-spam timestamped **Site Visit Pass (`BDR-XXXX`)** with pre-filled WhatsApp handoff, **List Your Layout** builder onboarding modal (`TXB-XXXX`), side-by-side **Saved Plot Comparison** (up to 3 plots), and Light/Dark themes.

## Local Development

```bash
npm ci
npm run dev
```

## Production Build

```bash
npm run lint
npm run build
npm run preview
```

## Note on Demo Data

All plot prices, indicative bank rates, document previews, and inventory statuses in this repository are illustrative demonstration data for Bidar, Karnataka. Buyers should always engage an independent advocate to inspect original deeds before paying any token amount.
