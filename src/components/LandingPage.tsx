import {
  ArrowRight,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Languages,
  MapPin,
  Menu,
  Presentation,
  ShieldCheck,
  Truck,
  X,
} from 'lucide-react';
import { useState } from 'react';
import {
  CENTRE_IMAGE,
  HERO_IMAGE,
  SCANNER_IMAGE,
  VAN_IMAGE,
} from '../lib/constants';
import type { AppView } from '../types';
import { useAuth } from './AuthContext';
import { EcoConnectLogo } from './Logo';
import { PitchDeckModal } from './PitchDeckModal';
import { SmartImage } from './SmartImage';
import { ThemeToggleButton } from './ThemeToggleButton';

interface LandingPageProps {
  onGetStarted: (target?: AppView) => void;
}

export function LandingPage({ onGetStarted }: LandingPageProps) {
  const { user, isSigningIn, authError } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [deckOpen, setDeckOpen] = useState(false);

  const navItems = [
    { label: 'AI Scanner', href: '#ai-identification' },
    { label: 'Features', href: '#features' },
    { label: 'How It Works', href: '#how-it-works' },
    { label: 'Community Roles', href: '#roles' },
  ];

  return (
    <div className="min-h-screen bg-[#F6F8F6] text-[#132219]">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-[#F6F8F6]/95 backdrop-blur-sm border-b border-[#DCE4DE]">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 rounded"
          >
            <EcoConnectLogo />
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#4A5D52]"
          >
            {navItems.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="hover:text-[#132219] transition-colors whitespace-nowrap shrink-0"
              >
                {item.label}
              </a>
            ))}
            <button
              type="button"
              onClick={() => setDeckOpen(true)}
              className="inline-flex items-center gap-1.5 hover:text-[#132219] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Presentation className="w-3.5 h-3.5 text-[#047857]" />
              Pitch Deck
            </button>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <ThemeToggleButton />
            <button
              type="button"
              onClick={() => onGetStarted('dashboard')}
              disabled={isSigningIn}
              className="hidden md:inline-flex items-center justify-center px-5 py-2.5 text-sm font-semibold text-white bg-[#14532D] hover:bg-[#0F3F22] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              {user ? 'Open Dashboard' : isSigningIn ? 'Signing in...' : 'Get Started'}
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="md:hidden min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-[#132219] hover:bg-[#EDF2EE] cursor-pointer"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[#DCE4DE] bg-white px-6 py-4 space-y-3">
            {navItems.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className="block py-2 text-sm font-medium text-[#4A5D52] hover:text-[#132219]"
              >
                {item.label}
              </a>
            ))}
            <div className="pt-2 border-t border-[#DCE4DE] space-y-2">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setDeckOpen(true);
                }}
                className="w-full min-h-[40px] inline-flex items-center justify-center gap-1.5 py-2 text-xs font-semibold text-[#14532D] bg-[#E6F4EE] border border-[#B6DFCD] rounded-lg cursor-pointer"
              >
                <Presentation className="w-4 h-4" />
                View Pitch Deck (.pptx)
              </button>
              <ThemeToggleButton showLabel fullWidth />
            </div>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onGetStarted('dashboard');
              }}
              className="w-full py-2.5 text-sm font-semibold text-white bg-[#14532D] hover:bg-[#0F3F22] rounded-lg cursor-pointer"
            >
              {user ? 'Open Dashboard' : 'Get Started'}
            </button>
          </div>
        )}
      </header>

      <main id="top">
        {authError && (
          <div className="max-w-7xl mx-auto px-6 pt-4">
            <div className="bg-[#FEE2E2] border border-[#FCA5A5] text-[#991B1B] px-4 py-3 rounded-lg text-sm">
              {authError}
            </div>
          </div>
        )}

        {/* Hero Section */}
        <section className="max-w-7xl mx-auto px-6 pt-12 pb-14 lg:pt-16 lg:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-sm font-medium text-[#047857] mb-4">
                AI for Every Citizen · Community Waste Platform
              </p>
              <h1 className="text-[clamp(2.25rem,4vw,3.5rem)] font-bold leading-[1.08] tracking-tight text-[#132219] mb-6 max-w-xl">
                Smarter Waste Management. Cleaner Communities.
              </h1>
              <p className="text-base lg:text-lg text-[#4A5D52] leading-relaxed max-w-xl mb-8">
                EcoConnect AI helps households identify everyday waste accurately, ask segregation questions in English, Tamil, Telugu, or Hindi, schedule pickups, and report neighborhood waste issues—connecting citizens directly with collectors, recycling centres, and administrators.
              </p>

              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onGetStarted('dashboard')}
                  disabled={isSigningIn}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#14532D] hover:bg-[#0F3F22] rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-60"
                >
                  {user ? 'Go to My Dashboard' : 'Get Started'}
                  <ArrowRight className="w-4 h-4" />
                </button>
                <a
                  href="#features"
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-[#132219] bg-white border border-[#DCE4DE] hover:bg-[#EDF2EE] rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  Explore Features
                </a>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[300px] lg:min-h-[420px] rounded-2xl overflow-hidden border border-[#DCE4DE] bg-[#EDF2EE]">
                <SmartImage
                  src={HERO_IMAGE}
                  alt="Residents sorting glass, paper, and compostable waste at a sunlit community recycling hub"
                  className="w-full h-full object-cover"
                  fallbackLabel="Community Recycling Hub"
                />
              </div>
            </div>
          </div>

          {/* Honest Full-Width Platform Scope Strip */}
          <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-y border-[#DCE4DE] divide-y sm:divide-y-0 sm:divide-x divide-[#DCE4DE] bg-white rounded-xl overflow-hidden border">
            <div className="p-6">
              <p className="font-mono text-2xl font-semibold text-[#14532D] tabular-nums">4</p>
              <p className="text-sm font-semibold text-[#132219] mt-1">Connected User Roles</p>
              <p className="text-xs text-[#4A5D52] mt-1">Citizens, collectors, recycling centres, admins</p>
            </div>
            <div className="p-6">
              <p className="font-mono text-2xl font-semibold text-[#14532D] tabular-nums">4</p>
              <p className="text-sm font-semibold text-[#132219] mt-1">Languages Supported</p>
              <p className="text-xs text-[#4A5D52] mt-1">English, Tamil, Telugu, and Hindi guidance</p>
            </div>
            <div className="p-6">
              <p className="font-mono text-2xl font-semibold text-[#14532D] tabular-nums">100%</p>
              <p className="text-sm font-semibold text-[#132219] mt-1">Verified-Only Impact</p>
              <p className="text-xs text-[#4A5D52] mt-1">Unverified pickups never count as recycled</p>
            </div>
            <div className="p-6">
              <p className="font-mono text-2xl font-semibold text-[#14532D] tabular-nums">4 Streams</p>
              <p className="text-sm font-semibold text-[#132219] mt-1">Clear Segregation</p>
              <p className="text-xs text-[#4A5D52] mt-1">Recyclable, organic, general, and hazardous</p>
            </div>
          </div>
        </section>

        {/* Introduction to AI Waste Identification */}
        <section id="ai-identification" className="bg-white border-y border-[#DCE4DE] py-16 lg:py-24">
          <div className="max-w-7xl mx-auto px-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-stretch">
              <div className="lg:col-span-6 order-2 lg:order-1">
                <div className="h-full min-h-[280px] rounded-2xl overflow-hidden border border-[#DCE4DE] bg-[#EDF2EE]">
                  <SmartImage
                    src={SCANNER_IMAGE}
                    alt="Household waste items including a plastic bottle, cardboard, aluminum can, glass jar, food peels, and a battery sorted on a stone table"
                    className="w-full h-full object-cover"
                    fallbackLabel="AI Waste Identification Guide"
                  />
                </div>
              </div>

              <div className="lg:col-span-6 flex flex-col justify-center order-1 lg:order-2">
                <p className="text-sm font-medium text-[#047857] mb-3">AI Waste Identification</p>
                <h2 className="text-3xl lg:text-4xl font-bold tracking-tight text-[#132219] mb-5">
                  Honest sorting guidance from a single photograph.
                </h2>
                <p className="text-[#4A5D52] leading-relaxed mb-6">
                  Upload or capture a photo of any household item. EcoConnect AI predicts the likely waste stream, explains its reasoning in plain language, and lists practical preparation steps such as rinsing, flattening, or keeping batteries separate.
                </p>
                <ul className="space-y-3.5 mb-8 text-sm text-[#132219]">
                  <li className="flex items-start gap-3">
                    <CheckCircle2 className="w-4 h-4 text-[#047857] shrink-0 mt-0.5" />
                    <span>Displays confidence level and explicitly flags materials that photos alone cannot confirm (such as plastic resin codes or inner coatings).</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <CheckCircle2 className="w-4 h-4 text-[#047857] shrink-0 mt-0.5" />
                    <span>Lets citizens correct any inaccurate prediction before saving it to their personal waste log.</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <CheckCircle2 className="w-4 h-4 text-[#047857] shrink-0 mt-0.5" />
                    <span>All image analysis runs securely on the server—no AI keys are exposed in the browser.</span>
                  </li>
                </ul>
                <div>
                  <button
                    type="button"
                    onClick={() => onGetStarted('scanner')}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#14532D] hover:bg-[#0F3F22] rounded-lg transition-colors cursor-pointer"
                  >
                    <Camera className="w-4 h-4" />
                    Try AI Waste Scanner
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Asymmetric Feature Highlights Bento Grid */}
        <section id="features" className="max-w-7xl mx-auto px-6 py-16 lg:py-24">
          <div className="max-w-2xl mb-12">
            <p className="text-sm font-medium text-[#047857] mb-3">Platform Capabilities</p>
            <h2 className="text-3xl lg:text-4xl font-bold tracking-tight text-[#132219]">
              Built for everyday households and local waste teams.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-2 bg-white border border-[#DCE4DE] rounded-2xl p-8 flex flex-col justify-between">
              <div>
                <Languages className="w-6 h-6 text-[#14532D] mb-4" />
                <h3 className="text-xl font-bold text-[#132219] mb-2">
                  Multilingual AI Assistant with Voice Support
                </h3>
                <p className="text-sm text-[#4A5D52] leading-relaxed max-w-xl">
                  Ask waste segregation, composting, or hazardous disposal questions in English, Tamil (தமிழ்), Telugu (తెలుగు), or Hindi (हिन्दी). Citizens can speak questions using microphone input and listen to replies via built-in text-to-speech where supported by the browser.
                </p>
              </div>
              <div className="mt-6 pt-5 border-t border-[#DCE4DE] flex flex-wrap items-center justify-between gap-4">
                <span className="text-xs text-[#4A5D52]">English · தமிழ் · తెలుగు · हिन्दी</span>
                <button
                  type="button"
                  onClick={() => onGetStarted('assistant')}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#14532D] hover:text-[#047857] cursor-pointer"
                >
                  Open Assistant
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="bg-white border border-[#DCE4DE] rounded-2xl p-8 flex flex-col justify-between">
              <div>
                <MapPin className="w-6 h-6 text-[#14532D] mb-4" />
                <h3 className="text-xl font-bold text-[#132219] mb-2">
                  Recycling Centre Locator
                </h3>
                <p className="text-sm text-[#4A5D52] leading-relaxed">
                  Filter drop-off points by accepted material, inspect operating hours, and clearly distinguish verified facilities from clearly marked sample listings.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onGetStarted('centres')}
                className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-[#14532D] hover:text-[#047857] cursor-pointer"
              >
                Browse Centres
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-white border border-[#DCE4DE] rounded-2xl p-8 flex flex-col justify-between">
              <div>
                <Truck className="w-6 h-6 text-[#14532D] mb-4" />
                <h3 className="text-xl font-bold text-[#132219] mb-2">
                  Pickup Requests & Tracking
                </h3>
                <p className="text-sm text-[#4A5D52] leading-relaxed">
                  Select recyclable streams, enter estimated weight and pickup location, and track status from Pending through Collector Pickup to Recycling Centre Verification.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onGetStarted('collections')}
                className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-[#14532D] hover:text-[#047857] cursor-pointer"
              >
                Request Collection
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="md:col-span-2 bg-white border border-[#DCE4DE] rounded-2xl p-8 grid grid-cols-1 sm:grid-cols-2 gap-6 items-center">
              <div>
                <ClipboardCheck className="w-6 h-6 text-[#14532D] mb-4" />
                <h3 className="text-xl font-bold text-[#132219] mb-2">
                  Community Issue Reporting & Verified Impact
                </h3>
                <p className="text-sm text-[#4A5D52] leading-relaxed mb-5">
                  Report illegal dumping, overflowing bins, or blocked drains with location details and status tracking. Impact dashboards strictly distinguish submitted estimates from recycling centre–verified weight.
                </p>
                <button
                  type="button"
                  onClick={() => onGetStarted('reports')}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#14532D] hover:text-[#047857] cursor-pointer"
                >
                  Report an Issue
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
              <div className="h-48 sm:h-full min-h-[180px] rounded-xl overflow-hidden border border-[#DCE4DE] bg-[#EDF2EE]">
                <SmartImage
                  src={VAN_IMAGE}
                  alt="Electric community waste collection van parked on a clean tree-lined residential street"
                  className="w-full h-full object-cover"
                  fallbackLabel="Neighborhood Collection Vehicle"
                />
              </div>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="bg-white border-y border-[#DCE4DE] py-16 lg:py-24">
          <div className="max-w-7xl mx-auto px-6">
            <div className="max-w-2xl mb-12">
              <p className="text-sm font-medium text-[#047857] mb-3">How It Works</p>
              <h2 className="text-3xl lg:text-4xl font-bold tracking-tight text-[#132219]">
                From household sorting to verified recycling.
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
              {[
                {
                  step: '01',
                  title: 'Identify & Learn',
                  body: 'Scan an item photo or ask the multilingual assistant to confirm the right waste stream and preparation steps.',
                },
                {
                  step: '02',
                  title: 'Request Pickup or Drop Off',
                  body: 'Book a doorstep recyclable pickup with estimated weight or locate an accepting community recycling centre.',
                },
                {
                  step: '03',
                  title: 'Collect & Hand Over',
                  body: 'Assigned waste collectors accept requests, update transit progress, and deliver separated material to a facility.',
                },
                {
                  step: '04',
                  title: 'Verify & Measure Impact',
                  body: 'Only recycling-centre-verified weights count toward community recycling metrics and CO₂ savings estimates.',
                },
              ].map((item) => (
                <div key={item.step} className="pt-6 border-t border-[#DCE4DE]">
                  <p className="font-mono text-sm font-semibold text-[#047857] mb-3 tabular-nums">
                    {item.step}.
                  </p>
                  <h3 className="text-lg font-bold text-[#132219] mb-2">{item.title}</h3>
                  <p className="text-sm text-[#4A5D52] leading-relaxed">{item.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Community Impact Integrity + 4 User Roles */}
        <section id="roles" className="max-w-7xl mx-auto px-6 py-16 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-stretch mb-16">
            <div className="lg:col-span-7 flex flex-col justify-center">
              <p className="text-sm font-medium text-[#047857] mb-3">Four Connected Roles</p>
              <h2 className="text-3xl lg:text-4xl font-bold tracking-tight text-[#132219] mb-6">
                Role-based dashboards with accountable workflows.
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="p-5 bg-white border border-[#DCE4DE] rounded-xl">
                  <h3 className="text-base font-bold text-[#132219] mb-1.5">Citizens</h3>
                  <p className="text-sm text-[#4A5D52] leading-relaxed">
                    Scan waste, ask questions in 4 languages, find centres, book collections, submit reports, and view personal verified impact.
                  </p>
                </div>
                <div className="p-5 bg-white border border-[#DCE4DE] rounded-xl">
                  <h3 className="text-base font-bold text-[#132219] mb-1.5">Waste Collectors</h3>
                  <p className="text-sm text-[#4A5D52] leading-relaxed">
                    Claim pending pickup requests, update collection status through transit and handover, and track daily pickup queues.
                  </p>
                </div>
                <div className="p-5 bg-white border border-[#DCE4DE] rounded-xl">
                  <h3 className="text-base font-bold text-[#132219] mb-1.5">Recycling Centres</h3>
                  <p className="text-sm text-[#4A5D52] leading-relaxed">
                    Verify delivered recyclable weights, record completed impact entries, and manage accepted materials and hours.
                  </p>
                </div>
                <div className="p-5 bg-white border border-[#DCE4DE] rounded-xl">
                  <h3 className="text-base font-bold text-[#132219] mb-1.5">Community Administrators</h3>
                  <p className="text-sm text-[#4A5D52] leading-relaxed">
                    Review citizen issue reports, approve collector/recycler role requests, verify facilities, and monitor honest community totals.
                  </p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="h-full min-h-[280px] rounded-2xl overflow-hidden border border-[#DCE4DE] bg-[#EDF2EE]">
                <SmartImage
                  src={CENTRE_IMAGE}
                  alt="Organized community material recovery and recycling centre interior with baled paper and plastics"
                  className="w-full h-full object-cover"
                  fallbackLabel="Community Material Recovery Centre"
                />
              </div>
            </div>
          </div>

          {/* Transparent Data Commitment Banner */}
          <div className="theme-cta-banner bg-[#14532D] text-white rounded-2xl p-8 lg:p-12 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 text-emerald-200 text-sm font-medium mb-3">
                <ShieldCheck className="w-4 h-4" />
                <span>Verified Recycling Data Policy</span>
              </div>
              <h2 className="text-2xl lg:text-3xl font-bold tracking-tight mb-3">
                No fabricated recycling numbers. Ever.
              </h2>
              <p className="text-sm lg:text-base text-emerald-100 leading-relaxed">
                Community impact charts inside EcoConnect AI read live from Cloud Firestore. Unverified pickup requests are always displayed separately from recycling-centre-verified weights, and sample directory listings are clearly labeled until replaced with verified local facilities.
              </p>
            </div>
            <div className="shrink-0">
              <button
                type="button"
                onClick={() => onGetStarted('impact')}
                className="theme-cta-button inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-[#14532D] bg-white hover:bg-[#E6F4EE] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                Open Impact Dashboard
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-[#DCE4DE] bg-white">
        <div className="max-w-7xl mx-auto px-6 py-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <EcoConnectLogo compact />
            <span className="text-xs text-[#4A5D52]">
              AI for Every Citizen · Community Waste Management Platform
            </span>
          </div>
          <nav className="flex flex-wrap items-center gap-6 text-sm text-[#4A5D52]">
            <a href="#ai-identification" className="hover:text-[#132219]">
              AI Scanner
            </a>
            <a href="#features" className="hover:text-[#132219]">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-[#132219]">
              How It Works
            </a>
            <a href="#roles" className="hover:text-[#132219]">
              Roles
            </a>
            <button
              type="button"
              onClick={() => setDeckOpen(true)}
              className="inline-flex items-center gap-1 font-semibold text-[#047857] hover:text-[#14532D] cursor-pointer"
            >
              <Presentation className="w-3.5 h-3.5" />
              Pitch Deck
            </button>
            <button
              type="button"
              onClick={() => onGetStarted('dashboard')}
              className="font-semibold text-[#14532D] hover:text-[#047857] cursor-pointer"
            >
              Sign In
            </button>
          </nav>
        </div>
      </footer>
      <PitchDeckModal open={deckOpen} onClose={() => setDeckOpen(false)} />
    </div>
  );
}
