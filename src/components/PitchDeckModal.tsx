import { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  X,
} from 'lucide-react';
import {
  CENTRE_IMAGE,
  HERO_IMAGE,
  SCANNER_IMAGE,
  VAN_IMAGE,
} from '../lib/constants';
import { EcoConnectLogo } from './Logo';

interface SlideMeta {
  num: number;
  eyebrow: string;
  title: string;
  dark?: boolean;
  notes: string;
  render: () => React.ReactNode;
}

function SlideBadge({ children, dark }: { children: React.ReactNode; dark?: boolean }) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full font-mono text-[10px] font-bold tracking-wider uppercase border ${
        dark
          ? 'bg-[#183629] border-[#2E6B50] text-[#4CD493]'
          : 'bg-[#E6F4EE] border-[#B6DFCD] text-[#14532D]'
      }`}
    >
      {children}
    </span>
  );
}

const SLIDES: SlideMeta[] = [
  {
    num: 1,
    dark: true,
    eyebrow: 'Title',
    title: 'EcoConnect AI',
    notes:
      'Welcome judges. Introduce EcoConnect AI — an AI-powered community waste management and recycling assistant built under the theme "AI for Every Citizen." Emphasize it is a connected 4-role platform, not just a recycling website. Replace placeholder team details on Slides 1 and 14 before presenting.',
    render: () => (
      <div className="h-full grid grid-cols-12 gap-6 items-center">
        <div className="col-span-7 space-y-4">
          <EcoConnectLogo forceDark />
          <div>
            <SlideBadge dark>AI for Every Citizen · Hackathon Pitch</SlideBadge>
          </div>
          <h2 className="text-4xl lg:text-5xl font-extrabold tracking-tight text-[#F1F5F2] leading-tight">
            EcoConnect AI
          </h2>
          <p className="text-lg text-[#A7B5AC] leading-snug">
            AI-Powered Community Waste Management and Recycling Assistant
          </p>
          <div className="w-16 h-1 bg-[#38B879] rounded-full" />
          <p className="text-sm font-semibold italic text-[#4CD493]">
            Smarter Waste Management. Cleaner Communities.
          </p>
          <div className="rounded-xl bg-[#192720] border border-[#31483C] p-3.5 text-xs space-y-1 text-[#A7B5AC]">
            <p><span className="font-mono font-bold text-[#38B879] mr-2">CATEGORY</span> Civic Tech · Sustainability · Applied AI</p>
            <p><span className="font-mono font-bold text-[#38B879] mr-2">TEAM</span> [Insert Team Name] · [Member Names]</p>
            <p><span className="font-mono font-bold text-[#38B879] mr-2">EVENT</span> [Insert Hackathon Name &amp; Date] · Prototype Demo</p>
          </div>
        </div>
        <div className="col-span-5 h-full flex flex-col justify-center">
          <div className="rounded-xl overflow-hidden border border-[#3D5A4B] bg-[#192720]">
            <img src={HERO_IMAGE} alt="Community members sorting recyclables" className="w-full h-64 lg:h-72 object-cover" />
            <p className="px-3 py-2 text-[10px] italic text-[#A7B5AC]">
              Illustrative visual: community members sorting recyclables and compostables.
            </p>
          </div>
          <p className="mt-2.5 text-center font-mono text-[9px] text-[#A7B5AC]">
            4 Roles · 4 Languages (EN / தமிழ் / తెలుగు / हिन्दी) · Verified-Only Impact
          </p>
        </div>
      </div>
    ),
  },
  {
    num: 2,
    eyebrow: '01 · The Problem',
    title: 'Citizens want to recycle right—but the system makes it hard.',
    notes:
      'Walk judges through four everyday friction points: confusing segregation, invisible contamination risks (material vs. condition), regional-language/disposal gaps, and fragmented local systems. Do not quote unverified statistics.',
    render: () => (
      <div className="h-full flex flex-col justify-between gap-3">
        <div className="grid grid-cols-2 gap-3.5 flex-1">
          {[
            ['01', 'Confusing Waste Segregation', 'Mixed plastics, coated cartons, multi-layer wrappers, and e-waste look similar. Citizens often cannot tell which bin accepts an item or how to prep it.'],
            ['02', 'Invisible Contamination Risk', 'A recyclable material soaked in grease or food residue can contaminate clean batches—yet generic guides rarely separate material from condition.'],
            ['03', 'Hard-to-Find Disposal Info', 'Guidance is rarely available in local languages (Tamil, Telugu, Hindi) or voice-friendly formats. Residents struggle to find active drop-off sites.'],
            ['04', 'Fragmented Local Systems', 'Pickup requests, dumping complaints, collector handovers, and centre records live in silos—leaving zero visibility into verified recycling.'],
          ].map(([n, t, b]) => (
            <div key={n} className="rounded-xl bg-white border border-[#DCE4DE] p-4 flex flex-col justify-center">
              <div className="flex items-center gap-2.5 mb-1.5">
                <span className="w-7 h-7 rounded-md bg-[#E6F4EE] text-[#14532D] font-mono text-xs font-bold flex items-center justify-center">{n}</span>
                <h3 className="font-bold text-sm text-[#132219]">{t}</h3>
              </div>
              <p className="text-xs text-[#4A5D52] leading-relaxed">{b}</p>
            </div>
          ))}
        </div>
        <div className="rounded-lg bg-[#14532D] text-white px-4 py-2.5 text-xs font-semibold">
          <span className="font-mono text-[#4CD493] mr-2">CORE INSIGHT:</span>
          Better recycling starts with clear guidance at home and accountable handovers through verification.
        </div>
      </div>
    ),
  },
  {
    num: 3,
    eyebrow: '02 · Gap Analysis',
    title: 'Disconnected tools leave a wide gap between sorting and verified recycling.',
    notes:
      'Compare broad categories of approaches honestly. Static flyers cannot judge condition; generic AI chatbots cannot schedule pickups or verify recycling; EcoConnect AI closes the full loop.',
    render: () => (
      <div className="h-full flex flex-col justify-between gap-3">
        <div className="overflow-hidden rounded-xl border border-[#DCE4DE] bg-white">
          <table className="w-full text-xs">
            <thead className="bg-[#EDF2EE] text-[#132219]">
              <tr>
                <th className="p-2.5 text-left bg-[#14532D] text-white">Capability</th>
                <th className="p-2.5">Printed Guides</th>
                <th className="p-2.5">Generic Chatbots</th>
                <th className="p-2.5">Pickup Apps</th>
                <th className="p-2.5 bg-[#047857] text-white">EcoConnect AI</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCE4DE] text-center">
              {[
                ['Material + contamination check', '—', 'Partial', '—', '✓ Separated'],
                ['Confidence & user correction', '—', 'Rare', '—', '✓ Built-in'],
                ['Multilingual + voice (4 langs)', 'Limited', 'Varies', 'Limited', '✓ EN/TA/TE/HI'],
                ['Live map locator', '—', '—', 'Partial', '✓ Google Maps'],
                ['Citizen → Collector → Centre', '—', '—', 'Partial', '✓ 4 Roles'],
                ['Issue reporting + photos', '—', '—', '—', '✓ Admin Review'],
                ['Verified-only impact ledger', '—', '—', 'Rare', '✓ Enforced'],
              ].map((row) => (
                <tr key={row[0]}>
                  <td className="p-2 text-left font-semibold text-[#132219]">{row[0]}</td>
                  <td className="p-2 text-[#7B8E82]">{row[1]}</td>
                  <td className="p-2 text-[#92400E]">{row[2]}</td>
                  <td className="p-2 text-[#7B8E82]">{row[3]}</td>
                  <td className="p-2 bg-[#E6F4EE] text-[#14532D] font-bold">{row[4]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="grid grid-cols-3 gap-3 text-[11px]">
          {[
            ['STATIC AWARENESS', 'Cannot adapt to greasy cartons, mixed packaging, or local drop-off availability.'],
            ['NO VERIFICATION LOOP', 'Counting unverified clicks overstates recycling and erodes trust.'],
            ['HIGH FRICTION', 'Switching between search, chat, and calls makes citizens give up.'],
          ].map(([k, v]) => (
            <div key={k} className="rounded-lg bg-white border border-[#DCE4DE] p-2.5">
              <p className="font-mono text-[9px] font-bold text-[#991B1B]">{k}</p>
              <p className="text-[#4A5D52] mt-0.5">{v}</p>
            </div>
          ))}
        </div>
      </div>
    ),
  },
  {
    num: 4,
    eyebrow: '03 · Our Solution',
    title: 'One connected ecosystem linking citizens to verified recycling.',
    notes:
      'Present EcoConnect AI as a shared hub connecting four accountable roles—citizens, waste collectors, recycling centres, and administrators—enforced by Firebase role-based rules.',
    render: () => (
      <div className="h-full grid grid-cols-12 gap-4 items-stretch">
        <div className="col-span-7 rounded-xl bg-white border border-[#DCE4DE] p-4 grid grid-cols-2 gap-3 content-center relative">
          {[
            ['ROLE 01', 'Citizens', 'Scan waste, ask in 4 languages, find centres, request pickups & report issues.'],
            ['ROLE 02', 'Waste Collectors', 'Accept pending requests, update transit status & log facility handovers.'],
            ['ROLE 03', 'Recycling Centres', 'Weigh delivered loads, verify recycled mass & publish public snapshots.'],
            ['ROLE 04', 'Community Admins', 'Review issue reports, verify facilities, approve roles & audit data integrity.'],
          ].map(([tag, title, desc]) => (
            <div key={tag} className="rounded-lg bg-[#F6F8F6] border border-[#CBD6CE] p-3">
              <p className="font-mono text-[9px] font-bold text-[#047857]">{tag}</p>
              <p className="font-bold text-sm text-[#132219] mt-0.5">{title}</p>
              <p className="text-[11px] text-[#4A5D52] mt-1 leading-snug">{desc}</p>
            </div>
          ))}
        </div>
        <div className="col-span-5 flex flex-col justify-between gap-2">
          {[
            ['1', 'Citizen-First & Inclusive', 'Tamil, Telugu, Hindi & English UX with voice I/O, text scaling, high contrast & Light/Dark Mode.'],
            ['2', 'Honest, Safe AI', 'Never marks heavily soiled material recyclable. Citizens can correct any prediction.'],
            ['3', 'Role-Based Accountability', 'Dedicated Firestore-enforced portals for all four stakeholder groups.'],
            ['4', 'Verified-Only Reporting', 'Pending estimates and AI scan logs never inflate recycled totals.'],
          ].map(([n, t, d]) => (
            <div key={n} className="rounded-lg bg-white border border-[#DCE4DE] p-2.5 flex items-start gap-2.5">
              <span className="w-6 h-6 rounded-md bg-[#14532D] text-white font-mono text-[11px] font-bold shrink-0 flex items-center justify-center">{n}</span>
              <div>
                <p className="font-bold text-xs text-[#132219]">{t}</p>
                <p className="text-[10.5px] text-[#4A5D52] leading-snug">{d}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    ),
  },
  {
    num: 5,
    eyebrow: '04 · End-to-End Workflow',
    title: 'From household item to verified recycling—in five traceable steps.',
    notes:
      'Walk left-to-right across the five steps. Point at the amber-versus-green gate bar: steps 1–4 never enter official recycling totals. Only Step 5 (facility weighing) counts as verified recycled waste.',
    render: () => (
      <div className="h-full flex flex-col justify-between gap-3">
        <div className="grid grid-cols-5 gap-2.5 flex-1">
          {[
            ['01', 'CITIZEN', 'Identify', 'Photo scan gives separated material, condition, contamination & disposal.', 'AI Estimate', false],
            ['02', 'CITIZEN', 'Prepare & Ask', 'Follow prep steps or ask the 4-language voice-enabled AI assistant.', 'Self-Prep', false],
            ['03', 'CITIZEN', 'Request', 'Book pickup with materials & est. weight or locate a nearby centre.', 'Pending', false],
            ['04', 'COLLECTOR', 'Collect', 'Move status Accepted → In Transit → Collected upon handover.', 'Awaiting Weight', false],
            ['05', 'CENTRE', 'Weigh & Verify', 'Log actual weighed kg & publish anonymized community impact.', 'Verified ✓', true],
          ].map(([num, role, title, desc, status, verified]) => (
            <div
              key={num as string}
              className={`rounded-xl p-3 border flex flex-col justify-between ${
                verified ? 'bg-[#E6F4EE] border-[#047857]' : 'bg-white border-[#DCE4DE]'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="w-7 h-7 rounded-md bg-[#14532D] text-white font-mono text-xs font-bold flex items-center justify-center">{num}</span>
                  <span className="font-mono text-[8.5px] font-bold text-[#4A5D52]">{role}</span>
                </div>
                <p className="font-bold text-sm text-[#132219]">{title}</p>
                <p className="text-[10.5px] text-[#4A5D52] mt-1 leading-snug">{desc}</p>
              </div>
              <span className={`mt-2 text-center py-1 rounded font-mono text-[9px] font-bold ${verified ? 'bg-[#14532D] text-white' : 'bg-[#FEF3C7] text-[#92400E]'}`}>
                {status}
              </span>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-12 gap-2.5 text-[10px] font-mono font-bold">
          <div className="col-span-9 py-1.5 px-3 rounded bg-[#FEF3C7] border border-[#FCD34D] text-[#92400E] text-center">
            STEPS 01–04 · UNVERIFIED / IN-PROGRESS (EXCLUDED FROM RECYCLED TOTALS)
          </div>
          <div className="col-span-3 py-1.5 px-3 rounded bg-[#14532D] text-white text-center">
            STEP 05 · VERIFIED
          </div>
        </div>
        <div className="rounded-xl bg-white border border-[#DCE4DE] p-3 grid grid-cols-12 gap-3 items-center">
          <div className="col-span-9">
            <p className="font-mono text-[9px] font-bold text-[#047857]">PARALLEL COMMUNITY LOOP · ISSUE REPORTING</p>
            <p className="text-xs text-[#4A5D52] mt-0.5">
              Citizens report dumping, overflowing bins, hazardous spills, or blocked drains with optional photo evidence; Admins track Submitted → In Review → Resolved.
            </p>
          </div>
          <img src={VAN_IMAGE} alt="Electric collection van" className="col-span-3 h-16 w-full object-cover rounded-lg border border-[#DCE4DE]" />
        </div>
      </div>
    ),
  },
  {
    num: 6,
    eyebrow: '05 · Core Features',
    title: 'Six integrated modules built for everyday community use.',
    notes:
      'Tour all six citizen-facing modules—all working in the current prototype—plus supporting Collector, Centre, and Admin portals, Light/Dark Mode, and Accessibility controls.',
    render: () => (
      <div className="h-full grid grid-cols-3 gap-3">
        {[
          ['01', 'AI Waste Scanner', '4-stage analysis (material, condition, contamination, disposal) with user correction and scan history.', 'Gemini Vision · Server-side'],
          ['02', 'Multilingual AI Assistant', 'Simple Q&A in English, தமிழ், తెలుగు & हिन्दी with voice input, read-aloud & local chat history.', '4 Languages · Voice I/O'],
          ['03', 'Recycling Centre Locator', 'Live Google Maps search by area or "Near Me", material filters & verified vs. sample labels.', 'Google Maps Places API'],
          ['04', 'Waste Collection Management', 'Book doorstep pickups and track Pending, Accepted, In Transit, Completed & Cancelled statuses.', 'Citizen + Collector Portals'],
          ['05', 'Community Issue Reporting', 'Categorized reports with optional compressed photo attachments and Admin review console.', 'Subcollection Thumbnails'],
          ['06', 'Environmental Impact Dashboard', 'Separates verified recycled waste from estimates, shows 6-month trends & CO₂e methodology.', 'Zero-PII Public Snapshots'],
        ].map(([n, t, d, m]) => (
          <div key={n} className="rounded-xl bg-white border border-[#DCE4DE] p-3.5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="w-7 h-7 rounded-md bg-[#E6F4EE] text-[#14532D] font-mono text-xs font-bold flex items-center justify-center">{n}</span>
                <SlideBadge>Implemented</SlideBadge>
              </div>
              <h3 className="font-bold text-sm text-[#132219]">{t}</h3>
              <p className="text-[11px] text-[#4A5D52] mt-1 leading-snug">{d}</p>
            </div>
            <p className="pt-2 mt-2 border-t border-[#DCE4DE] font-mono text-[9px] font-bold text-[#047857]">{m}</p>
          </div>
        ))}
      </div>
    ),
  },
  {
    num: 7,
    eyebrow: '06 · AI-Powered Intelligence',
    title: 'Honest, four-stage AI analysis—never blind auto-approval.',
    notes:
      'Explain why EcoConnect AI separates material identification from visible condition and contamination. No fabricated accuracy percentages—instead, separate confidence scores and citizen corrections.',
    render: () => (
      <div className="h-full grid grid-cols-12 gap-4 items-stretch">
        <div className="col-span-7 flex flex-col justify-between gap-2">
          {[
            ['1', 'MATERIAL IDENTIFIED', 'Identifies base material (e.g., PET, cardboard, glass) separately from cleanliness.', false],
            ['2', 'VISIBLE CONDITION', 'Flags intact, lightly soiled, wet/greasy, crushed, or unverifiable hidden surfaces.', false],
            ['3', 'CONTAMINATION CHECK', 'Assesses residue, oil soak, or mixed layers. Uses "unknown" when interiors are hidden.', 'amber'],
            ['4', 'DISPOSAL GUIDANCE', 'Never marks heavily contaminated items as accepted recyclable waste. Adds prep & safety steps.', 'green'],
          ].map(([n, t, d, tone]) => (
            <div
              key={n as string}
              className={`rounded-lg p-3 border flex items-start gap-2.5 ${
                tone === 'amber'
                  ? 'bg-[#FEF3C7] border-[#FCD34D]'
                  : tone === 'green'
                    ? 'bg-[#E6F4EE] border-[#047857]'
                    : 'bg-white border-[#DCE4DE]'
              }`}
            >
              <span className={`w-6 h-6 rounded font-mono text-xs font-bold shrink-0 flex items-center justify-center text-white ${tone === 'amber' ? 'bg-[#92400E]' : 'bg-[#14532D]'}`}>{n}</span>
              <div>
                <p className="font-mono text-[10px] font-bold text-[#132219]">{t}</p>
                <p className="text-[11px] text-[#4A5D52]">{d}</p>
              </div>
            </div>
          ))}
        </div>
        <div className="col-span-5 flex flex-col justify-between gap-3">
          <div className="rounded-xl overflow-hidden border border-[#DCE4DE] bg-white">
            <img src={SCANNER_IMAGE} alt="Household waste items sorted" className="w-full h-36 object-cover" />
            <p className="px-2.5 py-1.5 text-[10px] italic text-[#4A5D52]">Illustrative household items across 4 waste streams.</p>
          </div>
          <div className="grid grid-cols-2 gap-2.5 flex-1">
            <div className="rounded-xl bg-[#FEF3C7] border border-[#FCD34D] p-3">
              <p className="font-bold text-xs text-[#92400E]">AI Prediction</p>
              <ul className="mt-1.5 text-[10.5px] text-[#78350F] space-y-1">
                <li>• Advisory guidance</li>
                <li>• Shows uncertainty</li>
                <li>• User-correctable</li>
                <li>• Never counted as kg</li>
              </ul>
            </div>
            <div className="rounded-xl bg-[#E6F4EE] border border-[#047857] p-3">
              <p className="font-bold text-xs text-[#14532D]">Verified Outcome</p>
              <ul className="mt-1.5 text-[10.5px] text-[#065F46] space-y-1">
                <li>• Confirmed at centre</li>
                <li>• Actual weighed mass</li>
                <li>• Role-logged record</li>
                <li>• Powers impact totals</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    ),
  },
  {
    num: 8,
    dark: true,
    eyebrow: '07 · System Architecture',
    title: 'Secure, scalable architecture with zero exposed AI keys.',
    notes:
      'Highlight the three clean tiers: React 19 SPA client, Node.js/Express backend keeping the Gemini API key server-side with Zod validation, and Firebase Auth + Firestore RBAC plus Google Maps Platform.',
    render: () => (
      <div className="h-full flex flex-col justify-between gap-3">
        <div className="grid grid-cols-12 gap-3.5 flex-1 items-stretch">
          <div className="col-span-4 rounded-xl bg-[#192720] border border-[#38B879] p-3.5 flex flex-col justify-between">
            <div>
              <SlideBadge dark>Client Layer · SPA</SlideBadge>
              <h3 className="text-base font-bold text-[#F1F5F2] mt-2">React 19 + TypeScript</h3>
              <p className="font-mono text-[9px] text-[#A7B5AC]">Vite 8 · Tailwind CSS v4</p>
              <div className="mt-2.5 space-y-1.5 text-[10.5px] text-[#F1F5F2]">
                {['Citizen Dashboard & Scanner UI', '4-Lang Assistant + Voice I/O', 'Light/Dark Mode & A11y Controls', 'Collector / Centre / Admin Portals', 'Recharts Impact Charts'].map((i) => (
                  <div key={i} className="rounded bg-[#22352B] border border-[#31483C] px-2.5 py-1">{i}</div>
                ))}
              </div>
            </div>
          </div>
          <div className="col-span-8 grid grid-rows-2 gap-3.5">
            <div className="grid grid-cols-2 gap-3.5">
              <div className="rounded-xl bg-[#192720] border border-[#3D5A4B] p-3.5">
                <span className="font-mono text-[9px] font-bold text-[#93C5FD]">BACKEND · PORT 3000</span>
                <h3 className="text-sm font-bold text-[#F1F5F2] mt-1">Node.js + Express</h3>
                <p className="text-[10.5px] text-[#A7B5AC] mt-1.5 leading-relaxed">
                  POST /api/ai/scan-waste<br />POST /api/ai/assistant<br />Zod validation &amp; JSON enforcement
                </p>
              </div>
              <div className="rounded-xl bg-[#22352B] border border-[#38B879] p-3.5">
                <span className="font-mono text-[9px] font-bold text-[#4CD493]">AI INTELLIGENCE LAYER</span>
                <h3 className="text-sm font-bold text-[#F1F5F2] mt-1">Google Gemini API</h3>
                <p className="text-[10.5px] text-[#A7B5AC] mt-1.5 leading-relaxed">
                  Server-side @google/genai SDK<br />4-stage vision schema &amp; 4-lang Q&amp;A<br />Zero client key exposure
                </p>
              </div>
            </div>
            <div className="grid grid-cols-12 gap-3.5">
              <div className="col-span-7 rounded-xl bg-[#192720] border border-[#3D5A4B] p-3.5">
                <span className="font-mono text-[9px] font-bold text-[#FCD34D]">AUTH &amp; FIRESTORE</span>
                <h3 className="text-sm font-bold text-[#F1F5F2] mt-1">Firebase Auth + Cloud Firestore</h3>
                <p className="font-mono text-[9px] text-[#4CD493] mt-1.5 leading-relaxed">
                  users · recycling_centres · collection_requests · community_reports (+attachments) · impact_records · community_impact
                </p>
              </div>
              <div className="col-span-5 rounded-xl bg-[#192720] border border-[#3D5A4B] p-3.5">
                <span className="font-mono text-[9px] font-bold text-[#5EEAD4]">LOCATION · MAPS SDK</span>
                <h3 className="text-sm font-bold text-[#F1F5F2] mt-1">Google Maps Platform</h3>
                <p className="text-[10.5px] text-[#A7B5AC] mt-1.5 leading-relaxed">
                  Places search, Near Me pins, Light/Dark tiles &amp; directions
                </p>
              </div>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 justify-between font-mono text-[9px] text-[#F1F5F2]">
          {['Server-Only Gemini Key', 'Zod Input Validation', 'Role-Based Firestore Rules', 'Zero-PII Snapshots', 'Browser Speech API'].map((s) => (
            <span key={s} className="px-3 py-1 rounded-full bg-[#22352B] border border-[#3D5A4B]">{s}</span>
          ))}
        </div>
      </div>
    ),
  },
  {
    num: 9,
    eyebrow: '08 · Technology Stack',
    title: 'Modern, proven tools chosen for reliability, speed, and accessibility.',
    notes:
      'Summarize why each stack choice exists: Express + Zod protects secrets; Firestore subcollections keep photo report queries fast; Web Speech API adds voice with zero backend cost.',
    render: () => (
      <div className="h-full overflow-hidden rounded-xl border border-[#DCE4DE] bg-white">
        <table className="w-full h-full text-xs">
          <thead className="bg-[#14532D] text-white">
            <tr>
              <th className="p-2.5 text-left">Layer</th>
              <th className="p-2.5 text-left">Technologies</th>
              <th className="p-2.5 text-left">Purpose</th>
              <th className="p-2.5 text-left">Why Chosen</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#DCE4DE]">
            {[
              ['Frontend UI', 'React 19, TypeScript, Vite 8, Tailwind v4', '4 role dashboards, Light/Dark & A11y', 'Strong typing, fast builds & clean tokens'],
              ['Backend API', 'Node.js, Express, Zod, dotenv', 'Serves SPA & /api/ai/* proxy routes', 'Protects keys & validates payloads'],
              ['AI & Vision', 'Google Gemini API (@google/genai)', '4-stage waste scanner & 4-lang assistant', 'Strong multimodal & regional fluency'],
              ['Auth & DB', 'Firebase Auth & Cloud Firestore', 'Google Sign-In, RBAC & real-time sync', 'Serverless scale & strict rule security'],
              ['Maps', '@vis.gl/react-google-maps', 'Live search, pins, Near Me & directions', 'Verified real-world locations & theming'],
              ['Viz & UX', 'Recharts, Lucide, Web Speech, i18n', 'Verified charts, voice I/O & 4 languages', 'Accessible, lightweight & responsive'],
            ].map((r) => (
              <tr key={r[0]}>
                <td className="p-2.5 bg-[#E6F4EE] text-[#14532D] font-mono font-bold text-[10.5px]">{r[0]}</td>
                <td className="p-2.5 font-semibold text-[#132219]">{r[1]}</td>
                <td className="p-2.5 text-[#4A5D52]">{r[2]}</td>
                <td className="p-2.5 text-[#4A5D52]">{r[3]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    ),
  },
  {
    num: 10,
    eyebrow: '09 · Actual Prototype',
    title: 'Working prototype—insert your real screenshots before pitching.',
    notes:
      'Dedicated empty screenshot frames so no UI is fabricated. Replace these placeholders in the downloaded .pptx with real screenshots from your running EcoConnect AI app (include a Dark Mode capture!).',
    render: () => (
      <div className="h-full grid grid-cols-12 gap-3">
        <div className="col-span-6 flex flex-col gap-3">
          <div className="flex-1 rounded-xl border border-dashed border-[#047857] bg-white p-3 flex flex-col justify-center items-center text-center">
            <span className="font-mono text-[9px] text-[#047857] mb-1">ecoconnect-ai / landing</span>
            <p className="font-bold text-xs text-[#14532D]">PLACEHOLDER: Homepage &amp; Navigation</p>
            <p className="text-[10px] text-[#4A5D52] mt-1">Insert real screenshot showing hero, EcoConnect AI logo &amp; Light/Dark toggle.</p>
          </div>
          <div className="flex-1 rounded-xl border border-dashed border-[#047857] bg-white p-3 flex flex-col justify-center items-center text-center">
            <span className="font-mono text-[9px] text-[#047857] mb-1">ecoconnect-ai / dashboard</span>
            <p className="font-bold text-xs text-[#14532D]">PLACEHOLDER: Citizen Dashboard</p>
            <p className="text-[10px] text-[#4A5D52] mt-1">Capture status breakdown &amp; verified vs. estimated totals.</p>
          </div>
        </div>
        <div className="col-span-3 rounded-xl border border-dashed border-[#047857] bg-white p-3 flex flex-col justify-center items-center text-center">
          <span className="font-mono text-[9px] text-[#047857] mb-1">mobile / scanner</span>
          <p className="font-bold text-xs text-[#14532D]">PLACEHOLDER: AI Waste Scanner</p>
          <p className="text-[10px] text-[#4A5D52] mt-1">Capture separated Material, Condition, Contamination &amp; Disposal output.</p>
        </div>
        <div className="col-span-3 flex flex-col gap-3">
          <div className="flex-1 rounded-xl border border-dashed border-[#047857] bg-white p-3 flex flex-col justify-center items-center text-center">
            <span className="font-mono text-[9px] text-[#047857] mb-1">/centres</span>
            <p className="font-bold text-xs text-[#14532D]">Maps &amp; Assistant</p>
          </div>
          <div className="flex-1 rounded-xl border border-dashed border-[#047857] bg-white p-3 flex flex-col justify-center items-center text-center">
            <span className="font-mono text-[9px] text-[#047857] mb-1">/impact</span>
            <p className="font-bold text-xs text-[#14532D]">Impact &amp; Role Portals</p>
          </div>
        </div>
      </div>
    ),
  },
  {
    num: 11,
    eyebrow: '10 · Innovation & Uniqueness',
    title: 'Built as an accountable civic platform—not just a recycling guide.',
    notes:
      'Focus on the combination of contamination-aware AI, 4-language voice accessibility, verified-only accounting, and zero-PII public snapshots inside one cohesive 4-role system.',
    render: () => (
      <div className="h-full grid grid-cols-2 gap-3 content-center">
        {[
          ['01', 'End-to-End 4-Role Ecosystem', 'Unifies Citizens, Collectors, Recycling Centres & Admins on one live Firestore state machine.'],
          ['02', 'Contamination-Aware AI', 'Separates base material from condition & contamination; never auto-marks soiled items recyclable.'],
          ['03', 'True Regional Language UX', 'Consistent English, தமிழ், తెలుగు & हिन्दी across nav, scanner, assistant & voice I/O.'],
          ['04', 'Accessibility by Default', 'Normal/Large/XL text scaling, High Contrast, Light/Dark Mode, keyboard skip-links & read-aloud.'],
          ['05', 'Verified-Only Impact Ledger', 'Strict architectural separation between unverified requests and weighed facility deliveries.'],
          ['06', 'Zero-PII Community Sharing', 'Anonymized snapshots share trends without exposing citizen names, emails, or addresses.'],
        ].map(([n, t, b]) => (
          <div key={n} className="rounded-xl bg-white border border-[#DCE4DE] p-3.5 flex items-start gap-3">
            <span className="w-7 h-7 rounded-md bg-[#14532D] text-white font-mono text-xs font-bold shrink-0 flex items-center justify-center">{n}</span>
            <div>
              <p className="font-bold text-sm text-[#132219]">{t}</p>
              <p className="text-[11px] text-[#4A5D52] mt-0.5 leading-snug">{b}</p>
            </div>
          </div>
        ))}
      </div>
    ),
  },
  {
    num: 12,
    eyebrow: '11 · Social & Environmental Impact',
    title: 'Designed for measurable outcomes—with zero invented metrics.',
    notes:
      'Emphasize integrity: EcoConnect AI is a hackathon prototype, so we present no fake user counts or fabricated carbon savings—only live measurable KPIs and the conservative CO2e planning formula.',
    render: () => (
      <div className="h-full flex flex-col justify-between gap-3">
        <div className="grid grid-cols-4 gap-2.5">
          {[
            ['CITIZENS', 'Less confusion, safer hazardous handling & native-language guidance.'],
            ['COLLECTORS', 'Digital pickup queue with material tags, weights & transit status.'],
            ['CENTRES', 'Cleaner incoming loads & verifiable mass logging.'],
            ['COMMUNITIES', 'Traceable issue reporting & honest shared dashboards.'],
          ].map(([k, v]) => (
            <div key={k} className="rounded-lg bg-white border border-[#DCE4DE] p-3">
              <p className="font-mono text-[9px] font-bold text-[#047857]">{k}</p>
              <p className="text-[10.5px] text-[#132219] mt-1 leading-snug">{v}</p>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-12 gap-3 flex-1">
          <div className="col-span-7 rounded-xl bg-white border border-[#DCE4DE] p-3 text-[11px] space-y-1.5">
            <p className="font-mono text-[9px] font-bold text-[#14532D]">LIVE FIRESTORE KPIs</p>
            <p>• <strong>Verified Recycled Mass (kg)</strong> — facility-weighed only</p>
            <p>• <strong>Completion Rate (%)</strong> — verified ÷ non-cancelled</p>
            <p>• <strong>Category &amp; Material Split</strong> — recyclable / organic / hazardous</p>
            <p>• <strong>Community Participation</strong> — anonymized role counts</p>
            <p>• <strong>6-Month Historical Trends</strong> — month_YYYY_MM snapshots</p>
          </div>
          <div className="col-span-5 rounded-xl bg-white border border-[#047857] p-3.5 flex flex-col justify-between">
            <div>
              <span className="inline-block px-2 py-0.5 rounded bg-[#FEF3C7] text-[#92400E] font-mono text-[8.5px] font-bold">ESTIMATED · NOT AUDITED</span>
              <p className="font-bold text-sm text-[#132219] mt-1.5">Transparent CO₂e Factor Model</p>
            </div>
            <div className="space-y-2 text-[10.5px]">
              {[
                ['Recyclable', '1.4 kg CO₂e/kg', '100%', '#14532D'],
                ['Hazardous / E-Waste', '0.8 kg CO₂e/kg', '57%', '#991B1B'],
                ['Organic', '0.5 kg CO₂e/kg', '36%', '#92400E'],
              ].map(([l, v, w, col]) => (
                <div key={l}>
                  <div className="flex justify-between font-semibold text-[#132219]">
                    <span>{l}</span>
                    <span className="font-mono text-[9.5px]">{v}</span>
                  </div>
                  <div className="h-2 rounded-full bg-[#EDF2EE] mt-0.5 overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: w, backgroundColor: col }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    ),
  },
  {
    num: 13,
    eyebrow: '12 · Feasibility & Roadmap',
    title: 'Working prototype today, clear roadmap to community scale.',
    notes:
      'Clearly separate built prototype features (green) from proposed future enhancements (amber). Outline a realistic campus/ward pilot before municipal integration.',
    render: () => (
      <div className="h-full flex flex-col justify-between gap-3">
        <div className="grid grid-cols-2 gap-3.5 flex-1">
          <div className="rounded-xl bg-white border border-[#047857] p-3.5">
            <SlideBadge>✓ Implemented Today</SlideBadge>
            <ul className="mt-2 text-[11px] text-[#132219] space-y-1">
              <li>✓ Full-stack React 19 + Express + Firestore app</li>
              <li>✓ 4-stage AI Waste Scanner + corrections</li>
              <li>✓ 4-language AI Assistant + voice I/O</li>
              <li>✓ Google Maps locator &amp; directory</li>
              <li>✓ Pickups, collector queue &amp; weight verification</li>
              <li>✓ Issue reporting + Admin console + Light/Dark</li>
            </ul>
          </div>
          <div className="rounded-xl bg-white border border-[#FCD34D] p-3.5">
            <span className="inline-flex px-2.5 py-0.5 rounded-full bg-[#FEF3C7] border border-[#FCD34D] text-[#92400E] font-mono text-[9px] font-bold">PROPOSED · FUTURE SCOPE</span>
            <ul className="mt-2 text-[11px] text-[#4A5D52] space-y-1">
              <li>○ Offline-first PWA caching for low-connectivity wards</li>
              <li>○ Optimized collector route clustering</li>
              <li>○ SMS / WhatsApp / push pickup notifications</li>
              <li>○ City-specific municipal bin-rule datasets</li>
              <li>○ Digital scale / QR handover verification</li>
              <li>○ Additional regional language packs</li>
            </ul>
          </div>
        </div>
        <div className="grid grid-cols-12 gap-2.5 items-stretch">
          {[
            ['PHASE 1 · PILOT', 'Campus / Ward', 'Validate with households, 1–2 collectors & partner MRF.'],
            ['PHASE 2 · CITY', 'Municipal Links', 'Collaborate with RWAs, NGOs & urban local bodies.'],
            ['PHASE 3 · SCALE', 'Multi-Region', 'Expand languages & local rules on serverless cloud.'],
          ].map(([p, t, d], idx) => (
            <div key={p} className={`col-span-3 rounded-lg p-2.5 border ${idx === 0 ? 'bg-[#E6F4EE] border-[#047857]' : 'bg-white border-[#DCE4DE]'}`}>
              <p className="font-mono text-[8.5px] font-bold text-[#047857]">{p}</p>
              <p className="font-bold text-xs text-[#132219]">{t}</p>
              <p className="text-[10px] text-[#4A5D52]">{d}</p>
            </div>
          ))}
          <img src={CENTRE_IMAGE} alt="Recycling centre facility" className="col-span-3 h-20 w-full object-cover rounded-lg border border-[#DCE4DE]" />
        </div>
      </div>
    ),
  },
  {
    num: 14,
    dark: true,
    eyebrow: 'Conclusion',
    title: 'Let’s build cleaner communities, together.',
    notes:
      'Close strongly with the tagline and three pillars—accessible, intelligent, accountable. Invite judges to explore the live prototype and replace placeholder team contact details before pitching.',
    render: () => (
      <div className="h-full grid grid-cols-12 gap-5 items-center">
        <div className="col-span-7 space-y-4">
          <EcoConnectLogo forceDark />
          <SlideBadge dark>Accessible · Intelligent · Verified</SlideBadge>
          <h2 className="text-4xl font-extrabold text-[#F1F5F2] leading-tight">
            Let’s build cleaner<br />communities, together.
          </h2>
          <div className="w-16 h-1 bg-[#38B879] rounded-full" />
          <p className="text-sm text-[#A7B5AC] leading-relaxed">
            EcoConnect AI turns everyday uncertainty into confident action—connecting households, collectors, recycling centres, and administrators on one honest, multilingual platform.
          </p>
          <div className="grid grid-cols-3 gap-2.5 text-xs">
            {[
              ['ACCESSIBLE', '4 langs, voice & A11y'],
              ['INTELLIGENT', 'Honest 4-stage AI'],
              ['ACCOUNTABLE', 'Verified-only impact'],
            ].map(([k, v]) => (
              <div key={k} className="rounded-lg bg-[#192720] border border-[#31483C] p-2.5">
                <p className="font-mono text-[9px] font-bold text-[#4CD493]">{k}</p>
                <p className="text-[#F1F5F2] mt-0.5 text-[11px]">{v}</p>
              </div>
            ))}
          </div>
          <p className="font-mono text-[10px] text-[#A7B5AC]">
            Thank you! · [Team Name] · [Contact Email / Demo URL]
          </p>
        </div>
        <div className="col-span-5 space-y-2.5">
          <img src={HERO_IMAGE} alt="Community recycling" className="w-full h-36 object-cover rounded-xl border border-[#3D5A4B]" />
          <div className="grid grid-cols-2 gap-2.5">
            <img src={VAN_IMAGE} alt="Collection van" className="w-full h-28 object-cover rounded-xl border border-[#3D5A4B]" />
            <img src={CENTRE_IMAGE} alt="Recycling facility" className="w-full h-28 object-cover rounded-xl border border-[#3D5A4B]" />
          </div>
          <p className="text-center text-xs italic font-semibold text-[#4CD493]">
            Smarter Waste Management. Cleaner Communities.
          </p>
        </div>
      </div>
    ),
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
      className="fixed inset-0 z-50 bg-[#0D1410]/90 backdrop-blur-sm flex flex-col p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="EcoConnect AI Pitch Deck Preview"
    >
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3 text-[#F1F5F2]">
        <div className="flex items-center gap-3 min-w-0">
          <span className="font-mono text-xs font-bold px-2.5 py-1 rounded bg-[#22352B] border border-[#31483C] text-[#4CD493]">
            {String(slide.num).padStart(2, '0')} / {SLIDES.length}
          </span>
          <span className="text-sm font-semibold truncate">
            EcoConnect AI — Hackathon Pitch Deck
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowNotes((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#22352B] border border-[#31483C] text-[#F1F5F2] hover:bg-[#2A4035] cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" />
            {showNotes ? 'Hide Notes' : 'Speaker Notes'}
          </button>
          <a
            href="/api/pitch-deck/download"
            download="EcoConnect-AI-Pitch-Deck.pptx"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-[#38B879] text-[#0D1913] hover:bg-[#4CD493] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Download .pptx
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

        <div
          className={`w-full max-w-5xl aspect-video rounded-2xl overflow-hidden shadow-2xl border p-6 sm:p-8 flex flex-col justify-between ${
            slide.dark
              ? 'bg-[#121A16] border-[#31483C] text-[#F1F5F2]'
              : 'bg-[#F6F8F6] border-[#DCE4DE] text-[#132219]'
          }`}
        >
          {slide.num !== 1 && slide.num !== 14 && (
            <div className="mb-3 shrink-0">
              <div className="flex items-center justify-between">
                <p className={`font-mono text-[10px] font-bold uppercase tracking-widest ${slide.dark ? 'text-[#38B879]' : 'text-[#047857]'}`}>
                  {slide.eyebrow}
                </p>
                <span className={`text-[10px] font-semibold ${slide.dark ? 'text-[#A7B5AC]' : 'text-[#7B8E82]'}`}>
                  EcoConnect AI
                </span>
              </div>
              <h2 className={`text-lg sm:text-2xl font-bold mt-0.5 leading-tight ${slide.dark ? 'text-[#F1F5F2]' : 'text-[#132219]'}`}>
                {slide.title}
              </h2>
            </div>
          )}

          <div className="flex-1 min-h-0 overflow-hidden">{slide.render()}</div>

          {slide.num !== 1 && slide.num !== 14 && (
            <div className={`mt-2.5 pt-2 border-t flex items-center justify-between text-[10px] shrink-0 ${slide.dark ? 'border-[#31483C] text-[#A7B5AC]' : 'border-[#DCE4DE] text-[#7B8E82]'}`}>
              <span>EcoConnect AI · Smarter Waste Management. Cleaner Communities.</span>
              <span className={`font-mono font-bold ${slide.dark ? 'text-[#38B879]' : 'text-[#14532D]'}`}>
                {String(slide.num).padStart(2, '0')} / {SLIDES.length}
              </span>
            </div>
          )}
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
            <span className="font-mono font-bold text-[#4CD493] mr-2">SPEAKER NOTES:</span>
            {slide.notes}
          </div>
        )}
        <div className="flex items-center justify-center gap-1.5 overflow-x-auto pb-1">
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
        </div>
      </div>
    </div>
  );
}
