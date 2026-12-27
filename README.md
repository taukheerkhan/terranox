# terranox

A verified, two-sided plotted-layout marketplace connecting buyers directly with sanctioned layout developers — starting with **Bidar, Karnataka, India**.

Built with **React 19**, **TypeScript**, **Tailwind CSS v4**, and **Three.js**.

## Key Features

- **Marketplace Discovery (`Explore`)**: Full-bleed editorial hero, pill search bar (`Location or builder`, `Approval`, `Max budget`), category filter ribbon (including **Saved** favorites), **Sort** dropdown (`Featured`, `Rate: Low/High`, `Most Plots`, `Highest Rated`), borderless listing cards with bespoke aerial photography, and an interactive **Bidar Split Map** with clickable price-pill pins.
- **Unique 3D Masterplans (`3D Map`)**: Four distinct builders, four unique sanctioned geometries, and **72 total plots**:
  - **Surya Green Enclave** (*Deccan Horizon Spaces*) — **24 plots** · Twin-Avenue Classic Grid
  - **Basava Heritage Meadows** (*Kalyana Landmarks Pvt Ltd*) — **18 plots** · Heritage Courtyard Garden
  - **Karanja Lakefront Greens** (*Greenbelt Estates Karnataka*) — **14 plots** · Waterfront Terraced Estates with Reservoir & Pier
  - **Bidar Fort View Estates** (*Plateau Reserve Developers*) — **16 plots** · Grand Fort-View Axial Boulevard
- **Flicker-Free, Smooth 3D Controls**:
  - Tight camera frustum (`near: 2.0, far: 720`) & strict non-overlapping vertical layers
  - Single unified **Day / Night** button synced across the entire site and 3D scenes
  - Interactive **Villas** massing toggle, rotating **N** compass, and **Quick Plot Jump Strip**
  - Scroll-safe inline gestures (`touch-action: pan-y`) with dedicated **Fullscreen 3D** orbit & pinch-zoom mode
  - Deep-linkable **Share** URL (`#/masterplan?layout=<id>`), `3D Map ↔ List View` toggle, transparent Karnataka all-in cost calculator (`Base + PLC + ~6.6% Stamp Duty & Reg`), and collapsible demo status flip
- **Legal Check (`Legal Check`)**: 7-point document verification checklist per layout with sample previews and independent-lawyer disclaimer.
- **Loans & EMI (`Loans`)**: Partner cards (`SBI`, `HDFC Bank`, `Canara Bank`, `ICICI Bank` inline SVG logos) and interactive Plot Loan EMI Calculator.
- **Two-Sided Builder Hub (`For Builders`)**: Anti-spam timestamped **Site Visit Pass (`BDR-XXXX`)** with pre-filled WhatsApp handoff, **List Your Layout** builder onboarding modal (`TXB-XXXX`), and side-by-side **Saved Plot Comparison** (up to 3 plots).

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
