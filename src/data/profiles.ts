export interface LayoutExtendedDetails {
  about: string;
  possessionStatus: string;
  waterSupply: string;
  electricity: string;
  drainage: string;
  fencing: string;
  bankLoanNote: string;
  idealFor: string[];
  amenities: Array<{ name: string; detail: string }>;
  registrationSteps: Array<{ step: string; title: string; note: string }>;
}

export interface DeveloperExtendedProfile {
  about: string;
  foundedYear: number;
  headquarters: string;
  entityType: string;
  totalAcresDeveloped: string;
  familiesServed: string;
  deskHours: string;
  languages: string[];
  strengths: string[];
  milestones: Array<{ year: string; event: string }>;
  supportPromise: string;
}

export const LAYOUT_EXTENDED_DETAILS: Record<string, LayoutExtendedDetails> = {
  'surya-green-enclave': {
    about:
      'Surya Green Enclave is a planned twin-avenue residential community situated just off Mailoor Ring Road in Bidar. Engineered directly from its BUDA-sanctioned layout sketch, every plot has clear road frontage, demarcated corner stones, underground storm-water channels, and direct access to a central landscaped park, pavilion, and multi-sport court.',
    possessionStatus: 'Ready for Registration',
    waterSupply: 'Overhead tank + individual plot tap line',
    electricity: 'UG cabling ready with solar LED streetlamps',
    drainage: 'Covered RCC storm-water & sanitary drains',
    fencing: '6 ft compound wall with manned gatehouse',
    bankLoanNote: 'Up to 75% LTV indicative loan eligibility with SBI, HDFC Bank, Canara Bank & ICICI Bank.',
    idealFor: ['End-use family homes', 'Outstation / NRI buyers', 'Medium-term land appreciation'],
    amenities: [
      { name: 'Central Landscaped Park', detail: 'Lush mowed lawn with gazebo pavilion & benches' },
      { name: 'Multi-Sport Court', detail: 'Marked community court for badminton & fitness' },
      { name: 'Clubhouse Lounge', detail: 'Compact residents meeting room & water deck' },
      { name: 'Wide Asphalt Roads', detail: '40 ft main spine & 30 ft internal avenues' },
      { name: 'Underground Drainage', detail: 'Covered box drains & rainwater recharge pits' },
      { name: '24/7 Gate Security', detail: 'Compound wall, entry arch & CCTV readiness' },
    ],
    registrationSteps: [
      { step: '01', title: 'Book direct site visit', note: 'Verify plot pegs & road alignment with a BDR-XXXX pass.' },
      { step: '02', title: 'Independent legal check', note: 'Share the 7-point document folder with your own advocate.' },
      { step: '03', title: 'Bank sanction or payment', note: 'Finalise loan eligibility (up to 75% LTV) before agreement.' },
      { step: '04', title: 'Sub-Registrar registration', note: 'Approx. 6.6% Karnataka Stamp Duty, Reg & Cess on agreement value.' },
    ],
  },
  'basava-heritage-meadows': {
    about:
      'Basava Heritage Meadows brings a calm, U-shaped courtyard masterplan to Bidar’s Naubad–Gumpa corridor. Instead of long repetitive rows, all 18 plots wrap around a generous sandstone chhatri courtyard park with bougainvillea beds, offering low-traffic privacy, wide 40 ft Heritage Avenue access, and rapid connectivity to GNDEC Engineering College and the Naubad bypass.',
    possessionStatus: 'Ready for Registration',
    waterSupply: 'Dual borewell + overhead storage network',
    electricity: 'Dedicated transformer & avenue LED poles',
    drainage: 'Graded roadside storm drains & soak pits',
    fencing: 'Full perimeter wall with sandstone entry arch',
    bankLoanNote: 'Up to 75% LTV indicative loan eligibility across partner public & private banks.',
    idealFor: ['Quiet family villas', 'Academic & hospital corridor buyers', 'Retirement residences'],
    amenities: [
      { name: 'Chhatri Courtyard Garden', detail: 'Domed heritage pavilion & shaded walking loop' },
      { name: 'Low-Density Planning', detail: 'Only 18 spacious plots arranged around open green' },
      { name: '40 ft Heritage Avenue', detail: 'Interlocking paver footpaths & tree-lined curbs' },
      { name: 'Flowering Plantation', detail: 'Native Deccan canopy trees & bougainvillea beds' },
      { name: 'Overhead Water Tank', detail: 'Pressurised distribution line to every plot boundary' },
      { name: 'CCTV Entry Gate', detail: 'Sandstone arch with security cabin & visitor log' },
    ],
    registrationSteps: [
      { step: '01', title: 'Walk the courtyard', note: 'Schedule an in-person or live video walkthrough directly.' },
      { step: '02', title: 'Advocate title review', note: 'Verify RTC, E-Khata (Form 9/11B), DC conversion & EC.' },
      { step: '03', title: 'Plot reservation & loan', note: 'Lock preferred courtyard plot with clear bank terms.' },
      { step: '04', title: 'Sale deed execution', note: 'Register directly at the Sub-Registrar office in Bidar.' },
    ],
  },
  'karanja-lakefront-greens': {
    about:
      'Karanja Lakefront Greens is a low-density DTCP-approved waterfront layout positioned beside the scenic Karanja Reservoir belt near NH-65. Featuring only 14 oversized estate plots (2,000–2,400 sq.ft), a dedicated east-facing lake promenade, and a timber boardwalk pier, it is tailored for weekend homes, nature retreats, and spacious custom bungalows.',
    possessionStatus: 'Ready for Registration',
    waterSupply: 'Community storage tank + rainwater percolation',
    electricity: 'Pole-mounted feeder & dusk-to-dawn LED lighting',
    drainage: 'Contour-aligned ecological storm-water channels',
    fencing: 'Gated stone-pillar perimeter & avenue fencing',
    bankLoanNote: 'Up to 70% LTV indicative financing on DTCP-approved plots subject to bank norms.',
    idealFor: ['Weekend villa retreats', 'Large 2,000+ sf bungalows', 'Hyderabad NH-65 investors'],
    amenities: [
      { name: 'Lake Promenade Strip', detail: 'Green waterfront buffer running along the east edge' },
      { name: 'Boardwalk Viewing Pier', detail: 'Timber deck & shaded gazebo facing the reservoir' },
      { name: 'Oversized Estate Plots', detail: '14 wide-frontage plots sized 2,000 to 2,400 sq.ft' },
      { name: 'NH-65 Access', detail: 'Quick 6-minute drive to the Hyderabad highway corridor' },
      { name: 'Natural Tree Buffer', detail: 'Retained Deccan greenery & native windbreak planting' },
      { name: 'Demarcated Corner Stones', detail: 'Survey-verified numbered pegs on all boundaries' },
    ],
    registrationSteps: [
      { step: '01', title: 'Inspect reservoir buffer', note: 'Confirm setback & physical boundary pegs on site.' },
      { step: '02', title: 'Verify DTCP & EC folder', note: 'Have an independent lawyer inspect original survey sketches.' },
      { step: '03', title: 'Finalise loan/payment plan', note: 'Confirm indicative bank LTV and stamp duty (~6.6%).' },
      { step: '04', title: 'Complete registration', note: 'Execute sale deed with E-Khata transfer support.' },
    ],
  },
  'bidar-fort-view-estates': {
    about:
      'Bidar Fort View Estates occupies a prime ridge position along the Udgir Highway Corridor with an unobstructed axial sightline toward historic Bidar Fort. Designed around a grand 60 ft landscaped boulevard, mirror reflection pool, and residents clubhouse, its 16 premium plots (1,750–2,700 sq.ft) combine heritage vistas with fast access to BRIMS Hospital and Bidar Civil Enclave.',
    possessionStatus: 'Ready for Registration',
    waterSupply: 'Automated pressure tank + plot-edge valve pits',
    electricity: 'Underground ducting & warm architectural lamps',
    drainage: 'Deep RCC storm drains & dual recharge wells',
    fencing: 'Designer perimeter wall with boom-barrier gate',
    bankLoanNote: 'Up to 75% LTV indicative loan eligibility with leading national & private banks.',
    idealFor: ['Flagship custom homes', 'Airport / highway corridor buyers', 'Legacy family investments'],
    amenities: [
      { name: 'Axial Fort-View Boulevard', detail: '60 ft central corridor framing Bidar Fort views' },
      { name: 'Mirror Reflection Pool', detail: 'Architectural water feature along the central spine' },
      { name: 'Clubhouse Pavilion', detail: 'Dedicated lounge, terrace & community event lawn' },
      { name: 'Premium Wide Plots', detail: '16 generous plots spanning 1,750 to 2,700 sq.ft' },
      { name: 'Airport Corridor Access', detail: '13-minute drive to Bidar Civil Enclave & Udgir Hwy' },
      { name: 'Underground Utilities', detail: 'Concealed conduit paths for clean skyline views' },
    ],
    registrationSteps: [
      { step: '01', title: 'Experience the view axis', note: 'Book a golden-hour walkthrough via direct Visit Pass.' },
      { step: '02', title: 'Complete 7-pt legal check', note: 'Review BUDA approval, K-RERA, RTC & EC with your lawyer.' },
      { step: '03', title: 'Pre-approve plot financing', note: 'Estimate EMIs with 75% LTV bank partner guidance.' },
      { step: '04', title: 'Register your deed', note: 'Transparent all-in estimate including ~6.6% govt charges.' },
    ],
  },
};

export const DEVELOPER_EXTENDED_PROFILES: Record<string, DeveloperExtendedProfile> = {
  'Deccan Horizon Spaces': {
    about:
      'Deccan Horizon Spaces develops BUDA-sanctioned residential plotted enclaves across Bidar’s ring-road growth corridors. Known for disciplined grid engineering, wide blacktop roads, and clear legal documentation folders, the team works directly with families and outstation NRI buyers without third-party broker networks.',
    foundedYear: 2016,
    headquarters: 'Mailoor Road, Bidar, Karnataka',
    entityType: 'Partnership Firm',
    totalAcresDeveloped: '38+ Acres',
    familiesServed: '240+ Families',
    deskHours: 'Mon – Sun · 9:30 AM – 6:30 PM',
    languages: ['Kannada', 'English', 'Hindi', 'Telugu'],
    strengths: [
      'BUDA-sanctioned layouts with zero unapproved extension strips',
      'Digital plot-by-plot document packs ready for advocate review',
      'Dedicated live video walkthroughs for Bengaluru, Hyderabad & NRI buyers',
      'Post-registration E-Khata mutation guidance through local desk',
    ],
    milestones: [
      { year: '2016', event: 'Delivered first sanctioned residential enclave near Mailoor.' },
      { year: '2020', event: 'Crossed 25 acres of completed plotted infrastructure in Bidar.' },
      { year: '2024', event: 'Launched Surya Green Enclave (24 plots) with BUDA & K-RERA approval.' },
    ],
    supportPromise: 'Direct developer sales desk responds in under 12 minutes during site hours with zero broker hand-offs.',
  },
  'Kalyana Landmarks Pvt Ltd': {
    about:
      'Kalyana Landmarks Pvt Ltd focuses on low-density, heritage-inspired plotted communities across northern Karnataka. With 9 completed developments spanning Naubad, Gumpa, and Bidar city edges, the company pairs generous open park percentages with sandstone architectural entrances and durable civic infrastructure.',
    foundedYear: 2014,
    headquarters: 'Naubad Main Road, Bidar, Karnataka',
    entityType: 'Private Limited Company',
    totalAcresDeveloped: '62+ Acres',
    familiesServed: '410+ Families',
    deskHours: 'Mon – Sun · 10:00 AM – 6:30 PM',
    languages: ['Kannada', 'English', 'Hindi', 'Marathi'],
    strengths: [
      '9 delivered layouts with strong resale track record in Bidar',
      'Signature courtyard planning with higher-than-mandated park area',
      'Pre-vetted document folders aligned with nationalised bank checklists',
      'Transparent base rate & Karnataka stamp-duty breakdowns upfront',
    ],
    milestones: [
      { year: '2014', event: 'Incorporated in Karnataka with focus on clear-title land development.' },
      { year: '2019', event: 'Completed 5th residential layout along the Naubad–Gumpa belt.' },
      { year: '2024', event: 'Opened Basava Heritage Meadows (18 courtyard plots) with chhatri garden.' },
    ],
    supportPromise: 'Transparent documentation previews and direct gate visits arranged with the site engineering team.',
  },
  'Greenbelt Estates Karnataka': {
    about:
      'Greenbelt Estates Karnataka specialises in eco-conscious, low-density plots and weekend villa communities around water corridors and highway belts. Emphasising larger plot footprints, tree retention, and rainwater percolation, every estate is designed for long-term serenity and natural ventilation.',
    foundedYear: 2018,
    headquarters: 'NH-65 Link Road, Bidar, Karnataka',
    entityType: 'LLP (Limited Liability Partnership)',
    totalAcresDeveloped: '29+ Acres',
    familiesServed: '145+ Families',
    deskHours: 'Tue – Sun · 9:30 AM – 6:00 PM',
    languages: ['Kannada', 'English', 'Hindi', 'Telugu'],
    strengths: [
      'Oversized 2,000+ sq.ft estate plots suited for custom villa retreats',
      'Native tree buffers & contour-aligned rainwater recharge planning',
      'DTCP-approved layouts with clear survey tippan & boundary stones',
      'Direct coordination with NH-65 outstation & Hyderabad buyers',
    ],
    milestones: [
      { year: '2018', event: 'Started ecological land development near Karanja belt.' },
      { year: '2022', event: 'Delivered 3 gated farmland & residential villa pockets.' },
      { year: '2025', event: 'Launched Karanja Lakefront Greens (14 waterfront plots).' },
    ],
    supportPromise: 'Every buyer receives a guided physical boundary walk or live video stream before reservation.',
  },
  'Plateau Reserve Developers': {
    about:
      'Plateau Reserve Developers crafts boutique, high-infrastructure plotted communities positioned along Bidar’s premier highway and airport corridors. Focused on wide boulevards, underground utility readiness, and architectural landscaping, the group serves senior professionals, doctors, and returning NRI families.',
    foundedYear: 2017,
    headquarters: 'Udgir Highway, Bidar, Karnataka',
    entityType: 'Private Limited Company',
    totalAcresDeveloped: '44+ Acres',
    familiesServed: '190+ Families',
    deskHours: 'Mon – Sun · 9:00 AM – 7:00 PM',
    languages: ['Kannada', 'English', 'Hindi', 'Marathi'],
    strengths: [
      '60 ft wide central boulevards & underground electrical ducting',
      'Fastest site-desk response SLA (< 10 min) with dedicated NRI tours',
      'BUDA & K-RERA documentation packaged for hassle-free bank loans',
      'High-appreciation corridor selection near airport & BRIMS Hospital',
    ],
    milestones: [
      { year: '2017', event: 'Established to bring modern urban-plotted standards to Bidar.' },
      { year: '2021', event: 'Completed flagship gated avenue project along Udgir Road.' },
      { year: '2025', event: 'Unveiled Bidar Fort View Estates (16 premium axial-view plots).' },
    ],
    supportPromise: 'Dedicated relationship coordinator handles site visits, lawyer document packs, and registration scheduling.',
  },
};
