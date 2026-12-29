import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  BarChart3,
  Bell,
  Camera,
  ClipboardCheck,
  Contrast,
  Factory,
  Home,
  Languages,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Presentation,
  ShieldCheck,
  Truck,
  Type,
  X,
} from 'lucide-react';
import { LANGUAGES } from '../lib/constants';
import { useTranslations } from '../lib/i18n';
import type { AppView, RecyclingCentre, SupportedLanguage, UserRole } from '../types';
import { useAccessibility, type TextScale } from './AccessibilityContext';
import { AdminPortal } from './AdminPortal';
import { useAuth } from './AuthContext';
import { AssistantView } from './AssistantView';
import { CentresView } from './CentresView';
import { CitizenDashboard } from './CitizenDashboard';
import { CollectionsView } from './CollectionsView';
import { CollectorPortal } from './CollectorPortal';
import { ImpactView } from './ImpactView';
import { EcoConnectLogo } from './Logo';
import { PitchDeckModal } from './PitchDeckModal';
import { RecyclerPortal } from './RecyclerPortal';
import { ReportsView } from './ReportsView';
import { SwitchRoleModal } from './SwitchRoleModal';
import { ThemeToggleButton } from './ThemeToggleButton';
import { WasteScannerView } from './WasteScannerView';

interface WorkspaceShellProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
}

const ROLE_HOME_VIEW: Record<UserRole, AppView> = {
  citizen: 'dashboard',
  collector: 'collector_portal',
  recycler: 'recycler_portal',
  admin: 'admin_portal',
};

export function WorkspaceShell({ activeView, onNavigate }: WorkspaceShellProps) {
  const {
    profile,
    activeRole,
    isCollector,
    isRecycler,
    isAdmin,
    language,
    setLanguage,
    logout,
    notifications,
    unreadNotificationCount,
    markNotificationRead,
    markAllNotificationsRead,
  } = useAuth();
  const { textScale, setTextScale, highContrast, setHighContrast } = useAccessibility();
  const t = useTranslations(language);

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [displayMenuOpen, setDisplayMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [deckOpen, setDeckOpen] = useState(false);
  const [switchRoleOpen, setSwitchRoleOpen] = useState(false);
  const [preselectedCentre, setPreselectedCentre] = useState<RecyclingCentre | null>(null);
  const displayMenuRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  const roleLabels: Record<UserRole, string> = {
    citizen: t.roleCitizenTitle,
    collector: t.roleCollectorTitle,
    recycler: t.roleRecyclerTitle,
    admin: t.roleAdminTitle,
  };

  // Redirect away from restricted operational dashboards if active role does not allow them
  useEffect(() => {
    if (activeView === 'admin_portal' && !isAdmin) {
      onNavigate(ROLE_HOME_VIEW[activeRole]);
    } else if (activeView === 'collector_portal' && !isCollector) {
      onNavigate(ROLE_HOME_VIEW[activeRole]);
    } else if (activeView === 'recycler_portal' && !isRecycler) {
      onNavigate(ROLE_HOME_VIEW[activeRole]);
    }
  }, [activeView, activeRole, isAdmin, isCollector, isRecycler, onNavigate]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (displayMenuOpen) setDisplayMenuOpen(false);
        if (notifOpen) setNotifOpen(false);
        if (sidebarOpen) setSidebarOpen(false);
      }
    };
    const handleClickOutside = (e: MouseEvent) => {
      if (
        displayMenuOpen &&
        displayMenuRef.current &&
        !displayMenuRef.current.contains(e.target as Node)
      ) {
        setDisplayMenuOpen(false);
      }
      if (notifOpen && notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('mousedown', handleClickOutside);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('mousedown', handleClickOutside);
    };
  }, [displayMenuOpen, notifOpen, sidebarOpen]);

  const viewTitles: Record<AppView, string> = {
    landing: t.home,
    dashboard: t.navDashboard,
    scanner: t.navScanner,
    assistant: t.navAssistant,
    centres: t.navCentres,
    collections: t.navCollections,
    reports: t.navReports,
    impact: t.navImpact,
    collector_portal: t.navCollectorPortal,
    recycler_portal: t.navRecyclerPortal,
    admin_portal: t.navAdminPortal,
  };

  type NavItem = {
    view: AppView;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  };

  const primaryNavByRole: Record<UserRole, NavItem[]> = {
    citizen: [
      { view: 'dashboard', label: t.navDashboard, icon: LayoutDashboard },
      { view: 'scanner', label: t.navScanner, icon: Camera },
      { view: 'assistant', label: t.navAssistant, icon: Languages },
      { view: 'centres', label: t.navCentres, icon: MapPin },
      { view: 'collections', label: t.navCollections, icon: Truck },
      { view: 'reports', label: t.navReports, icon: ClipboardCheck },
      { view: 'impact', label: t.navImpact, icon: BarChart3 },
    ],
    collector: [
      { view: 'collector_portal', label: t.navCollectorPortal, icon: Truck },
      { view: 'centres', label: t.navCentres, icon: MapPin },
      { view: 'impact', label: t.navImpact, icon: BarChart3 },
    ],
    recycler: [
      { view: 'recycler_portal', label: t.navRecyclerPortal, icon: Factory },
      { view: 'centres', label: t.navCentres, icon: MapPin },
      { view: 'impact', label: t.navImpact, icon: BarChart3 },
    ],
    admin: [
      { view: 'admin_portal', label: t.navAdminPortal, icon: ShieldCheck },
      { view: 'collector_portal', label: t.navCollectorPortal, icon: Truck },
      { view: 'recycler_portal', label: t.navRecyclerPortal, icon: Factory },
      { view: 'centres', label: t.navCentres, icon: MapPin },
      { view: 'impact', label: t.navImpact, icon: BarChart3 },
    ],
  };

  const secondaryNavByRole: Record<UserRole, NavItem[]> = {
    citizen: [],
    collector: [
      { view: 'dashboard', label: t.navDashboard, icon: LayoutDashboard },
      { view: 'collections', label: t.navCollections, icon: Truck },
      { view: 'reports', label: t.navReports, icon: ClipboardCheck },
    ],
    recycler: [
      { view: 'dashboard', label: t.navDashboard, icon: LayoutDashboard },
      { view: 'collections', label: t.navCollections, icon: Truck },
      { view: 'reports', label: t.navReports, icon: ClipboardCheck },
    ],
    admin: [
      { view: 'dashboard', label: t.navDashboard, icon: LayoutDashboard },
      { view: 'scanner', label: t.navScanner, icon: Camera },
      { view: 'assistant', label: t.navAssistant, icon: Languages },
      { view: 'collections', label: t.navCollections, icon: Truck },
      { view: 'reports', label: t.navReports, icon: ClipboardCheck },
    ],
  };

  const primaryNav = primaryNavByRole[activeRole];
  const secondaryNav = secondaryNavByRole[activeRole];
  const primarySectionLabel = activeRole === 'citizen' ? t.citizenTools : t.operations;

  const handleSelectNav = (view: AppView) => {
    onNavigate(view);
    setSidebarOpen(false);
  };

  const handleRoleSwitched = (nextRole: UserRole) => {
    onNavigate(ROLE_HOME_VIEW[nextRole]);
    setSidebarOpen(false);
  };

  const handleRequestPickupFromCentre = (centre: RecyclingCentre) => {
    setPreselectedCentre(centre);
    onNavigate('collections');
  };

  const renderContent = () => {
    switch (activeView) {
      case 'scanner':
        return <WasteScannerView onNavigate={onNavigate} />;
      case 'assistant':
        return <AssistantView />;
      case 'centres':
        return <CentresView onRequestPickup={handleRequestPickupFromCentre} />;
      case 'collections':
        return (
          <CollectionsView
            preselectedCentre={preselectedCentre}
            onClearPreselectedCentre={() => setPreselectedCentre(null)}
          />
        );
      case 'reports':
        return <ReportsView />;
      case 'impact':
        return <ImpactView />;
      case 'collector_portal':
        return <CollectorPortal />;
      case 'recycler_portal':
        return <RecyclerPortal />;
      case 'admin_portal':
        return <AdminPortal />;
      case 'dashboard':
      default:
        return <CitizenDashboard onNavigate={onNavigate} />;
    }
  };

  const textScaleOptions: Array<{ value: TextScale; label: string }> = [
    { value: 'normal', label: t.textNormal },
    { value: 'large', label: t.textLarge },
    { value: 'xlarge', label: t.textExtraLarge },
  ];

  return (
    <div className="min-h-screen bg-[#F6F8F6] text-[#132219] flex">
      <a href="#main-content" className="skip-link">
        {t.skipToContent}
      </a>

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Left Sidebar */}
      <aside
        aria-label={t.citizenTools}
        className={`fixed lg:static inset-y-0 left-0 z-50 w-72 sm:w-64 shrink-0 bg-white border-r border-[#DCE4DE] flex flex-col justify-between transition-transform duration-200 lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex flex-col min-h-0 flex-1">
          <div className="h-16 px-5 border-b border-[#DCE4DE] flex items-center justify-between gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleSelectNav('landing')}
              className="cursor-pointer whitespace-nowrap shrink-0 min-h-[40px] flex items-center"
              aria-label={`EcoConnect AI ${t.home}`}
            >
              <EcoConnectLogo compact />
            </button>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-[#4A5D52] hover:bg-[#EDF2EE] cursor-pointer"
              aria-label={t.closeMenu}
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="flex-1 overflow-y-auto p-4 space-y-6" aria-label={primarySectionLabel}>
            <div className="space-y-1">
              <p className="px-3 text-xs font-semibold text-[#4A5D52] mb-2">{primarySectionLabel}</p>
              {primaryNav.map((item) => {
                const Icon = item.icon;
                const active = activeView === item.view;
                return (
                  <button
                    key={item.view}
                    type="button"
                    onClick={() => handleSelectNav(item.view)}
                    aria-current={active ? 'page' : undefined}
                    className={`w-full min-h-[42px] flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#E6F4EE] text-[#14532D] font-semibold'
                        : 'text-[#4A5D52] hover:bg-[#F6F8F6] hover:text-[#132219]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span className="truncate text-left">{item.label}</span>
                  </button>
                );
              })}
            </div>

            {secondaryNav.length > 0 && (
              <div className="space-y-1 pt-4 border-t border-[#DCE4DE]">
                <p className="px-3 text-xs font-semibold text-[#4A5D52] mb-2">{t.citizenTools}</p>
                {secondaryNav.map((item) => {
                  const Icon = item.icon;
                  const active = activeView === item.view;
                  return (
                    <button
                      key={item.view}
                      type="button"
                      onClick={() => handleSelectNav(item.view)}
                      aria-current={active ? 'page' : undefined}
                      className={`w-full min-h-[42px] flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#E6F4EE] text-[#14532D] font-semibold'
                          : 'text-[#4A5D52] hover:bg-[#F6F8F6] hover:text-[#132219]'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span className="truncate text-left">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </nav>
        </div>

        {/* Account footer */}
        <div className="p-4 border-t border-[#DCE4DE] space-y-3 shrink-0">
          <div className="px-2 space-y-1">
            <p className="text-sm font-semibold text-[#132219] truncate">
              {profile?.displayName || 'Community Member'}
            </p>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center px-2 py-0.5 text-[11px] font-semibold bg-[#E6F4EE] text-[#14532D] border border-[#B6DFCD] rounded-md truncate">
                {t.roleLabel}: {roleLabels[activeRole]}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setSidebarOpen(false);
              setSwitchRoleOpen(true);
            }}
            className="w-full min-h-[38px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#14532D] hover:bg-[#0F3F22] rounded-lg cursor-pointer"
          >
            <ArrowLeftRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{t.switchRole}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setSidebarOpen(false);
              setDeckOpen(true);
            }}
            className="w-full min-h-[38px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#14532D] bg-[#E6F4EE] border border-[#B6DFCD] hover:bg-[#D1EBDD] rounded-lg cursor-pointer"
          >
            <Presentation className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Pitch Deck</span>
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleSelectNav('landing')}
              className="flex-1 min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#132219] bg-[#F6F8F6] border border-[#DCE4DE] hover:bg-[#EDF2EE] rounded-lg cursor-pointer"
            >
              <Home className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{t.home}</span>
            </button>
            <button
              type="button"
              onClick={() => void logout()}
              className="flex-1 min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#991B1B] bg-[#FEE2E2]/80 border border-[#FCA5A5] hover:bg-[#FEE2E2] rounded-lg cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{t.signOut}</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 min-h-16 py-2 bg-[#F6F8F6]/95 backdrop-blur-sm border-b border-[#DCE4DE] px-4 sm:px-6 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden min-w-[40px] min-h-[40px] -ml-1 flex items-center justify-center rounded-lg text-[#132219] hover:bg-[#EDF2EE] cursor-pointer"
              aria-label={t.openMenu}
              aria-expanded={sidebarOpen}
            >
              <Menu className="w-5 h-5" />
            </button>
            <p className="text-sm text-[#4A5D52] truncate">
              <span className="hidden sm:inline">EcoConnect AI <span aria-hidden="true">/</span>{' '}</span>
              <span className="font-semibold text-[#132219]">{viewTitles[activeView]}</span>
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Persistent Global Language Selector */}
            <label htmlFor="global-lang-select" className="sr-only">
              {t.languageLabel}
            </label>
            <div className="inline-flex items-center bg-white border border-[#DCE4DE] rounded-lg px-2 min-h-[40px]">
              <Languages className="w-4 h-4 text-[#14532D] shrink-0 mr-1 hidden sm:block" aria-hidden="true" />
              <select
                id="global-lang-select"
                value={language}
                onChange={(e) => void setLanguage(e.target.value as SupportedLanguage)}
                className="text-xs font-semibold text-[#132219] bg-transparent py-1 pr-1 cursor-pointer"
                aria-label={t.languageLabel}
              >
                {LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.nativeLabel}
                  </option>
                ))}
              </select>
            </div>

            {/* Theme Toggle (Light / Dark Mode) */}
            <ThemeToggleButton language={language} />

            {/* Accessibility Display Options Popover */}
            <div className="relative" ref={displayMenuRef}>
              <button
                type="button"
                onClick={() => setDisplayMenuOpen((v) => !v)}
                aria-expanded={displayMenuOpen}
                aria-controls="a11y-display-panel"
                aria-label={`${t.accessibility}: ${t.textSize} & ${t.highContrast}`}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 text-xs font-semibold text-[#132219] bg-white border border-[#DCE4DE] hover:bg-[#EDF2EE] rounded-lg cursor-pointer"
              >
                <Type className="w-4 h-4 text-[#14532D] shrink-0" aria-hidden="true" />
                <span className="hidden md:inline">{t.accessibility}</span>
              </button>

              {displayMenuOpen && (
                <div
                  id="a11y-display-panel"
                  role="region"
                  aria-label={`${t.textSize} & ${t.highContrast}`}
                  className="absolute right-0 mt-2 w-64 bg-white border border-[#DCE4DE] rounded-xl shadow-lg p-4 space-y-4 z-50"
                >
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-[#132219] flex items-center gap-1.5">
                      <Type className="w-3.5 h-3.5 text-[#14532D]" aria-hidden="true" />
                      {t.textSize}
                    </p>
                    <div className="grid grid-cols-3 gap-1.5" role="group" aria-label={t.textSize}>
                      {textScaleOptions.map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setTextScale(opt.value)}
                          aria-pressed={textScale === opt.value}
                          className={`min-h-[38px] px-2 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer ${
                            textScale === opt.value
                              ? 'bg-[#14532D] text-white border-[#14532D]'
                              : 'bg-[#F6F8F6] text-[#132219] border-[#DCE4DE] hover:bg-[#EDF2EE]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[#DCE4DE] flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#132219] flex items-center gap-1.5">
                      <Contrast className="w-3.5 h-3.5 text-[#14532D]" aria-hidden="true" />
                      {t.highContrast}
                    </span>
                    <button
                      type="button"
                      onClick={() => setHighContrast(!highContrast)}
                      aria-pressed={highContrast}
                      className={`min-h-[36px] px-3 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer ${
                        highContrast
                          ? 'bg-[#14532D] text-white border-[#14532D]'
                          : 'bg-[#F6F8F6] text-[#132219] border-[#DCE4DE] hover:bg-[#EDF2EE]'
                      }`}
                    >
                      {highContrast ? t.on : t.off}
                    </button>
                  </div>

                  <div className="pt-3 border-t border-[#DCE4DE] flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#132219]">
                      {t.themeLabel}
                    </span>
                    <ThemeToggleButton language={language} showLabel />
                  </div>
                </div>
              )}
            </div>

            {/* Notifications Bell Popover */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                aria-expanded={notifOpen}
                aria-label={`Notifications${unreadNotificationCount > 0 ? ` (${unreadNotificationCount} unread)` : ''}`}
                className="relative min-w-[40px] min-h-[40px] flex items-center justify-center bg-white border border-[#DCE4DE] hover:bg-[#EDF2EE] rounded-lg cursor-pointer text-[#132219]"
              >
                <Bell className="w-4 h-4 text-[#14532D]" aria-hidden="true" />
                {unreadNotificationCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 text-[10px] font-bold bg-[#991B1B] text-white rounded-full flex items-center justify-center">
                    {unreadNotificationCount > 9 ? '9+' : unreadNotificationCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div
                  role="region"
                  aria-label="Notifications"
                  className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] bg-white border border-[#DCE4DE] rounded-xl shadow-lg overflow-hidden z-50"
                >
                  <div className="px-4 py-3 border-b border-[#DCE4DE] flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-[#132219]">Notifications</p>
                    {unreadNotificationCount > 0 && (
                      <button
                        type="button"
                        onClick={() => void markAllNotificationsRead()}
                        className="text-[11px] font-semibold text-[#14532D] hover:underline cursor-pointer"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-[#DCE4DE]">
                    {notifications.length === 0 ? (
                      <p className="p-4 text-xs text-[#4A5D52] text-center">No notifications yet.</p>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n.id}
                          className={`p-3.5 space-y-1.5 ${n.read ? 'bg-white' : 'bg-[#E6F4EE]/55'}`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-xs font-bold text-[#132219]">{n.title}</p>
                            {!n.read && (
                              <button
                                type="button"
                                onClick={() => void markNotificationRead(n.id)}
                                className="text-[10px] font-semibold text-[#14532D] hover:underline shrink-0 cursor-pointer"
                              >
                                Dismiss
                              </button>
                            )}
                          </div>
                          <p className="text-[11px] text-[#4A5D52] leading-relaxed">{n.message}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Active Role / Switch Role trigger */}
            <button
              type="button"
              onClick={() => setSwitchRoleOpen(true)}
              aria-label={`${t.switchRole} (${t.roleLabel}: ${roleLabels[activeRole]})`}
              className="hidden sm:inline-flex min-h-[40px] items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#14532D] bg-[#E6F4EE] border border-[#B6DFCD] hover:bg-[#D1EBDD] rounded-lg cursor-pointer whitespace-nowrap shrink-0"
            >
              <ArrowLeftRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{roleLabels[activeRole]}</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate(activeView === 'scanner' ? 'assistant' : 'scanner')}
              className="hidden sm:inline-flex min-h-[40px] items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#14532D] hover:bg-[#0F3F22] rounded-lg cursor-pointer whitespace-nowrap shrink-0"
            >
              {activeView === 'scanner' ? t.askAiAssistant : t.scanWasteItem}
            </button>
          </div>
        </header>

        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 focus:outline-none"
        >
          {notifications.find((n) => !n.read) && (() => {
            const latest = notifications.find((n) => !n.read)!;
            const isRevoked = latest.type === 'role_revoked';
            return (
              <div
                role="status"
                className={`mb-5 px-4 py-3 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  isRevoked
                    ? 'bg-[#FEE2E2]/80 border-[#FCA5A5] text-[#991B1B]'
                    : 'bg-[#E6F4EE] border-[#B6DFCD] text-[#065F46]'
                }`}
              >
                <div className="space-y-0.5">
                  <p className="text-xs font-bold">{latest.title}</p>
                  <p className="text-xs leading-relaxed">{latest.message}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {!isRevoked && (
                    <button
                      type="button"
                      onClick={() => {
                        void markNotificationRead(latest.id);
                        setSwitchRoleOpen(true);
                      }}
                      className="px-3 py-1.5 text-xs font-semibold text-white bg-[#14532D] hover:bg-[#0F3F22] rounded-lg cursor-pointer whitespace-nowrap"
                    >
                      {t.switchRole}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void markNotificationRead(latest.id)}
                    className="px-3 py-1.5 text-xs font-semibold bg-white border border-[#DCE4DE] text-[#132219] hover:bg-[#EDF2EE] rounded-lg cursor-pointer whitespace-nowrap"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            );
          })()}
          {renderContent()}
        </main>
      </div>
      <PitchDeckModal open={deckOpen} onClose={() => setDeckOpen(false)} />
      <SwitchRoleModal
        open={switchRoleOpen}
        onClose={() => setSwitchRoleOpen(false)}
        onSwitched={handleRoleSwitched}
      />
    </div>
  );
}
