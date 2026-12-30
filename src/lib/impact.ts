import {
  collection,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../firebase';
import { CO2_SAVED_PER_KG } from './constants';
import type {
  CollectionRequest,
  CommunityImpactSnapshot,
  ImpactRecord,
  RecyclingCentre,
} from '../types';

export interface MonthlyTrendPoint {
  monthKey: string;
  label: string;
  recyclableKg: number;
  organicKg: number;
  hazardousKg: number;
  verifiedKg: number;
  estimatedCo2SavedKg: number;
  verifiedCount: number;
}

export interface MaterialBreakdownPoint {
  material: string;
  kg: number;
}

export interface ComputedImpactMetrics {
  // Strictly verified recycling totals (never includes pending/assigned/in_transit/collected/cancelled)
  verifiedKg: number;
  recyclableKg: number;
  organicKg: number;
  hazardousKg: number;
  estimatedCo2SavedKg: number;

  // Collection request lifecycle counts (strictly separated)
  verifiedCount: number;
  collectedUnverifiedCount: number;
  pendingCount: number;
  inProgressCount: number;
  cancelledCount: number;
  activeRequestsCount: number;
  unverifiedKg: number;
  submittedNonCancelledKg: number;

  // Participation counts (zero PII)
  participatingCitizens: number;
  verifiedCitizens: number;
  activeCollectors: number;
  verifiedCentresCount: number;
  sampleCentresCount: number;

  // Breakdowns & trends
  categoryData: Array<{ key: 'recyclable' | 'organic' | 'hazardous'; name: string; kg: number; co2Kg: number }>;
  materialData: MaterialBreakdownPoint[];
  monthlyTrends: MonthlyTrendPoint[];
  comparisonData: Array<{ stage: string; kg: number }>;
  verificationRatePct: number;
  updatedAtLabel?: string;
}

function safePos(n: unknown): number {
  const v = Number(n);
  return Number.isFinite(v) && v > 0 ? v : 0;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function toMonthKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function formatMonthLabel(monthKey: string): string {
  const parts = monthKey.split('-');
  if (parts.length !== 2) return monthKey;
  const year = Number(parts[0]);
  const month = Number(parts[1]) - 1;
  if (!Number.isFinite(year) || !Number.isFinite(month)) return monthKey;
  return new Date(year, month, 1).toLocaleDateString('en-US', {
    month: 'short',
    year: '2-digit',
  });
}

export function getLastNMonthKeys(n: number, now = new Date()): string[] {
  const keys: string[] = [];
  for (let i = n - 1; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    keys.push(toMonthKey(d));
  }
  return keys;
}

function recordMonthKey(rec: { createdAt?: { toDate?: () => Date } }): string {
  const d = rec.createdAt && typeof rec.createdAt.toDate === 'function' ? rec.createdAt.toDate() : null;
  return d ? toMonthKey(d) : toMonthKey(new Date());
}

export function parseMaterialBreakdownJson(raw: string | undefined): MaterialBreakdownPoint[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return [];
    return Object.entries(parsed)
      .map(([material, val]) => ({ material: String(material).slice(0, 40), kg: round2(safePos(val)) }))
      .filter((item) => item.kg > 0)
      .sort((a, b) => b.kg - a.kg)
      .slice(0, 12);
  } catch {
    return [];
  }
}

export function serializeMaterialBreakdown(items: MaterialBreakdownPoint[]): string {
  const obj: Record<string, number> = {};
  for (const item of items.slice(0, 12)) {
    const key = item.material.trim().slice(0, 40);
    if (key && item.kg > 0) {
      obj[key] = round2(item.kg);
    }
  }
  const str = JSON.stringify(obj);
  return str.length <= 2000 ? str : '{}';
}

export function computeImpactFromRecords(
  requests: CollectionRequest[],
  impactRecords: ImpactRecord[],
  centres: RecyclingCentre[],
): ComputedImpactMetrics {
  let recyclableKg = 0;
  let organicKg = 0;
  let hazardousKg = 0;
  let estimatedCo2SavedKg = 0;

  const monthlyMap = new Map<string, MonthlyTrendPoint>();
  const ensureMonth = (key: string): MonthlyTrendPoint => {
    let pt = monthlyMap.get(key);
    if (!pt) {
      pt = {
        monthKey: key,
        label: formatMonthLabel(key),
        recyclableKg: 0,
        organicKg: 0,
        hazardousKg: 0,
        verifiedKg: 0,
        estimatedCo2SavedKg: 0,
        verifiedCount: 0,
      };
      monthlyMap.set(key, pt);
    }
    return pt;
  };

  for (const mk of getLastNMonthKeys(6)) {
    ensureMonth(mk);
  }

  for (const rec of impactRecords) {
    const kg = safePos(rec.verifiedKg);
    if (kg <= 0) continue;
    const co2 =
      Number.isFinite(Number(rec.estimatedCo2SavedKg)) && Number(rec.estimatedCo2SavedKg) >= 0
        ? Number(rec.estimatedCo2SavedKg)
        : kg * CO2_SAVED_PER_KG[rec.category];

    if (rec.category === 'recyclable') recyclableKg += kg;
    if (rec.category === 'organic') organicKg += kg;
    if (rec.category === 'hazardous') hazardousKg += kg;
    estimatedCo2SavedKg += co2;

    const pt = ensureMonth(recordMonthKey(rec));
    if (rec.category === 'recyclable') pt.recyclableKg = round2(pt.recyclableKg + kg);
    if (rec.category === 'organic') pt.organicKg = round2(pt.organicKg + kg);
    if (rec.category === 'hazardous') pt.hazardousKg = round2(pt.hazardousKg + kg);
    pt.verifiedKg = round2(pt.verifiedKg + kg);
    pt.estimatedCo2SavedKg = round2(pt.estimatedCo2SavedKg + co2);
    pt.verifiedCount += 1;
  }

  const verifiedKg = recyclableKg + organicKg + hazardousKg;

  // Collection request status counts & unverified vs verified separation
  let pendingCount = 0;
  let inProgressCount = 0;
  let collectedUnverifiedCount = 0;
  let verifiedCount = 0;
  let cancelledCount = 0;
  let unverifiedKg = 0;
  let submittedNonCancelledKg = 0;

  const citizenIds = new Set<string>();
  const verifiedCitizenIds = new Set<string>();
  const collectorIds = new Set<string>();
  const materialTotals = new Map<string, number>();

  for (const r of requests) {
    if (r.status === 'cancelled') {
      cancelledCount += 1;
      continue;
    }

    submittedNonCancelledKg += safePos(r.quantityKg);
    if (r.citizenId) citizenIds.add(r.citizenId);
    if (r.collectorId) collectorIds.add(r.collectorId);

    if (r.status === 'pending') {
      pendingCount += 1;
      unverifiedKg += safePos(r.quantityKg);
    } else if (r.status === 'assigned' || r.status === 'in_transit') {
      inProgressCount += 1;
      unverifiedKg += safePos(r.quantityKg);
    } else if (r.status === 'collected') {
      collectedUnverifiedCount += 1;
      unverifiedKg += safePos(r.quantityKg);
    } else if (r.status === 'verified') {
      verifiedCount += 1;
      if (r.citizenId) verifiedCitizenIds.add(r.citizenId);
      const vKg = safePos(r.verifiedKg);
      if (vKg > 0 && Array.isArray(r.materials) && r.materials.length > 0) {
        const share = vKg / r.materials.length;
        for (const m of r.materials) {
          const clean = String(m || '').trim();
          if (!clean) continue;
          materialTotals.set(clean, (materialTotals.get(clean) || 0) + share);
        }
      }
    }
  }

  const verifiedCentresCount = centres.filter((c) => c.verificationStatus === 'verified').length;
  const sampleCentresCount = centres.filter((c) => c.verificationStatus === 'sample').length;

  const activeRequestsCount = pendingCount + inProgressCount + collectedUnverifiedCount + verifiedCount;
  const verificationRatePct =
    activeRequestsCount > 0 ? Math.round((verifiedCount / activeRequestsCount) * 100) : 0;

  const categoryData: ComputedImpactMetrics['categoryData'] = [
    {
      key: 'recyclable',
      name: 'Recyclable',
      kg: round2(recyclableKg),
      co2Kg: round2(recyclableKg * CO2_SAVED_PER_KG.recyclable),
    },
    {
      key: 'organic',
      name: 'Organic',
      kg: round2(organicKg),
      co2Kg: round2(organicKg * CO2_SAVED_PER_KG.organic),
    },
    {
      key: 'hazardous',
      name: 'Hazardous / E-Waste',
      kg: round2(hazardousKg),
      co2Kg: round2(hazardousKg * CO2_SAVED_PER_KG.hazardous),
    },
  ];

  const materialData = Array.from(materialTotals.entries())
    .map(([material, kg]) => ({ material, kg: round2(kg) }))
    .sort((a, b) => b.kg - a.kg)
    .slice(0, 12);

  const monthlyTrends = Array.from(monthlyMap.values()).sort((a, b) =>
    a.monthKey.localeCompare(b.monthKey),
  );

  return {
    verifiedKg: round2(verifiedKg),
    recyclableKg: round2(recyclableKg),
    organicKg: round2(organicKg),
    hazardousKg: round2(hazardousKg),
    estimatedCo2SavedKg: round2(estimatedCo2SavedKg),
    verifiedCount,
    collectedUnverifiedCount,
    pendingCount,
    inProgressCount,
    cancelledCount,
    activeRequestsCount,
    unverifiedKg: round2(unverifiedKg),
    submittedNonCancelledKg: round2(submittedNonCancelledKg),
    participatingCitizens: citizenIds.size,
    verifiedCitizens: verifiedCitizenIds.size,
    activeCollectors: collectorIds.size,
    verifiedCentresCount,
    sampleCentresCount,
    categoryData,
    materialData,
    monthlyTrends,
    comparisonData: [
      { stage: 'Pending / Unverified (est.)', kg: round2(unverifiedKg) },
      { stage: 'Verified Recycled', kg: round2(verifiedKg) },
    ],
    verificationRatePct,
  };
}

export function buildMetricsFromSnapshots(
  snapshots: CommunityImpactSnapshot[],
): ComputedImpactMetrics | null {
  const overview = snapshots.find((s) => s.kind === 'overview' || s.id === 'overview');
  if (!overview) return null;

  const monthlyMap = new Map<string, MonthlyTrendPoint>();
  for (const mk of getLastNMonthKeys(6)) {
    monthlyMap.set(mk, {
      monthKey: mk,
      label: formatMonthLabel(mk),
      recyclableKg: 0,
      organicKg: 0,
      hazardousKg: 0,
      verifiedKg: 0,
      estimatedCo2SavedKg: 0,
      verifiedCount: 0,
    });
  }

  for (const s of snapshots) {
    if (s.kind !== 'monthly' || !s.monthKey) continue;
    monthlyMap.set(s.monthKey, {
      monthKey: s.monthKey,
      label: formatMonthLabel(s.monthKey),
      recyclableKg: round2(safePos(s.recyclableKg)),
      organicKg: round2(safePos(s.organicKg)),
      hazardousKg: round2(safePos(s.hazardousKg)),
      verifiedKg: round2(safePos(s.verifiedKg)),
      estimatedCo2SavedKg: round2(safePos(s.estimatedCo2SavedKg)),
      verifiedCount: Math.max(0, Math.round(Number(s.verifiedCount) || 0)),
    });
  }

  const recyclableKg = round2(safePos(overview.recyclableKg));
  const organicKg = round2(safePos(overview.organicKg));
  const hazardousKg = round2(safePos(overview.hazardousKg));
  const verifiedKg = round2(safePos(overview.verifiedKg));
  const unverifiedKg = round2(safePos(overview.unverifiedKg));

  const verifiedCount = Math.max(0, Math.round(Number(overview.verifiedCount) || 0));
  const collectedUnverifiedCount = Math.max(0, Math.round(Number(overview.collectedUnverifiedCount) || 0));
  const pendingCount = Math.max(0, Math.round(Number(overview.pendingCount) || 0));
  const inProgressCount = Math.max(0, Math.round(Number(overview.inProgressCount) || 0));
  const cancelledCount = Math.max(0, Math.round(Number(overview.cancelledCount) || 0));
  const activeRequestsCount = pendingCount + inProgressCount + collectedUnverifiedCount + verifiedCount;
  const verificationRatePct =
    activeRequestsCount > 0 ? Math.round((verifiedCount / activeRequestsCount) * 100) : 0;

  const updatedAtLabel =
    overview.updatedAt && typeof overview.updatedAt.toDate === 'function'
      ? overview.updatedAt.toDate().toLocaleString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        })
      : undefined;

  return {
    verifiedKg,
    recyclableKg,
    organicKg,
    hazardousKg,
    estimatedCo2SavedKg: round2(safePos(overview.estimatedCo2SavedKg)),
    verifiedCount,
    collectedUnverifiedCount,
    pendingCount,
    inProgressCount,
    cancelledCount,
    activeRequestsCount,
    unverifiedKg,
    submittedNonCancelledKg: round2(unverifiedKg + verifiedKg),
    participatingCitizens: Math.max(0, Math.round(Number(overview.participatingCitizens) || 0)),
    verifiedCitizens: 0,
    activeCollectors: Math.max(0, Math.round(Number(overview.activeCollectors) || 0)),
    verifiedCentresCount: Math.max(0, Math.round(Number(overview.verifiedCentresCount) || 0)),
    sampleCentresCount: Math.max(0, Math.round(Number(overview.sampleCentresCount) || 0)),
    categoryData: [
      {
        key: 'recyclable',
        name: 'Recyclable',
        kg: recyclableKg,
        co2Kg: round2(recyclableKg * CO2_SAVED_PER_KG.recyclable),
      },
      {
        key: 'organic',
        name: 'Organic',
        kg: organicKg,
        co2Kg: round2(organicKg * CO2_SAVED_PER_KG.organic),
      },
      {
        key: 'hazardous',
        name: 'Hazardous / E-Waste',
        kg: hazardousKg,
        co2Kg: round2(hazardousKg * CO2_SAVED_PER_KG.hazardous),
      },
    ],
    materialData: parseMaterialBreakdownJson(overview.materialBreakdownJson),
    monthlyTrends: Array.from(monthlyMap.values()).sort((a, b) =>
      a.monthKey.localeCompare(b.monthKey),
    ),
    comparisonData: [
      { stage: 'Pending / Unverified (est.)', kg: unverifiedKg },
      { stage: 'Verified Recycled', kg: verifiedKg },
    ],
    verificationRatePct,
    updatedAtLabel,
  };
}

/**
 * Recomputes zero-PII community impact aggregates from live Firestore records
 * and writes `/community_impact/overview` + `/community_impact/month_YYYY_MM`.
 * Caller must be an admin or recycler (enforced by Firestore rules).
 */
export async function publishCommunityImpactSnapshots(): Promise<ComputedImpactMetrics> {
  const [reqSnap, impSnap, centreSnap] = await Promise.all([
    getDocs(query(collection(db, 'collection_requests'), limit(250))),
    getDocs(query(collection(db, 'impact_records'), limit(250))),
    getDocs(query(collection(db, 'recycling_centres'), limit(100))),
  ]);

  const requests = reqSnap.docs.map((d) => ({
    id: d.id,
    ...(d.data() as Omit<CollectionRequest, 'id'>),
  }));
  const impactRecords = impSnap.docs.map((d) => ({
    id: d.id,
    ...(d.data() as Omit<ImpactRecord, 'id'>),
  }));
  const centres = centreSnap.docs.map((d) => ({
    id: d.id,
    ...(d.data() as Omit<RecyclingCentre, 'id'>),
  }));

  const metrics = computeImpactFromRecords(requests, impactRecords, centres);
  const batch = writeBatch(db);

  batch.set(doc(db, 'community_impact', 'overview'), {
    kind: 'overview',
    monthKey: '',
    verifiedKg: metrics.verifiedKg,
    recyclableKg: metrics.recyclableKg,
    organicKg: metrics.organicKg,
    hazardousKg: metrics.hazardousKg,
    estimatedCo2SavedKg: metrics.estimatedCo2SavedKg,
    verifiedCount: metrics.verifiedCount,
    collectedUnverifiedCount: metrics.collectedUnverifiedCount,
    pendingCount: metrics.pendingCount,
    inProgressCount: metrics.inProgressCount,
    cancelledCount: metrics.cancelledCount,
    unverifiedKg: metrics.unverifiedKg,
    participatingCitizens: metrics.participatingCitizens,
    activeCollectors: metrics.activeCollectors,
    verifiedCentresCount: metrics.verifiedCentresCount,
    sampleCentresCount: metrics.sampleCentresCount,
    materialBreakdownJson: serializeMaterialBreakdown(metrics.materialData),
    updatedAt: serverTimestamp(),
  });

  // Publish up to the last 12 months that are inside monthlyTrends
  for (const pt of metrics.monthlyTrends.slice(-12)) {
    const docId = `month_${pt.monthKey.replace('-', '_')}`;
    batch.set(doc(db, 'community_impact', docId), {
      kind: 'monthly',
      monthKey: pt.monthKey,
      verifiedKg: pt.verifiedKg,
      recyclableKg: pt.recyclableKg,
      organicKg: pt.organicKg,
      hazardousKg: pt.hazardousKg,
      estimatedCo2SavedKg: pt.estimatedCo2SavedKg,
      verifiedCount: pt.verifiedCount,
      collectedUnverifiedCount: 0,
      pendingCount: 0,
      inProgressCount: 0,
      cancelledCount: 0,
      unverifiedKg: 0,
      participatingCitizens: 0,
      activeCollectors: 0,
      verifiedCentresCount: 0,
      sampleCentresCount: 0,
      materialBreakdownJson: '{}',
      updatedAt: serverTimestamp(),
    });
  }

  await batch.commit();
  return metrics;
}
