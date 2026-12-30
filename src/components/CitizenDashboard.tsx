import { useEffect, useMemo, useState } from 'react';
import {
  addDoc,
  collection,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  where,
} from 'firebase/firestore';
import {
  ArrowRight,
  BarChart3,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Languages,
  Loader2,
  MapPin,
  PackageCheck,
  Scale,
  Truck,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { clampStr, formatFirestoreDate } from '../lib/constants';
import { useTranslations } from '../lib/i18n';
import type {
  AppView,
  CollectionRequest,
  CommunityReport,
  ImpactRecord,
  RequestStatus,
  WasteListing,
} from '../types';
import { useAuth } from './AuthContext';

interface CitizenDashboardProps {
  onNavigate: (view: AppView) => void;
}

export function CitizenDashboard({ onNavigate }: CitizenDashboardProps) {
  const { user, profile, activeRole, authorizedRoles, language } = useAuth();
  const t = useTranslations(language);

  const getCollectionStatusLabel = (status: RequestStatus): string => {
    switch (status) {
      case 'pending':
        return t.statusPending;
      case 'assigned':
        return t.statusAccepted;
      case 'in_transit':
        return t.statusInTransit;
      case 'collected':
        return `${t.statusCompleted} · awaiting verification`;
      case 'verified':
        return `${t.statusCompleted} · verified`;
      case 'cancelled':
        return t.statusCancelled;
    }
  };
  const [scans, setScans] = useState<WasteListing[]>([]);
  const [requests, setRequests] = useState<CollectionRequest[]>([]);
  const [reports, setReports] = useState<CommunityReport[]>([]);
  const [impactRecords, setImpactRecords] = useState<ImpactRecord[]>([]);
  const [loaded, setLoaded] = useState({
    scans: false,
    requests: false,
    reports: false,
    impact: false,
  });

  // Optional role request form
  const [showRoleForm, setShowRoleForm] = useState(false);
  const [requestedRole, setRequestedRole] = useState<'collector' | 'recycler'>('collector');
  const [organizationName, setOrganizationName] = useState('');
  const [roleNote, setRoleNote] = useState('');
  const [roleSubmitting, setRoleSubmitting] = useState(false);
  const [roleSuccess, setRoleSuccess] = useState<string | null>(null);

  useEffect(() => {
    const uid = user?.uid;
    if (!uid) {
      setScans([]);
      setRequests([]);
      setReports([]);
      setImpactRecords([]);
      setLoaded({ scans: false, requests: false, reports: false, impact: false });
      return;
    }

    setLoaded({ scans: false, requests: false, reports: false, impact: false });

    const unsubScans = onSnapshot(
      query(collection(db, 'waste_listings'), where('ownerId', '==', uid), limit(100)),
      (snap) => {
        setScans(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<WasteListing, 'id'>) })));
        setLoaded((prev) => ({ ...prev, scans: true }));
      },
      (err) => {
        setLoaded((prev) => ({ ...prev, scans: true }));
        handleFirestoreError(err, OperationType.LIST, 'waste_listings');
      },
    );

    const unsubRequests = onSnapshot(
      query(collection(db, 'collection_requests'), where('citizenId', '==', uid), limit(100)),
      (snap) => {
        setRequests(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CollectionRequest, 'id'>) })),
        );
        setLoaded((prev) => ({ ...prev, requests: true }));
      },
      (err) => {
        setLoaded((prev) => ({ ...prev, requests: true }));
        handleFirestoreError(err, OperationType.LIST, 'collection_requests');
      },
    );

    const unsubReports = onSnapshot(
      query(collection(db, 'community_reports'), where('reporterId', '==', uid), limit(50)),
      (snap) => {
        setReports(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CommunityReport, 'id'>) })),
        );
        setLoaded((prev) => ({ ...prev, reports: true }));
      },
      (err) => {
        setLoaded((prev) => ({ ...prev, reports: true }));
        handleFirestoreError(err, OperationType.LIST, 'community_reports');
      },
    );

    const unsubImpact = onSnapshot(
      query(collection(db, 'impact_records'), where('ownerId', '==', uid), limit(100)),
      (snap) => {
        setImpactRecords(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ImpactRecord, 'id'>) })),
        );
        setLoaded((prev) => ({ ...prev, impact: true }));
      },
      (err) => {
        setLoaded((prev) => ({ ...prev, impact: true }));
        handleFirestoreError(err, OperationType.LIST, 'impact_records');
      },
    );

    return () => {
      unsubScans();
      unsubRequests();
      unsubReports();
      unsubImpact();
    };
  }, [user?.uid]);

  const loading = !(loaded.scans && loaded.requests && loaded.reports && loaded.impact);

  const stats = useMemo(() => {
    const safeNum = (n: unknown) => {
      const v = Number(n);
      return Number.isFinite(v) && v > 0 ? v : 0;
    };

    // Verified recycled waste comes strictly from impact_records created by recyclers/admins
    const verifiedKg = impactRecords.reduce((sum, r) => sum + safeNum(r.verifiedKg), 0);
    const verifiedCo2Saved = impactRecords.reduce(
      (sum, r) => sum + safeNum(r.estimatedCo2SavedKg),
      0,
    );

    // Estimated waste comes from self-reported scans and non-cancelled collection requests
    const estimatedScannedKg = scans.reduce((sum, s) => sum + safeNum(s.estimatedKg), 0);
    const activeAndCompletedRequests = requests.filter((r) => r.status !== 'cancelled');
    const estimatedPickupKg = activeAndCompletedRequests.reduce(
      (sum, r) => sum + safeNum(r.quantityKg),
      0,
    );

    const pendingReqs = requests.filter((r) => r.status === 'pending');
    const acceptedReqs = requests.filter((r) => r.status === 'assigned');
    const inTransitReqs = requests.filter((r) => r.status === 'in_transit');
    const collectedUnverifiedReqs = requests.filter((r) => r.status === 'collected');
    const verifiedReqs = requests.filter((r) => r.status === 'verified');
    const completedReqs = [...collectedUnverifiedReqs, ...verifiedReqs];
    const cancelledReqs = requests.filter((r) => r.status === 'cancelled');

    const sumQty = (rows: CollectionRequest[]) =>
      rows.reduce((sum, r) => sum + safeNum(r.quantityKg), 0);
    const completedVerifiedKg = verifiedReqs.reduce((sum, r) => sum + safeNum(r.verifiedKg), 0);

    return {
      verifiedKg,
      verifiedCo2Saved,
      estimatedScannedKg,
      estimatedPickupKg,
      pending: { count: pendingReqs.length, estKg: sumQty(pendingReqs) },
      accepted: { count: acceptedReqs.length, estKg: sumQty(acceptedReqs) },
      inTransit: { count: inTransitReqs.length, estKg: sumQty(inTransitReqs) },
      completed: {
        count: completedReqs.length,
        verifiedCount: verifiedReqs.length,
        awaitingCount: collectedUnverifiedReqs.length,
        estKg: sumQty(completedReqs),
        verifiedKg: completedVerifiedKg,
      },
      cancelled: { count: cancelledReqs.length, estKg: sumQty(cancelledReqs) },
    };
  }, [scans, requests, impactRecords]);

  const recentActivity = useMemo(
    () =>
      [
        ...scans.map((s) => ({
          id: `s-${s.id}`,
          title: `Scanned: ${s.itemName}`,
          meta: `${s.finalCategory} · ${Number(s.estimatedKg || 0).toFixed(1)} kg est. (unverified)`,
          date: formatFirestoreDate(s.createdAt),
          ms: s.createdAt?.toMillis?.() ?? 0,
          view: 'scanner' as AppView,
        })),
        ...requests.map((r) => ({
          id: `q-${r.id}`,
          title: `Pickup: ${r.materials.join(', ')}`,
          meta:
            r.status === 'verified' && Number(r.verifiedKg) > 0
              ? `${getCollectionStatusLabel(r.status)} · ${Number(r.verifiedKg).toFixed(1)} kg verified`
              : `${getCollectionStatusLabel(r.status)} · ${Number(r.quantityKg || 0).toFixed(1)} kg est.`,
          date: formatFirestoreDate(r.createdAt),
          ms: r.createdAt?.toMillis?.() ?? 0,
          view: 'collections' as AppView,
        })),
        ...reports.map((rep) => ({
          id: `r-${rep.id}`,
          title: `Report: ${rep.location}`,
          meta: `Report · ${rep.status}`,
          date: formatFirestoreDate(rep.createdAt),
          ms: rep.createdAt?.toMillis?.() ?? 0,
          view: 'reports' as AppView,
        })),
      ]
        .sort((a, b) => b.ms - a.ms)
        .slice(0, 6),
    [scans, requests, reports, language],
  );

  const handleRoleRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !profile || organizationName.trim().length < 2) return;
    setRoleSubmitting(true);
    setRoleSuccess(null);
    try {
      await addDoc(collection(db, 'role_requests'), {
        userId: user.uid,
        userName: clampStr(profile.displayName, 100),
        requestedRole,
        organizationName: clampStr(organizationName, 120),
        note: clampStr(roleNote, 400),
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setRoleSuccess('Your role request has been sent to the community administrator for review.');
      setOrganizationName('');
      setRoleNote('');
      setShowRoleForm(false);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'role_requests');
    } finally {
      setRoleSubmitting(false);
    }
  };

  const statusCards = [
    {
      key: 'pending',
      label: t.statusPending,
      count: stats.pending.count,
      sub: `${stats.pending.estKg.toFixed(1)} kg est.`,
      hint: 'Awaiting collector',
      icon: Clock,
      cardClass: 'border-[#FCD34D] bg-[#FEF3C7]/35',
      numClass: 'text-[#92400E]',
      iconClass: 'text-[#B45309]',
    },
    {
      key: 'accepted',
      label: t.statusAccepted,
      count: stats.accepted.count,
      sub: `${stats.accepted.estKg.toFixed(1)} kg est.`,
      hint: 'Collector assigned',
      icon: UserCheck,
      cardClass: 'border-[#BFDBFE] bg-[#EFF6FF]/60',
      numClass: 'text-[#1E40AF]',
      iconClass: 'text-[#1D4ED8]',
    },
    {
      key: 'in_transit',
      label: t.statusInTransit,
      count: stats.inTransit.count,
      sub: `${stats.inTransit.estKg.toFixed(1)} kg est.`,
      hint: 'Pickup underway',
      icon: Truck,
      cardClass: 'border-[#99F6E4] bg-[#F0FDFA]/70',
      numClass: 'text-[#115E59]',
      iconClass: 'text-[#0F766E]',
    },
    {
      key: 'completed',
      label: t.statusCompleted,
      count: stats.completed.count,
      sub: `${stats.completed.verifiedCount} verified · ${stats.completed.awaitingCount} awaiting`,
      hint:
        stats.completed.verifiedKg > 0
          ? `${stats.completed.verifiedKg.toFixed(1)} kg verified`
          : 'Not yet weighed at centre',
      icon: PackageCheck,
      cardClass: 'border-[#B6DFCD] bg-[#E6F4EE]/60',
      numClass: 'text-[#065F46]',
      iconClass: 'text-[#047857]',
    },
    {
      key: 'cancelled',
      label: t.statusCancelled,
      count: stats.cancelled.count,
      sub: `${stats.cancelled.estKg.toFixed(1)} kg cancelled`,
      hint: 'Excluded from estimates',
      icon: XCircle,
      cardClass: 'border-[#CBD5E1] bg-[#F8FAFC]',
      numClass: 'text-[#475569]',
      iconClass: 'text-[#64748B]',
    },
  ];

  const quickActions: Array<{
    view: AppView;
    title: string;
    desc: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      view: 'scanner',
      title: t.navScanner,
      desc: t.toolScannerDesc,
      icon: Camera,
    },
    {
      view: 'assistant',
      title: t.navAssistant,
      desc: t.toolAssistantDesc,
      icon: Languages,
    },
    {
      view: 'centres',
      title: t.navCentres,
      desc: t.toolCentresDesc,
      icon: MapPin,
    },
    {
      view: 'collections',
      title: t.navCollections,
      desc: t.toolCollectionsDesc,
      icon: Truck,
    },
    {
      view: 'reports',
      title: t.navReports,
      desc: t.toolReportsDesc,
      icon: ClipboardCheck,
    },
    {
      view: 'impact',
      title: t.navImpact,
      desc: t.toolImpactDesc,
      icon: BarChart3,
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#047857] mb-1">{t.dashSubtitle}</p>
          <h1 className="text-2xl lg:text-3xl font-bold tracking-tight text-[#132219]">
            {t.dashWelcome}, {profile?.displayName || 'Community Member'}
          </h1>
          <p className="text-sm text-[#4A5D52] mt-1">{t.dashOverview}</p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('scanner')}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 text-sm font-semibold text-white bg-[#14532D] hover:bg-[#0F3F22] rounded-lg cursor-pointer whitespace-nowrap shrink-0"
        >
          <Camera className="w-4 h-4" />
          {t.scanWasteItem}
        </button>
      </div>

      {/* Verified vs Estimated Waste Comparison */}
      <section className="space-y-3" aria-labelledby="dash-verified-heading">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="dash-verified-heading" className="text-base font-bold text-[#132219]">
            {t.verifiedVsEstimated}
          </h2>
          <span className="text-xs text-[#4A5D52]">{t.verifiedVsEstimatedHint}</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white border-2 border-[#B6DFCD] rounded-xl p-5 flex flex-col justify-between gap-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-[#065F46] uppercase tracking-wide">
                  {t.verifiedRecycledWaste}
                </p>
                <p className="font-mono text-3xl font-bold text-[#14532D] mt-1.5 tabular-nums">
                  {loading ? '—' : `${stats.verifiedKg.toFixed(1)} kg`}
                </p>
              </div>
              <div className="w-9 h-9 rounded-lg bg-[#E6F4EE] text-[#047857] flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-5 h-5" />
              </div>
            </div>
            <div className="pt-3 border-t border-[#DCE4DE] flex flex-wrap items-center justify-between gap-2 text-xs text-[#4A5D52]">
              <span>
                {loading
                  ? 'Checking verified records...'
                  : `${impactRecords.length} verified ${impactRecords.length === 1 ? 'record' : 'records'} weighed at a centre`}
              </span>
              <span className="font-mono font-semibold text-[#047857] tabular-nums">
                {loading ? '—' : `~${stats.verifiedCo2Saved.toFixed(1)} kg CO₂ est. diverted`}
              </span>
            </div>
          </div>

          <div className="bg-white border border-[#DCE4DE] rounded-xl p-5 flex flex-col justify-between gap-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-[#4A5D52] uppercase tracking-wide">
                  {t.estimatedWasteSubmitted}
                </p>
                <p className="font-mono text-3xl font-bold text-[#132219] mt-1.5 tabular-nums">
                  {loading ? '—' : `${stats.estimatedPickupKg.toFixed(1)} kg`}
                </p>
              </div>
              <div className="w-9 h-9 rounded-lg bg-[#EDF2EE] text-[#4A5D52] flex items-center justify-center shrink-0">
                <Scale className="w-5 h-5" />
              </div>
            </div>
            <div className="pt-3 border-t border-[#DCE4DE] flex flex-wrap items-center justify-between gap-2 text-xs text-[#4A5D52]">
              <span>
                {loading
                  ? 'Calculating estimates...'
                  : `Pickup requests (excl. cancelled) · not counted as recycled`}
              </span>
              <span className="font-mono text-[#132219] tabular-nums">
                {loading
                  ? '—'
                  : `${scans.length} AI ${scans.length === 1 ? 'scan' : 'scans'} (${stats.estimatedScannedKg.toFixed(1)} kg est.)`}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Collection Request Status Breakdown */}
      <section className="space-y-3" aria-labelledby="dash-status-heading">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="dash-status-heading" className="text-base font-bold text-[#132219]">
            {t.collectionByStatus} ({loading ? '—' : requests.length})
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('collections')}
            className="inline-flex items-center gap-1 min-h-[40px] px-2 text-xs font-semibold text-[#14532D] hover:underline cursor-pointer"
          >
            {t.manageCollections}
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {statusCards.map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.key}
                type="button"
                onClick={() => onNavigate('collections')}
                className={`text-left border rounded-xl p-4 transition-colors hover:border-[#14532D] cursor-pointer space-y-2 ${card.cardClass}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#132219]">{card.label}</span>
                  <Icon className={`w-4 h-4 shrink-0 ${card.iconClass}`} />
                </div>
                <p className={`font-mono text-2xl font-bold tabular-nums ${card.numClass}`}>
                  {loading ? '—' : card.count}
                </p>
                <div className="text-[11px] text-[#4A5D52] leading-snug">
                  <p className="font-mono tabular-nums text-[#132219]">
                    {loading ? '—' : card.sub}
                  </p>
                  <p>{card.hint}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Quick Tools Grid */}
      <section aria-labelledby="dash-tools-heading">
        <h2 id="dash-tools-heading" className="text-base font-bold text-[#132219] mb-4">
          {t.quickTools}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {quickActions.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.view}
                type="button"
                onClick={() => onNavigate(item.view)}
                className="text-left bg-white border border-[#DCE4DE] hover:border-[#047857] rounded-xl p-5 transition-colors flex flex-col justify-between gap-4 cursor-pointer group min-h-[44px]"
              >
                <div>
                  <Icon className="w-5 h-5 text-[#14532D] mb-3" />
                  <h3 className="text-base font-bold text-[#132219] mb-1">{item.title}</h3>
                  <p className="text-xs text-[#4A5D52] leading-relaxed">{item.desc}</p>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#14532D] group-hover:translate-x-0.5 transition-transform">
                  {t.open}
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Recent Activity */}
      <section className="bg-white border border-[#DCE4DE] rounded-xl overflow-hidden" aria-labelledby="dash-activity-heading">
        <div className="px-4 sm:px-6 py-4 border-b border-[#DCE4DE] flex flex-wrap items-center justify-between gap-2">
          <h2 id="dash-activity-heading" className="text-base font-bold text-[#132219]">
            {t.recentActivity}
          </h2>
          <span className="text-xs text-[#4A5D52]">
            {loading ? t.loading : `${reports.length} reports · ${scans.length} scans · ${requests.length} pickups`}
          </span>
        </div>

        {loading ? (
          <div className="p-8 text-center text-sm text-[#4A5D52]">{t.loading}</div>
        ) : recentActivity.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#4A5D52]">
            No activity recorded yet. Start by scanning an item or requesting a recyclable collection.
          </div>
        ) : (
          <div className="divide-y divide-[#DCE4DE]">
            {recentActivity.map((act) => (
              <button
                key={act.id}
                type="button"
                onClick={() => onNavigate(act.view)}
                className="w-full text-left px-6 py-3.5 hover:bg-[#F6F8F6] flex items-center justify-between gap-4 cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#132219] truncate">{act.title}</p>
                  <p className="text-xs text-[#4A5D52]">{act.meta}</p>
                </div>
                <span className="text-xs text-[#4A5D52] whitespace-nowrap shrink-0">{act.date}</span>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Optional Citizen Role Upgrade Request */}
      {activeRole === 'citizen' &&
        (!authorizedRoles.includes('collector') || !authorizedRoles.includes('recycler')) && (
        <section className="bg-white border border-[#DCE4DE] rounded-xl p-6">
          {roleSuccess && (
            <div className="mb-4 bg-[#E6F4EE] border border-[#B6DFCD] text-[#065F46] px-4 py-3 rounded-lg text-sm flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{roleSuccess}</span>
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-bold text-[#132219]">
                Operate as a waste collector or recycling centre?
              </h2>
              <p className="text-xs text-[#4A5D52] mt-0.5">
                Request role verification from the community administrator to unlock operational dashboards.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowRoleForm((v) => !v)}
              className="min-h-[40px] px-4 py-2 text-xs font-semibold text-[#14532D] bg-[#E6F4EE] border border-[#B6DFCD] hover:bg-[#D1EBDD] rounded-lg cursor-pointer whitespace-nowrap"
            >
              {showRoleForm ? 'Close Form' : 'Request Role Access'}
            </button>
          </div>

          {showRoleForm && (
            <form onSubmit={(e) => void handleRoleRequest(e)} className="mt-5 pt-5 border-t border-[#DCE4DE] grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label htmlFor="role-req-type" className="block text-xs font-semibold text-[#132219] mb-1">Requested role</label>
                <select
                  id="role-req-type"
                  value={requestedRole}
                  onChange={(e) => setRequestedRole(e.target.value as 'collector' | 'recycler')}
                  className="w-full min-h-[40px] px-3 py-2 text-sm bg-white border border-[#DCE4DE] rounded-lg"
                >
                  <option value="collector">Waste Collector</option>
                  <option value="recycler">Recycling Centre Operator</option>
                </select>
              </div>
              <div>
                <label htmlFor="role-req-org" className="block text-xs font-semibold text-[#132219] mb-1">Team / Facility name</label>
                <input
                  id="role-req-org"
                  type="text"
                  required
                  minLength={2}
                  maxLength={120}
                  value={organizationName}
                  onChange={(e) => setOrganizationName(e.target.value)}
                  placeholder="e.g., Ward 4 Pickup Team"
                  className="w-full min-h-[40px] px-3 py-2 text-sm bg-white border border-[#DCE4DE] rounded-lg"
                />
              </div>
              <div className="flex items-end gap-2">
                <div className="flex-1 min-w-0">
                  <label htmlFor="role-req-note" className="sr-only">Short note (optional)</label>
                  <input
                    id="role-req-note"
                    type="text"
                    maxLength={400}
                    value={roleNote}
                    onChange={(e) => setRoleNote(e.target.value)}
                    placeholder="Short note (optional)"
                    className="w-full min-h-[40px] px-3 py-2 text-sm bg-white border border-[#DCE4DE] rounded-lg"
                  />
                </div>
                <button
                  type="submit"
                  disabled={roleSubmitting}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-4 py-2 text-sm font-semibold text-white bg-[#14532D] hover:bg-[#0F3F22] rounded-lg cursor-pointer disabled:opacity-50"
                >
                  {roleSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  {t.send}
                </button>
              </div>
            </form>
          )}
        </section>
      )}
    </div>
  );
}
