import suryaImg from '../assets/surya.jpg';
import basavaImg from '../assets/basava.jpg';
import karanjaImg from '../assets/karanja.jpg';
import fortImg from '../assets/fort.jpg';
import type { BankPartner, DocumentItem, Facing, LayoutData, PlotData, PlotStatus } from '../types';

/**
 * Generates 20 mathematically non-overlapping plots arranged across 4 blocks (A, B, C, D)
 * framing the Central Landscaped Park + CA site inside a 79.2m x 61.2m compound enclosure.
 * Every plot has >= 0.65m separation from neighbors and >= 0.85m setback from road asphalt.
 */
function buildLayoutPlots(
  prefix: string,
  widthPatternFt: number[],
  depthPatternFt: number[],
  statusList: PlotStatus[],
  facingOverrides?: Partial<Record<number, Facing>>
): PlotData[] {
  const plots: PlotData[] = [];
  const gap = 0.68;
  const blockSpecs: Array<{
    quadrant: 0 | 1 | 2 | 3;
    block: 'Block A' | 'Block B' | 'Block C' | 'Block D';
    startX: number; // left-most edge of block
    endX: number;   // right-most edge of block
    centerZ: number;
    defaultFacing: Facing;
    roadWidthFt: number;
  }> = [
    { quadrant: 0, block: 'Block A', startX: -31.1, endX: -3.9, centerZ: -16.8, defaultFacing: 'North', roadWidthFt: 40 },
    { quadrant: 1, block: 'Block B', startX: 3.9, endX: 31.1, centerZ: -16.8, defaultFacing: 'East', roadWidthFt: 40 },
    { quadrant: 2, block: 'Block C', startX: -31.1, endX: -3.9, centerZ: 16.8, defaultFacing: 'South', roadWidthFt: 40 },
    { quadrant: 3, block: 'Block D', startX: 3.9, endX: 31.1, centerZ: 16.8, defaultFacing: 'East', roadWidthFt: 60 },
  ];

  let idx = 0;
  for (const spec of blockSpecs) {
    const usableWidth = spec.endX - spec.startX - gap * 4;
    // Slight realistic emphasis on corner plots inside each row
    const weights = [1.14, 0.94, 0.94, 0.94, 1.04];
    const totalWeight = weights.reduce((a, b) => a + b, 0);
    let cursorX = spec.startX;

    for (let slot = 0; slot < 5; slot++) {
      const wM = Number(((usableWidth * weights[slot]) / totalWeight).toFixed(2));
      const dM = 9.7;
      const x = Number((cursorX + wM / 2).toFixed(2));
      cursorX += wM + gap;

      const isCorner = slot === 0 || slot === 4;
      const widthFt = widthPatternFt[idx % widthPatternFt.length];
      const depthFt = depthPatternFt[idx % depthPatternFt.length];
      const areaSqFt = widthFt * depthFt;

      // Vastu-friendly realistic facing assignment (corner plots get prime East/North labels)
      let facing: Facing = spec.defaultFacing;
      if (facingOverrides && facingOverrides[idx + 1]) {
        facing = facingOverrides[idx + 1]!;
      } else if (slot === 4 && (spec.quadrant === 0 || spec.quadrant === 2)) {
        facing = 'East';
      } else if (slot === 0 && (spec.quadrant === 1 || spec.quadrant === 3)) {
        facing = 'West';
      } else if (spec.quadrant === 2 && slot === 2) {
        facing = 'East';
      } else if (spec.quadrant === 0 && slot === 2) {
        facing = 'East';
      } else if (spec.quadrant === 1 && slot === 1) {
        facing = 'North';
      } else if (spec.quadrant === 3 && slot === 3) {
        facing = 'North';
      }

      const numStr = String(idx + 1).padStart(2, '0');
      const roadWidthFt =
        spec.quadrant >= 2 && isCorner ? 60 : spec.roadWidthFt;

      plots.push({
        id: `${prefix}-${numStr}`,
        number: numStr,
        block: spec.block,
        quadrant: spec.quadrant,
        slotIndex: slot,
        widthFt,
        depthFt,
        areaSqFt,
        facing,
        roadWidthFt,
        isCorner,
        defaultStatus: statusList[idx] ?? 'available',
        x,
        z: spec.centerZ,
        wM,
        dM,
        highlightNote:
          isCorner && facing === 'East'
            ? 'Prime East Corner facing double-wide road'
            : isCorner
              ? 'Corner plot with dual road frontage'
              : facing === 'East'
                ? 'Vastu-compliant East entry plot'
                : undefined,
      });

      idx++;
    }
  }

  return plots;
}

function buildDocs(
  code: string,
  approvalBody: string,
  sanctionRef: string,
  reraRef: string,
  surveyNo: string,
  village: string,
  sanctionDate: string
): DocumentItem[] {
  return [
    {
      id: `${code}-doc-1`,
      order: 1,
      title: 'BUDA / Town Plan Approval',
      shortLabel: 'Town Plan',
      authority: approvalBody,
      refNumber: sanctionRef,
      verifiedDate: sanctionDate,
      status: 'Verified',
      summary:
        'Final technical layout sanction confirming road widths, 10–15% dedicated park area, civic amenity plot, and numbered parcel dimensions.',
      keyFields: [
        { label: 'Sanction Authority', value: approvalBody },
        { label: 'Approval No.', value: sanctionRef },
        { label: 'Village / Hobli', value: village },
        { label: 'Survey Parcel', value: surveyNo },
      ],
      sampleNote: 'Illustrative summary preview — request certified physical copy during site visit.',
    },
    {
      id: `${code}-doc-2`,
      order: 2,
      title: 'K-RERA Registration',
      shortLabel: 'K-RERA',
      authority: 'Karnataka Real Estate Regulatory Authority',
      refNumber: reraRef,
      verifiedDate: sanctionDate,
      status: 'Active',
      summary:
        'Active project registration certificate ensuring promoter accountability, escrow disclosures, and approved development timeline.',
      keyFields: [
        { label: 'Registration ID', value: reraRef },
        { label: 'Project Category', value: 'Residential Plotted Layout' },
        { label: 'District', value: 'Bidar, Karnataka' },
        { label: 'Filing Status', value: 'Active & Compliant' },
      ],
      sampleNote: 'Always cross-verify registration numbers directly on the official rera.karnataka.gov.in portal.',
    },
    {
      id: `${code}-doc-3`,
      order: 3,
      title: 'DC Conversion Order (Agri → Residential)',
      shortLabel: 'DC Conversion',
      authority: 'Office of the Deputy Commissioner, Bidar',
      refNumber: `DC/BDR/ALN/${code.toUpperCase()}/2024`,
      verifiedDate: '14 Mar 2024',
      status: 'Certified',
      summary:
        'Non-agricultural land conversion order under Section 95 of the Karnataka Land Revenue Act permitting legal residential development.',
      keyFields: [
        { label: 'Order Reference', value: `DC/BDR/ALN/${code.toUpperCase()}/2024` },
        { label: 'Land Use Change', value: 'Agricultural → Residential' },
        { label: 'Conversion Fee', value: 'Challan Paid & Recorded' },
        { label: 'Survey No.', value: surveyNo },
      ],
      sampleNote: 'Verify conversion sketch boundaries match plot coordinates before signing sale agreement.',
    },
    {
      id: `${code}-doc-4`,
      order: 4,
      title: 'RTC / Pahani Extract',
      shortLabel: 'RTC / Pahani',
      authority: 'Bhoomi Online — Revenue Dept, Karnataka',
      refNumber: `BHM-${surveyNo.replace(/[^0-9]/g, '')}-2026`,
      verifiedDate: '02 Nov 2026',
      status: 'Verified',
      summary:
        'Up-to-date Record of Rights, Tenancy and Crops showing clear developer mutation, zero agricultural loan liens, and land classification.',
      keyFields: [
        { label: 'Survey & Hissa', value: surveyNo },
        { label: 'Owner Mutation', value: 'MR Updated — Clear Title' },
        { label: 'Loan / Liability', value: 'Nil Recorded' },
        { label: 'Source', value: 'Bhoomi Land Records Portal' },
      ],
      sampleNote: 'Recommend fetching the latest RTC extract on the morning of registration.',
    },
    {
      id: `${code}-doc-5`,
      order: 5,
      title: 'E-Khata (Form 9 & 11B)',
      shortLabel: 'E-Khata',
      authority: 'E-Swathu / Bidar Local Body',
      refNumber: `ESW/BDR/${code.toUpperCase()}/9-11B`,
      verifiedDate: '19 Aug 2026',
      status: 'Certified',
      summary:
        'Individual digital property tax and assessment extracts (Form 9 & 11B) mandatory for hassle-free Kaveri 2.0 sub-registrar registration.',
      keyFields: [
        { label: 'Form Type', value: 'Form 9 & Form 11B (Plot-wise)' },
        { label: 'Property Tax', value: 'FY 2026–27 Up to Date' },
        { label: 'PID Readiness', value: 'Enabled for Kaveri 2.0' },
        { label: 'Issued By', value: 'Bidar Urban / GP Authority' },
      ],
      sampleNote: 'Individual PID numbers are matched against each plot number prior to token payment.',
    },
    {
      id: `${code}-doc-6`,
      order: 6,
      title: 'Encumbrance Certificate (EC)',
      shortLabel: 'EC (30 Yrs)',
      authority: 'Sub-Registrar Office, Bidar (Kaveri)',
      refNumber: `SRO/BDR/EC/${code.toUpperCase()}-2026`,
      verifiedDate: '10 Dec 2026',
      status: 'Verified',
      summary:
        'Form 15 / 16 encumbrance history spanning past 30 years confirming uninterrupted title flow and zero registered mortgages or legal disputes.',
      keyFields: [
        { label: 'Search Period', value: '1996 – December 2026 (30 Yrs)' },
        { label: 'Form Type', value: 'Form 15 (Clear Chain)' },
        { label: 'Active Charges', value: 'None / Nil Encumbrance' },
        { label: 'SRO Jurisdiction', value: 'Bidar Sub-Registrar' },
      ],
      sampleNote: 'Independent lawyer title search across mother deeds is strongly advised before paying any token.',
    },
    {
      id: `${code}-doc-7`,
      order: 7,
      title: 'Survey & Boundary Sketch',
      shortLabel: 'Survey Sketch',
      authority: 'ADLR — Dept. of Survey Settlement, Bidar',
      refNumber: `ADLR/BDR/11E/${code.toUpperCase()}`,
      verifiedDate: '06 Oct 2026',
      status: 'Verified',
      summary:
        'Licensed surveyor tippan/hissa sketch cross-checked with physical boundary stones, north compass bearing, and approach road alignment.',
      keyFields: [
        { label: 'Sketch Reference', value: `ADLR/BDR/11E/${code.toUpperCase()}` },
        { label: 'Boundary Markers', value: 'RCC Peg Stones Installed' },
        { label: 'Approach Road', value: 'Asphalt Tar Road Connected' },
        { label: 'North Bearing', value: 'Verified True North' },
      ],
      sampleNote: 'Measurements on this 3D masterplan reflect sanctioned dimensions; confirm pegs physically on site.',
    },
  ];
}

export const LAYOUTS: LayoutData[] = [
  {
    id: 'surya-green-enclave',
    code: 'SGE',
    name: 'Surya Green Enclave',
    tagline: 'Sunlit wide-avenue plotted township with solar street lighting off Mailoor Ring Road.',
    area: 'Mailoor Ring Road',
    city: 'Bidar',
    state: 'Karnataka',
    approvalType: 'BUDA',
    approvalLabel: 'BUDA Approved',
    reraNumber: 'PRM/KA/RERA/1231/402/PR/240812/006912',
    ratePerSqFt: 1250,
    totalAcres: '6.4 Acres',
    parkPercent: '14%',
    themeKey: 'emerald',
    accentHex: '#059669',
    accentDarkHex: '#34d399',
    accentSoftBg: 'rgba(5, 150, 105, 0.12)',
    envPreset: 'solar',
    gpsCoords: { lat: 17.9182, lng: 77.5419 },
    developerName: 'Deccan Horizon Spaces',
    builderInitials: 'DH',
    builderResponseTime: '< 12 min',
    builderProjectsDelivered: 6,
    rating: 4.9,
    reviewCount: 42,
    heroImage: suryaImg,
    distanceHighlight: '0.4 km from Ring Road',
    sizeRangeLabel: '1,200 – 2,000 sq.ft',
    categoryTags: ['highway', 'luxury'],
    sanctionDate: '12 Aug 2024',
    roadWidths: '40 ft & 60 ft BT Roads',
    highlights: [
      'Direct 60 ft approach off Mailoor Ring Road',
      'Underground storm-water drains & solar LED poles',
      '14% landscaped central park with walking loop',
      'Ready individual E-Khata (Form 9 & 11B)',
    ],
    landmarks: [
      { id: 'sge-l1', name: 'Mailoor Ring Road', category: 'Highway', distanceKm: '0.4 km', driveMin: 2 },
      { id: 'sge-l2', name: 'Bidar Railway Station', category: 'Transit', distanceKm: '3.8 km', driveMin: 9 },
      { id: 'sge-l3', name: 'BRIMS Teaching Hospital', category: 'Healthcare', distanceKm: '4.2 km', driveMin: 11 },
      { id: 'sge-l4', name: 'Guru Nanak Public School', category: 'Education', distanceKm: '2.9 km', driveMin: 7 },
      { id: 'sge-l5', name: 'Ambedkar Circle Market', category: 'Market', distanceKm: '4.6 km', driveMin: 12 },
    ],
    documents: buildDocs(
      'sge',
      'Bidar Urban Development Authority (BUDA)',
      'BUDA/BDR/LP-114/2024-25',
      'PRM/KA/RERA/1231/402/PR/240812/006912',
      'Sy. No. 48/2 & 48/3',
      'Mailoor, Bidar North',
      '12 Aug 2024'
    ),
    plots: buildLayoutPlots(
      'sge',
      [40, 30, 30, 30, 40, 30, 30, 30, 30, 40, 40, 30, 30, 30, 40, 30, 30, 30, 30, 40],
      [40, 40, 40, 40, 40, 50, 40, 40, 40, 50, 40, 40, 40, 40, 50, 40, 40, 40, 40, 50],
      [
        'available', 'available', 'booked', 'available', 'hold',
        'sold', 'available', 'available', 'booked', 'available',
        'available', 'hold', 'sold', 'available', 'available',
        'booked', 'available', 'sold', 'available', 'available',
      ],
      { 5: 'East', 11: 'East', 15: 'East', 20: 'East' }
    ),
  },
  {
    id: 'basava-heritage-meadows',
    code: 'BHM',
    name: 'Basava Heritage Meadows',
    tagline: 'Calm residential enclave blending heritage sandstone architecture with modern family infrastructure.',
    area: 'Naubad–Gumpa Road',
    city: 'Bidar',
    state: 'Karnataka',
    approvalType: 'BUDA',
    approvalLabel: 'BUDA Approved',
    reraNumber: 'PRM/KA/RERA/1231/402/PR/241004/007188',
    ratePerSqFt: 1150,
    totalAcres: '5.8 Acres',
    parkPercent: '12%',
    themeKey: 'royal',
    accentHex: '#2563eb',
    accentDarkHex: '#60a5fa',
    accentSoftBg: 'rgba(37, 99, 235, 0.12)',
    envPreset: 'heritage',
    gpsCoords: { lat: 17.9344, lng: 77.5082 },
    developerName: 'Kalyana Landmarks Pvt Ltd',
    builderInitials: 'KL',
    builderResponseTime: '< 18 min',
    builderProjectsDelivered: 9,
    rating: 4.8,
    reviewCount: 31,
    heroImage: basavaImg,
    distanceHighlight: '1.1 km from Bypass',
    sizeRangeLabel: '1,200 – 1,800 sq.ft',
    categoryTags: ['heritage', 'value', 'highway'],
    sanctionDate: '04 Oct 2024',
    roadWidths: '30 ft & 40 ft CC/BT Roads',
    highlights: [
      '5 minutes from Naubad Industrial & Education belt',
      'Elevated water tank with individual line provision',
      'Sandstone heritage entrance arch & CCTV gatehouse',
      'Pre-vetted for SBI & Canara Bank plot loans',
    ],
    landmarks: [
      { id: 'bhm-l1', name: 'Naubad Outer Bypass', category: 'Highway', distanceKm: '1.1 km', driveMin: 3 },
      { id: 'bhm-l2', name: 'Bidar Railway Station', category: 'Transit', distanceKm: '5.2 km', driveMin: 12 },
      { id: 'bhm-l3', name: 'Bidar Multi-Specialty Hosp.', category: 'Healthcare', distanceKm: '3.6 km', driveMin: 9 },
      { id: 'bhm-l4', name: 'GNDEC Engineering College', category: 'Education', distanceKm: '2.4 km', driveMin: 6 },
      { id: 'bhm-l5', name: 'Gumpa Main Market', category: 'Market', distanceKm: '1.9 km', driveMin: 5 },
    ],
    documents: buildDocs(
      'bhm',
      'Bidar Urban Development Authority (BUDA)',
      'BUDA/BDR/LP-129/2024-25',
      'PRM/KA/RERA/1231/402/PR/241004/007188',
      'Sy. No. 112/1A',
      'Naubad, Bidar',
      '04 Oct 2024'
    ),
    plots: buildLayoutPlots(
      'bhm',
      [30, 30, 30, 30, 30, 40, 30, 30, 30, 40, 40, 30, 30, 30, 30, 30, 30, 30, 30, 40],
      [50, 40, 40, 40, 50, 40, 40, 40, 40, 40, 40, 40, 40, 40, 50, 40, 40, 40, 40, 45],
      [
        'sold', 'available', 'available', 'hold', 'available',
        'available', 'booked', 'available', 'sold', 'available',
        'hold', 'available', 'available', 'available', 'booked',
        'available', 'sold', 'available', 'hold', 'available',
      ],
      { 1: 'North', 6: 'East', 10: 'East', 14: 'East' }
    ),
  },
  {
    id: 'karanja-lakefront-greens',
    code: 'KLG',
    name: 'Karanja Lakefront Greens',
    tagline: 'Lush low-density retreat framed by serene water views near the Karanja Reservoir corridor.',
    area: 'Near Karanja Reservoir',
    city: 'Bidar',
    state: 'Karnataka',
    approvalType: 'DTCP',
    approvalLabel: 'DTCP Approved',
    reraNumber: 'PRM/KA/RERA/1231/402/PR/250119/007420',
    ratePerSqFt: 1050,
    totalAcres: '8.2 Acres',
    parkPercent: '16%',
    themeKey: 'forest',
    accentHex: '#15803d',
    accentDarkHex: '#4ade80',
    accentSoftBg: 'rgba(21, 128, 61, 0.12)',
    envPreset: 'lakefront',
    gpsCoords: { lat: 17.8796, lng: 77.4561 },
    developerName: 'Greenbelt Estates Karnataka',
    builderInitials: 'GE',
    builderResponseTime: '< 15 min',
    builderProjectsDelivered: 4,
    rating: 4.9,
    reviewCount: 28,
    heroImage: karanjaImg,
    distanceHighlight: '1.4 km to Reservoir',
    sizeRangeLabel: '1,200 – 2,400 sq.ft',
    categoryTags: ['lakefront', 'value'],
    sanctionDate: '19 Jan 2025',
    roadWidths: '30 ft & 40 ft Avenue Roads',
    highlights: [
      'Natural lakefront breeze & 16% tree-lined open park',
      'Lowest entry price per sq.ft in verified Bidar inventory',
      'Rainwater harvesting recharge pits on every corner',
      'Ideal for weekend homes & long-term land appreciation',
    ],
    landmarks: [
      { id: 'klg-l1', name: 'Karanja Reservoir Viewpoint', category: 'Heritage', distanceKm: '1.4 km', driveMin: 4 },
      { id: 'klg-l2', name: 'Hyderabad Highway (NH-65)', category: 'Highway', distanceKm: '3.2 km', driveMin: 6 },
      { id: 'klg-l3', name: 'Bidar Railway Station', category: 'Transit', distanceKm: '8.4 km', driveMin: 16 },
      { id: 'klg-l4', name: 'District Govt. Hospital', category: 'Healthcare', distanceKm: '7.9 km', driveMin: 15 },
      { id: 'klg-l5', name: 'Bhalki–Bidar Road Market', category: 'Market', distanceKm: '4.1 km', driveMin: 9 },
    ],
    documents: buildDocs(
      'klg',
      'Directorate of Town & Country Planning (DTCP)',
      'DTCP/BDR/2025/041-RES',
      'PRM/KA/RERA/1231/402/PR/250119/007420',
      'Sy. No. 76/4 & 77/1',
      'Halladkeri, Bidar',
      '19 Jan 2025'
    ),
    plots: buildLayoutPlots(
      'klg',
      [40, 30, 30, 30, 40, 40, 30, 30, 30, 40, 40, 30, 30, 30, 40, 40, 30, 30, 30, 40],
      [60, 40, 40, 40, 50, 50, 40, 40, 40, 50, 50, 40, 40, 40, 50, 50, 40, 40, 40, 60],
      [
        'available', 'available', 'available', 'booked', 'sold',
        'available', 'hold', 'available', 'available', 'available',
        'booked', 'available', 'available', 'hold', 'available',
        'available', 'available', 'booked', 'sold', 'available',
      ],
      { 2: 'East', 7: 'North', 12: 'East', 16: 'East' }
    ),
  },
  {
    id: 'bidar-fort-view-estates',
    code: 'BFE',
    name: 'Bidar Fort View Estates',
    tagline: 'Signature plateau-crest plotted address overlooking historic Bidar Fort on the Udgir Highway.',
    area: 'Udgir Highway Corridor',
    city: 'Bidar',
    state: 'Karnataka',
    approvalType: 'BUDA',
    approvalLabel: 'BUDA Approved',
    reraNumber: 'PRM/KA/RERA/1231/402/PR/250311/007894',
    ratePerSqFt: 1450,
    totalAcres: '5.1 Acres',
    parkPercent: '15%',
    themeKey: 'amethyst',
    accentHex: '#7c3aed',
    accentDarkHex: '#a78bfa',
    accentSoftBg: 'rgba(124, 58, 237, 0.12)',
    envPreset: 'plateau',
    gpsCoords: { lat: 17.9268, lng: 77.5295 },
    developerName: 'Plateau Reserve Developers',
    builderInitials: 'PR',
    builderResponseTime: '< 10 min',
    builderProjectsDelivered: 5,
    rating: 5.0,
    reviewCount: 19,
    heroImage: fortImg,
    distanceHighlight: '2.1 km to Bidar Fort',
    sizeRangeLabel: '1,200 – 2,400 sq.ft',
    categoryTags: ['heritage', 'luxury', 'highway'],
    sanctionDate: '11 Mar 2025',
    roadWidths: '40 ft & 60 ft Designer Boulevards',
    highlights: [
      'Elevated laterite plateau with panoramic Fort skyline view',
      'Direct frontage along the Udgir–Bidar Highway corridor',
      'Boutique gated community with underground cabling',
      'Preferred choice of Bengaluru, Hyderabad & NRI families',
    ],
    landmarks: [
      { id: 'bfe-l1', name: 'Bidar Fort Main Gate', category: 'Heritage', distanceKm: '2.1 km', driveMin: 6 },
      { id: 'bfe-l2', name: 'Udgir State Highway', category: 'Highway', distanceKm: '0.2 km', driveMin: 1 },
      { id: 'bfe-l3', name: 'Bidar Airport (Civil Enclave)', category: 'Transit', distanceKm: '6.5 km', driveMin: 13 },
      { id: 'bfe-l4', name: 'BRIMS Teaching Hospital', category: 'Healthcare', distanceKm: '2.8 km', driveMin: 7 },
      { id: 'bfe-l5', name: 'Central Bus Stand & Market', category: 'Market', distanceKm: '3.4 km', driveMin: 9 },
    ],
    documents: buildDocs(
      'bfe',
      'Bidar Urban Development Authority (BUDA)',
      'BUDA/BDR/LP-162/2025-26',
      'PRM/KA/RERA/1231/402/PR/250311/007894',
      'Sy. No. 23/1B',
      'Janwada Road, Bidar',
      '11 Mar 2025'
    ),
    plots: buildLayoutPlots(
      'bfe',
      [40, 30, 30, 40, 40, 40, 30, 30, 30, 40, 40, 30, 30, 30, 40, 40, 40, 30, 30, 40],
      [50, 50, 40, 40, 60, 45, 45, 40, 40, 50, 50, 40, 40, 40, 50, 60, 40, 40, 40, 50],
      [
        'booked', 'available', 'sold', 'available', 'available',
        'available', 'available', 'hold', 'booked', 'sold',
        'available', 'sold', 'available', 'available', 'hold',
        'available', 'booked', 'available', 'available', 'available',
      ],
      { 4: 'East', 5: 'East', 13: 'East', 19: 'North', 20: 'East' }
    ),
  },
];

export const BANK_PARTNERS: BankPartner[] = [
  {
    id: 'sbi',
    name: 'State Bank of India',
    shortName: 'SBI',
    indicativeRate: '8.75% – 9.25%',
    rateNum: 8.95,
    maxLtv: '75%',
    maxTenureYears: 10,
    processingNote: 'Zero prepayment penalty on floating plot loans.',
    bestFor: 'Salaried government, PSU & NRI applicants',
    approvedLayoutsCount: 4,
  },
  {
    id: 'hdfc',
    name: 'HDFC Bank',
    shortName: 'HDFC Bank',
    indicativeRate: '8.90% – 9.45%',
    rateNum: 9.1,
    maxLtv: '75%',
    maxTenureYears: 15,
    processingNote: 'Fast 5-day digital sanction for Bengaluru & Hyderabad buyers.',
    bestFor: 'Private sector & composite plot+home buyers',
    approvedLayoutsCount: 3,
  },
  {
    id: 'canara',
    name: 'Canara Bank',
    shortName: 'Canara Bank',
    indicativeRate: '8.80% – 9.30%',
    rateNum: 9.0,
    maxLtv: '70%',
    maxTenureYears: 15,
    processingNote: 'Strong local Bidar branch legal empanelment.',
    bestFor: 'Karnataka families & local business owners',
    approvedLayoutsCount: 4,
  },
  {
    id: 'icici',
    name: 'ICICI Bank',
    shortName: 'ICICI Bank',
    indicativeRate: '9.05% – 9.60%',
    rateNum: 9.25,
    maxLtv: '70%',
    maxTenureYears: 15,
    processingNote: 'Paperless video KYC & NRI power-of-attorney desk.',
    bestFor: 'Self-employed professionals & overseas NRIs',
    approvedLayoutsCount: 3,
  },
];

export const STATUS_META: Record<
  PlotStatus,
  { label: string; shortLabel: string; color: string; hex: string; softBg: string }
> = {
  available: {
    label: 'Available',
    shortLabel: 'Avail',
    color: 'var(--status-available)',
    hex: '#10b981',
    softBg: 'var(--status-available-soft)',
  },
  hold: {
    label: 'Hold',
    shortLabel: 'Hold',
    color: 'var(--status-hold)',
    hex: '#f59e0b',
    softBg: 'var(--status-hold-soft)',
  },
  booked: {
    label: 'Booked',
    shortLabel: 'Book',
    color: 'var(--status-booked)',
    hex: '#3b82f6',
    softBg: 'var(--status-booked-soft)',
  },
  sold: {
    label: 'Sold',
    shortLabel: 'Sold',
    color: 'var(--status-sold)',
    hex: '#ef4444',
    softBg: 'var(--status-sold-soft)',
  },
};

export const FAQS = [
  {
    q: 'How do mobile touch gestures work on the 3D Masterplan?',
    a: 'In normal page view, a single-finger vertical swipe always scrolls the website smoothly — the 3D map will never trap your thumb. Tap the "Fullscreen 3D" button anytime to unlock full 1-finger orbiting, 2-finger pinch-zoom, and precision plot tapping without page scroll interference.',
  },
  {
    q: 'What makes a Terranox listing "verified", and do I still need a lawyer?',
    a: 'Every layout completes our structured 7-point checklist covering BUDA/DTCP sanction, K-RERA registration, DC conversion order, RTC/Pahani, E-Khata (Form 9 & 11B), 30-year Encumbrance Certificate, and Survey Sketch. However, Terranox is a verification-transparency platform — we strongly recommend independent legal counsel review all original mother deeds before paying any booking token.',
  },
  {
    q: 'How does the anti-spam WhatsApp Site Visit Pass (BDR-XXXX) protect my phone number?',
    a: 'Instead of broadcasting your mobile number across dozens of broker WhatsApp groups, Terranox issues a single timestamped Site Visit Pass (for example, BDR-4821) tied directly to the layout desk and plot you selected. You present the pass when visiting or scheduling a video tour, keeping follow-ups strictly scoped and traceable.',
  },
  {
    q: 'Are bank loans available for these plotted layouts?',
    a: 'Yes. BUDA and DTCP approved residential plots with clear E-Khata are eligible for 70%–75% loan-to-value financing through partner banks including SBI, HDFC Bank, Canara Bank, and ICICI Bank, subject to individual income verification and the bank’s independent legal panel valuation.',
  },
  {
    q: 'Can NRI or outstation buyers in Bengaluru, Hyderabad, or Pune inspect plots remotely?',
    a: 'Yes. Open any layout’s interactive 3D masterplan, check plot dimensions, road widths, and Vastu sun-path angles from morning to evening, shortlist up to 3 plots to compare all-in costs, and book a live WhatsApp video walkthrough using the Site Visit Pass modal. The on-ground coordinator will walk the exact RCC boundary stones live.',
  },
  {
    q: 'How are the plots built into 3D without drone footage?',
    a: 'Every Terranox 3D masterplan is procedurally modeled directly from the sanctioned town-planning dimensions, road widths, park setbacks, and compass bearings — eliminating costly drone re-shoots while keeping plot availability, colors, and dimensions synchronized with live inventory.',
  },
];
