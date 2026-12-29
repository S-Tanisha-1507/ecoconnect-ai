import PptxGenJS from 'pptxgenjs';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

// Verified local editorial assets from the actual EcoConnect AI project
const IMG = {
  hero: path.join(ROOT, 'src/assets/images/hero_community_recycling_1798043280162.jpg'),
  scanner: path.join(ROOT, 'src/assets/images/ai_waste_scanner_showcase_1798043280214.jpg'),
  van: path.join(ROOT, 'src/assets/images/community_collection_van_1798043282371.jpg'),
  centre: path.join(ROOT, 'src/assets/images/recycling_centre_facility_1798043280832.jpg'),
};

for (const [k, p] of Object.entries(IMG)) {
  if (!fs.existsSync(p)) {
    throw new Error(`Missing image asset "${k}" at ${p}`);
  }
}

// Brand & Palette Constants (Forest-Green / Emerald / Neutral Startup Aesthetic)
const C = {
  // Light identity
  canvas: 'F6F8F6',
  white: 'FFFFFF',
  surfaceMuted: 'EDF2EE',
  border: 'DCE4DE',
  borderStrong: 'CBD6CE',
  ink: '132219',
  muted: '4A5D52',
  subtle: '7B8E82',
  forest: '14532D',
  forestHover: '0F3F22',
  emerald: '047857',
  emeraldSoft: 'E6F4EE',
  emeraldBorder: 'B6DFCD',

  // Dark anchor slides (1, 8, 14)
  darkBg: '121A16',
  darkSecondary: '192720',
  darkCard: '22352B',
  darkBorder: '31483C',
  darkBorderStrong: '3D5A4B',
  brightEmerald: '38B879',
  brightEmeraldSoft: '4CD493',
  darkText: 'F1F5F2',
  darkMuted: 'A7B5AC',

  // Semantic accents (used sparingly for honest categorization)
  amberBg: 'FEF3C7',
  amberBorder: 'FCD34D',
  amberText: '92400E',
  redBg: 'FEE2E2',
  redBorder: 'FCA5A5',
  redText: '991B1B',
  blueBg: 'EFF6FF',
  blueBorder: 'BFDBFE',
  blueText: '1E40AF',
  tealBg: 'F0FDFA',
  tealBorder: '99F6E4',
  tealText: '0F766E',
  violetBg: 'F5F3FF',
  violetBorder: 'DDD6FE',
  violetText: '5B21B6',
};

const FONT = 'Calibri';
const MONO = 'Consolas';
const TOTAL_SLIDES = 14;

const pptx = new PptxGenJS();
pptx.layout = 'LAYOUT_WIDE'; // 13.333 x 7.5 in
pptx.author = 'EcoConnect AI Team';
pptx.company = 'EcoConnect AI';
pptx.subject = 'AI-Powered Community Waste Management and Recycling Assistant';
pptx.title = 'EcoConnect AI — Hackathon Pitch Deck';
pptx.theme = { headFontFace: FONT, bodyFontFace: FONT };

// ---------------------------------------------------------------------------
// Helper Functions
// ---------------------------------------------------------------------------

function addLogoMark(slide, x, y, size, darkMode = false) {
  const badgeColor = darkMode ? C.brightEmerald : C.forest;
  const leafColor = darkMode ? '0F1F17' : C.emeraldSoft;

  slide.addShape(pptx.ShapeType.roundRect, {
    x,
    y,
    w: size,
    h: size,
    rectRadius: 0.24,
    fill: { color: badgeColor },
    line: { type: 'none' },
  });
  // Stylized geometric leaf blade inside rounded square
  slide.addShape(pptx.ShapeType.roundRect, {
    x: x + size * 0.24,
    y: y + size * 0.24,
    w: size * 0.52,
    h: size * 0.52,
    rectRadius: 0.5,
    fill: { color: leafColor },
    line: { type: 'none' },
    rotate: 45,
  });
  slide.addShape(pptx.ShapeType.line, {
    x: x + size * 0.34,
    y: y + size * 0.34,
    w: size * 0.32,
    h: size * 0.32,
    flipV: true,
    line: { color: badgeColor, width: Math.max(1.2, size * 4.5) },
  });
}

function addWordmark(slide, x, y, darkMode = false, size = 0.36) {
  addLogoMark(slide, x, y, size, darkMode);
  slide.addText('EcoConnect AI', {
    x: x + size + 0.13,
    y: y - 0.02,
    w: 2.6,
    h: size + 0.04,
    fontFace: FONT,
    fontSize: 16,
    bold: true,
    color: darkMode ? C.darkText : C.ink,
    valign: 'middle',
    margin: 0,
  });
}

function addSlideChrome(slide, { slideNum, eyebrow, title, subtitle, dark = false }) {
  slide.background = { color: dark ? C.darkBg : C.canvas };

  // Top accent hairline bar
  slide.addShape(pptx.ShapeType.rect, {
    x: 0,
    y: 0,
    w: 13.333,
    h: 0.06,
    fill: { color: dark ? C.brightEmerald : C.forest },
    line: { type: 'none' },
  });
  slide.addShape(pptx.ShapeType.rect, {
    x: 0,
    y: 0,
    w: 3.4,
    h: 0.06,
    fill: { color: dark ? C.brightEmeraldSoft : C.emerald },
    line: { type: 'none' },
  });

  // Eyebrow label
  slide.addText(eyebrow.toUpperCase(), {
    x: 0.6,
    y: 0.28,
    w: 8.5,
    h: 0.26,
    fontFace: MONO,
    fontSize: 9.5,
    bold: true,
    charSpacing: 1.5,
    color: dark ? C.brightEmerald : C.emerald,
    margin: 0,
  });

  // Small right-side brand lockup
  addLogoMark(slide, 11.45, 0.25, 0.22, dark);
  slide.addText('EcoConnect AI', {
    x: 11.73,
    y: 0.24,
    w: 1.05,
    h: 0.24,
    fontFace: FONT,
    fontSize: 9.5,
    bold: true,
    color: dark ? C.darkMuted : C.muted,
    valign: 'middle',
    margin: 0,
  });

  // Main slide title
  slide.addText(title, {
    x: 0.6,
    y: 0.54,
    w: 12.13,
    h: 0.58,
    fontFace: FONT,
    fontSize: 24,
    bold: true,
    color: dark ? C.darkText : C.ink,
    margin: 0,
  });

  if (subtitle) {
    slide.addText(subtitle, {
      x: 0.6,
      y: 1.1,
      w: 11.8,
      h: 0.32,
      fontFace: FONT,
      fontSize: 12,
      color: dark ? C.darkMuted : C.muted,
      margin: 0,
    });
  }

  // Footer hairline + meta
  slide.addShape(pptx.ShapeType.line, {
    x: 0.6,
    y: 7.04,
    w: 12.13,
    h: 0,
    line: { color: dark ? C.darkBorder : C.border, width: 0.75 },
  });
  slide.addText('EcoConnect AI  ·  Smarter Waste Management. Cleaner Communities.', {
    x: 0.6,
    y: 7.1,
    w: 8.5,
    h: 0.26,
    fontFace: FONT,
    fontSize: 9,
    color: dark ? C.darkMuted : C.subtle,
    margin: 0,
  });
  slide.addText(`${String(slideNum).padStart(2, '0')} / ${TOTAL_SLIDES}`, {
    x: 11.4,
    y: 7.1,
    w: 1.33,
    h: 0.26,
    fontFace: MONO,
    fontSize: 9,
    bold: true,
    color: dark ? C.brightEmerald : C.forest,
    align: 'right',
    margin: 0,
  });
}

function addCard(slide, x, y, w, h, { fill = C.white, border = C.border, borderW = 0.85, radius = 0.08 } = {}) {
  slide.addShape(pptx.ShapeType.roundRect, {
    x,
    y,
    w,
    h,
    rectRadius: radius,
    fill: { color: fill },
    line: border ? { color: border, width: borderW } : { type: 'none' },
  });
}

function addPillBadge(slide, x, y, w, h, text, { fill = C.emeraldSoft, border = C.emeraldBorder, color = C.forest, fontSize = 8.5 } = {}) {
  slide.addShape(pptx.ShapeType.roundRect, {
    x,
    y,
    w,
    h,
    rectRadius: 0.45,
    fill: { color: fill },
    line: border ? { color: border, width: 0.6 } : { type: 'none' },
  });
  slide.addText(text, {
    x,
    y,
    w,
    h,
    fontFace: MONO,
    fontSize,
    bold: true,
    color,
    align: 'center',
    valign: 'middle',
    margin: 0,
  });
}

function addNumberBadge(slide, x, y, size, label, { fill = C.forest, color = C.white } = {}) {
  slide.addShape(pptx.ShapeType.roundRect, {
    x,
    y,
    w: size,
    h: size,
    rectRadius: 0.22,
    fill: { color: fill },
    line: { type: 'none' },
  });
  slide.addText(label, {
    x,
    y,
    w: size,
    h: size,
    fontFace: MONO,
    fontSize: 11,
    bold: true,
    color,
    align: 'center',
    valign: 'middle',
    margin: 0,
  });
}

function addImageCard(slide, pathImg, x, y, w, h, { borderColor = C.darkBorder, caption, captionDark = false } = {}) {
  const imgH = caption ? h - 0.38 : h;
  slide.addShape(pptx.ShapeType.roundRect, {
    x,
    y,
    w,
    h,
    rectRadius: 0.08,
    fill: { color: captionDark ? C.darkSecondary : C.white },
    line: { color: borderColor, width: 1 },
  });
  slide.addImage({
    path: pathImg,
    x: x + 0.06,
    y: y + 0.06,
    w: w - 0.12,
    h: imgH - 0.1,
    sizing: { type: 'cover', w: w - 0.12, h: imgH - 0.1 },
    rounding: false,
  });
  if (caption) {
    slide.addText(caption, {
      x: x + 0.14,
      y: y + imgH,
      w: w - 0.28,
      h: 0.32,
      fontFace: FONT,
      fontSize: 9,
      italic: true,
      color: captionDark ? C.darkMuted : C.muted,
      valign: 'middle',
      margin: 0,
    });
  }
}

// ===========================================================================
// SLIDE 1 — TITLE (Dark Hero)
// ===========================================================================
{
  const s = pptx.addSlide();
  s.background = { color: C.darkBg };

  // Subtle decorative forest-emerald bar on left edge
  s.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 0.14, h: 7.5, fill: { color: C.brightEmerald }, line: { type: 'none' } });
  // Soft atmospheric accent block behind right image
  s.addShape(pptx.ShapeType.roundRect, {
    x: 7.2,
    y: 0.9,
    w: 5.55,
    h: 5.35,
    rectRadius: 0.1,
    fill: { color: C.darkSecondary },
    line: { color: C.darkBorder, width: 1 },
  });

  // Top brand lockup
  addWordmark(s, 0.72, 0.65, true, 0.42);
  addPillBadge(s, 0.72, 1.55, 3.65, 0.32, 'AI FOR EVERY CITIZEN  ·  HACKATHON PITCH', {
    fill: '183629',
    border: '2E6B50',
    color: C.brightEmeraldSoft,
    fontSize: 8.5,
  });

  // Hero Headline
  s.addText('EcoConnect AI', {
    x: 0.72,
    y: 2.08,
    w: 6.1,
    h: 1.0,
    fontFace: FONT,
    fontSize: 48,
    bold: true,
    color: C.darkText,
    margin: 0,
  });
  s.addText('AI-Powered Community Waste Management\nand Recycling Assistant', {
    x: 0.72,
    y: 3.1,
    w: 6.0,
    h: 0.92,
    fontFace: FONT,
    fontSize: 19,
    color: C.darkMuted,
    lineSpacingMultiple: 1.18,
    margin: 0,
  });

  // Tagline accent rule
  s.addShape(pptx.ShapeType.rect, { x: 0.72, y: 4.25, w: 1.1, h: 0.055, fill: { color: C.brightEmerald }, line: { type: 'none' } });
  s.addText('Smarter Waste Management. Cleaner Communities.', {
    x: 0.72,
    y: 4.44,
    w: 6.0,
    h: 0.38,
    fontFace: FONT,
    fontSize: 14,
    italic: true,
    bold: true,
    color: C.brightEmeraldSoft,
    margin: 0,
  });

  // Editable Team Metadata Card
  addCard(s, 0.72, 5.25, 6.05, 1.32, { fill: C.darkSecondary, border: C.darkBorder, borderW: 0.85, radius: 0.08 });
  s.addText([
    { text: 'CATEGORY   ', options: { fontFace: MONO, fontSize: 8.5, bold: true, color: C.brightEmerald } },
    { text: 'Civic Tech · Sustainability · Applied AI\n', options: { fontSize: 11, color: C.darkText } },
    { text: 'TEAM       ', options: { fontFace: MONO, fontSize: 8.5, bold: true, color: C.brightEmerald } },
    { text: '[Insert Team Name]  ·  [Member Names]\n', options: { fontSize: 11, color: C.darkText } },
    { text: 'EVENT      ', options: { fontFace: MONO, fontSize: 8.5, bold: true, color: C.brightEmerald } },
    { text: '[Insert Hackathon Name & Date]  ·  Prototype Demo', options: { fontSize: 11, color: C.darkMuted } },
  ], {
    x: 0.96,
    y: 5.4,
    w: 5.65,
    h: 1.05,
    fontFace: FONT,
    lineSpacingMultiple: 1.45,
    valign: 'middle',
    margin: 0,
  });

  // Right Hero Editorial Visual
  addImageCard(s, IMG.hero, 7.36, 1.06, 5.23, 5.03, {
    borderColor: C.darkBorderStrong,
    caption: 'Illustrative visual: community members sorting recyclables and compostables.',
    captionDark: true,
  });

  // Scope mini-strip at bottom right
  s.addText('4 Connected Roles   ·   4 Languages (EN / தமிழ் / తెలుగు / हिन्दी)   ·   Verified-Only Impact', {
    x: 7.2,
    y: 6.38,
    w: 5.55,
    h: 0.3,
    fontFace: MONO,
    fontSize: 8.2,
    color: C.darkMuted,
    align: 'center',
    margin: 0,
  });

  s.addNotes(
    'Opening (20–30 sec): Welcome judges. Introduce EcoConnect AI — an AI-powered community waste management and recycling assistant built under the theme "AI for Every Citizen." Emphasize that it is a connected community platform linking everyday citizens, waste collectors, recycling centres, and administrators — not just an informational website. Remind team to replace the placeholder team name, member names, and hackathon date before presenting.'
  );
}

// ===========================================================================
// SLIDE 2 — THE PROBLEM
// ===========================================================================
{
  const s = pptx.addSlide();
  addSlideChrome(s, {
    slideNum: 2,
    eyebrow: '01  ·  The Problem',
    title: 'Citizens want to recycle right—but the system makes it hard.',
    subtitle: 'Daily household waste decisions fail not from apathy, but from confusion, language barriers, and fragmented local workflows.',
  });

  const problems = [
    {
      num: '01',
      title: 'Confusing Waste Segregation',
      body: 'Mixed plastics, coated cartons, multi-layer wrappers, and e-waste look similar. Most citizens cannot tell which bin accepts an item or how to prepare it.',
      tag: 'At the household bin',
      accent: C.forest,
    },
    {
      num: '02',
      title: 'Invisible Contamination Risk',
      body: 'A recyclable material (like cardboard or PET) soaked in grease or food residue can contaminate clean batches—yet generic guides rarely separate material from condition.',
      tag: 'Quality breakdown',
      accent: C.amberText,
    },
    {
      num: '03',
      title: 'Hard-to-Find Disposal Info',
      body: 'Guidance is rarely available in local languages (Tamil, Telugu, Hindi) or voice-friendly formats. Residents also struggle to locate active drop-off facilities for tricky items.',
      tag: 'Access & language gap',
      accent: C.emerald,
    },
    {
      num: '04',
      title: 'Fragmented Local Systems',
      body: 'Pickup requests, dumping complaints, collector handovers, and recycling centre records live in silos—creating zero visibility into what was actually recycled.',
      tag: 'Accountability gap',
      accent: C.redText,
    },
  ];

  const cardW = 5.88;
  const cardH = 2.02;
  const gapX = 0.37;
  const gapY = 0.28;
  const startX = 0.6;
  const startY = 1.72;

  problems.forEach((p, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = startX + col * (cardW + gapX);
    const y = startY + row * (cardH + gapY);

    addCard(s, x, y, cardW, cardH, { fill: C.white, border: C.border });
    // Left vertical color bar
    s.addShape(pptx.ShapeType.rect, { x, y: y + 0.22, w: 0.08, h: cardH - 0.44, fill: { color: p.accent }, line: { type: 'none' } });
    addNumberBadge(s, x + 0.28, y + 0.28, 0.46, p.num, { fill: C.emeraldSoft, color: C.forest });
    addPillBadge(s, x + cardW - 1.98, y + 0.33, 1.74, 0.28, p.tag.toUpperCase(), {
      fill: C.surfaceMuted,
      border: C.border,
      color: C.muted,
      fontSize: 7.5,
    });
    s.addText(p.title, {
      x: x + 0.9,
      y: y + 0.3,
      w: 2.9,
      h: 0.42,
      fontFace: FONT,
      fontSize: 15.5,
      bold: true,
      color: C.ink,
      valign: 'middle',
      margin: 0,
    });
    s.addText(p.body, {
      x: x + 0.28,
      y: y + 0.94,
      w: cardW - 0.56,
      h: 0.88,
      fontFace: FONT,
      fontSize: 12.2,
      color: C.muted,
      lineSpacingMultiple: 1.32,
      margin: 0,
    });
  });

  // Bottom synthesis banner (no invented statistics!)
  addCard(s, 0.6, 6.18, 12.13, 0.66, { fill: C.forest, border: null, radius: 0.08 });
  s.addText([
    { text: 'CORE INSIGHT:  ', options: { fontFace: MONO, fontSize: 10, bold: true, color: C.brightEmeraldSoft } },
    { text: 'Better recycling does not start at the landfill—it starts with clear guidance at home and accountable handovers through verification.', options: { fontSize: 12.5, bold: true, color: C.white } },
  ], { x: 0.86, y: 6.18, w: 11.6, h: 0.66, valign: 'middle', margin: 0 });

  s.addNotes(
    'Problem Statement (40 sec): Walk judges through the four everyday friction points citizens encounter. Highlight #2 — material vs. contamination — because most sorting guides ignore whether an item is actually clean enough to recycle. Also emphasize language barriers and fragmented collection tracking without quoting any unverified national statistics.'
  );
}

// ===========================================================================
// SLIDE 3 — WHY EXISTING APPROACHES FALL SHORT
// ===========================================================================
{
  const s = pptx.addSlide();
  addSlideChrome(s, {
    slideNum: 3,
    eyebrow: '02  ·  Gap Analysis',
    title: 'Disconnected tools leave a wide gap between sorting and verified recycling.',
    subtitle: 'Traditional awareness campaigns and standalone apps address isolated pieces instead of the full citizen-to-centre loop.',
  });

  const headers = [
    { text: 'Capability', options: { fill: { color: C.forest }, color: C.white, bold: true, align: 'left' } },
    { text: 'Printed Guides\n& Bin Labels', options: { fill: { color: C.surfaceMuted }, color: C.ink, bold: true, align: 'center' } },
    { text: 'Generic AI\nChatbots', options: { fill: { color: C.surfaceMuted }, color: C.ink, bold: true, align: 'center' } },
    { text: 'Standalone\nPickup Apps', options: { fill: { color: C.surfaceMuted }, color: C.ink, bold: true, align: 'center' } },
    { text: 'EcoConnect AI\n(Our Prototype)', options: { fill: { color: C.emerald }, color: C.white, bold: true, align: 'center' } },
  ];

  const rows = [
    ['Item-level material + contamination check', '—', 'Partial', '—', '✓  Separated'],
    ['Honest confidence & user correction', '—', 'Rare', '—', '✓  Built-in'],
    ['Multilingual + voice-first UX (4 langs)', 'Limited', 'Varies', 'Limited', '✓  EN/TA/TE/HI'],
    ['Live map locator for nearby centres', '—', '—', 'Partial', '✓  Google Maps'],
    ['Citizen → Collector → Centre workflow', '—', '—', 'Partial', '✓  4 Roles'],
    ['Community issue reporting + photos', '—', '—', '—', '✓  Admin Review'],
    ['Verified-only recycling impact ledger', '—', '—', 'Rare', '✓  Enforced'],
  ];

  const tableRows = [
    headers,
    ...rows.map((r, rIdx) => {
      const bg = rIdx % 2 === 0 ? C.white : C.canvas;
      return [
        { text: r[0], options: { fill: { color: bg }, color: C.ink, bold: true, align: 'left' } },
        { text: r[1], options: { fill: { color: bg }, color: r[1] === '—' ? C.subtle : C.amberText, align: 'center' } },
        { text: r[2], options: { fill: { color: bg }, color: r[2] === '—' ? C.subtle : C.amberText, align: 'center' } },
        { text: r[3], options: { fill: { color: bg }, color: r[3] === '—' ? C.subtle : C.amberText, align: 'center' } },
        { text: r[4], options: { fill: { color: rIdx % 2 === 0 ? C.emeraldSoft : 'DCF0E6' }, color: C.forest, bold: true, align: 'center' } },
      ];
    }),
  ];

  s.addTable(tableRows, {
    x: 0.6,
    y: 1.72,
    w: 12.13,
    colW: [3.95, 1.95, 1.95, 1.95, 2.33],
    rowH: [0.62, 0.48, 0.48, 0.48, 0.48, 0.48, 0.48, 0.48],
    fontFace: FONT,
    fontSize: 11,
    valign: 'middle',
    border: { type: 'solid', pt: 0.75, color: C.border },
    margin: [0.06, 0.12, 0.06, 0.12],
  });

  // Bottom 3 concise gap takeaways
  const gaps = [
    { label: 'STATIC AWARENESS', text: 'Printed posters cannot adapt to mixed packaging, oily cartons, or local drop-off availability.' },
    { label: 'NO VERIFICATION LOOP', text: 'Estimating weights from user clicks alone overstates recycling and erodes community trust.' },
    { label: 'HIGH FRICTION TO ACT', text: 'Switching between search engines, chat apps, and phone calls causes citizens to give up.' },
  ];
  gaps.forEach((g, i) => {
    const gx = 0.6 + i * 4.14;
    addCard(s, gx, 5.95, 3.85, 0.88, { fill: C.white, border: C.border });
    s.addText(g.label, { x: gx + 0.2, y: 6.06, w: 3.45, h: 0.24, fontFace: MONO, fontSize: 8.5, bold: true, color: C.redText, margin: 0 });
    s.addText(g.text, { x: gx + 0.2, y: 6.3, w: 3.45, h: 0.46, fontFace: FONT, fontSize: 10, color: C.muted, lineSpacingMultiple: 1.18, margin: 0 });
  });

  s.addNotes(
    'Gap Analysis (35 sec): This matrix compares broad categories of existing approaches—without attacking any named brand. Static flyers cannot judge condition; generic AI chatbots cannot schedule pickups or verify recycling; standalone pickup apps rarely include contamination-aware guidance or regional-language voice UX. EcoConnect AI closes the full loop.'
  );
}

// ===========================================================================
// SLIDE 4 — OUR SOLUTION (Hub-and-Spoke Ecosystem Diagram)
// ===========================================================================
{
  const s = pptx.addSlide();
  addSlideChrome(s, {
    slideNum: 4,
    eyebrow: '03  ·  Our Solution',
    title: 'One connected ecosystem linking citizens to verified recycling.',
    subtitle: 'EcoConnect AI pairs practical AI guidance with role-based workflows across all four stakeholders in a community.',
  });

  // Left Canvas: Vector Hub-and-Spoke Diagram
  addCard(s, 0.6, 1.68, 7.35, 5.1, { fill: C.white, border: C.border });
  s.addText('4-ROLE ACCOUNTABLE ECOSYSTEM', {
    x: 0.86,
    y: 1.88,
    w: 4.5,
    h: 0.24,
    fontFace: MONO,
    fontSize: 8.5,
    bold: true,
    color: C.emerald,
    margin: 0,
  });

  // Connector lines from center hub (cx=4.28, cy=4.3)
  const cx = 4.28;
  const cy = 4.32;
  const spokes = [
    { x: 0.92, y: 2.38, w: 2.42, h: 1.38, title: 'Citizens', tag: 'ROLE 01', text: 'Scan waste, ask in 4 languages, find centres, request pickups & report issues.', lx: 3.34, ly: 3.25, lw: 0.65, lh: 0.55 },
    { x: 5.22, y: 2.38, w: 2.42, h: 1.38, title: 'Waste Collectors', tag: 'ROLE 02', text: 'Accept pending requests, update transit status & log facility handovers.', lx: 4.58, ly: 3.25, lw: 0.64, lh: 0.55 },
    { x: 0.92, y: 5.06, w: 2.42, h: 1.38, title: 'Recycling Centres', tag: 'ROLE 03', text: 'Weigh delivered loads, verify recycled mass & publish public snapshots.', lx: 3.34, ly: 4.86, lw: 0.65, lh: 0.55 },
    { x: 5.22, y: 5.06, w: 2.42, h: 1.38, title: 'Community Admins', tag: 'ROLE 04', text: 'Review issue reports, verify facilities, approve roles & audit data integrity.', lx: 4.58, ly: 4.86, lw: 0.64, lh: 0.55 },
  ];

  spokes.forEach((sp) => {
    const startX = sp.x < cx ? sp.x + sp.w : sp.x;
    const startY = sp.y + sp.h / 2;
    s.addShape(pptx.ShapeType.line, {
      x: Math.min(startX, cx),
      y: Math.min(startY, cy),
      w: Math.abs(cx - startX),
      h: Math.abs(cy - startY),
      line: { color: C.emeraldBorder, width: 2, dashType: 'dash' },
      flipV: startY > cy && startX < cx || startY < cy && startX > cx,
    });
  });

  // Outer Role Cards
  spokes.forEach((sp) => {
    addCard(s, sp.x, sp.y, sp.w, sp.h, { fill: C.canvas, border: C.borderStrong });
    s.addText(sp.tag, { x: sp.x + 0.16, y: sp.y + 0.14, w: 1.2, h: 0.2, fontFace: MONO, fontSize: 7.5, bold: true, color: C.emerald, margin: 0 });
    s.addText(sp.title, { x: sp.x + 0.16, y: sp.y + 0.34, w: sp.w - 0.32, h: 0.3, fontFace: FONT, fontSize: 13, bold: true, color: C.ink, margin: 0 });
    s.addText(sp.text, { x: sp.x + 0.16, y: sp.y + 0.66, w: sp.w - 0.32, h: 0.6, fontFace: FONT, fontSize: 9.8, color: C.muted, lineSpacingMultiple: 1.22, margin: 0 });
  });

  // Center Hub Circle
  s.addShape(pptx.ShapeType.ellipse, {
    x: cx - 0.96,
    y: cy - 0.96,
    w: 1.92,
    h: 1.92,
    fill: { color: C.emeraldSoft },
    line: { color: C.emeraldBorder, width: 1.5 },
  });
  s.addShape(pptx.ShapeType.ellipse, {
    x: cx - 0.8,
    y: cy - 0.8,
    w: 1.6,
    h: 1.6,
    fill: { color: C.forest },
    line: { color: C.brightEmerald, width: 2 },
  });
  addLogoMark(s, cx - 0.2, cy - 0.48, 0.4, true);
  s.addText('EcoConnect\nAI Core', {
    x: cx - 0.72,
    y: cy - 0.02,
    w: 1.44,
    h: 0.56,
    fontFace: FONT,
    fontSize: 12,
    bold: true,
    color: C.white,
    align: 'center',
    valign: 'middle',
    margin: 0,
  });

  // Right Column: 4 Value Pillars
  s.addText('DESIGN PRINCIPLES', { x: 8.28, y: 1.72, w: 4.4, h: 0.24, fontFace: MONO, fontSize: 8.5, bold: true, color: C.emerald, margin: 0 });
  const pillars = [
    { num: '1', title: 'Citizen-First & Inclusive', desc: 'Simple language, Tamil / Telugu / Hindi / English consistency, voice I/O, text scaling, high contrast, and Light/Dark Mode.' },
    { num: '2', title: 'Honest, Safe AI', desc: 'Never claims certainty from blurry photos or marks heavily soiled material as recyclable. Citizens can correct any prediction.' },
    { num: '3', title: 'Role-Based Accountability', desc: 'Dedicated Firestore-enforced portals for Citizens, Collectors, Recycling Centres, and Admins.' },
    { num: '4', title: 'Verified-Only Reporting', desc: 'Pending estimates and AI scan logs never inflate official community recycled weights.' },
  ];

  pillars.forEach((p, idx) => {
    const py = 2.08 + idx * 1.22;
    addCard(s, 8.28, py, 4.45, 1.06, { fill: C.white, border: C.border });
    addNumberBadge(s, 8.48, py + 0.3, 0.42, p.num, { fill: C.forest, color: C.white });
    s.addText(p.title, { x: 9.04, y: py + 0.14, w: 3.52, h: 0.28, fontFace: FONT, fontSize: 12.8, bold: true, color: C.ink, margin: 0 });
    s.addText(p.desc, { x: 9.04, y: py + 0.44, w: 3.52, h: 0.54, fontFace: FONT, fontSize: 9.8, color: C.muted, lineSpacingMultiple: 1.22, margin: 0 });
  });

  s.addNotes(
    'Our Solution (40 sec): Present EcoConnect AI as a shared hub connecting four distinct roles—citizens, waste collectors, recycling centres, and administrators. Each role sees only the permissions and tasks meant for them via Firebase role-based rules. Highlight the four principles on the right—especially honest AI and verified-only impact.'
  );
}

// ===========================================================================
// SLIDE 5 — HOW ECOCONNECT AI WORKS (End-to-End Flow)
// ===========================================================================
{
  const s = pptx.addSlide();
  addSlideChrome(s, {
    slideNum: 5,
    eyebrow: '04  ·  End-to-End Workflow',
    title: 'From household item to verified recycling—in five traceable steps.',
    subtitle: 'Every transition is tracked cleanly in Cloud Firestore, keeping unverified estimates separated from confirmed recycled mass.',
  });

  const steps = [
    { num: '01', role: 'CITIZEN', title: 'Identify', desc: 'Snap or upload an item photo. Get separated material, condition, contamination & disposal guidance.', status: 'AI Estimate', statusBg: C.amberBg, statusColor: C.amberText, statusBorder: C.amberBorder },
    { num: '02', role: 'CITIZEN', title: 'Prepare & Ask', desc: 'Follow prep steps (rinse, flatten, separate batteries) or ask the voice-enabled AI in 4 languages.', status: 'Self-Prep', statusBg: C.surfaceMuted, statusColor: C.muted, statusBorder: C.border },
    { num: '03', role: 'CITIZEN', title: 'Request / Drop Off', desc: 'Book doorstep pickup with material tags & estimated weight, or locate a centre on Google Maps.', status: 'Pending', statusBg: C.amberBg, statusColor: C.amberText, statusBorder: C.amberBorder },
    { num: '04', role: 'COLLECTOR', title: 'Collect & Deliver', desc: 'Assigned collector moves status from Accepted → In Transit → Collected upon facility handover.', status: 'Awaiting Weighing', statusBg: C.violetBg, statusColor: C.violetText, statusBorder: C.violetBorder },
    { num: '05', role: 'CENTRE', title: 'Weigh & Verify', desc: 'Facility records actual weighed kg and publishes anonymized community impact totals.', status: 'Verified ✓', statusBg: C.emeraldSoft, statusColor: C.forest, statusBorder: C.emeraldBorder },
  ];

  const sw = 2.21;
  const gap = 0.27;
  const sy = 1.85;
  steps.forEach((st, i) => {
    const sx = 0.6 + i * (sw + gap);
    addCard(s, sx, sy, sw, 2.75, {
      fill: i === 4 ? C.emeraldSoft : C.white,
      border: i === 4 ? C.emerald : C.border,
      borderW: i === 4 ? 1.4 : 0.85,
    });
    addNumberBadge(s, sx + 0.18, sy + 0.2, 0.42, st.num, { fill: i === 4 ? C.forest : C.emerald, color: C.white });
    s.addText(st.role, { x: sx + 0.68, y: sy + 0.3, w: 1.35, h: 0.22, fontFace: MONO, fontSize: 7.5, bold: true, color: C.muted, margin: 0 });
    s.addText(st.title, { x: sx + 0.18, y: sy + 0.8, w: sw - 0.36, h: 0.34, fontFace: FONT, fontSize: 14, bold: true, color: C.ink, margin: 0 });
    s.addText(st.desc, { x: sx + 0.18, y: sy + 1.18, w: sw - 0.36, h: 1.0, fontFace: FONT, fontSize: 10, color: C.muted, lineSpacingMultiple: 1.24, margin: 0 });
    addPillBadge(s, sx + 0.18, sy + 2.28, sw - 0.36, 0.29, st.status, { fill: st.statusBg, border: st.statusBorder, color: st.statusColor, fontSize: 7.6 });

    if (i < steps.length - 1) {
      s.addShape(pptx.ShapeType.rightArrow, {
        x: sx + sw + 0.04,
        y: sy + 1.22,
        w: 0.19,
        h: 0.22,
        fill: { color: i === 3 ? C.forest : C.emeraldBorder },
        line: { type: 'none' },
      });
    }
  });

  // Honest Accounting Gate Line
  s.addShape(pptx.ShapeType.rect, { x: 0.6, y: 4.82, w: 9.65, h: 0.34, fill: { color: C.amberBg }, line: { color: C.amberBorder, width: 0.75 } });
  s.addText('STEPS 01–04  ·  UNVERIFIED / IN-PROGRESS  (NEVER COUNTED AS RECYCLED WASTE)', {
    x: 0.7, y: 4.82, w: 9.45, h: 0.34, fontFace: MONO, fontSize: 8.2, bold: true, color: C.amberText, align: 'center', valign: 'middle', margin: 0,
  });
  s.addShape(pptx.ShapeType.rect, { x: 10.42, y: 4.82, w: 2.31, h: 0.34, fill: { color: C.forest }, line: { type: 'none' } });
  s.addText('STEP 05  ·  VERIFIED', {
    x: 10.42, y: 4.82, w: 2.31, h: 0.34, fontFace: MONO, fontSize: 8.2, bold: true, color: C.white, align: 'center', valign: 'middle', margin: 0,
  });

  // Bottom Context Strip + Editorial Collection Van Photo
  addCard(s, 0.6, 5.38, 8.78, 1.4, { fill: C.white, border: C.border });
  s.addText('PARALLEL COMMUNITY LOOP:  ISSUE REPORTING', {
    x: 0.86, y: 5.54, w: 5.5, h: 0.24, fontFace: MONO, fontSize: 8.5, bold: true, color: C.emerald, margin: 0,
  });
  s.addText('Spot illegal dumping, overflowing bins, hazardous spills, or blocked drains?', {
    x: 0.86, y: 5.82, w: 8.2, h: 0.3, fontFace: FONT, fontSize: 13.5, bold: true, color: C.ink, margin: 0,
  });
  s.addText('Citizens submit categorized reports with location and optional compressed photo evidence. Administrators review, update status (Submitted → In Review → Resolved), and keep track of neighborhood cleanup needs directly inside the same platform.', {
    x: 0.86, y: 6.14, w: 8.2, h: 0.54, fontFace: FONT, fontSize: 10.5, color: C.muted, lineSpacingMultiple: 1.24, margin: 0,
  });

  addImageCard(s, IMG.van, 9.58, 5.38, 3.15, 1.4, { borderColor: C.border });

  s.addNotes(
    'User Journey (40 sec): Walk left-to-right across the five steps. Point directly at the amber-versus-green gate bar beneath the cards: steps 1 through 4 never enter official recycling totals. Only when a recycling centre weighs the load in Step 5 does it become verified impact. Also note the parallel community issue reporting loop below.'
  );
}

// ===========================================================================
// SLIDE 6 — CORE FEATURES (6 Integrated Modules)
// ===========================================================================
{
  const s = pptx.addSlide();
  addSlideChrome(s, {
    slideNum: 6,
    eyebrow: '05  ·  Core Features',
    title: 'Six integrated modules built for everyday community use.',
    subtitle: 'All modules are implemented in the working EcoConnect AI prototype with consistent Light/Dark Mode and 4-language navigation.',
  });

  const features = [
    {
      num: '01',
      title: 'AI Waste Scanner',
      desc: 'Photo upload or camera capture with 4-stage analysis: material, condition, contamination & disposal guidance—plus user correction and saved scan log.',
      meta: 'Gemini Vision · Server-side',
    },
    {
      num: '02',
      title: 'Multilingual AI Assistant',
      desc: 'Waste-focused Q&A in English, Tamil (தமிழ்), Telugu (తెలుగు), and Hindi (हिन्दी) with browser voice input, read-aloud replies & local chat history.',
      meta: '4 Languages · Voice I/O',
    },
    {
      num: '03',
      title: 'Recycling Centre Locator',
      desc: 'Live Google Maps search by city, postcode, or "Near Me" plus material filtering and a community directory that clearly marks verified vs. sample entries.',
      meta: 'Google Maps Places API',
    },
    {
      num: '04',
      title: 'Waste Collection Management',
      desc: 'Doorstep pickup booking with material tags, quantity, and location. Live tracking across Pending, Accepted, In Transit, Completed & Cancelled.',
      meta: 'Citizen + Collector Portals',
    },
    {
      num: '05',
      title: 'Community Issue Reporting',
      desc: 'Categorized issue reporting with optional compressed photo attachments, location details, citizen tracking, and an Admin review console.',
      meta: 'Subcollection Thumbnails',
    },
    {
      num: '06',
      title: 'Environmental Impact Dashboard',
      desc: 'Separates verified recycled waste from unverified estimates, shows category breakdowns, 6-month trends, participation & live CO₂e methodology.',
      meta: 'Zero-PII Public Snapshots',
    },
  ];

  const fw = 3.85;
  const fh = 2.28;
  const fxGap = 0.29;
  const fyGap = 0.3;

  features.forEach((f, idx) => {
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    const x = 0.6 + col * (fw + fxGap);
    const y = 1.72 + row * (fh + fyGap);

    addCard(s, x, y, fw, fh, { fill: C.white, border: C.border });
    // Top thin forest highlight
    s.addShape(pptx.ShapeType.rect, { x: x + 0.22, y, w: 0.9, h: 0.055, fill: { color: C.emerald }, line: { type: 'none' } });
    addNumberBadge(s, x + 0.22, y + 0.24, 0.42, f.num, { fill: C.emeraldSoft, color: C.forest });
    addPillBadge(s, x + fw - 1.32, y + 0.29, 1.1, 0.26, 'IMPLEMENTED', {
      fill: C.emeraldSoft,
      border: C.emeraldBorder,
      color: C.forest,
      fontSize: 6.8,
    });
    s.addText(f.title, {
      x: x + 0.22,
      y: y + 0.78,
      w: fw - 0.44,
      h: 0.34,
      fontFace: FONT,
      fontSize: 14.5,
      bold: true,
      color: C.ink,
      margin: 0,
    });
    s.addText(f.desc, {
      x: x + 0.22,
      y: y + 1.14,
      w: fw - 0.44,
      h: 0.74,
      fontFace: FONT,
      fontSize: 10.2,
      color: C.muted,
      lineSpacingMultiple: 1.24,
      margin: 0,
    });
    s.addShape(pptx.ShapeType.line, { x: x + 0.22, y: y + 1.92, w: fw - 0.44, h: 0, line: { color: C.border, width: 0.6 } });
    s.addText(f.meta, {
      x: x + 0.22,
      y: y + 1.98,
      w: fw - 0.44,
      h: 0.22,
      fontFace: MONO,
      fontSize: 8,
      bold: true,
      color: C.emerald,
      margin: 0,
    });
  });

  // Subtle footnote bar for additional role portals
  s.addText('Also included in the prototype:  Citizen Dashboard  ·  Waste Collector Portal  ·  Recycling Centre Verification Portal  ·  Administrator Console  ·  Light & Dark Mode  ·  Accessibility Display Controls', {
    x: 0.6,
    y: 6.62,
    w: 12.13,
    h: 0.26,
    fontFace: FONT,
    fontSize: 9.5,
    color: C.muted,
    align: 'center',
    margin: 0,
  });

  s.addNotes(
    'Core Features (40 sec): Give a brisk tour of the six citizen-facing modules—all working in the current prototype. Mention that supporting role portals (Collector, Recycling Centre, Admin) plus Accessibility Display options (larger text, high contrast, voice read-aloud) and Light/Dark Mode unify the whole experience.'
  );
}

// ===========================================================================
// SLIDE 7 — AI-POWERED INTELLIGENCE
// ===========================================================================
{
  const s = pptx.addSlide();
  addSlideChrome(s, {
    slideNum: 7,
    eyebrow: '06  ·  AI-Powered Intelligence',
    title: 'Honest, four-stage AI analysis—never blind auto-approval.',
    subtitle: 'EcoConnect AI separates base material identification from visible condition and contamination before recommending disposal.',
  });

  // Left: 4-Stage Pipeline Stack
  const stages = [
    { num: '1', label: 'MATERIAL IDENTIFIED', desc: 'Identifies base material (e.g. PET plastic, cardboard, glass, aluminum) separately from cleanliness. Notes resin codes only if legible.', fill: C.white, border: C.border },
    { num: '2', label: 'VISIBLE CONDITION ASSESSMENT', desc: 'Flags physical state (clean/intact, lightly soiled, crushed, wet/greasy, or unverifiable) and calls out hidden surfaces a photo cannot inspect.', fill: C.white, border: C.border },
    { num: '3', label: 'CONTAMINATION ASSESSMENT', desc: 'Checks residue, oil soak, liquids, or mixed layers independently. Uses "unknown" when opaque interiors cannot be seen.', fill: C.amberBg, border: C.amberBorder },
    { num: '4', label: 'DISPOSAL RECOMMENDATION', desc: 'Combines stages 1–3 with prep steps, reasoning, and safety warnings. Heavily contaminated items are NEVER marked accepted recyclable.', fill: C.emeraldSoft, border: C.emerald },
  ];

  stages.forEach((st, i) => {
    const sy = 1.66 + i * 1.1;
    addCard(s, 0.6, sy, 6.72, 0.92, { fill: st.fill, border: st.border, borderW: i >= 2 ? 1.1 : 0.85 });
    addNumberBadge(s, 0.8, sy + 0.25, 0.4, st.num, {
      fill: i === 2 ? C.amberText : C.forest,
      color: C.white,
    });
    s.addText(st.label, { x: 1.36, y: sy + 0.14, w: 5.75, h: 0.24, fontFace: MONO, fontSize: 8.8, bold: true, color: i === 2 ? C.amberText : C.forest, margin: 0 });
    s.addText(st.desc, { x: 1.36, y: sy + 0.39, w: 5.75, h: 0.45, fontFace: FONT, fontSize: 10, color: C.ink, lineSpacingMultiple: 1.18, margin: 0 });

    if (i < stages.length - 1) {
      s.addShape(pptx.ShapeType.downArrow, { x: 3.85, y: sy + 0.93, w: 0.2, h: 0.15, fill: { color: C.emerald }, line: { type: 'none' } });
    }
  });

  // Uncertainty + Citizen Correction Strip
  addCard(s, 0.6, 6.1, 6.72, 0.72, { fill: C.white, border: C.borderStrong });
  s.addText([
    { text: 'CONFIDENCE & HUMAN-IN-THE-LOOP:  ', options: { fontFace: MONO, fontSize: 8.2, bold: true, color: C.emerald } },
    { text: 'Separate confidence levels for material, condition & contamination. Blurry photos downgrade safely; citizens can review and correct any field before saving.', options: { fontSize: 9.8, color: C.muted } },
  ], { x: 0.82, y: 6.1, w: 6.3, h: 0.72, valign: 'middle', lineSpacingMultiple: 1.2, margin: 0 });

  // Right: Editorial Scanner Photo + Prediction vs Verified Box
  addImageCard(s, IMG.scanner, 7.62, 1.66, 5.11, 2.72, {
    borderColor: C.border,
    caption: 'Illustrative household items: plastic, cardboard, aluminum, glass, organics & battery.',
  });

  // Clear Distinction Box
  addCard(s, 7.62, 4.58, 5.11, 2.24, { fill: C.white, border: C.border });
  s.addText('CRITICAL DISTINCTION IN ECOCONNECT AI', {
    x: 7.84, y: 4.74, w: 4.65, h: 0.22, fontFace: MONO, fontSize: 8.2, bold: true, color: C.forest, margin: 0,
  });

  // Left half: AI Prediction
  addCard(s, 7.82, 5.04, 2.28, 1.56, { fill: C.amberBg, border: C.amberBorder });
  s.addText('AI Prediction', { x: 7.96, y: 5.18, w: 2.0, h: 0.26, fontFace: FONT, fontSize: 12, bold: true, color: C.amberText, margin: 0 });
  s.addText('• Advisory guidance only\n• Based on visible pixels\n• Shows uncertainty\n• NEVER counted as\n  verified recycled kg', {
    x: 7.96, y: 5.46, w: 2.0, h: 1.04, fontFace: FONT, fontSize: 9.2, color: C.amberText, lineSpacingMultiple: 1.22, margin: 0,
  });

  // Right half: Verified Outcome
  addCard(s, 10.25, 5.04, 2.28, 1.56, { fill: C.emeraldSoft, border: C.emerald });
  s.addText('Verified Outcome', { x: 10.39, y: 5.18, w: 2.0, h: 0.26, fontFace: FONT, fontSize: 12, bold: true, color: C.forest, margin: 0 });
  s.addText('• Confirmed at facility\n• Actual weighed mass\n• Logged by Centre/Admin\n• ONLY source for official\n  impact dashboards', {
    x: 10.39, y: 5.46, w: 2.0, h: 1.04, fontFace: FONT, fontSize: 9.2, color: C.forest, lineSpacingMultiple: 1.22, margin: 0,
  });

  s.addNotes(
    'AI Intelligence (50 sec): Explain why EcoConnect AI uses structured 4-stage output via the Gemini API instead of a single guess. Give the example of a PET bottle vs. a greasy pizza box—the base material can be recyclable while contamination blocks acceptance. Point out we do NOT claim any invented accuracy percentage; instead, the UI surfaces separate confidence scores, flags uncertainty honestly, and lets citizens correct predictions.'
  );
}

// ===========================================================================
// SLIDE 8 — SYSTEM ARCHITECTURE (Dark Technical Blueprint)
// ===========================================================================
{
  const s = pptx.addSlide();
  addSlideChrome(s, {
    slideNum: 8,
    eyebrow: '07  ·  System Architecture',
    title: 'Secure, scalable architecture with zero exposed AI keys.',
    subtitle: 'Full-stack separation keeps Gemini API keys on the server while Firestore security rules enforce role-based access.',
    dark: true,
  });

  // Layer 1: Client Frontend
  addCard(s, 0.6, 1.72, 3.35, 4.18, { fill: C.darkSecondary, border: C.brightEmerald, borderW: 1.2 });
  addPillBadge(s, 0.82, 1.92, 1.85, 0.26, 'CLIENT LAYER  ·  SPA', { fill: '183629', border: '2E6B50', color: C.brightEmeraldSoft, fontSize: 7.5 });
  s.addText('React 19 + TypeScript', { x: 0.82, y: 2.28, w: 2.9, h: 0.34, fontFace: FONT, fontSize: 15, bold: true, color: C.darkText, margin: 0 });
  s.addText('Vite 8  ·  Tailwind CSS v4', { x: 0.82, y: 2.6, w: 2.9, h: 0.22, fontFace: MONO, fontSize: 8.5, color: C.darkMuted, margin: 0 });

  const clientModules = [
    'Citizen Dashboard & Scanner UI',
    'Multilingual AI Assistant + Voice',
    '4-Language i18n (EN/TA/TE/HI)',
    'Theme (Light/Dark) & A11y Controls',
    'Collector / Centre / Admin Portals',
    'Recharts Impact Visualizations',
  ];
  clientModules.forEach((m, i) => {
    addCard(s, 0.82, 2.96 + i * 0.43, 2.9, 0.35, { fill: C.darkCard, border: C.darkBorder, borderW: 0.7, radius: 0.05 });
    s.addText(m, { x: 0.96, y: 2.96 + i * 0.43, w: 2.65, h: 0.35, fontFace: FONT, fontSize: 9.2, color: C.darkText, valign: 'middle', margin: 0 });
  });

  // Arrows Client -> Backend & Maps & Firebase
  s.addShape(pptx.ShapeType.rightArrow, { x: 4.08, y: 2.55, w: 0.62, h: 0.22, fill: { color: C.brightEmerald }, line: { type: 'none' } });
  s.addText('HTTPS / JSON\n/api/ai/*', { x: 3.96, y: 2.8, w: 0.86, h: 0.4, fontFace: MONO, fontSize: 6.5, color: C.brightEmeraldSoft, align: 'center', margin: 0 });

  s.addShape(pptx.ShapeType.rightArrow, { x: 4.08, y: 4.68, w: 0.62, h: 0.22, fill: { color: '60A5FA' }, line: { type: 'none' } });
  s.addText('Firebase SDK\n& RBAC Rules', { x: 3.96, y: 4.94, w: 0.86, h: 0.4, fontFace: MONO, fontSize: 6.5, color: '93C5FD', align: 'center', margin: 0 });

  // Layer 2 (Top Right): Node.js Backend Proxy + Gemini API
  addCard(s, 4.82, 1.72, 3.65, 2.15, { fill: C.darkSecondary, border: C.darkBorderStrong, borderW: 1 });
  addPillBadge(s, 5.04, 1.9, 2.15, 0.26, 'BACKEND  ·  PORT 3000', { fill: '1A2B42', border: '2D4E7A', color: '93C5FD', fontSize: 7.5 });
  s.addText('Node.js + Express Server', { x: 5.04, y: 2.26, w: 3.2, h: 0.3, fontFace: FONT, fontSize: 14, bold: true, color: C.darkText, margin: 0 });
  s.addText('• POST /api/ai/scan-waste\n• POST /api/ai/assistant\n• Zod request validation & size limits\n• Structured JSON output enforcement\n• Retry & clean error mapping', {
    x: 5.04, y: 2.6, w: 3.2, h: 1.14, fontFace: FONT, fontSize: 9.6, color: C.darkMuted, lineSpacingMultiple: 1.28, margin: 0,
  });

  // Arrow Backend -> Gemini
  s.addShape(pptx.ShapeType.rightArrow, { x: 8.6, y: 2.55, w: 0.62, h: 0.22, fill: { color: C.brightEmerald }, line: { type: 'none' } });
  s.addText('Server Key\n@google/genai', { x: 8.46, y: 2.8, w: 0.9, h: 0.4, fontFace: MONO, fontSize: 6.5, color: C.brightEmeraldSoft, align: 'center', margin: 0 });

  // Gemini API Card
  addCard(s, 9.35, 1.72, 3.38, 2.15, { fill: C.darkCard, border: C.brightEmerald, borderW: 1.1 });
  addPillBadge(s, 9.57, 1.9, 2.1, 0.26, 'AI INTELLIGENCE LAYER', { fill: '183629', border: '2E6B50', color: C.brightEmeraldSoft, fontSize: 7.5 });
  s.addText('Google Gemini API', { x: 9.57, y: 2.26, w: 2.95, h: 0.3, fontFace: FONT, fontSize: 14, bold: true, color: C.darkText, margin: 0 });
  s.addText('• Multimodal vision analysis\n• Strict 4-stage JSON schema\n• Conservative confidence logic\n• Multilingual waste Q&A (4 langs)\n• No client-side API exposure', {
    x: 9.57, y: 2.6, w: 2.95, h: 1.14, fontFace: FONT, fontSize: 9.6, color: C.darkMuted, lineSpacingMultiple: 1.28, margin: 0,
  });

  // Layer 3 (Bottom Mid): Firebase Auth + Cloud Firestore
  addCard(s, 4.82, 4.08, 4.45, 1.82, { fill: C.darkSecondary, border: C.darkBorderStrong, borderW: 1 });
  addPillBadge(s, 5.04, 4.26, 2.35, 0.26, 'AUTH & DATABASE  ·  FIREBASE', { fill: '332914', border: '7D6124', color: 'FCD34D', fontSize: 7.3 });
  s.addText('Firebase Auth + Cloud Firestore', { x: 5.04, y: 4.58, w: 4.0, h: 0.28, fontFace: FONT, fontSize: 13.5, bold: true, color: C.darkText, margin: 0 });
  s.addText('Google Sign-In  ·  Role-based security rules (firestore.rules)', { x: 5.04, y: 4.86, w: 4.0, h: 0.2, fontFace: MONO, fontSize: 7.6, color: C.darkMuted, margin: 0 });
  s.addText('users  ·  waste_listings  ·  recycling_centres\ncollection_requests  ·  community_reports (+attachments)\nimpact_records  ·  community_impact (zero-PII)  ·  role_requests', {
    x: 5.04, y: 5.14, w: 4.0, h: 0.65, fontFace: MONO, fontSize: 7.7, color: C.brightEmeraldSoft, lineSpacingMultiple: 1.4, margin: 0,
  });

  // Layer 4 (Bottom Right): Google Maps Platform
  addCard(s, 9.48, 4.08, 3.25, 1.82, { fill: C.darkSecondary, border: C.darkBorderStrong, borderW: 1 });
  addPillBadge(s, 9.7, 4.26, 2.25, 0.26, 'LOCATION  ·  MAPS SDK', { fill: '14302D', border: '266A62', color: '5EEAD4', fontSize: 7.3 });
  s.addText('Google Maps Platform', { x: 9.7, y: 4.58, w: 2.8, h: 0.28, fontFace: FONT, fontSize: 13.5, bold: true, color: C.darkText, margin: 0 });
  s.addText('• @vis.gl/react-google-maps\n• Places text & nearby search\n• Interactive Light/Dark map pins\n• Directions & facility details', {
    x: 9.7, y: 4.92, w: 2.8, h: 0.88, fontFace: FONT, fontSize: 9.5, color: C.darkMuted, lineSpacingMultiple: 1.25, margin: 0,
  });

  // Bottom Security & Privacy Strip
  const secPills = [
    'Server-Only Gemini Key',
    'Zod Input Validation',
    'Role-Based Firestore Rules',
    'Zero-PII Public Impact Snapshots',
    'Local Browser Speech API',
  ];
  secPills.forEach((txt, i) => {
    addPillBadge(s, 0.6 + i * 2.46, 6.26, 2.28, 0.42, txt, {
      fill: C.darkCard,
      border: C.darkBorderStrong,
      color: C.darkText,
      fontSize: 7.8,
    });
  });

  s.addNotes(
    'System Architecture (45 sec): Walk judges through the three layers. Left: React 19 + TypeScript SPA with multilingual UI, voice, and Light/Dark Mode. Top right: Node.js/Express backend validates uploads with Zod and calls the Gemini API server-side so no secret keys ever reach the browser. Bottom: Firebase Auth + Cloud Firestore enforce role-based access, with zero-PII aggregate snapshots for public community metrics, while Google Maps Platform powers live centre discovery.'
  );
}

// ===========================================================================
// SLIDE 9 — TECHNOLOGY STACK
// ===========================================================================
{
  const s = pptx.addSlide();
  addSlideChrome(s, {
    slideNum: 9,
    eyebrow: '08  ·  Technology Stack',
    title: 'Modern, proven tools chosen for reliability, speed, and accessibility.',
    subtitle: 'Every dependency in EcoConnect AI serves a specific product or security requirement—no unnecessary complexity.',
  });

  const stackRows = [
    [
      { text: 'Layer', options: { fill: { color: C.forest }, color: C.white, bold: true } },
      { text: 'Selected Technologies', options: { fill: { color: C.forest }, color: C.white, bold: true } },
      { text: 'Purpose in EcoConnect AI', options: { fill: { color: C.forest }, color: C.white, bold: true } },
      { text: 'Why Chosen', options: { fill: { color: C.forest }, color: C.white, bold: true } },
    ],
    ['Frontend UI', 'React 19, TypeScript,\nVite 8, Tailwind CSS v4', 'Responsive SPA, 4 role dashboards, Light/Dark Mode & A11y display controls', 'Strong typing, fast builds, consistent design tokens & maintainability'],
    ['Backend API', 'Node.js, Express,\nZod, dotenv', 'Serves SPA + proxies /api/ai/* routes with payload checks & validation', 'Keeps secret API keys off the client & handles schema validation cleanly'],
    ['AI & Reasoning', 'Google Gemini API\n(@google/genai SDK)', 'Multimodal waste scanner (4-stage JSON) & multilingual waste assistant', 'Strong vision + regional language fluency with structured JSON schemas'],
    ['Auth & Database', 'Firebase Auth &\nCloud Firestore', 'Google Sign-In, role-based access, real-time collections & snapshots', 'Rapid real-time sync, serverless scaling & strict rule-level permissions'],
    ['Maps & Location', 'Google Maps Platform\n(@vis.gl/react-google-maps)', 'Interactive map pins, Places search, Near Me & facility directions', 'Reliable real-world facility data, dark/light map themes & native UX'],
    ['Data Viz & UX', 'Recharts, Lucide Icons,\nWeb Speech API, i18n', 'Verified impact charts, 4-language dictionaries, voice input & read-aloud', 'Accessible zero-dependency browser speech + clean responsive charts'],
  ].map((row, idx) => {
    if (idx === 0) return row;
    const bg = idx % 2 === 1 ? C.white : C.canvas;
    return [
      { text: row[0], options: { fill: { color: C.emeraldSoft }, color: C.forest, bold: true, fontFace: MONO, fontSize: 9.5 } },
      { text: row[1], options: { fill: { color: bg }, color: C.ink, bold: true, fontSize: 10.5 } },
      { text: row[2], options: { fill: { color: bg }, color: C.muted, fontSize: 10.2 } },
      { text: row[3], options: { fill: { color: bg }, color: C.muted, fontSize: 10.2 } },
    ];
  });

  s.addTable(stackRows, {
    x: 0.6,
    y: 1.72,
    w: 12.13,
    colW: [1.85, 2.75, 3.88, 3.65],
    rowH: [0.48, 0.72, 0.72, 0.72, 0.72, 0.72, 0.72],
    fontFace: FONT,
    fontSize: 10.5,
    valign: 'middle',
    border: { type: 'solid', pt: 0.75, color: C.border },
    margin: [0.06, 0.12, 0.06, 0.12],
  });

  // Bottom engineering standard note
  addCard(s, 0.6, 6.26, 12.13, 0.56, { fill: C.white, border: C.emeraldBorder });
  s.addText([
    { text: 'BUILD & QUALITY:  ', options: { fontFace: MONO, fontSize: 8.8, bold: true, color: C.emerald } },
    { text: 'Full TypeScript checking (tsc --noEmit)  ·  Vite production bundling  ·  Compressed report thumbnails stored in isolated subcollections  ·  Zero hardcoded credentials.', options: { fontSize: 10.5, color: C.ink } },
  ], { x: 0.84, y: 6.26, w: 11.65, h: 0.56, valign: 'middle', margin: 0 });

  s.addNotes(
    'Technology Stack (30 sec): Summarize the stack pragmatically. Judges appreciate knowing WHY each tool was picked—for instance, Express + Zod protects the Gemini key and validates payloads; Firestore subcollections keep issue report lists fast by separating photo thumbnails; Web Speech API gives voice support in regional languages with zero extra backend cost.'
  );
}

// ===========================================================================
// SLIDE 10 — ACTUAL PROTOTYPE (Authentic Empty Device / Browser Mockups)
// ===========================================================================
function addBrowserMockup(slide, x, y, w, h, { url, label, hint, isMobile = false }) {
  // Outer device shell
  addCard(slide, x, y, w, h, { fill: C.white, border: C.borderStrong, borderW: 1.2, radius: 0.09 });
  // Top chrome bar
  const barH = isMobile ? 0.28 : 0.34;
  slide.addShape(pptx.ShapeType.rect, {
    x: x + 0.01,
    y: y + 0.01,
    w: w - 0.02,
    h: barH,
    fill: { color: C.surfaceMuted },
    line: { color: C.border, width: 0.5 },
  });
  if (isMobile) {
    // Notch speaker bar
    slide.addShape(pptx.ShapeType.roundRect, { x: x + w / 2 - 0.35, y: y + 0.1, w: 0.7, h: 0.08, rectRadius: 0.5, fill: { color: C.subtle }, line: { type: 'none' } });
  } else {
    // Window control dots
    ['EF4444', 'F59E0B', '10B981'].forEach((dc, i) => {
      slide.addShape(pptx.ShapeType.ellipse, { x: x + 0.14 + i * 0.16, y: y + 0.115, w: 0.095, h: 0.095, fill: { color: dc }, line: { type: 'none' } });
    });
    // URL pill
    slide.addShape(pptx.ShapeType.roundRect, { x: x + 0.68, y: y + 0.075, w: w - 0.84, h: 0.19, rectRadius: 0.4, fill: { color: C.white }, line: { color: C.border, width: 0.5 } });
    slide.addText(url, { x: x + 0.78, y: y + 0.075, w: w - 1.0, h: 0.19, fontFace: MONO, fontSize: 7, color: C.subtle, valign: 'middle', margin: 0 });
  }

  // Dashed empty screenshot placeholder area (NO fabricated UI!)
  const px = x + 0.14;
  const py = y + barH + 0.12;
  const pw = w - 0.28;
  const ph = h - barH - 0.26;
  slide.addShape(pptx.ShapeType.roundRect, {
    x: px,
    y: py,
    w: pw,
    h: ph,
    rectRadius: 0.06,
    fill: { color: C.canvas },
    line: { color: C.emerald, width: 1.1, dashType: 'dash' },
  });

  // Clean centered camera/frame icon built geometrically
  const cx = px + pw / 2;
  const cy = py + ph / 2 - 0.26;
  slide.addShape(pptx.ShapeType.roundRect, { x: cx - 0.22, y: cy - 0.15, w: 0.44, h: 0.3, rectRadius: 0.18, fill: { color: C.emeraldSoft }, line: { color: C.emeraldBorder, width: 0.8 } });
  slide.addShape(pptx.ShapeType.ellipse, { x: cx - 0.075, y: cy - 0.075, w: 0.15, h: 0.15, fill: { color: C.canvas }, line: { color: C.emerald, width: 1 } });

  slide.addText(label, {
    x: px + 0.14,
    y: cy + 0.24,
    w: pw - 0.28,
    h: 0.28,
    fontFace: FONT,
    fontSize: isMobile ? 10.5 : 12,
    bold: true,
    color: C.forest,
    align: 'center',
    margin: 0,
  });
  slide.addText(hint, {
    x: px + 0.18,
    y: cy + 0.52,
    w: pw - 0.36,
    h: 0.54,
    fontFace: FONT,
    fontSize: isMobile ? 8 : 8.8,
    color: C.muted,
    align: 'center',
    valign: 'top',
    lineSpacingMultiple: 1.2,
    margin: 0,
  });
}

{
  const s = pptx.addSlide();
  addSlideChrome(s, {
    slideNum: 10,
    eyebrow: '09  ·  Actual Prototype',
    title: 'Working prototype—insert your real screenshots before pitching.',
    subtitle: 'Dedicated device and browser mockups preserve authentic presentation integrity. No UI screenshots are fabricated.',
  });

  // Left Large Browser Mockup: Homepage
  addBrowserMockup(s, 0.6, 1.66, 5.75, 2.52, {
    url: 'ecoconnect-ai  /  landing',
    label: 'DROP SCREENSHOT: Homepage & Navigation',
    hint: 'Capture top hero, EcoConnect AI branding, role overview & Light/Dark toggle.',
  });

  // Bottom Left Browser Mockup: Citizen Dashboard
  addBrowserMockup(s, 0.6, 4.38, 5.75, 2.18, {
    url: 'ecoconnect-ai  /  dashboard',
    label: 'DROP SCREENSHOT: Citizen Dashboard',
    hint: 'Capture live Pending / Accepted / In Transit / Completed / Cancelled status strip & verified vs. estimated totals.',
  });

  // Middle Tall Mobile Mockup: AI Waste Scanner
  addBrowserMockup(s, 6.62, 1.66, 2.75, 4.9, {
    url: 'scanner',
    label: 'DROP SCREENSHOT:\nAI Waste Scanner',
    hint: 'Capture uploaded photo plus separated Material, Condition, Contamination & Disposal sections.',
    isMobile: true,
  });

  // Right Stacked Mockups: Other Modules
  addBrowserMockup(s, 9.64, 1.66, 3.09, 2.34, {
    url: 'ecoconnect-ai  /  centres',
    label: 'DROP SCREENSHOT:\nMaps & Assistant',
    hint: 'Google Maps Locator or 4-language AI Assistant view.',
  });
  addBrowserMockup(s, 9.64, 4.22, 3.09, 2.34, {
    url: 'ecoconnect-ai  /  impact',
    label: 'DROP SCREENSHOT:\nImpact / Role Portals',
    hint: 'Environmental Impact Dashboard, Collector, Centre, or Admin view.',
  });

  // Honest Presenter Tip
  s.addText('PRESENTER TIP:  Right-click any dashed box → Change Picture / Insert Picture from your running EcoConnect AI app (toggle Light & Dark Mode to showcase both themes).', {
    x: 0.6,
    y: 6.68,
    w: 12.13,
    h: 0.24,
    fontFace: MONO,
    fontSize: 8.2,
    color: C.emerald,
    align: 'center',
    margin: 0,
  });

  s.addNotes(
    'Actual Prototype (60–90 sec live demo OR screenshot walkthrough): IMPORTANT — Before pitching, replace all five dashed placeholders with real screenshots taken from your live EcoConnect AI app! Tip: take a Dark Mode screenshot of the Impact Dashboard or Homepage to impress judges visually. Do not leave empty placeholders in your final live pitch.'
  );
}

// ===========================================================================
// SLIDE 11 — INNOVATION & UNIQUENESS
// ===========================================================================
{
  const s = pptx.addSlide();
  addSlideChrome(s, {
    slideNum: 11,
    eyebrow: '10  ·  Innovation & Uniqueness',
    title: 'Built as an accountable civic platform—not just a recycling guide.',
    subtitle: 'Six design choices differentiate EcoConnect AI from typical student waste apps and standalone sorting tools.',
  });

  const diffs = [
    { badge: '01', title: 'End-to-End 4-Role Ecosystem', body: 'Unifies Citizens, Collectors, Recycling Centres & Admins on one live Firestore state machine—not disconnected tools.' },
    { badge: '02', title: 'Contamination-Aware AI', body: 'Separates material identity from visible condition & contamination. Never auto-marks soiled or opaque items as recyclable.' },
    { badge: '03', title: 'True Regional Language UX', body: 'Consistent English, தமிழ், తెలుగు & हिन्दी experience across navigation, AI scanning, assistant chat, and voice I/O.' },
    { badge: '04', title: 'Accessibility by Default', body: 'Normal / Large / XL text scaling, High Contrast mode, Light & Dark Mode, keyboard skip-links & read-aloud speech.' },
    { badge: '05', title: 'Verified-Only Impact Ledger', body: 'Strict architectural separation between unverified requests and weighed facility deliveries protects data credibility.' },
    { badge: '06', title: 'Zero-PII Community Sharing', body: 'Published community impact snapshots share anonymized aggregates without exposing citizen names, emails, or addresses.' },
  ];

  const dw = 5.88;
  const dh = 1.38;
  diffs.forEach((d, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = 0.6 + col * (dw + 0.37);
    const y = 1.72 + row * (dh + 0.24);
    addCard(s, x, y, dw, dh, { fill: C.white, border: C.border });
    addNumberBadge(s, x + 0.24, y + 0.28, 0.46, d.badge, { fill: idx % 2 === 0 ? C.forest : C.emerald, color: C.white });
    s.addText(d.title, { x: x + 0.86, y: y + 0.22, w: dw - 1.1, h: 0.32, fontFace: FONT, fontSize: 14, bold: true, color: C.ink, margin: 0 });
    s.addText(d.body, { x: x + 0.86, y: y + 0.56, w: dw - 1.1, h: 0.64, fontFace: FONT, fontSize: 10.6, color: C.muted, lineSpacingMultiple: 1.24, margin: 0 });
  });

  // Bottom differentiation summary banner
  addCard(s, 0.6, 6.42, 12.13, 0.48, { fill: C.emeraldSoft, border: C.emeraldBorder });
  s.addText('WHY IT MATTERS:   AI lowers the knowledge barrier  ·  Multilingual voice broadens reach  ·  Role-based verification builds civic trust', {
    x: 0.8, y: 6.42, w: 11.73, h: 0.48, fontFace: FONT, fontSize: 11.2, bold: true, color: C.forest, align: 'center', valign: 'middle', margin: 0,
  });

  s.addNotes(
    'Innovation & Uniqueness (35 sec): Highlight the combination—any one feature alone can exist in isolation, but combining contamination-aware AI, regional-language voice accessibility, verified-only accounting, and privacy-preserving zero-PII community snapshots inside one cohesive 4-role app is what makes EcoConnect AI stand out.'
  );
}

// ===========================================================================
// SLIDE 12 — SOCIAL & ENVIRONMENTAL IMPACT (Honest, Zero Fabricated Stats!)
// ===========================================================================
{
  const s = pptx.addSlide();
  addSlideChrome(s, {
    slideNum: 12,
    eyebrow: '11  ·  Social & Environmental Impact',
    title: 'Designed for measurable outcomes—with zero invented metrics.',
    subtitle: 'Instead of unverified claims, EcoConnect AI defines transparent KPIs and computes environmental estimates strictly from verified weights.',
  });

  // Top Row: 4 Stakeholder Benefit Cards
  const benefits = [
    { role: 'CITIZENS', desc: 'Less sorting confusion, safer handling of hazardous items & accessible native-language guidance.' },
    { role: 'COLLECTORS', desc: 'Structured digital pickup queue with material tags, quantities, locations & transit tracking.' },
    { role: 'RECYCLING CENTRES', desc: 'Cleaner incoming loads, verifiable mass logging & clear directory visibility of accepted materials.' },
    { role: 'COMMUNITIES', desc: 'Traceable issue reporting for dumping/bins & honest shared awareness dashboards.' },
  ];
  benefits.forEach((b, i) => {
    const bx = 0.6 + i * 3.1;
    addCard(s, bx, 1.66, 2.83, 1.38, { fill: C.white, border: C.border });
    s.addShape(pptx.ShapeType.rect, { x: bx, y: 1.66, w: 2.83, h: 0.055, fill: { color: i % 2 === 0 ? C.forest : C.emerald }, line: { type: 'none' } });
    s.addText(b.role, { x: bx + 0.18, y: 1.84, w: 2.47, h: 0.22, fontFace: MONO, fontSize: 8.5, bold: true, color: C.emerald, margin: 0 });
    s.addText(b.desc, { x: bx + 0.18, y: 2.12, w: 2.47, h: 0.78, fontFace: FONT, fontSize: 10.2, color: C.ink, lineSpacingMultiple: 1.24, margin: 0 });
  });

  // Bottom Left: Measurable Impact Indicators Table (No fake results!)
  s.addText('TRACKED IMPACT INDICATORS (LIVE IN FIRESTORE)', { x: 0.6, y: 3.28, w: 6.9, h: 0.22, fontFace: MONO, fontSize: 8.5, bold: true, color: C.forest, margin: 0 });
  const kpiRows = [
    [
      { text: 'Indicator', options: { fill: { color: C.forest }, color: C.white, bold: true } },
      { text: 'Collection / Source', options: { fill: { color: C.forest }, color: C.white, bold: true } },
      { text: 'Counting Rule', options: { fill: { color: C.forest }, color: C.white, bold: true } },
    ],
    ['Verified Recycled Mass (kg)', 'collection_requests\nimpact_records', 'Weighed & verified by Centre/Admin only'],
    ['Verified Completion Rate (%)', 'collection_requests', 'Verified ÷ Non-cancelled pickup requests'],
    ['Category & Material Split', 'impact_records +\nmaterial tags', 'Recyclable, Organic & Hazardous/E-Waste'],
    ['Community Participation', 'community_impact\n(anonymized)', 'Count of active citizens, collectors & centres'],
    ['Monthly Historical Trends', 'month_YYYY_MM\nsnapshots', '6-month verified history (0 if unverified)'],
  ].map((r, i) => {
    if (i === 0) return r;
    const bg = i % 2 === 1 ? C.white : C.canvas;
    return [
      { text: r[0], options: { fill: { color: bg }, color: C.ink, bold: true, fontSize: 10 } },
      { text: r[1], options: { fill: { color: bg }, color: C.emerald, fontFace: MONO, fontSize: 8.2 } },
      { text: r[2], options: { fill: { color: bg }, color: C.muted, fontSize: 9.5 } },
    ];
  });

  s.addTable(kpiRows, {
    x: 0.6,
    y: 3.56,
    w: 7.25,
    colW: [2.42, 1.95, 2.88],
    rowH: [0.42, 0.56, 0.56, 0.56, 0.56, 0.56],
    fontFace: FONT,
    valign: 'middle',
    border: { type: 'solid', pt: 0.75, color: C.border },
    margin: [0.05, 0.1, 0.05, 0.1],
  });

  // Bottom Right: Transparent Implemented CO2e Estimation Methodology
  addCard(s, 8.12, 3.56, 4.61, 3.22, { fill: C.white, border: C.emerald, borderW: 1.1 });
  addPillBadge(s, 8.34, 3.74, 2.38, 0.26, 'ESTIMATED · NOT AUDITED OFFSETS', { fill: C.amberBg, border: C.amberBorder, color: C.amberText, fontSize: 6.8 });
  s.addText('Transparent CO₂e Factor Model', { x: 8.34, y: 4.08, w: 4.18, h: 0.3, fontFace: FONT, fontSize: 14, bold: true, color: C.ink, margin: 0 });
  s.addText('Applied strictly to verified weighed mass in the app:', { x: 8.34, y: 4.38, w: 4.18, h: 0.22, fontFace: FONT, fontSize: 9.8, color: C.muted, margin: 0 });

  // Clean horizontal bar infographic of actual prototype factors (constants.ts!)
  const factors = [
    { label: 'Recyclable', factor: '1.4 kg CO₂e / kg', w: 2.35, color: C.forest },
    { label: 'Hazardous / E-Waste', factor: '0.8 kg CO₂e / kg', w: 1.34, color: C.redText },
    { label: 'Organic', factor: '0.5 kg CO₂e / kg', w: 0.84, color: C.amberText },
  ];
  factors.forEach((f, idx) => {
    const fy = 4.74 + idx * 0.5;
    s.addText(f.label, { x: 8.34, y: fy, w: 1.75, h: 0.22, fontFace: FONT, fontSize: 9.5, bold: true, color: C.ink, margin: 0 });
    s.addText(f.factor, { x: 10.65, y: fy, w: 1.85, h: 0.22, fontFace: MONO, fontSize: 8.5, bold: true, color: f.color, align: 'right', margin: 0 });
    s.addShape(pptx.ShapeType.roundRect, { x: 8.34, y: fy + 0.23, w: 4.16, h: 0.14, rectRadius: 0.5, fill: { color: C.surfaceMuted }, line: { type: 'none' } });
    s.addShape(pptx.ShapeType.roundRect, { x: 8.34, y: fy + 0.23, w: (f.w / 2.35) * 4.16, h: 0.14, rectRadius: 0.5, fill: { color: f.color }, line: { type: 'none' } });
  });

  s.addShape(pptx.ShapeType.line, { x: 8.34, y: 6.26, w: 4.16, h: 0, line: { color: C.border, width: 0.6 } });
  s.addText('Note: Real savings depend on local grid mix, transport & plant yield. Pilot data will populate these metrics post-deployment.', {
    x: 8.34, y: 6.32, w: 4.16, h: 0.38, fontFace: FONT, fontSize: 8.3, italic: true, color: C.muted, lineSpacingMultiple: 1.18, margin: 0,
  });

  s.addNotes(
    'Social & Environmental Impact (35 sec): Stress honesty! Say explicitly: "Because EcoConnect AI is currently a hackathon prototype, we do not present invented user counts or fabricated carbon savings." Show the measurable indicators already wired to Firestore, and point out the conservative CO2e factors (1.4 / 0.8 / 0.5 kg CO2e/kg) clearly marked as planning estimates.'
  );
}

// ===========================================================================
// SLIDE 13 — IMPLEMENTATION, FEASIBILITY & FUTURE SCOPE
// ===========================================================================
{
  const s = pptx.addSlide();
  addSlideChrome(s, {
    slideNum: 13,
    eyebrow: '12  ·  Feasibility & Roadmap',
    title: 'Working prototype today, clear roadmap to community scale.',
    subtitle: 'Explicitly separates capabilities already built in the prototype from proposed future enhancements and partnerships.',
  });

  // Left Column: Implemented Today
  addCard(s, 0.6, 1.66, 5.88, 3.38, { fill: C.white, border: C.emerald, borderW: 1.2 });
  addPillBadge(s, 0.84, 1.86, 2.35, 0.28, '✓  IMPLEMENTED IN PROTOTYPE', { fill: C.emeraldSoft, border: C.emeraldBorder, color: C.forest, fontSize: 7.5 });
  s.addText('Ready to Demonstrate Today', { x: 0.84, y: 2.22, w: 5.3, h: 0.32, fontFace: FONT, fontSize: 15, bold: true, color: C.ink, margin: 0 });
  const todayItems = [
    'Full-stack React 19 + Node.js/Express + Firestore app',
    '4-stage AI Waste Scanner with honest uncertainty & corrections',
    '4-language AI Assistant with voice input & read-aloud',
    'Live Google Maps recycling locator & community directory',
    'Pickup requests, collector queue & centre weight verification',
    'Issue reporting with photo thumbnails & admin review console',
    'Impact dashboard with zero-PII snapshots & CO₂e methodology',
    'Light/Dark Mode, text scaling, high contrast & keyboard access',
  ];
  s.addText(
    todayItems.map((it) => `✓  ${it}`).join('\n'),
    { x: 0.84, y: 2.6, w: 5.38, h: 2.28, fontFace: FONT, fontSize: 10.6, color: C.ink, lineSpacingMultiple: 1.38, margin: 0 }
  );

  // Right Column: Proposed Future Scope
  addCard(s, 6.85, 1.66, 5.88, 3.38, { fill: C.white, border: C.amberBorder, borderW: 1.2 });
  addPillBadge(s, 7.09, 1.86, 2.25, 0.28, 'PROPOSED  ·  FUTURE SCOPE', { fill: C.amberBg, border: C.amberBorder, color: C.amberText, fontSize: 7.5 });
  s.addText('Planned Post-Hackathon Enhancements', { x: 7.09, y: 2.22, w: 5.3, h: 0.32, fontFace: FONT, fontSize: 15, bold: true, color: C.ink, margin: 0 });
  const futureItems = [
    'Offline-first PWA caching for low-connectivity wards',
    'Optimized collector route clustering & pickup scheduling',
    'SMS / WhatsApp / push notifications for pickup status',
    'Municipal rules dataset integration (city-specific bin policies)',
    'Digital scale / QR handover checks at partner facilities',
    'Additional regional languages & community learning guides',
    'Municipal open-data dashboard exports for ULB audits',
  ];
  s.addText(
    futureItems.map((it) => `○  ${it}`).join('\n'),
    { x: 7.09, y: 2.6, w: 5.38, h: 2.28, fontFace: FONT, fontSize: 10.6, color: C.muted, lineSpacingMultiple: 1.44, margin: 0 }
  );

  // Bottom Row: 3-Phase Deployment & Partnership Path + Centre Image
  s.addText('PHASED DEPLOYMENT & POTENTIAL PARTNERSHIPS', { x: 0.6, y: 5.24, w: 8.5, h: 0.22, fontFace: MONO, fontSize: 8.4, bold: true, color: C.forest, margin: 0 });

  const phases = [
    { p: 'PHASE 1 · PILOT', title: 'Campus / Single Ward', desc: 'Onboard volunteer households, 1–2 local collectors & a partner MRF to validate usability and collect baseline verified data.' },
    { p: 'PHASE 2 · CITY', title: 'Municipal Integration', desc: 'Potential collaboration with RWAs, NGOs & urban local bodies for official centre listings, issue escalation & route planning.' },
    { p: 'PHASE 3 · SCALE', title: 'Multi-Region Network', desc: 'Expand language packs, localized disposal rules & open community metrics using serverless Firebase & cloud hosting.' },
  ];
  phases.forEach((ph, i) => {
    const px = 0.6 + i * 2.98;
    addCard(s, px, 5.52, 2.82, 1.32, { fill: i === 0 ? C.emeraldSoft : C.white, border: i === 0 ? C.emerald : C.border });
    s.addText(ph.p, { x: px + 0.16, y: 5.66, w: 2.5, h: 0.2, fontFace: MONO, fontSize: 7.5, bold: true, color: C.emerald, margin: 0 });
    s.addText(ph.title, { x: px + 0.16, y: 5.88, w: 2.5, h: 0.28, fontFace: FONT, fontSize: 12, bold: true, color: C.ink, margin: 0 });
    s.addText(ph.desc, { x: px + 0.16, y: 6.18, w: 2.5, h: 0.58, fontFace: FONT, fontSize: 8.8, color: C.muted, lineSpacingMultiple: 1.2, margin: 0 });
  });

  addImageCard(s, IMG.centre, 9.62, 5.52, 3.11, 1.32, { borderColor: C.border });

  s.addNotes(
    'Feasibility & Roadmap (35 sec): Distinguish clearly between what is built today (green column) and what is proposed for the future (amber column). Emphasize that our serverless Firebase + Express + Gemini stack deploys cleanly with minimal ops overhead, and outline how a realistic campus or single-ward pilot comes before claiming city-scale partnerships.'
  );
}

// ===========================================================================
// SLIDE 14 — CONCLUSION (Dark Closing Hero)
// ===========================================================================
{
  const s = pptx.addSlide();
  s.background = { color: C.darkBg };
  s.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 0.14, h: 7.5, fill: { color: C.brightEmerald }, line: { type: 'none' } });

  addWordmark(s, 0.72, 0.7, true, 0.42);
  addPillBadge(s, 0.72, 1.62, 2.95, 0.3, 'ACCESSIBLE · INTELLIGENT · VERIFIED', {
    fill: '183629',
    border: '2E6B50',
    color: C.brightEmeraldSoft,
    fontSize: 8,
  });

  s.addText('Let’s build cleaner\ncommunities, together.', {
    x: 0.72,
    y: 2.18,
    w: 6.5,
    h: 1.8,
    fontFace: FONT,
    fontSize: 42,
    bold: true,
    color: C.darkText,
    lineSpacingMultiple: 1.12,
    margin: 0,
  });

  s.addShape(pptx.ShapeType.rect, { x: 0.72, y: 4.18, w: 1.25, h: 0.055, fill: { color: C.brightEmerald }, line: { type: 'none' } });

  s.addText('EcoConnect AI turns everyday uncertainty into confident action—connecting households, collectors, recycling centres, and administrators on one honest, multilingual platform.', {
    x: 0.72,
    y: 4.44,
    w: 6.3,
    h: 0.85,
    fontFace: FONT,
    fontSize: 13.5,
    color: C.darkMuted,
    lineSpacingMultiple: 1.32,
    margin: 0,
  });

  // 3 Concise Closing Takeaways
  const points = [
    { k: 'ACCESSIBLE', v: '4 languages, voice & A11y built in' },
    { k: 'INTELLIGENT', v: 'Contamination-aware honest AI' },
    { k: 'ACCOUNTABLE', v: 'Verified-only community impact' },
  ];
  points.forEach((pt, i) => {
    const px = 0.72 + i * 2.14;
    addCard(s, px, 5.52, 2.0, 0.76, { fill: C.darkSecondary, border: C.darkBorder });
    s.addText(pt.k, { x: px + 0.14, y: 5.64, w: 1.72, h: 0.2, fontFace: MONO, fontSize: 7.6, bold: true, color: C.brightEmeraldSoft, margin: 0 });
    s.addText(pt.v, { x: px + 0.14, y: 5.86, w: 1.72, h: 0.34, fontFace: FONT, fontSize: 9.2, color: C.darkText, lineSpacingMultiple: 1.15, margin: 0 });
  });

  // Editable Contact / Thank You line
  s.addText('Thank you!   ·   [Team Name]   ·   [Contact Email / GitHub / Live Demo URL]', {
    x: 0.72,
    y: 6.62,
    w: 7.2,
    h: 0.28,
    fontFace: MONO,
    fontSize: 9,
    color: C.darkMuted,
    margin: 0,
  });

  // Right Side Visual Collage (Real Project Images)
  addImageCard(s, IMG.hero, 7.68, 0.9, 5.05, 2.95, { borderColor: C.darkBorderStrong });
  addImageCard(s, IMG.van, 7.68, 4.05, 2.43, 2.15, { borderColor: C.darkBorderStrong });
  addImageCard(s, IMG.centre, 10.3, 4.05, 2.43, 2.15, { borderColor: C.darkBorderStrong });

  s.addText('Smarter Waste Management. Cleaner Communities.', {
    x: 7.68,
    y: 6.46,
    w: 5.05,
    h: 0.28,
    fontFace: FONT,
    fontSize: 11,
    italic: true,
    bold: true,
    color: C.brightEmeraldSoft,
    align: 'center',
    margin: 0,
  });

  s.addNotes(
    'Closing (20 sec): End confidently with the tagline and mission. Recap the three pillars—accessible, intelligent, accountable—and invite judges to test the live prototype or ask questions. Remember to replace the placeholder team contact and demo URL before pitching.'
  );
}

// ---------------------------------------------------------------------------
// Export PPTX
// ---------------------------------------------------------------------------
const outRoot = path.join(ROOT, 'EcoConnect-AI-Pitch-Deck.pptx');
const outPublic = path.join(ROOT, 'public/EcoConnect-AI-Pitch-Deck.pptx');

await pptx.writeFile({ fileName: outRoot });
fs.copyFileSync(outRoot, outPublic);

const stats = fs.statSync(outRoot);
console.log(`Generated ${outRoot} (${(stats.size / (1024 * 1024)).toFixed(2)} MB) and copied to public/EcoConnect-AI-Pitch-Deck.pptx`);
