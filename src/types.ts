export type PageId = 'home' | 'layout' | 'developer' | 'masterplan' | 'papers' | 'loans' | 'how';

export type LayoutThemeKey = 'emerald' | 'royal' | 'forest' | 'amethyst';

export type PlotStatus = 'available' | 'hold' | 'booked' | 'sold';

export type Facing = 'East' | 'North' | 'West' | 'South';

export type ApprovalType = 'BUDA' | 'DTCP';

export interface PlotData {
  id: string; // e.g., 'sge-01'
  number: string; // '01'..'20'
  block: 'Block A' | 'Block B' | 'Block C' | 'Block D';
  quadrant: 0 | 1 | 2 | 3;
  slotIndex: number;
  widthFt: number;
  depthFt: number;
  areaSqFt: number;
  facing: Facing;
  roadWidthFt: number;
  isCorner: boolean;
  defaultStatus: PlotStatus;
  /** World-space placement in meters inside the 3D masterplan */
  x: number;
  z: number;
  wM: number;
  dM: number;
  highlightNote?: string;
}

export interface DocumentItem {
  id: string;
  order: number;
  title: string;
  shortLabel: string;
  authority: string;
  refNumber: string;
  verifiedDate: string;
  status: 'Verified' | 'Active' | 'Certified';
  summary: string;
  keyFields: Array<{ label: string; value: string }>;
  sampleNote: string;
}

export interface LandmarkItem {
  id: string;
  name: string;
  category: 'Transit' | 'Healthcare' | 'Education' | 'Highway' | 'Market' | 'Heritage';
  distanceKm: string;
  driveMin: number;
}

export interface LayoutData {
  id: string;
  code: string;
  name: string;
  tagline: string;
  area: string;
  city: string;
  state: string;
  approvalType: ApprovalType;
  approvalLabel: string;
  reraNumber: string;
  ratePerSqFt: number;
  totalAcres: string;
  parkPercent: string;
  themeKey: LayoutThemeKey;
  accentHex: string;
  accentDarkHex: string;
  accentSoftBg: string;
  envPreset: 'solar' | 'heritage' | 'lakefront' | 'plateau';
  planGeometry: 'grid' | 'courtyard' | 'lakefront' | 'boulevard';
  gpsCoords: { lat: number; lng: number };
  developerName: string;
  builderInitials: string;
  builderResponseTime: string;
  builderProjectsDelivered: number;
  rating: number;
  reviewCount: number;
  heroImage: string;
  distanceHighlight: string;
  sizeRangeLabel: string;
  categoryTags: Array<'highway' | 'lakefront' | 'heritage' | 'value' | 'luxury'>;
  sanctionDate: string;
  roadWidths: string;
  highlights: string[];
  landmarks: LandmarkItem[];
  documents: DocumentItem[];
  plots: PlotData[];
}

export interface BankPartner {
  id: 'sbi' | 'hdfc' | 'canara' | 'icici';
  name: string;
  shortName: string;
  indicativeRate: string;
  rateNum: number;
  maxLtv: string;
  maxTenureYears: number;
  processingNote: string;
  bestFor: string;
  approvedLayoutsCount: number;
}

export interface ShortlistEntry {
  layoutId: string;
  plotId: string;
}
