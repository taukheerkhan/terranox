import suryaImg from '../assets/surya.jpg';
import basavaImg from '../assets/basava.jpg';
import karanjaImg from '../assets/karanja.jpg';
import fortImg from '../assets/fort.jpg';
import type { BankPartner, DocumentItem, Facing, LayoutData, PlotData, PlotStatus } from '../types';

/**
 * 1) Surya Green Enclave — 24 Plots (Classic Twin-Avenue Grid: 4 blocks x 6 plots)
 */
function buildGrid24Plots(): PlotData[] {
  const plots: PlotData[] = [];
  const gap = 0.58;
  const blocks: Array<{
    quadrant: 0 | 1 | 2 | 3;
    block: PlotData['block'];
    startX: number;
    endX: number;
    centerZ: number;
    facing: Facing;
    roadWidthFt: number;
  }> = [
    { quadrant: 0, block: 'Block A', startX: -31.5, endX: -4.1, centerZ: -17.0, facing: 'North', roadWidthFt: 40 },
    { quadrant: 1, block: 'Block B', startX: 4.1, endX: 31.5, centerZ: -17.0, facing: 'East', roadWidthFt: 40 },
    { quadrant: 2, block: 'Block C', startX: -31.5, endX: -4.1, centerZ: 17.0, facing: 'South', roadWidthFt: 40 },
    { quadrant: 3, block: 'Block D', startX: 4.1, endX: 31.5, centerZ: 17.0, facing: 'East', roadWidthFt: 60 },
  ];
  const widths = [40, 30, 30, 30, 30, 40];
  const depths = [40, 40, 50, 40, 40, 45];
  const statuses: PlotStatus[] = [
    'available', 'available', 'booked', 'available', 'hold', 'sold',
    'available', 'booked', 'available', 'available', 'sold', 'available',
    'available', 'hold', 'available', 'sold', 'available', 'available',
    'booked', 'available', 'available', 'sold', 'hold', 'available',
  ];

  let idx = 0;
  for (const b of blocks) {
    const wM = Number(((b.endX - b.startX - gap * 5) / 6).toFixed(2));
    let cx = b.startX;
    for (let s = 0; s < 6; s++) {
      const isCorner = s === 0 || s === 5;
      const facing: Facing =
        s === 5 && (b.quadrant === 0 || b.quadrant === 2)
          ? 'East'
          : s === 2 && b.quadrant >= 2
            ? 'East'
            : b.facing;
      const wFt = widths[s];
      const dFt = depths[(s + b.quadrant) % depths.length];
      plots.push({
        id: `sge-${String(idx + 1).padStart(2, '0')}`,
        number: String(idx + 1).padStart(2, '0'),
        block: b.block,
        quadrant: b.quadrant,
        slotIndex: s,
        widthFt: wFt,
        depthFt: dFt,
        areaSqFt: wFt * dFt,
        facing,
        roadWidthFt: isCorner ? Math.max(40, b.roadWidthFt) : b.roadWidthFt,
        isCorner,
        defaultStatus: statuses[idx],
        x: Number((cx + wM / 2).toFixed(2)),
        z: b.centerZ,
        wM,
        dM: 9.2,
        highlightNote:
          isCorner && facing === 'East'
            ? 'Prime East Corner on 60 ft avenue'
            : isCorner
              ? 'Dual road frontage corner plot'
              : facing === 'East'
                ? 'Vastu-preferred East entry'
                : undefined,
      });
      cx += wM + gap;
      idx++;
    }
  }
  return plots;
}

/**
 * 2) Basava Heritage Meadows — 18 Plots (Heritage Courtyard Garden:
 *    8 North Crown plots + 5 West Wing plots + 5 East Wing plots framing a huge Domed Chhatri Garden)
 */
function buildCourtyard18Plots(): PlotData[] {
  const plots: PlotData[] = [];
  const statuses: PlotStatus[] = [
    'sold', 'available', 'available', 'hold', 'available', 'booked', 'available', 'sold',
    'available', 'booked', 'available', 'hold', 'available',
    'available', 'sold', 'available', 'available', 'booked',
  ];

  // Block A: North Crown Row (8 plots across X in [-28.8, +28.8], Z = -16.8)
  const northGap = 0.72;
  const northW = Number(((57.6 - northGap * 7) / 8).toFixed(2));
  let nx = -28.8;
  for (let s = 0; s < 8; s++) {
    const isCorner = s === 0 || s === 7;
    const wFt = isCorner ? 40 : 30;
    const dFt = s % 2 === 0 ? 45 : 40;
    plots.push({
      id: `bhm-${String(s + 1).padStart(2, '0')}`,
      number: String(s + 1).padStart(2, '0'),
      block: 'Block A',
      quadrant: 0,
      slotIndex: s,
      widthFt: wFt,
      depthFt: dFt,
      areaSqFt: wFt * dFt,
      facing: s === 7 ? 'East' : 'South',
      roadWidthFt: 40,
      isCorner,
      defaultStatus: statuses[s],
      x: Number((nx + northW / 2).toFixed(2)),
      z: -16.8,
      wM: northW,
      dM: 9.2,
      highlightNote: isCorner ? 'Crown corner overlooking heritage avenue' : 'Faces central chhatri garden',
    });
    nx += northW + northGap;
  }

  // Block B: West Courtyard Wing (5 plots stacked N->S at X = -23.6, facing East onto garden)
  const wingGap = 0.75;
  const wingD = Number(((22.0 - wingGap * 4) / 5).toFixed(2));
  let wz = -1.8;
  for (let s = 0; s < 5; s++) {
    const isCorner = s === 0 || s === 4;
    const wFt = 30;
    const dFt = isCorner ? 50 : 40;
    plots.push({
      id: `bhm-${String(9 + s).padStart(2, '0')}`,
      number: String(9 + s).padStart(2, '0'),
      block: 'Block B',
      quadrant: 1,
      slotIndex: s,
      widthFt: wFt,
      depthFt: dFt,
      areaSqFt: wFt * dFt,
      facing: 'East',
      roadWidthFt: 30,
      isCorner,
      defaultStatus: statuses[8 + s],
      x: -23.6,
      z: Number((wz + wingD / 2).toFixed(2)),
      wM: 9.2,
      dM: wingD,
      highlightNote: 'Direct East-facing view into bougainvillea garden',
    });
    wz += wingD + wingGap;
  }

  // Block C: East Courtyard Wing (5 plots stacked N->S at X = +23.6, facing West onto garden)
  let ez = -1.8;
  for (let s = 0; s < 5; s++) {
    const isCorner = s === 0 || s === 4;
    const wFt = 30;
    const dFt = isCorner ? 50 : 45;
    plots.push({
      id: `bhm-${String(14 + s).padStart(2, '0')}`,
      number: String(14 + s).padStart(2, '0'),
      block: 'Block C',
      quadrant: 2,
      slotIndex: s,
      widthFt: wFt,
      depthFt: dFt,
      areaSqFt: wFt * dFt,
      facing: s === 0 ? 'North' : 'West',
      roadWidthFt: 30,
      isCorner,
      defaultStatus: statuses[13 + s],
      x: 23.6,
      z: Number((ez + wingD / 2).toFixed(2)),
      wM: 9.2,
      dM: wingD,
      highlightNote: isCorner ? 'Peaceful corner garden plot' : 'Directly opposite central courtyard park',
    });
    ez += wingD + wingGap;
  }

  return plots;
}

/**
 * 3) Karanja Lakefront Greens — 14 Plots (Low-Density Waterfront Terraced Estates:
 *    4 West Estates + 4 Mid-West Estates + 6 Prime Direct Lake-View Estates facing East!)
 */
function buildLakefront14Plots(): PlotData[] {
  const plots: PlotData[] = [];
  const statuses: PlotStatus[] = [
    'available', 'available', 'booked', 'available',
    'available', 'hold', 'available', 'sold',
    'available', 'available', 'booked', 'available', 'hold', 'available',
  ];
  const z4 = [-16.6, -7.2, 7.2, 16.6];

  // Block A: West Estates (4 expansive plots)
  z4.forEach((z, s) => {
    const isCorner = s === 0 || s === 3;
    plots.push({
      id: `klg-${String(s + 1).padStart(2, '0')}`,
      number: String(s + 1).padStart(2, '0'),
      block: 'Block A',
      quadrant: 0,
      slotIndex: s,
      widthFt: 40,
      depthFt: isCorner ? 60 : 50,
      areaSqFt: 40 * (isCorner ? 60 : 50),
      facing: 'East',
      roadWidthFt: 40,
      isCorner,
      defaultStatus: statuses[s],
      x: -19.6,
      z,
      wM: 11.4,
      dM: 8.2,
      highlightNote: 'Generous low-density weekend villa plot',
    });
  });

  // Block B: Mid-Lake Estates (4 wide plots)
  z4.forEach((z, s) => {
    const isCorner = s === 0 || s === 3;
    plots.push({
      id: `klg-${String(5 + s).padStart(2, '0')}`,
      number: String(5 + s).padStart(2, '0'),
      block: 'Block B',
      quadrant: 1,
      slotIndex: s,
      widthFt: 40,
      depthFt: isCorner ? 55 : 50,
      areaSqFt: 40 * (isCorner ? 55 : 50),
      facing: s === 0 ? 'North' : 'East',
      roadWidthFt: 40,
      isCorner,
      defaultStatus: statuses[4 + s],
      x: -0.4,
      z,
      wM: 11.2,
      dM: 8.2,
      highlightNote: 'Elevated view line toward Karanja Reservoir',
    });
  });

  // Block C: Prime Waterfront Front-Row (6 direct lake-view plots along the East promenade)
  const z6 = [-17.6, -10.55, -3.5, 3.5, 10.55, 17.6];
  z6.forEach((z, s) => {
    const isCorner = s === 0 || s === 5;
    plots.push({
      id: `klg-${String(9 + s).padStart(2, '0')}`,
      number: String(9 + s).padStart(2, '0'),
      block: 'Block C',
      quadrant: 2,
      slotIndex: s,
      widthFt: 45,
      depthFt: 50,
      areaSqFt: 2250,
      facing: 'East',
      roadWidthFt: 40,
      isCorner,
      defaultStatus: statuses[8 + s],
      x: 18.8,
      z,
      wM: 10.2,
      dM: 5.9,
      highlightNote: 'Front-row unbroken view of Karanja Reservoir & pier',
    });
  });

  return plots;
}

/**
 * 4) Bidar Fort View Estates — 16 Plots (Boutique Grand Axial Boulevard:
 *    8 West Terraced Estates + 8 East Terraced Estates framing a wide central view corridor to Bidar Fort)
 */
function buildBoulevard16Plots(): PlotData[] {
  const plots: PlotData[] = [];
  const statuses: PlotStatus[] = [
    'booked', 'available', 'available', 'sold',
    'available', 'available', 'hold', 'available',
    'available', 'sold', 'available', 'booked',
    'available', 'available', 'hold', 'available',
  ];
  const zRows = [-16.6, -5.6, 5.6, 16.6];

  // Block A: West Side (4 rows x 2 cols = 8 luxury plots)
  let idx = 0;
  for (let r = 0; r < 4; r++) {
    for (const colX of [-27.8, -19.8]) {
      const isCorner = r === 0 || r === 3;
      const isInner = colX === -19.8;
      plots.push({
        id: `bfe-${String(idx + 1).padStart(2, '0')}`,
        number: String(idx + 1).padStart(2, '0'),
        block: 'Block A',
        quadrant: 0,
        slotIndex: idx,
        widthFt: isInner ? 40 : 35,
        depthFt: isCorner ? 55 : 50,
        areaSqFt: (isInner ? 40 : 35) * (isCorner ? 55 : 50),
        facing: isInner ? 'East' : 'North',
        roadWidthFt: 60,
        isCorner,
        defaultStatus: statuses[idx],
        x: colX,
        z: zRows[r],
        wM: 6.9,
        dM: 8.6,
        highlightNote: isInner
          ? 'Faces grand palm boulevard & infinity reflection pool'
          : 'Fort-axis plateau plot with wide 60 ft frontage',
      });
      idx++;
    }
  }

  // Block B: East Side (4 rows x 2 cols = 8 luxury plots)
  for (let r = 0; r < 4; r++) {
    for (const colX of [19.8, 27.8]) {
      const isCorner = r === 0 || r === 3;
      const isInner = colX === 19.8;
      plots.push({
        id: `bfe-${String(idx + 1).padStart(2, '0')}`,
        number: String(idx + 1).padStart(2, '0'),
        block: 'Block B',
        quadrant: 1,
        slotIndex: idx - 8,
        widthFt: isInner ? 45 : 40,
        depthFt: isCorner ? 60 : 50,
        areaSqFt: (isInner ? 45 : 40) * (isCorner ? 60 : 50),
        facing: isInner ? 'North' : 'East',
        roadWidthFt: 60,
        isCorner,
        defaultStatus: statuses[idx],
        x: colX,
        z: zRows[r],
        wM: 6.9,
        dM: 8.6,
        highlightNote: isCorner
          ? 'Signature corner estate overlooking historic Bidar Fort'
          : 'Boulevard-facing luxury villa parcel',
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
    tagline: 'Sunlit twin-avenue township with 24 grid plots, solar street lighting, and glass clubhouse off Mailoor Ring Road.',
    area: 'Mailoor Ring Road',
    city: 'Bidar',
    state: 'Karnataka',
    approvalType: 'BUDA',
    approvalLabel: 'BUDA Approved',
    reraNumber: 'PRM/KA/RERA/1231/402/PR/240812/006912',
    ratePerSqFt: 1250,
    totalAcres: '7.6 Acres',
    parkPercent: '14%',
    themeKey: 'emerald',
    accentHex: '#059669',
    accentDarkHex: '#34d399',
    accentSoftBg: 'rgba(5, 150, 105, 0.12)',
    envPreset: 'solar',
    planGeometry: 'grid',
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
      '24-plot twin-avenue grid directly off Mailoor Ring Road',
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
    plots: buildGrid24Plots(),
  },
  {
    id: 'basava-heritage-meadows',
    code: 'BHM',
    name: 'Basava Heritage Meadows',
    tagline: '18-plot heritage courtyard enclave wrapping around a domed sandstone chhatri & bougainvillea garden.',
    area: 'Naubad–Gumpa Road',
    city: 'Bidar',
    state: 'Karnataka',
    approvalType: 'BUDA',
    approvalLabel: 'BUDA Approved',
    reraNumber: 'PRM/KA/RERA/1231/402/PR/241004/007188',
    ratePerSqFt: 1150,
    totalAcres: '5.9 Acres',
    parkPercent: '18%',
    themeKey: 'royal',
    accentHex: '#2563eb',
    accentDarkHex: '#60a5fa',
    accentSoftBg: 'rgba(37, 99, 235, 0.12)',
    envPreset: 'heritage',
    planGeometry: 'courtyard',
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
      'Unique U-shaped courtyard design with 18 quiet plots',
      'Oversized central chhatri garden with bougainvillea beds',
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
    plots: buildCourtyard18Plots(),
  },
  {
    id: 'karanja-lakefront-greens',
    code: 'KLG',
    name: 'Karanja Lakefront Greens',
    tagline: 'Exclusive 14-estate waterfront community terraced eastward toward the calm Karanja Reservoir & boardwalk pier.',
    area: 'Near Karanja Reservoir',
    city: 'Bidar',
    state: 'Karnataka',
    approvalType: 'DTCP',
    approvalLabel: 'DTCP Approved',
    reraNumber: 'PRM/KA/RERA/1231/402/PR/250119/007420',
    ratePerSqFt: 1050,
    totalAcres: '8.8 Acres',
    parkPercent: '20%',
    themeKey: 'forest',
    accentHex: '#15803d',
    accentDarkHex: '#4ade80',
    accentSoftBg: 'rgba(21, 128, 61, 0.12)',
    envPreset: 'lakefront',
    planGeometry: 'lakefront',
    gpsCoords: { lat: 17.8796, lng: 77.4561 },
    developerName: 'Greenbelt Estates Karnataka',
    builderInitials: 'GE',
    builderResponseTime: '< 15 min',
    builderProjectsDelivered: 4,
    rating: 4.9,
    reviewCount: 28,
    heroImage: karanjaImg,
    distanceHighlight: '1.4 km to Reservoir',
    sizeRangeLabel: '2,000 – 2,400 sq.ft',
    categoryTags: ['lakefront', 'value'],
    sanctionDate: '19 Jan 2025',
    roadWidths: '40 ft Waterfront Avenues',
    highlights: [
      'Only 14 oversized low-density estate plots (2,000–2,400 sq.ft)',
      'Unbroken eastern waterfront promenade & wooden pier deck',
      'Lowest entry price per sq.ft in verified Bidar inventory',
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
    plots: buildLakefront14Plots(),
  },
  {
    id: 'bidar-fort-view-estates',
    code: 'BFE',
    name: 'Bidar Fort View Estates',
    tagline: 'Boutique 16-estate axial boulevard oriented straight toward the historic sandstone Bidar Fort bastions.',
    area: 'Udgir Highway Corridor',
    city: 'Bidar',
    state: 'Karnataka',
    approvalType: 'BUDA',
    approvalLabel: 'BUDA Approved',
    reraNumber: 'PRM/KA/RERA/1231/402/PR/250311/007894',
    ratePerSqFt: 1450,
    totalAcres: '6.2 Acres',
    parkPercent: '19%',
    themeKey: 'amethyst',
    accentHex: '#7c3aed',
    accentDarkHex: '#a78bfa',
    accentSoftBg: 'rgba(124, 58, 237, 0.12)',
    envPreset: 'plateau',
    planGeometry: 'boulevard',
    gpsCoords: { lat: 17.9268, lng: 77.5295 },
    developerName: 'Plateau Reserve Developers',
    builderInitials: 'PR',
    builderResponseTime: '< 10 min',
    builderProjectsDelivered: 5,
    rating: 5.0,
    reviewCount: 19,
    heroImage: fortImg,
    distanceHighlight: '2.1 km to Bidar Fort',
    sizeRangeLabel: '1,750 – 2,700 sq.ft',
    categoryTags: ['heritage', 'luxury', 'highway'],
    sanctionDate: '11 Mar 2025',
    roadWidths: '60 ft Grand Axial Boulevards',
    highlights: [
      'Grand palm-lined vista corridor framing historic Bidar Fort',
      'Limited 16 boutique estates on elevated laterite plateau',
      'Glass clubhouse, reflecting pool & underground cabling',
      'Preferred address for Bengaluru, Hyderabad & NRI buyers',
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
    plots: buildBoulevard16Plots(),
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
    hex: '#2ba876',
    softBg: 'var(--status-available-soft)',
  },
  hold: {
    label: 'Hold',
    shortLabel: 'Hold',
    color: 'var(--status-hold)',
    hex: '#dca032',
    softBg: 'var(--status-hold-soft)',
  },
  booked: {
    label: 'Booked',
    shortLabel: 'Book',
    color: 'var(--status-booked)',
    hex: '#3b78ce',
    softBg: 'var(--status-booked-soft)',
  },
  sold: {
    label: 'Sold',
    shortLabel: 'Sold',
    color: 'var(--status-sold)',
    hex: '#c9605d',
    softBg: 'var(--status-sold-soft)',
  },
};

export const FAQS = [
  {
    q: 'How do mobile touch gestures work on the 3D Masterplan?',
    a: 'In normal page view, a single-finger vertical swipe always scrolls the website smoothly — the 3D map will never trap your thumb. Tap the "Fullscreen" button anytime to unlock full 1-finger orbiting, 2-finger pinch-zoom, and precision plot tapping without page scroll interference.',
  },
  {
    q: 'Does every builder have a different layout and plot count?',
    a: 'Yes. Each layout is modeled directly from its unique sanctioned plan — Surya Green Enclave has a 24-plot twin-avenue grid, Basava Heritage Meadows is an 18-plot courtyard garden enclave, Karanja Lakefront Greens offers 14 oversized waterfront estates, and Bidar Fort View Estates features 16 boutique boulevard plots.',
  },
  {
    q: 'What makes a Terranox listing verified, and do I still need a lawyer?',
    a: 'Every layout completes our structured 7-point checklist covering BUDA/DTCP sanction, K-RERA registration, DC conversion order, RTC/Pahani, E-Khata (Form 9 & 11B), 30-year Encumbrance Certificate, and Survey Sketch. However, independent legal counsel should always review original mother deeds before paying any booking token.',
  },
  {
    q: 'How does the anti-spam Site Visit Pass (BDR-XXXX) protect my phone number?',
    a: 'Instead of broadcasting your mobile number across broker groups, Terranox issues a single timestamped Site Visit Pass (for example, BDR-4821) tied directly to the builder desk and plot you selected. You present the pass when visiting or scheduling a live video tour.',
  },
  {
    q: 'Are bank loans available for these plotted layouts?',
    a: 'Yes. BUDA and DTCP approved residential plots with clear E-Khata are eligible for 70%–75% loan-to-value financing through partner banks including SBI, HDFC Bank, Canara Bank, and ICICI Bank, subject to individual credit verification and the bank’s legal panel valuation.',
  },
  {
    q: 'Can NRI or outstation buyers inspect plots remotely?',
    a: 'Yes. Open any layout’s interactive 3D masterplan, switch between Day and Night lighting, shortlist up to 3 plots to compare all-in costs, and book a live WhatsApp video walkthrough using the Site Visit Pass modal.',
  },
];
