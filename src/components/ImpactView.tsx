import { useEffect, useMemo, useState } from 'react';
import {
  collection,
  getDocs,
  limit,
  query,
  where,
} from 'firebase/firestore';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Building2,
  Calculator,
  CheckCircle2,
  Clock,
  Info,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Truck,
  Users,
  XCircle,
} from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { CO2_SAVED_PER_KG } from '../lib/constants';
import { useTranslations } from '../lib/i18n';
import {
  buildMetricsFromSnapshots,
  computeImpactFromRecords,
  publishCommunityImpactSnapshots,
  type ComputedImpactMetrics,
} from '../lib/impact';
import type {
  CollectionRequest,
  CommunityImpactSnapshot,
  ImpactRecord,
  RecyclingCentre,
} from '../types';
import { useAuth } from './AuthContext';
import { useTheme } from './ThemeContext';

const LIGHT_STREAM_COLORS: Record<'recyclable' | 'organic' | 'hazardous', string> = {
  recyclable: '#14532D',
  organic: '#B45309',
  hazardous: '#991B1B',
};

const DARK_STREAM_COLORS: Record<'recyclable' | 'organic' | 'hazardous', string> = {
  recyclable: '#38B879',
  organic: '#F59E0B',
  hazardous: '#F87171',
};

type ScopeMode = 'community' | 'personal';
type TrendMetric = 'weight' | 'requests' | 'co2';

export function ImpactView() {
  const { user, isAdmin, isRecycler, language } = useAuth();
  const { isDark } = useTheme();
  const t = useTranslations(language);
  const canViewAllLive = isAdmin || isRecycler;

  const streamColors = isDark ? DARK_STREAM_COLORS : LIGHT_STREAM_COLORS;
  const chartGridColor = isDark ? '#31483C' : '#E5EBE6';
  const chartTickColor = isDark ? '#A7B5AC' : '#4A5D52';
  const chartUnverifiedColor = isDark ? '#64748B' : '#94A3B8';
  const chartAccentColor = isDark ? '#38B879' : '#14532D';
  const chartAccentSecondary = isDark ? '#4CD493' : '#047857';
  const tooltipStyle = isDark
    ? {
        backgroundColor: '#192720',
        border: '1px solid #3D5A4B',
        borderRadius: '8px',
        color: '#F1F5F2',
      }
    : undefined;

  const [scope, setScope] = useState<ScopeMode>('community');
  const [trendMetric, setTrendMetric] = useState<TrendMetric>('weight');

  const [personalMetrics, setPersonalMetrics] = useState<ComputedImpactMetrics | null>(null);
  const [communityMetrics, setCommunityMetrics] = useState<ComputedImpactMetrics | null>(null);
  const [communitySnapshotMissing, setCommunitySnapshotMissing] = useState(false);

  const [loading, setLoading] = useState(true);
  const [syncingSnapshot, setSyncingSnapshot] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);

  const loadImpactData = async () => {
    if (!user) return;
    setLoading(true);
    setSyncError(null);
    try {
      const centresPromise = getDocs(
        query(
          collection(db, 'recycling_centres'),
          where('verificationStatus', 'in', ['sample', 'verified']),
          limit(100),
        ),
      );

      // Personal verified impact for the signed-in user
      const personalReqPromise = getDocs(
        query(collection(db, 'collection_requests'), where('citizenId', '==', user.uid), limit(150)),
      );
      const personalImpPromise = getDocs(
        query(collection(db, 'impact_records'), where('ownerId', '==', user.uid), limit(150)),
      );

      if (canViewAllLive) {
        const [centresSnap, allReqSnap, allImpSnap, pReqSnap, pImpSnap] = await Promise.all([
          centresPromise,
          getDocs(query(collection(db, 'collection_requests'), limit(250))),
          getDocs(query(collection(db, 'impact_records'), limit(250))),
          personalReqPromise,
          personalImpPromise,
        ]);

        const centres = centresSnap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<RecyclingCentre, 'id'>),
        }));
        const allRequests = allReqSnap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<CollectionRequest, 'id'>),
        }));
        const allImpacts = allImpSnap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ImpactRecord, 'id'>),
        }));
        const myRequests = pReqSnap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<CollectionRequest, 'id'>),
        }));
        const myImpacts = pImpSnap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ImpactRecord, 'id'>),
        }));

        setCommunityMetrics(computeImpactFromRecords(allRequests, allImpacts, centres));
        setPersonalMetrics(computeImpactFromRecords(myRequests, myImpacts, centres));
        setCommunitySnapshotMissing(false);
      } else {
        const [centresSnap, pReqSnap, pImpSnap, snapDocs] = await Promise.all([
          centresPromise,
          personalReqPromise,
          personalImpPromise,
          getDocs(query(collection(db, 'community_impact'), limit(24))),
        ]);

        const centres = centresSnap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<RecyclingCentre, 'id'>),
        }));
        const myRequests = pReqSnap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<CollectionRequest, 'id'>),
        }));
        const myImpacts = pImpSnap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ImpactRecord, 'id'>),
        }));
        const snapshots = snapDocs.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<CommunityImpactSnapshot, 'id'>),
        }));

        setPersonalMetrics(computeImpactFromRecords(myRequests, myImpacts, centres));
        const built = buildMetricsFromSnapshots(snapshots);
        setCommunityMetrics(built);
        setCommunitySnapshotMissing(built === null);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'impact_records');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadImpactData();
  }, [user?.uid, canViewAllLive]);

  const handlePublishSnapshot = async () => {
    if (!canViewAllLive) return;
    setSyncingSnapshot(true);
    setSyncMessage(null);
    setSyncError(null);
    try {
      const updated = await publishCommunityImpactSnapshots();
      setCommunityMetrics(updated);
      setCommunitySnapshotMissing(false);
      setSyncMessage('Zero-PII community impact snapshot published for all signed-in citizens.');
    } catch (err) {
      setSyncError(
        err instanceof Error ? err.message : 'Unable to publish community snapshot right now.',
      );
      handleFirestoreError(err, OperationType.WRITE, 'community_impact');
    } finally {
      setSyncingSnapshot(false);
    }
  };

  const active = scope === 'community' ? communityMetrics : personalMetrics;
  const nonZeroCategories = useMemo(
    () => (active ? active.categoryData.filter((c) => c.kg > 0) : []),
    [active],
  );

  if (loading) {
    return (
      <div className="bg-white border border-[#DCE4DE] rounded-xl p-10 text-center text-sm text-[#4A5D52]">
        <Loader2 className="w-5 h-5 animate-spin text-[#14532D] mx-auto mb-2" />
        {t.loading}
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header & Scope Toggle */}
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#132219]">
            {t.impactTitle}
          </h1>
          <p className="text-sm text-[#4A5D52] mt-1">{t.impactSubtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className="flex items-center gap-1 p-1 bg-[#EDF2EE] rounded-lg"
            role="group"
            aria-label="Choose impact scope"
          >
            <button
              type="button"
              aria-pressed={scope === 'community'}
              onClick={() => setScope('community')}
              className={`min-h-[40px] px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                scope === 'community'
                  ? 'bg-white text-[#14532D] shadow-sm'
                  : 'text-[#4A5D52] hover:text-[#132219]'
              }`}
            >
              {t.impactScopeCommunity}
            </button>
            <button
              type="button"
              aria-pressed={scope === 'personal'}
              onClick={() => setScope('personal')}
              className={`min-h-[40px] px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                scope === 'personal'
                  ? 'bg-white text-[#14532D] shadow-sm'
                  : 'text-[#4A5D52] hover:text-[#132219]'
              }`}
            >
              {t.impactScopePersonal}
            </button>
          </div>

          {canViewAllLive && scope === 'community' && (
            <button
              type="button"
              onClick={() => void handlePublishSnapshot()}
              disabled={syncingSnapshot}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 text-xs font-semibold text-[#14532D] bg-[#E6F4EE] border border-[#B6DFCD] hover:bg-[#D1EBDD] rounded-lg cursor-pointer whitespace-nowrap disabled:opacity-50"
            >
              {syncingSnapshot ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <RefreshCw className="w-3.5 h-3.5" />
              )}
              Publish Public Snapshot
            </button>
          )}
        </div>
      </div>

      {syncMessage && (
        <div className="bg-[#E6F4EE] border border-[#B6DFCD] text-[#065F46] px-4 py-3 rounded-lg text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{syncMessage}</span>
        </div>
      )}

      {syncError && (
        <div className="bg-[#FEE2E2] border border-[#FCA5A5] text-[#991B1B] px-4 py-3 rounded-lg text-sm">
          {syncError}
        </div>
      )}

      {/* Strict Verification Integrity Banner */}
      <div className="bg-[#E6F4EE] border border-[#B6DFCD] text-[#065F46] rounded-xl px-4 py-3.5 text-xs leading-relaxed flex items-start gap-2.5">
        <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
        <span>
          <strong>Verified Accounting Only:</strong> Pending, accepted, in-transit, collected (unverified), and cancelled collection requests — as well as AI scanner photo estimates — are <strong>never</strong> counted as recycled waste or included in estimated environmental benefits until a recycling centre or administrator records the actual weighed mass.
        </span>
      </div>

      {/* Empty Community Snapshot Notice for Citizens */}
      {scope === 'community' && !active && communitySnapshotMissing && (
        <section className="bg-white border border-[#DCE4DE] rounded-xl p-8 text-center space-y-3">
          <Users className="w-8 h-8 text-[#7B8E82] mx-auto" />
          <h2 className="text-base font-bold text-[#132219]">
            Community snapshot not published yet
          </h2>
          <p className="text-sm text-[#4A5D52] max-w-lg mx-auto">
            For privacy, community-wide figures use anonymized aggregate snapshots published by a verified recycling centre or administrator. Switch to <strong>{t.impactScopePersonal}</strong> to view your own live verified impact.
          </p>
          <button
            type="button"
            onClick={() => setScope('personal')}
            className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 text-xs font-semibold text-white bg-[#14532D] hover:bg-[#0F3F22] rounded-lg cursor-pointer"
          >
            View {t.impactScopePersonal}
          </button>
        </section>
      )}

      {active && (
        <>
          {/* Source freshness line for transparency */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#4A5D52]">
            <span>
              {scope === 'community'
                ? canViewAllLive
                  ? 'Live community-wide calculation from Firestore verified records (max 250 latest requests & records).'
                  : `Showing published zero-PII community snapshot${active.updatedAtLabel ? ` · last updated ${active.updatedAtLabel}` : ''}.`
                : 'Calculated live from your personal Firestore collection requests and verified impact records.'}
            </span>
            <span className="font-semibold text-[#065F46]">
              All CO₂e figures are labeled as estimates
            </span>
          </div>

          {/* Primary KPI Strip */}
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" aria-label="Key impact metrics">
            <div className="bg-white border-2 border-[#B6DFCD] rounded-xl p-5">
              <p className="text-xs font-semibold text-[#065F46] uppercase tracking-wide">
                Verified Recycled Waste
              </p>
              <p className="font-mono text-3xl font-bold text-[#14532D] mt-1.5 tabular-nums">
                {active.verifiedKg.toFixed(1)} kg
              </p>
              <p className="text-xs text-[#4A5D52] mt-1.5">
                Weighed & confirmed at a centre
              </p>
            </div>

            <div className="bg-white border border-[#DCE4DE] rounded-xl p-5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[#4A5D52] uppercase tracking-wide">
                  Est. CO₂e Avoided
                </p>
                <span className="px-2 py-0.5 rounded bg-[#FEF3C7] border border-[#FCD34D] text-[10px] font-bold text-[#92400E] uppercase">
                  Estimated
                </span>
              </div>
              <p className="font-mono text-3xl font-bold text-[#047857] mt-1.5 tabular-nums">
                ~{active.estimatedCo2SavedKg.toFixed(1)} kg
              </p>
              <p className="text-xs text-[#4A5D52] mt-1.5">
                From verified waste only · see methodology below
              </p>
            </div>

            <div className="bg-white border border-[#DCE4DE] rounded-xl p-5">
              <p className="text-xs font-semibold text-[#4A5D52] uppercase tracking-wide">
                {t.impactCompletedCollections}
              </p>
              <p className="font-mono text-3xl font-bold text-[#132219] mt-1.5 tabular-nums">
                {active.verifiedCount}
              </p>
              <p className="text-xs text-[#4A5D52] mt-1.5">
                {active.verificationRatePct}% of {active.activeRequestsCount} non-cancelled requests
              </p>
            </div>

            <div className="bg-[#F8FAFC] border border-dashed border-[#CBD5E1] rounded-xl p-5">
              <p className="text-xs font-semibold text-[#475569] uppercase tracking-wide">
                Excluded Pending / Unverified
              </p>
              <p className="font-mono text-3xl font-bold text-[#64748B] mt-1.5 tabular-nums">
                {active.unverifiedKg.toFixed(1)} kg
              </p>
              <p className="text-xs text-[#64748B] mt-1.5">
                Not counted as recycled waste
              </p>
            </div>
          </section>

          {/* Completed Collection Requests Breakdown & Community Participation */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section
              className="lg:col-span-7 bg-white border border-[#DCE4DE] rounded-xl p-5 sm:p-6 space-y-4"
              aria-labelledby="impact-collections-heading"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 id="impact-collections-heading" className="text-base font-bold text-[#132219]">
                  {t.impactCompletedCollections}
                </h2>
                <span className="text-xs text-[#4A5D52]">
                  Lifecycle separation
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div className="rounded-xl border border-[#B6DFCD] bg-[#E6F4EE]/60 p-3.5 space-y-1">
                  <div className="flex items-center justify-between text-xs font-semibold text-[#065F46]">
                    <span>Verified</span>
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                  </div>
                  <p className="font-mono text-2xl font-bold text-[#14532D] tabular-nums">
                    {active.verifiedCount}
                  </p>
                  <p className="text-[11px] text-[#065F46]">Counted in recycled totals</p>
                </div>

                <div className="rounded-xl border border-[#DDD6FE] bg-[#F5F3FF]/70 p-3.5 space-y-1">
                  <div className="flex items-center justify-between text-xs font-semibold text-[#5B21B6]">
                    <span>Awaiting Weighing</span>
                    <Truck className="w-4 h-4 shrink-0" />
                  </div>
                  <p className="font-mono text-2xl font-bold text-[#5B21B6] tabular-nums">
                    {active.collectedUnverifiedCount}
                  </p>
                  <p className="text-[11px] text-[#6D28D9]">Excluded until verified</p>
                </div>

                <div className="rounded-xl border border-[#FCD34D] bg-[#FEF3C7]/45 p-3.5 space-y-1">
                  <div className="flex items-center justify-between text-xs font-semibold text-[#92400E]">
                    <span>Pending / Active</span>
                    <Clock className="w-4 h-4 shrink-0" />
                  </div>
                  <p className="font-mono text-2xl font-bold text-[#92400E] tabular-nums">
                    {active.pendingCount + active.inProgressCount}
                  </p>
                  <p className="text-[11px] text-[#92400E]">
                    {active.pendingCount} pending · {active.inProgressCount} in progress
                  </p>
                </div>
              </div>

              <div className="pt-2 border-t border-[#DCE4DE] flex flex-wrap items-center justify-between gap-2 text-xs text-[#4A5D52]">
                <span className="inline-flex items-center gap-1.5">
                  <XCircle className="w-3.5 h-3.5 text-[#64748B]" />
                  Cancelled requests excluded: <strong className="text-[#132219] tabular-nums">{active.cancelledCount}</strong>
                </span>
                <span className="tabular-nums">
                  Verified completion rate: <strong className="text-[#14532D]">{active.verificationRatePct}%</strong>
                </span>
              </div>
            </section>

            {/* Community Participation (Zero-PII counts) */}
            <section
              className="lg:col-span-5 bg-white border border-[#DCE4DE] rounded-xl p-5 sm:p-6 space-y-4"
              aria-labelledby="impact-participation-heading"
            >
              <div>
                <h2 id="impact-participation-heading" className="text-base font-bold text-[#132219]">
                  {scope === 'community' ? t.impactParticipation : 'Participation & Network'}
                </h2>
                <p className="text-xs text-[#4A5D52] mt-0.5">
                  Anonymized counts only — no personal names or addresses shared.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-[#DCE4DE] bg-[#F6F8F6] p-3.5 space-y-1">
                  <Users className="w-4 h-4 text-[#14532D]" />
                  <p className="font-mono text-2xl font-bold text-[#132219] tabular-nums">
                    {active.participatingCitizens}
                  </p>
                  <p className="text-xs text-[#4A5D52]">
                    {scope === 'community' ? 'Participating citizens' : 'Your active account'}
                  </p>
                </div>

                <div className="rounded-xl border border-[#DCE4DE] bg-[#F6F8F6] p-3.5 space-y-1">
                  <Truck className="w-4 h-4 text-[#14532D]" />
                  <p className="font-mono text-2xl font-bold text-[#132219] tabular-nums">
                    {active.activeCollectors}
                  </p>
                  <p className="text-xs text-[#4A5D52]">Active collectors</p>
                </div>

                <div className="rounded-xl border border-[#DCE4DE] bg-[#F6F8F6] p-3.5 space-y-1 col-span-2 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <Building2 className="w-4 h-4 text-[#14532D] shrink-0" />
                    <div>
                      <p className="text-sm font-bold text-[#132219] tabular-nums">
                        {active.verifiedCentresCount} verified {active.verifiedCentresCount === 1 ? 'centre' : 'centres'}
                      </p>
                      <p className="text-xs text-[#4A5D52]">
                        {active.sampleCentresCount > 0
                          ? `${active.sampleCentresCount} sample directory listings shown separately`
                          : 'Registered in community directory'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </div>

          {/* Verified Recycled Material by Category */}
          <section
            className="grid grid-cols-1 lg:grid-cols-12 gap-6"
            aria-labelledby="impact-category-heading"
          >
            <div className="lg:col-span-6 bg-white border border-[#DCE4DE] rounded-xl p-5 sm:p-6 space-y-4">
              <div>
                <h2 id="impact-category-heading" className="text-base font-bold text-[#132219]">
                  {t.impactVerifiedByCat}
                </h2>
                <p className="text-xs text-[#4A5D52] mt-0.5">
                  Confirmed weights grouped by verified waste stream.
                </p>
              </div>

              {nonZeroCategories.length === 0 ? (
                <div className="h-56 flex flex-col items-center justify-center text-center text-sm text-[#4A5D52] border border-dashed border-[#DCE4DE] rounded-lg px-6">
                  <p className="font-semibold text-[#132219] mb-1">No verified material recorded yet</p>
                  <p className="text-xs">
                    Pending and collected (unverified) pickups are intentionally excluded until a recycling centre confirms the weighed mass.
                  </p>
                </div>
              ) : (
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={nonZeroCategories}
                        dataKey="kg"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={84}
                        paddingAngle={3}
                      >
                        {nonZeroCategories.map((entry) => (
                          <Cell key={entry.key} fill={streamColors[entry.key]} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={tooltipStyle}
                        itemStyle={isDark ? { color: '#F1F5F2' } : undefined}
                        labelStyle={isDark ? { color: '#F1F5F2' } : undefined}
                        formatter={(value) => [`${Number(value).toFixed(2)} kg`, 'Verified']}
                      />
                      <Legend wrapperStyle={{ fontSize: 12, color: chartTickColor }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}

              {/* Clear tabular breakdown */}
              <div className="overflow-x-auto border-t border-[#DCE4DE] pt-3">
                <table className="w-full text-left text-xs">
                  <thead className="text-[#4A5D52]">
                    <tr>
                      <th className="py-1.5 font-semibold">Category</th>
                      <th className="py-1.5 font-semibold text-right">Verified Weight</th>
                      <th className="py-1.5 font-semibold text-right">Est. CO₂e</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DCE4DE]">
                    {active.categoryData.map((row) => (
                      <tr key={row.key}>
                        <td className="py-2 font-medium text-[#132219] flex items-center gap-2">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: streamColors[row.key] }}
                            aria-hidden="true"
                          />
                          {row.name}
                        </td>
                        <td className="py-2 text-right font-mono tabular-nums text-[#132219]">
                          {row.kg.toFixed(2)} kg
                        </td>
                        <td className="py-2 text-right font-mono tabular-nums text-[#047857]">
                          ~{row.co2Kg.toFixed(2)} kg
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Verified Material Tag Breakdown + Unverified Comparison */}
            <div className="lg:col-span-6 space-y-6">
              <div className="bg-white border border-[#DCE4DE] rounded-xl p-5 sm:p-6 space-y-3">
                <div>
                  <h2 className="text-base font-bold text-[#132219]">
                    Verified Material Breakdown (by Type)
                  </h2>
                  <p className="text-xs text-[#4A5D52] mt-0.5">
                    Derived only from verified collections. When a verified pickup bundles multiple material tags, its weighed total is split evenly for display.
                  </p>
                </div>

                {active.materialData.length === 0 ? (
                  <div className="py-8 text-center text-xs text-[#4A5D52] border border-dashed border-[#DCE4DE] rounded-lg px-4">
                    Material tags appear here once collections reach verified status.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {active.materialData.map((item) => {
                      const maxKg = active.materialData[0]?.kg || 1;
                      const pct = Math.max(4, Math.min(100, Math.round((item.kg / maxKg) * 100)));
                      return (
                        <div key={item.material} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-medium text-[#132219]">{item.material}</span>
                            <span className="font-mono text-[#4A5D52] tabular-nums">
                              {item.kg.toFixed(1)} kg
                            </span>
                          </div>
                          <div className="w-full h-2 bg-[#EDF2EE] rounded-full overflow-hidden">
                            <div
                              className="h-full bg-[#14532D] rounded-full"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="bg-white border border-[#DCE4DE] rounded-xl p-5 sm:p-6 space-y-3">
                <div>
                  <h2 className="text-base font-bold text-[#132219]">
                    Unverified Estimates vs. Verified Recycling (kg)
                  </h2>
                  <p className="text-xs text-[#4A5D52] mt-0.5">
                    Visual confirmation that pending estimates never merge into verified recycled waste.
                  </p>
                </div>
                <div className="h-44 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={active.comparisonData} margin={{ top: 8, right: 16, left: 0, bottom: 4 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={chartGridColor} />
                      <XAxis dataKey="stage" tick={{ fontSize: 11, fill: chartTickColor }} />
                      <YAxis tick={{ fontSize: 11, fill: chartTickColor }} />
                      <Tooltip
                        contentStyle={tooltipStyle}
                        itemStyle={isDark ? { color: '#F1F5F2' } : undefined}
                        labelStyle={isDark ? { color: '#F1F5F2' } : undefined}
                        formatter={(value) => [`${Number(value).toFixed(2)} kg`, 'Weight']}
                      />
                      <Bar dataKey="kg" radius={[6, 6, 0, 0]}>
                        <Cell fill={chartUnverifiedColor} />
                        <Cell fill={chartAccentColor} />
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </section>

          {/* Historical Trends (Last 6 Months) */}
          <section
            className="bg-white border border-[#DCE4DE] rounded-xl p-5 sm:p-6 space-y-4"
            aria-labelledby="impact-trends-heading"
          >
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h2 id="impact-trends-heading" className="text-base font-bold text-[#132219]">
                  {t.impactHistoricalTrends}
                </h2>
                <p className="text-xs text-[#4A5D52] mt-0.5">
                  Monthly history of verified records only. Months with no verified deliveries accurately show zero.
                </p>
              </div>
              <div
                className="flex flex-wrap items-center gap-1 p-1 bg-[#EDF2EE] rounded-lg"
                role="group"
                aria-label="Choose trend metric"
              >
                {([
                  { id: 'weight', label: 'Weight (kg)' },
                  { id: 'requests', label: 'Verified Requests' },
                  { id: 'co2', label: 'Est. CO₂e (kg)' },
                ] as const).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={trendMetric === opt.id}
                    onClick={() => setTrendMetric(opt.id)}
                    className={`min-h-[36px] px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
                      trendMetric === opt.id
                        ? 'bg-white text-[#14532D] shadow-sm'
                        : 'text-[#4A5D52] hover:text-[#132219]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                {trendMetric === 'weight' ? (
                  <BarChart data={active.monthlyTrends} margin={{ top: 10, right: 16, left: 0, bottom: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={chartGridColor} />
                    <XAxis dataKey="label" tick={{ fontSize: 12, fill: chartTickColor }} />
                    <YAxis tick={{ fontSize: 12, fill: chartTickColor }} />
                    <Tooltip
                      contentStyle={tooltipStyle}
                      itemStyle={isDark ? { color: '#F1F5F2' } : undefined}
                      labelStyle={isDark ? { color: '#F1F5F2' } : undefined}
                      formatter={(value) => [`${Number(value).toFixed(2)} kg`, 'Verified']}
                    />
                    <Legend wrapperStyle={{ fontSize: 12, color: chartTickColor }} />
                    <Bar dataKey="recyclableKg" name="Recyclable" stackId="a" fill={streamColors.recyclable} />
                    <Bar dataKey="organicKg" name="Organic" stackId="a" fill={streamColors.organic} />
                    <Bar dataKey="hazardousKg" name="Hazardous / E-Waste" stackId="a" fill={streamColors.hazardous} radius={[4, 4, 0, 0]} />
                  </BarChart>
                ) : trendMetric === 'requests' ? (
                  <LineChart data={active.monthlyTrends} margin={{ top: 10, right: 16, left: 0, bottom: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={chartGridColor} />
                    <XAxis dataKey="label" tick={{ fontSize: 12, fill: chartTickColor }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: chartTickColor }} />
                    <Tooltip
                      contentStyle={tooltipStyle}
                      itemStyle={isDark ? { color: '#F1F5F2' } : undefined}
                      labelStyle={isDark ? { color: '#F1F5F2' } : undefined}
                      formatter={(value) => [Number(value), 'Verified requests']}
                    />
                    <Line
                      type="monotone"
                      dataKey="verifiedCount"
                      name="Verified Collections"
                      stroke={chartAccentColor}
                      strokeWidth={2.5}
                      dot={{ r: 4, fill: chartAccentColor }}
                    />
                  </LineChart>
                ) : (
                  <BarChart data={active.monthlyTrends} margin={{ top: 10, right: 16, left: 0, bottom: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={chartGridColor} />
                    <XAxis dataKey="label" tick={{ fontSize: 12, fill: chartTickColor }} />
                    <YAxis tick={{ fontSize: 12, fill: chartTickColor }} />
                    <Tooltip
                      contentStyle={tooltipStyle}
                      itemStyle={isDark ? { color: '#F1F5F2' } : undefined}
                      labelStyle={isDark ? { color: '#F1F5F2' } : undefined}
                      formatter={(value) => [`~${Number(value).toFixed(2)} kg CO₂e`, 'Estimated']}
                    />
                    <Bar dataKey="estimatedCo2SavedKg" name="Est. CO₂e Avoided (kg)" fill={chartAccentSecondary} radius={[6, 6, 0, 0]} />
                  </BarChart>
                )}
              </ResponsiveContainer>
            </div>
          </section>

          {/* Estimated Environmental Benefits & Transparent Calculation Methodology */}
          <section
            className="bg-white border border-[#DCE4DE] rounded-xl p-5 sm:p-6 space-y-5"
            aria-labelledby="impact-methodology-heading"
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-[#E6F4EE] text-[#14532D] flex items-center justify-center shrink-0">
                  <Calculator className="w-4 h-4" />
                </div>
                <div>
                  <h2 id="impact-methodology-heading" className="text-base font-bold text-[#132219]">
                    {t.impactMethodology}
                  </h2>
                  <p className="text-xs text-[#4A5D52]">
                    How {t.impactEstimatedBenefits.toLowerCase()} are calculated from verified weights
                  </p>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-md bg-[#FEF3C7] border border-[#FCD34D] text-[11px] font-semibold text-[#92400E]">
                Planning Estimates · Not Audited Offsets
              </span>
            </div>

            {/* Live formula breakdown */}
            <div className="rounded-xl bg-[#F6F8F6] border border-[#DCE4DE] p-4 space-y-2 text-xs text-[#132219]">
              <p className="font-semibold text-[#14532D]">Live Formula (Current View)</p>
              <p className="font-mono leading-relaxed break-words">
                ({active.recyclableKg.toFixed(2)} kg × {CO2_SAVED_PER_KG.recyclable} kg CO₂e/kg) + ({active.organicKg.toFixed(2)} kg × {CO2_SAVED_PER_KG.organic} kg CO₂e/kg) + ({active.hazardousKg.toFixed(2)} kg × {CO2_SAVED_PER_KG.hazardous} kg CO₂e/kg) = <strong>~{active.estimatedCo2SavedKg.toFixed(2)} kg CO₂e estimated avoided</strong>
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="border border-[#DCE4DE] rounded-xl p-4 space-y-2">
                <h3 className="font-bold text-[#132219]">Conservative Factors Used</h3>
                <ul className="space-y-1.5 text-[#4A5D52] leading-relaxed">
                  <li>
                    <strong className="text-[#132219]">Recyclable ({CO2_SAVED_PER_KG.recyclable} kg CO₂e/kg):</strong> Conservative midpoint for mixed dry recyclables diverted from landfilling.
                  </li>
                  <li>
                    <strong className="text-[#132219]">Organic ({CO2_SAVED_PER_KG.organic} kg CO₂e/kg):</strong> Estimated avoided methane when composted instead of landfilled.
                  </li>
                  <li>
                    <strong className="text-[#132219]">Hazardous / E-Waste ({CO2_SAVED_PER_KG.hazardous} kg CO₂e/kg):</strong> Conservative credit for safe material recovery vs. improper disposal.
                  </li>
                </ul>
              </div>

              <div className="border border-[#DCE4DE] rounded-xl p-4 space-y-2">
                <h3 className="font-bold text-[#132219]">Strictly Excluded From All Totals</h3>
                <ul className="space-y-1.5 text-[#4A5D52] leading-relaxed list-disc pl-4">
                  <li>Pending pickup requests awaiting collector acceptance</li>
                  <li>Accepted and in-transit pickups not yet delivered</li>
                  <li>Collected pickups awaiting recycling-centre weighing</li>
                  <li>Cancelled collection requests</li>
                  <li>AI Waste Scanner photo logs (self-reported estimates)</li>
                </ul>
              </div>
            </div>

            <div className="flex items-start gap-2.5 text-xs text-[#78350F] bg-[#FEF3C7]/55 border border-[#FCD34D] rounded-lg px-3.5 py-2.5 leading-relaxed">
              <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#B45309]" />
              <span>
                <strong>Limitations:</strong> Actual emissions avoided depend on local electricity grids, transport distance, sorting contamination, and recycling plant yield. Figures shown here are simplified community awareness estimates, not certified carbon credits.
              </span>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
