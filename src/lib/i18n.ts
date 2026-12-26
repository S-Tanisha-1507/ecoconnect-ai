import type { SupportedLanguage } from '../types';

export interface Translations {
  // Common & Accessibility
  skipToContent: string;
  openMenu: string;
  closeMenu: string;
  home: string;
  signOut: string;
  languageLabel: string;
  accessibility: string;
  textSize: string;
  textNormal: string;
  textLarge: string;
  textExtraLarge: string;
  highContrast: string;
  on: string;
  off: string;
  themeLabel: string;
  lightMode: string;
  darkMode: string;
  switchToLight: string;
  switchToDark: string;
  readAloud: string;
  stopAudio: string;
  voiceInput: string;
  stopListening: string;
  listeningIn: string;
  loading: string;
  citizenTools: string;
  operations: string;
  roleLabel: string;

  // Nav
  navDashboard: string;
  navScanner: string;
  navAssistant: string;
  navCentres: string;
  navCollections: string;
  navReports: string;
  navImpact: string;
  navCollectorPortal: string;
  navRecyclerPortal: string;
  navAdminPortal: string;

  // Dashboard
  dashSubtitle: string;
  dashWelcome: string;
  dashOverview: string;
  scanWasteItem: string;
  askAiAssistant: string;
  verifiedVsEstimated: string;
  verifiedVsEstimatedHint: string;
  verifiedRecycledWaste: string;
  estimatedWasteSubmitted: string;
  collectionByStatus: string;
  manageCollections: string;
  statusPending: string;
  statusAccepted: string;
  statusInTransit: string;
  statusCompleted: string;
  statusCancelled: string;
  quickTools: string;
  toolScannerDesc: string;
  toolAssistantDesc: string;
  toolCentresDesc: string;
  toolCollectionsDesc: string;
  toolReportsDesc: string;
  toolImpactDesc: string;
  recentActivity: string;
  open: string;

  // Scanner
  scannerTitle: string;
  scannerSubtitle: string;
  responseLanguage: string;
  uploadPhoto: string;
  useCamera: string;
  analyzeItem: string;
  analyzing: string;
  optionalNoteLabel: string;
  readyTitle: string;
  readyDesc: string;
  secMaterial: string;
  secCondition: string;
  secRecyclability: string;
  secWhy: string;
  secPrepSteps: string;
  secLocalDisposal: string;
  findNearbyCentres: string;
  readResultAloud: string;
  correctHeading: string;
  saveToLog: string;
  savedHistory: string;

  // Assistant
  assistantTitle: string;
  assistantSubtitle: string;
  history: string;
  newChat: string;
  autoReadReplies: string;
  listen: string;
  copy: string;
  copied: string;
  send: string;
  askPlaceholder: string;
  assistantNote: string;
  preparingAnswer: string;

  // Centres, Collections, Reports, Impact headers
  centresTitle: string;
  centresSubtitle: string;
  collectionsTitle: string;
  collectionsSubtitle: string;
  reportsTitle: string;
  reportsSubtitle: string;
  impactTitle: string;
  impactSubtitle: string;
  impactScopeCommunity: string;
  impactScopePersonal: string;
  impactVerifiedByCat: string;
  impactCompletedCollections: string;
  impactParticipation: string;
  impactHistoricalTrends: string;
  impactMethodology: string;
  impactEstimatedBenefits: string;
}

const EN: Translations = {
  skipToContent: 'Skip to main content',
  openMenu: 'Open navigation menu',
  closeMenu: 'Close navigation menu',
  home: 'Home',
  signOut: 'Sign Out',
  languageLabel: 'Language',
  accessibility: 'Display',
  textSize: 'Text size',
  textNormal: 'Normal',
  textLarge: 'Large',
  textExtraLarge: 'XL',
  highContrast: 'High contrast',
  on: 'On',
  off: 'Off',
  themeLabel: 'Theme',
  lightMode: 'Light Mode',
  darkMode: 'Dark Mode',
  switchToLight: 'Switch to Light Mode',
  switchToDark: 'Switch to Dark Mode',
  readAloud: 'Read aloud',
  stopAudio: 'Stop audio',
  voiceInput: 'Speak',
  stopListening: 'Stop',
  listeningIn: 'Listening in',
  loading: 'Loading...',
  citizenTools: 'Citizen Tools',
  operations: 'Operations',
  roleLabel: 'Role',

  navDashboard: 'Dashboard',
  navScanner: 'AI Waste Scanner',
  navAssistant: 'AI Assistant',
  navCentres: 'Recycling Centres',
  navCollections: 'Collections',
  navReports: 'Issue Reports',
  navImpact: 'Impact Dashboard',
  navCollectorPortal: 'Collector Portal',
  navRecyclerPortal: 'Centre Verification',
  navAdminPortal: 'Admin Console',

  dashSubtitle: 'Citizen Dashboard',
  dashWelcome: 'Welcome back',
  dashOverview: 'Live overview of your waste scans, collection requests, and verified recycling impact.',
  scanWasteItem: 'Scan Waste Item',
  askAiAssistant: 'Ask AI Assistant',
  verifiedVsEstimated: 'Verified vs Estimated Waste',
  verifiedVsEstimatedHint: 'Updates live from your saved records · unverified estimates never count as recycled',
  verifiedRecycledWaste: 'Verified Recycled Waste',
  estimatedWasteSubmitted: 'Estimated Waste Submitted (Unverified)',
  collectionByStatus: 'Collection Requests by Status',
  manageCollections: 'Manage Collections',
  statusPending: 'Pending',
  statusAccepted: 'Accepted',
  statusInTransit: 'In Transit',
  statusCompleted: 'Completed',
  statusCancelled: 'Cancelled',
  quickTools: 'Quick Tools',
  toolScannerDesc: 'Identify items, check condition, and get prep steps.',
  toolAssistantDesc: 'Ask sorting questions in English, Tamil, Telugu, or Hindi.',
  toolCentresDesc: 'Search drop-off points by accepted material.',
  toolCollectionsDesc: 'Book a recyclable pickup and track progress.',
  toolReportsDesc: 'Flag dumping, overflowing bins, or blocked drains.',
  toolImpactDesc: 'View verified recycled weights and CO₂ charts.',
  recentActivity: 'Recent Activity',
  open: 'Open',

  scannerTitle: 'AI Waste Scanner',
  scannerSubtitle: 'Upload, drop, or photograph any household item for separated material, condition, contamination, and disposal guidance.',
  responseLanguage: 'Response language',
  uploadPhoto: 'Upload Photo',
  useCamera: 'Use Camera',
  analyzeItem: 'Analyze Waste Item',
  analyzing: 'Analyzing image...',
  optionalNoteLabel: 'Optional context (e.g., oily, rinsed, number inside triangle)',
  readyTitle: 'Ready for analysis',
  readyDesc: 'Upload or take a photo on the left, then click Analyze Waste Item to see separate sections for Material Identified, Condition, Recyclability Guidance, Why AI Made This Prediction, Preparation Steps, and Local Disposal Recommendation.',
  secMaterial: 'Material Identified',
  secCondition: 'Condition',
  secRecyclability: 'Recyclability Guidance',
  secWhy: 'Why AI Made This Prediction',
  secPrepSteps: 'Preparation Steps',
  secLocalDisposal: 'Local Disposal Recommendation',
  findNearbyCentres: 'Find Nearby Centres',
  readResultAloud: 'Read summary aloud',
  correctHeading: 'Confirm or correct any part of this prediction',
  saveToLog: 'Save to My Waste Log',
  savedHistory: 'My Saved Scan History',

  assistantTitle: 'Multilingual AI Assistant',
  assistantSubtitle: 'Simple, waste-focused guidance in English, Tamil, Telugu, and Hindi with conversation history, voice input, and read-aloud.',
  history: 'History',
  newChat: 'New Chat',
  autoReadReplies: 'Auto-read replies',
  listen: 'Listen',
  copy: 'Copy',
  copied: 'Copied',
  send: 'Send',
  askPlaceholder: 'Ask a waste question in English...',
  assistantNote: 'Conversation history is saved locally in your browser. Voice input and text-to-speech use your browser’s built-in speech features where supported.',
  preparingAnswer: 'Preparing a simple answer in English...',

  centresTitle: 'Recycling Centre Locator',
  centresSubtitle: 'Search verified locations on the map and browse community directory listings below.',
  collectionsTitle: 'Waste Collection Requests',
  collectionsSubtitle: 'Schedule a recyclable pickup, choose materials, and follow every step through centre verification.',
  reportsTitle: 'Community Waste Reporting',
  reportsSubtitle: 'Report illegal dumping, overflowing bins, hazardous spills, or blocked drains with optional photo evidence.',
  impactTitle: 'Environmental Impact Dashboard',
  impactSubtitle: 'Unverified submissions are always kept separate from recycling weights confirmed at a facility.',
  impactScopeCommunity: 'Community Impact',
  impactScopePersonal: 'My Verified Impact',
  impactVerifiedByCat: 'Verified Recycled Material by Category',
  impactCompletedCollections: 'Completed Collection Requests',
  impactParticipation: 'Community Participation',
  impactHistoricalTrends: 'Historical Trends (Last 6 Months)',
  impactMethodology: 'Calculation Methodology & Exclusions',
  impactEstimatedBenefits: 'Estimated Environmental Benefits',
};

const TA: Translations = {
  skipToContent: 'முக்கிய உள்ளடக்கத்திற்குச் செல்லவும்',
  openMenu: 'வழிசெலுத்தல் மெனுவைத் திற',
  closeMenu: 'மெனுவை மூடு',
  home: 'முகப்பு',
  signOut: 'வெளியேறு',
  languageLabel: 'மொழி',
  accessibility: 'காட்சி',
  textSize: 'எழுத்து அளவு',
  textNormal: 'சாதாரணம்',
  textLarge: 'பெரிது',
  textExtraLarge: 'மிகப் பெரிது',
  highContrast: 'அதிக வேறுபாடு',
  on: 'ஆன்',
  off: 'ஆஃப்',
  themeLabel: 'தீம்',
  lightMode: 'ஒளி பயன்முறை',
  darkMode: 'இருள் பயன்முறை',
  switchToLight: 'ஒளி பயன்முறைக்கு மாற்று',
  switchToDark: 'இருள் பயன்முறைக்கு மாற்று',
  readAloud: 'சத்தமாகப் படி',
  stopAudio: 'ஒலியை நிறுத்து',
  voiceInput: 'பேசு',
  stopListening: 'நிறுத்து',
  listeningIn: 'கேட்கிறது',
  loading: 'ஏற்றுகிறது...',
  citizenTools: 'குடிமகன் கருவிகள்',
  operations: 'செயல்பாடுகள்',
  roleLabel: 'பங்கு',

  navDashboard: 'முகப்புப் பலகை',
  navScanner: 'AI கழிவு ஸ்கேனர்',
  navAssistant: 'AI உதவியாளர்',
  navCentres: 'மறுசுழற்சி மையங்கள்',
  navCollections: 'சேகரிப்பு கோரிக்கை',
  navReports: 'புகார்கள்',
  navImpact: 'சுற்றுச்சூழல் தாக்கம்',
  navCollectorPortal: 'சேகரிப்பாளர் தளம்',
  navRecyclerPortal: 'மைய சரிபார்ப்பு',
  navAdminPortal: 'நிர்வாகி தளம்',

  dashSubtitle: 'குடிமகன் பலகை',
  dashWelcome: 'மீண்டும் வருக',
  dashOverview: 'உங்கள் கழிவு ஸ்கேன்கள், சேகரிப்பு கோரிக்கைகள் மற்றும் சரிபார்க்கப்பட்ட மறுசுழற்சி விவரங்களின் நேரடிப் பார்வை.',
  scanWasteItem: 'கழிவை ஸ்கேன் செய்',
  askAiAssistant: 'AI உதவியாளரிடம் கேள்',
  verifiedVsEstimated: 'சரிபார்க்கப்பட்ட மற்றும் மதிப்பிடப்பட்ட கழிவு',
  verifiedVsEstimatedHint: 'நேரடியாகப் புதுப்பிக்கப்படுகிறது · சரிபார்க்காத மதிப்பீடுகள் மறுசுழற்சியாகக் கணக்கிடப்படாது',
  verifiedRecycledWaste: 'சரிபார்க்கப்பட்ட மறுசுழற்சி கழிவு',
  estimatedWasteSubmitted: 'மதிப்பிடப்பட்ட கழிவு (சரிபார்க்கப்படாதது)',
  collectionByStatus: 'நிலை வாரியாக சேகரிப்பு கோரிக்கைகள்',
  manageCollections: 'சேகரிப்பை நிர்வகி',
  statusPending: 'நிலுவையில்',
  statusAccepted: 'ஏற்கப்பட்டது',
  statusInTransit: 'பயணத்தில்',
  statusCompleted: 'முடிந்தது',
  statusCancelled: 'ரத்து செய்யப்பட்டது',
  quickTools: 'விரைவு கருவிகள்',
  toolScannerDesc: 'பொருட்களை அடையாளம் கண்டு, நிலை மற்றும் தயாரிப்பு வழிகளைப் பாருங்கள்.',
  toolAssistantDesc: 'தமிழ், ஆங்கிலம், தெலுங்கு, இந்தியில் கழிவு பிரிப்பு கேள்விகளைக் கேளுங்கள்.',
  toolCentresDesc: 'ஏற்கப்படும் பொருட்களின்படி மறுசுழற்சி மையங்களைத் தேடுங்கள்.',
  toolCollectionsDesc: 'வீட்டிலிருந்து சேகரிப்பு பதிவு செய்து நிலையைத் தொடருங்கள்.',
  toolReportsDesc: 'குப்பை கொட்டுதல் அல்லது நிரம்பிய தொட்டிகளைப் புகாரளியுங்கள்.',
  toolImpactDesc: 'சரிபார்க்கப்பட்ட எடை மற்றும் CO₂ வரைபடங்களைப் பாருங்கள்.',
  recentActivity: 'சமீபத்திய செயல்பாடுகள்',
  open: 'திற',

  scannerTitle: 'AI கழிவு ஸ்கேனர்',
  scannerSubtitle: 'பொருள், நிலை, அசுத்தம் மற்றும் அகற்றும் வழிகாட்டுதலைப் பெற புகைப்படத்தைப் பதிவேற்றவும்.',
  responseLanguage: 'பதில் மொழி',
  uploadPhoto: 'புகைப்படம் பதிவேற்று',
  useCamera: 'கேமரா பயன்படுத்து',
  analyzeItem: 'கழிவை ஆய்வு செய்',
  analyzing: 'ஆய்வு செய்கிறது...',
  optionalNoteLabel: 'கூடுதல் தகவல் (உ-ம்: எண்ணெய் உள்ளது, கழுவப்பட்டது)',
  readyTitle: 'ஆய்வுக்குத் தயார்',
  readyDesc: 'புகைப்படத்தை எடுத்து "கழிவை ஆய்வு செய்" என்பதைத் தட்டுங்கள்.',
  secMaterial: 'அடையாளம் காணப்பட்ட பொருள்',
  secCondition: 'நிலை',
  secRecyclability: 'மறுசுழற்சி வழிகாட்டுதல்',
  secWhy: 'AI இந்த முடிவை எடுத்த காரணம்',
  secPrepSteps: 'தயாரிப்புப் படிகள்',
  secLocalDisposal: 'உள்ளூர் அகற்றும் பரிந்துரை',
  findNearbyCentres: 'அருகிலுள்ள மையங்களைத் தேடு',
  readResultAloud: 'சுருக்கத்தைக் கேள்',
  correctHeading: 'இந்தக் கணிப்பை உறுதிப்படுத்தவும் அல்லது திருத்தவும்',
  saveToLog: 'எனது பதிவில் சேமி',
  savedHistory: 'சேமிக்கப்பட்ட ஸ்கேன் வரலாறு',

  assistantTitle: 'பன்மொழி AI உதவியாளர்',
  assistantSubtitle: 'தமிழ், ஆங்கிலம், தெலுங்கு, இந்தியில் எளிய கழிவு மேலாண்மை வழிகாட்டுதல்.',
  history: 'வரலாறு',
  newChat: 'புதிய உரையாடல்',
  autoReadReplies: 'பதில்களைத் தானாகப் படி',
  listen: 'கேள்',
  copy: 'நகலெடு',
  copied: 'நகலெடுக்கப்பட்டது',
  send: 'அனுப்பு',
  askPlaceholder: 'தமிழில் கழிவுப் பிரிப்பு கேள்வி கேளுங்கள்...',
  assistantNote: 'உரையாடல் வரலாறு உங்கள் உலாவியில் சேமிக்கப்படுகிறது. குரல் உள்ளீடு மற்றும் வாசிப்பு உலாவியின் ஆதரவைப் பொறுத்தது.',
  preparingAnswer: 'தமிழில் எளிய பதில் தயாராகிறது...',

  centresTitle: 'மறுசுழற்சி மையம் தேடுபவர்',
  centresSubtitle: 'வரைபடத்தில் சரிபார்க்கப்பட்ட மையங்களையும் சமூகப் பட்டியலையும் தேடுங்கள்.',
  collectionsTitle: 'கழிவு சேகரிப்பு கோரிக்கைகள்',
  collectionsSubtitle: 'மறுசுழற்சி சேகரிப்பை முன்பதிவு செய்து நிலையைப் பின்தொடருங்கள்.',
  reportsTitle: 'சமூக கழிவு புகார்கள்',
  reportsSubtitle: 'குப்பை கொட்டுதல், நிரம்பிய தொட்டி அல்லது அடைபட்ட வடிகால் குறித்துப் புகாரளியுங்கள்.',
  impactTitle: 'சுற்றுச்சூழல் தாக்கப் பலகை',
  impactSubtitle: 'சரிபார்க்காத மதிப்பீடுகள் எப்போதும் உறுதிப்படுத்தப்பட்ட மறுசுழற்சியிலிருந்து தனித்து காட்டப்படுகின்றன.',
  impactScopeCommunity: 'சமூக தாக்கம்',
  impactScopePersonal: 'எனது சரிபார்க்கப்பட்ட தாக்கம்',
  impactVerifiedByCat: 'வகை வாரியாக சரிபார்க்கப்பட்ட மறுசுழற்சி',
  impactCompletedCollections: 'முடிந்த சேகரிப்பு கோரிக்கைகள்',
  impactParticipation: 'சமூக பங்கேற்பு',
  impactHistoricalTrends: 'வரலாற்று போக்குகள் (கடந்த 6 மாதங்கள்)',
  impactMethodology: 'கணக்கீட்டு முறை மற்றும் விலக்குகள்',
  impactEstimatedBenefits: 'மதிப்பிடப்பட்ட சுற்றுச்சூழல் நன்மைகள்',
};

const TE: Translations = {
  skipToContent: 'ప్రధాన విషయానికి వెళ్లండి',
  openMenu: 'మెనూ తెరవండి',
  closeMenu: 'మెనూ మూసివేయండి',
  home: 'హోమ్',
  signOut: 'సైన్ అవుట్',
  languageLabel: 'భాష',
  accessibility: 'ప్రదర్శన',
  textSize: 'అక్షర పరిమాణం',
  textNormal: 'సాధారణం',
  textLarge: 'పెద్దది',
  textExtraLarge: 'అతిపెద్దది',
  highContrast: 'అధిక కాంట్రాస్ట్',
  on: 'ఆన్',
  off: 'ఆఫ్',
  themeLabel: 'థీమ్',
  lightMode: 'లైట్ మోడ్',
  darkMode: 'డార్క్ మోడ్',
  switchToLight: 'లైట్ మోడ్‌కు మార్చు',
  switchToDark: 'డార్క్ మోడ్‌కు మార్చు',
  readAloud: 'చదివి వినిపించు',
  stopAudio: 'ఆడియో ఆపు',
  voiceInput: 'మాట్లాడు',
  stopListening: 'ఆపు',
  listeningIn: 'వింటోంది',
  loading: 'లోడ్ అవుతోంది...',
  citizenTools: 'పౌర సాధనాలు',
  operations: 'కార్యకలాపాలు',
  roleLabel: 'పాత్ర',

  navDashboard: 'డాష్‌బోర్డ్',
  navScanner: 'AI వ్యర్థాల స్కానర్',
  navAssistant: 'AI సహాయకుడు',
  navCentres: 'రీసైక్లింగ్ కేంద్రాలు',
  navCollections: 'సేకరణ అభ్యర్థనలు',
  navReports: 'సమస్య నివేదికలు',
  navImpact: 'పర్యావరణ ప్రభావం',
  navCollectorPortal: 'కలెక్టర్ పోర్టల్',
  navRecyclerPortal: 'కేంద్ర ధృవీకరణ',
  navAdminPortal: 'అడ్మిన్ కన్సోల్',

  dashSubtitle: 'పౌర డాష్‌బోర్డ్',
  dashWelcome: 'తిరిగి స్వాగతం',
  dashOverview: 'మీ స్కాన్‌లు, సేకరణ అభ్యర్థనలు మరియు ధృవీకరించిన రీసైక్లింగ్ ప్రభావం ప్రత్యక్ష వీక్షణ.',
  scanWasteItem: 'వ్యర్థాన్ని స్కాన్ చేయి',
  askAiAssistant: 'AI సహాయకుడిని అడుగు',
  verifiedVsEstimated: 'ధృవీకరించిన మరియు అంచనా వ్యర్థాలు',
  verifiedVsEstimatedHint: 'ప్రత్యక్షంగా అప్‌డేట్ అవుతుంది · అంచనాలు రీసైకిల్ అయినవిగా లెక్కించబడవు',
  verifiedRecycledWaste: 'ధృవీకరించిన రీసైకిల్ వ్యర్థాలు',
  estimatedWasteSubmitted: 'అంచనా వ్యర్థాలు (ధృవీకరించనివి)',
  collectionByStatus: 'స్థితి ప్రకారం సేకరణ అభ్యర్థనలు',
  manageCollections: 'సేకరణలను నిర్వహించు',
  statusPending: 'పెండింగ్',
  statusAccepted: 'ఆమోదించబడింది',
  statusInTransit: 'ప్రయాణంలో',
  statusCompleted: 'పూర్తయింది',
  statusCancelled: 'రద్దు చేయబడింది',
  quickTools: 'త్వరిత సాధనాలు',
  toolScannerDesc: 'వస్తువులను గుర్తించి, స్థితి మరియు తయారీ దశలను చూడండి.',
  toolAssistantDesc: 'తెలుగు, ఇంగ్లీష్, తమిళం, హిందీలో ప్రశ్నలు అడగండి.',
  toolCentresDesc: 'స్వీకరించే పదార్థాల ప్రకారం రీసైక్లింగ్ కేంద్రాలను వెతకండి.',
  toolCollectionsDesc: 'ఇంటి వద్ద సేకరణ బుక్ చేసి స్థితిని ట్రాక్ చేయండి.',
  toolReportsDesc: 'చెత్త వేయడం లేదా నిండిన డబ్బాలను నివేదించండి.',
  toolImpactDesc: 'ధృవీకరించిన బరువు మరియు CO₂ చార్ట్‌లను చూడండి.',
  recentActivity: 'ఇటీవలి కార్యకలాపాలు',
  open: 'తెరువు',

  scannerTitle: 'AI వ్యర్థాల స్కానర్',
  scannerSubtitle: 'పదార్థం, స్థితి, కాలుష్యం మరియు పారవేసే మార్గదర్శకత్వం కోసం ఫోటోను అప్‌లోడ్ చేయండి.',
  responseLanguage: 'సమాధాన భాష',
  uploadPhoto: 'ఫోటో అప్‌లోడ్',
  useCamera: 'కెమెరా వాడు',
  analyzeItem: 'వ్యర్థాన్ని విశ్లేషించు',
  analyzing: 'విశ్లేషిస్తోంది...',
  optionalNoteLabel: 'అదనపు వివరం (ఉదా: నూనె ఉంది, కడిగారు)',
  readyTitle: 'విశ్లేషణకు సిద్ధం',
  readyDesc: 'ఫోటో అప్‌లోడ్ చేసి "వ్యర్థాన్ని విశ్లేషించు" క్లిక్ చేయండి.',
  secMaterial: 'గుర్తించిన పదార్థం',
  secCondition: 'స్థితి',
  secRecyclability: 'రీసైక్లింగ్ మార్గదర్శకత్వం',
  secWhy: 'AI ఈ అంచనా ఎందుకు వేసింది',
  secPrepSteps: 'తయారీ దశలు',
  secLocalDisposal: 'స్థానిక పారవేసే సిఫార్సు',
  findNearbyCentres: 'సమీప కేంద్రాలను వెతకండి',
  readResultAloud: 'సారాంశాన్ని వినండి',
  correctHeading: 'ఈ అంచనాను నిర్ధారించండి లేదా సవరించండి',
  saveToLog: 'నా లాగ్‌లో సేవ్ చేయి',
  savedHistory: 'సేవ్ చేసిన స్కాన్ చరిత్ర',

  assistantTitle: 'బహుభాషా AI సహాయకుడు',
  assistantSubtitle: 'తెలుగు, ఇంగ్లీష్, తమిళం, హిందీలో సులభమైన వ్యర్థాల నిర్వహణ మార్గదర్శకత్వం.',
  history: 'చరిత్ర',
  newChat: 'కొత్త చాట్',
  autoReadReplies: 'సమాధానాలను ఆటోగా చదువు',
  listen: 'వినండి',
  copy: 'కాపీ',
  copied: 'కాపీ అయింది',
  send: 'పంపు',
  askPlaceholder: 'తెలుగులో వ్యర్థాల ప్రశ్న అడగండి...',
  assistantNote: 'సంభాషణ చరిత్ర మీ బ్రౌజర్‌లో సేవ్ చేయబడుతుంది. వాయిస్ ఇన్‌పుట్ మరియు రీడ్-అలౌడ్ బ్రౌజర్ మద్దతుపై ఆధారపడతాయి.',
  preparingAnswer: 'తెలుగులో సులభమైన సమాధానం సిద్ధమవుతోంది...',

  centresTitle: 'రీసైక్లింగ్ కేంద్రం లొకేటర్',
  centresSubtitle: 'మ్యాప్‌లో ధృవీకరించిన కేంద్రాలను మరియు క్రింద డైరెక్టరీని వెతకండి.',
  collectionsTitle: 'వ్యర్థాల సేకరణ అభ్యర్థనలు',
  collectionsSubtitle: 'రీసైక్లింగ్ పికప్ బుక్ చేసి ప్రతి దశను అనుసరించండి.',
  reportsTitle: 'కమ్యూనిటీ వ్యర్థాల నివేదికలు',
  reportsSubtitle: 'అక్రమ డంపింగ్, నిండిన డబ్బాలు లేదా మూసుకుపోయిన డ్రెయిన్‌లను నివేదించండి.',
  impactTitle: 'పర్యావరణ ప్రభావ డాష్‌బోర్డ్',
  impactSubtitle: 'ధృవీకరించని అంచనాలు ఎప్పుడూ కేంద్రంలో ధృవీకరించిన బరువు నుండి వేరుగా ఉంటాయి.',
  impactScopeCommunity: 'కమ్యూనిటీ ప్రభావం',
  impactScopePersonal: 'నా ధృవీకరించిన ప్రభావం',
  impactVerifiedByCat: 'వర్గం వారీగా ధృవీకరించిన రీసైకిల్ పదార్థం',
  impactCompletedCollections: 'పూర్తయిన సేకరణ అభ్యర్థనలు',
  impactParticipation: 'కమ్యూనిటీ భాగస్వామ్యం',
  impactHistoricalTrends: 'చారిత్రక ధోరణులు (గత 6 నెలలు)',
  impactMethodology: 'గణన పద్ధతి మరియు మినహాయింపులు',
  impactEstimatedBenefits: 'అంచనా పర్యావరణ ప్రయోజనాలు',
};

const HI: Translations = {
  skipToContent: 'मुख्य सामग्री पर जाएँ',
  openMenu: 'नेविगेशन मेनू खोलें',
  closeMenu: 'मेनू बंद करें',
  home: 'होम',
  signOut: 'साइन आउट',
  languageLabel: 'भाषा',
  accessibility: 'प्रदर्शन',
  textSize: 'टेक्स्ट आकार',
  textNormal: 'सामान्य',
  textLarge: 'बड़ा',
  textExtraLarge: 'अति बड़ा',
  highContrast: 'उच्च कंट्रास्ट',
  on: 'चालू',
  off: 'बंद',
  themeLabel: 'थीम',
  lightMode: 'लाइट मोड',
  darkMode: 'डार्क मोड',
  switchToLight: 'लाइट मोड पर जाएँ',
  switchToDark: 'डार्क मोड पर जाएँ',
  readAloud: 'सुनें',
  stopAudio: 'ऑडियो रोकें',
  voiceInput: 'बोलें',
  stopListening: 'रोकें',
  listeningIn: 'सुन रहा है',
  loading: 'लोड हो रहा है...',
  citizenTools: 'नागरिक उपकरण',
  operations: 'संचालन',
  roleLabel: 'भूमिका',

  navDashboard: 'डैशबोर्ड',
  navScanner: 'AI कचरा स्कैनर',
  navAssistant: 'AI सहायक',
  navCentres: 'रीसाइक्लिंग केंद्र',
  navCollections: 'संग्रहण अनुरोध',
  navReports: 'शिकायतें',
  navImpact: 'पर्यावरण प्रभाव',
  navCollectorPortal: 'कलेक्टर पोर्टल',
  navRecyclerPortal: 'केंद्र सत्यापन',
  navAdminPortal: 'एडमिन कंसोल',

  dashSubtitle: 'नागरिक डैशबोर्ड',
  dashWelcome: 'फिर से स्वागत है',
  dashOverview: 'आपके कचरा स्कैन, पिकअप अनुरोध और सत्यापित रीसाइक्लिंग प्रभाव का लाइव विवरण।',
  scanWasteItem: 'कचरा स्कैन करें',
  askAiAssistant: 'AI सहायक से पूछें',
  verifiedVsEstimated: 'सत्यापित बनाम अनुमानित कचरा',
  verifiedVsEstimatedHint: 'लाइव अपडेट होता है · असत्यापित अनुमान रीसाइकल में नहीं गिने जाते',
  verifiedRecycledWaste: 'सत्यापित रीसाइकल कचरा',
  estimatedWasteSubmitted: 'अनुमानित कचरा (असत्यापित)',
  collectionByStatus: 'स्थिति के अनुसार संग्रहण अनुरोध',
  manageCollections: 'संग्रहण प्रबंधित करें',
  statusPending: 'लंबित',
  statusAccepted: 'स्वीकृत',
  statusInTransit: 'रास्ते में',
  statusCompleted: 'पूर्ण',
  statusCancelled: 'रद्द',
  quickTools: 'त्वरित उपकरण',
  toolScannerDesc: 'वस्तुओं की पहचान करें, स्थिति जाँचें और तैयारी के कदम जानें।',
  toolAssistantDesc: 'हिन्दी, अंग्रेज़ी, तमिल या तेलुगु में कचरा छँटाई के प्रश्न पूछें।',
  toolCentresDesc: 'स्वीकृत सामग्री के अनुसार ड्रॉप-ऑफ़ केंद्र खोजें।',
  toolCollectionsDesc: 'रीसाइक्लिंग पिकअप बुक करें और स्थिति ट्रैक करें।',
  toolReportsDesc: 'अवैध कचरा, भरे डस्टबिन या बंद नालियों की रिपोर्ट करें।',
  toolImpactDesc: 'सत्यापित रीसाइकल वजन और CO₂ चार्ट देखें।',
  recentActivity: 'हाल की गतिविधि',
  open: 'खोलें',

  scannerTitle: 'AI कचरा स्कैनर',
  scannerSubtitle: 'सामग्री, स्थिति, गंदगी और निपटान सलाह के लिए फोटो अपलोड करें या खींचें।',
  responseLanguage: 'उत्तर भाषा',
  uploadPhoto: 'फोटो अपलोड करें',
  useCamera: 'कैमरा उपयोग करें',
  analyzeItem: 'कचरे का विश्लेषण करें',
  analyzing: 'विश्लेषण हो रहा है...',
  optionalNoteLabel: 'वैकल्पिक जानकारी (जैसे: तेल लगा है, धोया हुआ है)',
  readyTitle: 'विश्लेषण के लिए तैयार',
  readyDesc: 'फोटो चुनकर "कचरे का विश्लेषण करें" पर क्लिक करें।',
  secMaterial: 'पहचानी गई सामग्री',
  secCondition: 'स्थिति',
  secRecyclability: 'रीसाइक्लिंग मार्गदर्शन',
  secWhy: 'AI ने यह अनुमान क्यों लगाया',
  secPrepSteps: 'तैयारी के कदम',
  secLocalDisposal: 'स्थानीय निपटान सलाह',
  findNearbyCentres: 'नज़दीकी केंद्र खोजें',
  readResultAloud: 'सारांश सुनें',
  correctHeading: 'इस अनुमान की पुष्टि करें या सुधारें',
  saveToLog: 'मेरे लॉग में सहेजें',
  savedHistory: 'सहेजा गया स्कैन इतिहास',

  assistantTitle: 'बहुभाषी AI सहायक',
  assistantSubtitle: 'हिन्दी, अंग्रेज़ी, तमिल और तेलुगु में सरल कचरा प्रबंधन सलाह।',
  history: 'इतिहास',
  newChat: 'नई चैट',
  autoReadReplies: 'उत्तर अपने आप पढ़ें',
  listen: 'सुनें',
  copy: 'कॉपी',
  copied: 'कॉपी हुआ',
  send: 'भेजें',
  askPlaceholder: 'हिन्दी में कचरा प्रबंधन का प्रश्न पूछें...',
  assistantNote: 'बातचीत का इतिहास आपके ब्राउज़र में सहेजा जाता है। वॉइस इनपुट और रीड-अलाउड ब्राउज़र समर्थन पर निर्भर करते हैं।',
  preparingAnswer: 'हिन्दी में सरल उत्तर तैयार हो रहा है...',

  centresTitle: 'रीसाइक्लिंग केंद्र लोकेटर',
  centresSubtitle: 'मैप पर सत्यापित केंद्र और नीचे सामुदायिक सूची देखें।',
  collectionsTitle: 'कचरा संग्रहण अनुरोध',
  collectionsSubtitle: 'रीसाइक्लिंग पिकअप बुक करें और केंद्र सत्यापन तक हर चरण देखें।',
  reportsTitle: 'सामुदायिक कचरा रिपोर्टिंग',
  reportsSubtitle: 'अवैध कचरा, भरे डस्टबिन या बंद नालियों की फोटो सहित रिपोर्ट करें।',
  impactTitle: 'पर्यावरण प्रभाव डैशबोर्ड',
  impactSubtitle: 'असत्यापित अनुमान हमेशा केंद्र पर तौले गए वजन से अलग दिखाए जाते हैं।',
  impactScopeCommunity: 'सामुदायिक प्रभाव',
  impactScopePersonal: 'मेरा सत्यापित प्रभाव',
  impactVerifiedByCat: 'श्रेणी के अनुसार सत्यापित रीसाइकल सामग्री',
  impactCompletedCollections: 'पूर्ण संग्रहण अनुरोध',
  impactParticipation: 'सामुदायिक भागीदारी',
  impactHistoricalTrends: 'ऐतिहासिक रुझान (पिछले 6 महीने)',
  impactMethodology: 'गणना विधि और अपवाद',
  impactEstimatedBenefits: 'अनुमानित पर्यावरणीय लाभ',
};

const DICTIONARIES: Record<SupportedLanguage, Translations> = {
  en: EN,
  ta: TA,
  te: TE,
  hi: HI,
};

export function useTranslations(lang: SupportedLanguage): Translations {
  return DICTIONARIES[lang] || EN;
}
