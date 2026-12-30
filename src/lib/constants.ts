import type {
  AcceptabilityStatus,
  ConditionLevel,
  ContaminationLevel,
  InherentStream,
  MultiLayerRisk,
  ReportCategory,
  SupportedLanguage,
  WasteCategory,
} from '../types';

export const BOOTSTRAP_ADMIN_EMAIL = 'pritan1504@gmail.com';

export const HERO_IMAGE = '/src/assets/images/hero_community_recycling_1798043280162.jpg';
export const SCANNER_IMAGE = '/src/assets/images/ai_waste_scanner_showcase_1798043280214.jpg';
export const CENTRE_IMAGE = '/src/assets/images/recycling_centre_facility_1798043280832.jpg';
export const VAN_IMAGE = '/src/assets/images/community_collection_van_1798043282371.jpg';

export const LANGUAGES: Array<{
  code: SupportedLanguage;
  label: string;
  nativeLabel: string;
  speechLang: string;
  welcomePrompt: string;
  quickQuestions: string[];
}> = [
  {
    code: 'en',
    label: 'English',
    nativeLabel: 'English',
    speechLang: 'en-IN',
    welcomePrompt: 'Hello. Ask me how to sort any household item, prepare recyclables, compost kitchen scraps, or safely dispose of hazardous waste.',
    quickQuestions: [
      'Can I recycle greasy pizza boxes?',
      'How should I dispose of used batteries?',
      'What goes into the organic compost bin?',
      'Are multi-layer snack wrappers recyclable?',
    ],
  },
  {
    code: 'ta',
    label: 'Tamil',
    nativeLabel: 'தமிழ்',
    speechLang: 'ta-IN',
    welcomePrompt: 'வணக்கம். வீட்டுக் கழிவுகளைப் பிரிப்பது, மறுசுழற்சி செய்வது, மக்கும் குப்பை உரமாக்குவது அல்லது அபாயகரமான கழிவுகளை பாதுகாப்பாக அகற்றுவது பற்றி கேளுங்கள்.',
    quickQuestions: [
      'பழைய பேட்டரிகளை எவ்வாறு அகற்றுவது?',
      'உணவுக் கழிவுகளை உரமாக்குவது எப்படி?',
      'எண்ணெய் படிந்த அட்டைப் பெட்டியை மறுசுழற்சி செய்யலாமா?',
    ],
  },
  {
    code: 'te',
    label: 'Telugu',
    nativeLabel: 'తెలుగు',
    speechLang: 'te-IN',
    welcomePrompt: 'నమస్కారం. ఇంటి వ్యర్థాలను ఎలా వేరు చేయాలో, రీసైకిల్ చేయాలో, కంపోస్ట్ చేయాలో లేదా హానికర వ్యర్థాలను సురక్షితంగా ఎలా పారవేయాలో అడగండి.',
    quickQuestions: [
      'పాత బ్యాటరీలను ఎలా పారవేయాలి?',
      'వంటింటి వ్యర్థాలతో కంపోస్ట్ ఎలా చేయాలి?',
      'నూనె అంటిన పిజ్జా బాక్స్ రీసైకిల్ చేయవచ్చా?',
    ],
  },
  {
    code: 'hi',
    label: 'Hindi',
    nativeLabel: 'हिन्दी',
    speechLang: 'hi-IN',
    welcomePrompt: 'नमस्ते। घर के कचरे को अलग करने, रीसाइक्लिंग की तैयारी, खाद बनाने या खतरनाक कचरे के सुरक्षित निपटान के बारे में पूछें।',
    quickQuestions: [
      'पुरानी बैटरी का निपटान कैसे करें?',
      'गीला और सूखा कचरा कैसे अलग करें?',
      'क्या तेल लगा कार्डबोर्ड रीसायकल हो सकता है?',
    ],
  },
];

export const RECYCLABLE_MATERIALS = [
  'PET Plastic',
  'HDPE Plastic',
  'Cardboard',
  'Paper & Newsprint',
  'Glass Bottles',
  'Aluminum Cans',
  'Scrap Metal',
  'E-Waste',
  'Batteries',
  'Textiles',
];

export const WASTE_CATEGORY_META: Record<
  WasteCategory,
  { label: string; binHint: string; textClass: string; bgClass: string; borderClass: string }
> = {
  recyclable: {
    label: 'Recyclable',
    binHint: 'Clean & dry recycling stream',
    textClass: 'text-[#065F46]',
    bgClass: 'bg-[#E6F4EE]',
    borderClass: 'border-[#B6DFCD]',
  },
  organic: {
    label: 'Organic',
    binHint: 'Wet / compostable stream',
    textClass: 'text-[#92400E]',
    bgClass: 'bg-[#FEF3C7]',
    borderClass: 'border-[#FCD34D]',
  },
  general: {
    label: 'General Waste',
    binHint: 'Residual / landfill stream',
    textClass: 'text-[#334155]',
    bgClass: 'bg-[#F1F5F9]',
    borderClass: 'border-[#CBD5E1]',
  },
  hazardous: {
    label: 'Hazardous',
    binHint: 'Special drop-off required',
    textClass: 'text-[#991B1B]',
    bgClass: 'bg-[#FEE2E2]',
    borderClass: 'border-[#FCA5A5]',
  },
};

export const INHERENT_STREAM_META: Record<
  InherentStream,
  { label: string; textClass: string; bgClass: string; borderClass: string }
> = {
  recyclable: {
    label: 'Recyclable Material',
    textClass: 'text-[#065F46]',
    bgClass: 'bg-[#E6F4EE]',
    borderClass: 'border-[#B6DFCD]',
  },
  organic: {
    label: 'Organic / Compostable',
    textClass: 'text-[#92400E]',
    bgClass: 'bg-[#FEF3C7]',
    borderClass: 'border-[#FCD34D]',
  },
  general: {
    label: 'Non-Recyclable / Residual',
    textClass: 'text-[#334155]',
    bgClass: 'bg-[#F1F5F9]',
    borderClass: 'border-[#CBD5E1]',
  },
  hazardous: {
    label: 'Hazardous Material',
    textClass: 'text-[#991B1B]',
    bgClass: 'bg-[#FEE2E2]',
    borderClass: 'border-[#FCA5A5]',
  },
  unknown: {
    label: 'Uncertain Material',
    textClass: 'text-[#78350F]',
    bgClass: 'bg-[#FEF3C7]',
    borderClass: 'border-[#FCD34D]',
  },
};

export const CONDITION_LEVEL_META: Record<
  ConditionLevel,
  { label: string; textClass: string; bgClass: string; borderClass: string }
> = {
  clean_intact: {
    label: 'Clean & Intact',
    textClass: 'text-[#065F46]',
    bgClass: 'bg-[#E6F4EE]',
    borderClass: 'border-[#B6DFCD]',
  },
  lightly_soiled: {
    label: 'Lightly Soiled',
    textClass: 'text-[#92400E]',
    bgClass: 'bg-[#FEF3C7]',
    borderClass: 'border-[#FCD34D]',
  },
  damaged_crushed: {
    label: 'Damaged / Crushed',
    textClass: 'text-[#334155]',
    bgClass: 'bg-[#F1F5F9]',
    borderClass: 'border-[#CBD5E1]',
  },
  wet_greasy: {
    label: 'Wet / Greasy',
    textClass: 'text-[#9A3412]',
    bgClass: 'bg-[#FFEDD5]',
    borderClass: 'border-[#FDBA74]',
  },
  heavily_soiled: {
    label: 'Heavily Soiled',
    textClass: 'text-[#991B1B]',
    bgClass: 'bg-[#FEE2E2]',
    borderClass: 'border-[#FCA5A5]',
  },
  unverifiable: {
    label: 'Not Fully Visible',
    textClass: 'text-[#78350F]',
    bgClass: 'bg-[#FEF3C7]',
    borderClass: 'border-[#FCD34D]',
  },
};

export const CONTAMINATION_LEVEL_META: Record<
  ContaminationLevel,
  { label: string; textClass: string; bgClass: string; borderClass: string }
> = {
  none_visible: {
    label: 'None Visible',
    textClass: 'text-[#065F46]',
    bgClass: 'bg-[#E6F4EE]',
    borderClass: 'border-[#B6DFCD]',
  },
  light: {
    label: 'Light',
    textClass: 'text-[#92400E]',
    bgClass: 'bg-[#FEF3C7]',
    borderClass: 'border-[#FCD34D]',
  },
  moderate: {
    label: 'Moderate',
    textClass: 'text-[#9A3412]',
    bgClass: 'bg-[#FFEDD5]',
    borderClass: 'border-[#FDBA74]',
  },
  heavy: {
    label: 'Heavy',
    textClass: 'text-[#991B1B]',
    bgClass: 'bg-[#FEE2E2]',
    borderClass: 'border-[#FCA5A5]',
  },
  unknown: {
    label: 'Unknown',
    textClass: 'text-[#78350F]',
    bgClass: 'bg-[#FEF3C7]',
    borderClass: 'border-[#FCD34D]',
  },
};

export const ACCEPTABILITY_META: Record<
  AcceptabilityStatus,
  { label: string; shortHint: string; textClass: string; bgClass: string; borderClass: string }
> = {
  accepted_if_confirmed: {
    label: 'Conditionally Recyclable',
    shortHint: 'Appears clean; verify resin code & local rules before drop-off.',
    textClass: 'text-[#065F46]',
    bgClass: 'bg-[#E6F4EE]',
    borderClass: 'border-[#B6DFCD]',
  },
  clean_before_recycling: {
    label: 'Clean Before Recycling',
    shortHint: 'Do not place in recycling bin until rinsed/cleaned and dry.',
    textClass: 'text-[#92400E]',
    bgClass: 'bg-[#FEF3C7]',
    borderClass: 'border-[#FCD34D]',
  },
  not_accepted_as_recyclable: {
    label: 'Not Accepted as Recyclable',
    shortHint: 'Contamination or material type prevents standard recycling.',
    textClass: 'text-[#991B1B]',
    bgClass: 'bg-[#FEE2E2]',
    borderClass: 'border-[#FCA5A5]',
  },
  special_handling: {
    label: 'Special Drop-Off Required',
    shortHint: 'Requires authorized hazardous or e-waste handling.',
    textClass: 'text-[#991B1B]',
    bgClass: 'bg-[#FEE2E2]',
    borderClass: 'border-[#FCA5A5]',
  },
  uncertain_check_local: {
    label: 'Uncertain — Verify Locally',
    shortHint: 'Photo cannot confirm cleanliness or local acceptance.',
    textClass: 'text-[#78350F]',
    bgClass: 'bg-[#FEF3C7]',
    borderClass: 'border-[#FCD34D]',
  },
};

export const MULTI_LAYER_RISK_LABELS: Record<MultiLayerRisk, string> = {
  low: 'Low risk of hidden layers',
  moderate: 'Possible inner coating or mixed layer',
  high: 'High likelihood of multi-layer / composite material',
};

export const REPORT_CATEGORIES: Array<{ value: ReportCategory; label: string }> = [
  { value: 'illegal_dumping', label: 'Illegal Dumping' },
  { value: 'overflowing_bin', label: 'Overflowing Public Bin' },
  { value: 'hazardous_spill', label: 'Hazardous Material Spill' },
  { value: 'blocked_drain', label: 'Waste-Blocked Drain' },
  { value: 'missed_pickup', label: 'Missed Scheduled Pickup' },
  { value: 'other', label: 'Other Community Issue' },
];

export const SAMPLE_RECYCLING_CENTRES = [
  {
    name: 'GreenLoop Ward 4 Drop-Off Hub (Sample)',
    address: 'Plot 12, Civic Utility Lane — Placeholder address for preview',
    district: 'Central District (Sample)',
    materialsAccepted: ['PET Plastic', 'Cardboard', 'Paper & Newsprint', 'Aluminum Cans'],
    phone: 'Not verified — sample listing',
    hours: 'Mon–Sat · 08:00–17:00 (Sample)',
    acceptsPickup: true,
    isSampleData: true,
    verificationStatus: 'sample' as const,
    notes: 'Sample record created to demonstrate search, material filtering, and pickup routing. Replace with verified municipal facility data.',
  },
  {
    name: 'Riverbank Materials Recovery Point (Sample)',
    address: 'Unit 3, Municipal Depot Road — Placeholder address for preview',
    district: 'North Ward (Sample)',
    materialsAccepted: ['Glass Bottles', 'Cardboard', 'Scrap Metal', 'HDPE Plastic'],
    phone: 'Not verified — sample listing',
    hours: 'Tue–Sun · 09:00–16:30 (Sample)',
    acceptsPickup: true,
    isSampleData: true,
    verificationStatus: 'sample' as const,
    notes: 'Sample record only. Contact your local waste authority to confirm real drop-off acceptance and hours.',
  },
  {
    name: 'SafeCell E-Waste & Battery Counter (Sample)',
    address: 'Community Hall Annex — Placeholder address for preview',
    district: 'East Sector (Sample)',
    materialsAccepted: ['E-Waste', 'Batteries', 'Scrap Metal'],
    phone: 'Not verified — sample listing',
    hours: 'Wed–Sun · 10:00–18:00 (Sample)',
    acceptsPickup: false,
    isSampleData: true,
    verificationStatus: 'sample' as const,
    notes: 'Sample hazardous drop-off listing illustrating specialized e-waste filtering. Do not ship items without verifying a real facility.',
  },
  {
    name: 'Harborview Textile & Paper Exchange (Sample)',
    address: 'Block B, Market Cooperative Yard — Placeholder address for preview',
    district: 'South Ward (Sample)',
    materialsAccepted: ['Textiles', 'Paper & Newsprint', 'Cardboard', 'PET Plastic'],
    phone: 'Not verified — sample listing',
    hours: 'Mon–Fri · 09:30–17:30 (Sample)',
    acceptsPickup: true,
    isSampleData: true,
    verificationStatus: 'sample' as const,
    notes: 'Sample listing demonstrating multi-stream material sorting and pickup requests.',
  },
];

export const CO2_SAVED_PER_KG: Record<'recyclable' | 'organic' | 'hazardous', number> = {
  recyclable: 1.4,
  organic: 0.5,
  hazardous: 0.8,
};

export function clampStr(val: string, maxLen: number): string {
  return val.trim().slice(0, maxLen);
}

export function formatFirestoreDate(value: { toDate?: () => Date } | undefined): string {
  if (!value || typeof value.toDate !== 'function') return 'Just now';
  try {
    return value.toDate().toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return 'Recent';
  }
}
