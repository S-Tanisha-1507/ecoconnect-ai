import { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  FileText,
  X,
} from 'lucide-react';

interface DeckSlide {
  num: number;
  title: string;
  image: string;
  notes: string;
}

const DECK_PDF_URL = '/assets/aistudio/TechSquad_-_EcoConnect_AI_ppt_d19706fb.pdf';

const SLIDES: DeckSlide[] = [
  {
    num: 1,
    title: 'EcoConnect AI — Title',
    image: '/assets/pitch-deck/slide-01.jpg',
    notes:
      'Welcome judges. Introduce EcoConnect AI by Team Tech Squad (S Tanisha, Rikitha D, Vishal M) for EY Techathon 7.0 — built under the theme "AI for Every Citizen."',
  },
  {
    num: 2,
    title: 'The Problem',
    image: '/assets/pitch-deck/slide-02.jpg',
    notes:
      'Walk through the four household friction points: confusing segregation, invisible contamination risk, language & disposal info gaps, and fragmented local systems.',
  },
  {
    num: 3,
    title: 'Gap Analysis',
    image: '/assets/pitch-deck/slide-03.jpg',
    notes:
      'Show why printed guides, generic chatbots, and standalone pickup apps leave gaps between sorting and verified recycling.',
  },
  {
    num: 4,
    title: 'Our Solution',
    image: '/assets/pitch-deck/slide-04.jpg',
    notes:
      'Present EcoConnect AI as a 4-role accountable ecosystem connecting Citizens, Waste Collectors, Recycling Centres, and Community Admins.',
  },
  {
    num: 5,
    title: 'End-to-End Workflow',
    image: '/assets/pitch-deck/slide-05.jpg',
    notes:
      'Walk through steps 01–05 and point out that only Step 05 (facility weighing) enters verified recycled totals.',
  },
  {
    num: 6,
    title: 'Core Features',
    image: '/assets/pitch-deck/slide-06.jpg',
    notes:
      'Highlight the six implemented modules: AI Waste Scanner, Multilingual AI Assistant, Recycling Centre Locator, Collection Management, Issue Reporting, and Impact Dashboard.',
  },
  {
    num: 7,
    title: 'AI-Powered Intelligence',
    image: '/assets/pitch-deck/slide-07.jpg',
    notes:
      'Explain the 4-stage separated AI analysis (material, condition, contamination, disposal) and the clear split between AI predictions and verified outcomes.',
  },
  {
    num: 8,
    title: 'System Architecture',
    image: '/assets/pitch-deck/slide-08.jpg',
    notes:
      'Cover the React 19 + TypeScript SPA, Node.js/Express backend proxy keeping the Gemini key server-side, Firebase Auth/Firestore RBAC, and Google Maps Platform.',
  },
  {
    num: 9,
    title: 'Technology Stack',
    image: '/assets/pitch-deck/slide-09.jpg',
    notes:
      'Briefly explain why each technology was selected for reliability, speed, security, and accessibility.',
  },
  {
    num: 10,
    title: 'Working Prototype',
    image: '/assets/pitch-deck/slide-10.jpg',
    notes:
      'Walk judges through real screenshots of the Homepage, AI Waste Scanner upload & analysis, Recycling Centre Locator (Google Maps), Citizen Dashboard, and Impact Dashboard.',
  },
  {
    num: 11,
    title: 'Innovation & Uniqueness',
    image: '/assets/pitch-deck/slide-11.jpg',
    notes:
      'Highlight the combination of 4-role workflows, contamination-aware AI, 4-language voice UX, accessibility, verified-only ledgers, and zero-PII snapshots.',
  },
  {
    num: 12,
    title: 'Social & Environmental Impact',
    image: '/assets/pitch-deck/slide-12.jpg',
    notes:
      'Stress transparent, zero-fabricated KPIs wired live to Firestore and the conservative CO₂e factor model (1.4 / 0.8 / 0.5 kg CO₂e/kg) labeled strictly as estimates.',
  },
  {
    num: 13,
    title: 'Feasibility & Roadmap',
    image: '/assets/pitch-deck/slide-13.jpg',
    notes:
      'Clearly separate implemented prototype capabilities from future enhancements and the 3-phase Campus → City → Multi-Region deployment path.',
  },
  {
    num: 14,
    title: 'Conclusion',
    image: '/assets/pitch-deck/slide-14.jpg',
    notes:
      'Close with "Let’s build cleaner communities, together." Share contact (tansid2007@gmail.com) and live demo URL (https://ecoconnect-ai-phi.vercel.app).',
  },
];

interface PitchDeckModalProps {
  open: boolean;
  onClose: () => void;
}

export function PitchDeckModal({ open, onClose }: PitchDeckModalProps) {
  const [index, setIndex] = useState(0);
  const [showNotes, setShowNotes] = useState(true);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') setIndex((i) => Math.min(SLIDES.length - 1, i + 1));
      if (e.key === 'ArrowLeft') setIndex((i) => Math.max(0, i - 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const slide = SLIDES[index];

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0D1410]/92 backdrop-blur-sm flex flex-col p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Tech Squad — EcoConnect AI Pitch Deck"
    >
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3 text-[#F1F5F2]">
        <div className="flex items-center gap-3 min-w-0">
          <span className="font-mono text-xs font-bold px-2.5 py-1 rounded bg-[#22352B] border border-[#31483C] text-[#4CD493] shrink-0">
            {String(slide.num).padStart(2, '0')} / {SLIDES.length}
          </span>
          <span className="text-sm font-semibold truncate">
            Tech Squad — EcoConnect AI Pitch Deck
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowNotes((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#22352B] border border-[#31483C] text-[#F1F5F2] hover:bg-[#2A4035] cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{showNotes ? 'Hide Notes' : 'Speaker Notes'}</span>
          </button>
          <a
            href={DECK_PDF_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#22352B] border border-[#31483C] text-[#F1F5F2] hover:bg-[#2A4035] cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Open PDF
          </a>
          <a
            href="/api/pitch-deck/download"
            download="TechSquad-EcoConnect-AI-Pitch-Deck.pdf"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-[#38B879] text-[#0D1913] hover:bg-[#4CD493] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Download PDF
          </a>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close pitch deck preview"
            className="w-9 h-9 rounded-lg flex items-center justify-center bg-[#22352B] border border-[#31483C] text-[#F1F5F2] hover:bg-[#2A4035] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main 16:9 Slide Stage */}
      <div className="flex-1 min-h-0 flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => setIndex((i) => Math.max(0, i - 1))}
          disabled={index === 0}
          aria-label="Previous slide"
          className="hidden sm:flex w-10 h-10 rounded-full items-center justify-center bg-[#22352B] border border-[#31483C] text-[#F1F5F2] hover:bg-[#2A4035] disabled:opacity-30 cursor-pointer shrink-0"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <div className="w-full max-w-5xl max-h-full aspect-video rounded-xl overflow-hidden shadow-2xl border border-[#31483C] bg-[#121A16] flex items-center justify-center">
          <img
            src={slide.image}
            alt={`Slide ${slide.num}: ${slide.title}`}
            className="w-full h-full object-contain select-none"
            draggable={false}
          />
        </div>

        <button
          type="button"
          onClick={() => setIndex((i) => Math.min(SLIDES.length - 1, i + 1))}
          disabled={index === SLIDES.length - 1}
          aria-label="Next slide"
          className="hidden sm:flex w-10 h-10 rounded-full items-center justify-center bg-[#22352B] border border-[#31483C] text-[#F1F5F2] hover:bg-[#2A4035] disabled:opacity-30 cursor-pointer shrink-0"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      {/* Bottom Filmstrip + Notes */}
      <div className="mt-3 max-w-5xl w-full mx-auto space-y-2">
        {showNotes && (
          <div className="rounded-lg bg-[#192720] border border-[#31483C] px-4 py-2 text-xs text-[#A7B5AC] leading-relaxed">
            <span className="font-mono font-bold text-[#4CD493] mr-2">SLIDE {slide.num} NOTES:</span>
            {slide.notes}
          </div>
        )}
        <div className="flex items-center justify-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setIndex((i) => Math.max(0, i - 1))}
            disabled={index === 0}
            aria-label="Previous slide"
            className="sm:hidden min-w-[32px] h-7 px-2 rounded flex items-center justify-center bg-[#22352B] border border-[#31483C] text-[#F1F5F2] disabled:opacity-30 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          {SLIDES.map((s, idx) => (
            <button
              key={s.num}
              type="button"
              onClick={() => setIndex(idx)}
              className={`min-w-[30px] h-7 px-2 rounded font-mono text-[10px] font-bold cursor-pointer transition-colors ${
                idx === index
                  ? 'bg-[#38B879] text-[#0D1913]'
                  : 'bg-[#22352B] border border-[#31483C] text-[#A7B5AC] hover:text-[#F1F5F2]'
              }`}
              title={`Slide ${s.num}: ${s.title}`}
            >
              {s.num}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setIndex((i) => Math.min(SLIDES.length - 1, i + 1))}
            disabled={index === SLIDES.length - 1}
            aria-label="Next slide"
            className="sm:hidden min-w-[32px] h-7 px-2 rounded flex items-center justify-center bg-[#22352B] border border-[#31483C] text-[#F1F5F2] disabled:opacity-30 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
