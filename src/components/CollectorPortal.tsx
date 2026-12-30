import { useEffect, useMemo, useState } from 'react';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';
import {
  Calendar,
  CheckCircle2,
  ExternalLink,
  Loader2,
  MapPin,
  RotateCcw,
  Save,
  Search,
  Truck,
  UserCheck,
} from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { clampStr, formatFirestoreDate, RECYCLABLE_MATERIALS } from '../lib/constants';
import type { CollectionRequest, RequestStatus } from '../types';
import { useAuth } from './AuthContext';

type CollectorTab = 'pool' | 'mine' | 'active' | 'handover' | 'all';

const STATUS_STYLE: Record<RequestStatus, { label: string; textClass: string }> = {
  pending: { label: 'Unassigned', textClass: 'text-[#92400E]' },
  assigned: { label: 'Assigned', textClass: 'text-[#1E40AF]' },
  in_transit: { label: 'In Transit', textClass: 'text-[#1E40AF]' },
  collected: { label: 'Collected (Awaiting Weighing)', textClass: 'text-[#6D28D9]' },
  verified: { label: 'Verified Recycled', textClass: 'text-[#065F46]' },
  cancelled: { label: 'Cancelled', textClass: 'text-[#64748B]' },
};

export function CollectorPortal() {
  const { user, profile, isCollector, isAdmin } = useAuth();
  const [requests, setRequests] = useState<CollectionRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<CollectorTab>('pool');
  const [search, setSearch] = useState('');
  const [materialFilter, setMaterialFilter] = useState('All');
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Real-time queue subscription for authorized collectors and admins
  useEffect(() => {
    if (!user || !isCollector) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const q = query(collection(db, 'collection_requests'), limit(100));
    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        const rows = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<CollectionRequest, 'id'>),
        }));
        rows.sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
        setRequests(rows);
        setNoteDrafts((prev) => {
          const next = { ...prev };
          for (const r of rows) {
            if (next[r.id] === undefined) {
              next[r.id] = r.collectorNote || '';
            }
          }
          return next;
        });
        setLoading(false);
      },
      (err) => {
        setLoading(false);
        handleFirestoreError(err, OperationType.LIST, 'collection_requests');
      },
    );
    return unsubscribe;
  }, [user?.uid, isCollector]);

  const kpis = useMemo(() => {
    let pool = 0;
    let mine = 0;
    let inTransit = 0;
    let handover = 0;
    for (const r of requests) {
      if (r.status === 'pending') pool += 1;
      if (
        r.collectorId === user?.uid &&
        (r.status === 'assigned' || r.status === 'in_transit')
      ) {
        mine += 1;
      }
      if (r.status === 'in_transit') inTransit += 1;
      if (r.status === 'collected') handover += 1;
    }
    return { pool, mine, inTransit, handover };
  }, [requests, user?.uid]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return requests.filter((r) => {
      if (tab === 'pool' && r.status !== 'pending') return false;
      if (
        tab === 'mine' &&
        !(
          r.collectorId === user?.uid &&
          (r.status === 'assigned' || r.status === 'in_transit' || r.status === 'collected')
        )
      ) {
        return false;
      }
      if (
        tab === 'active' &&
        !(r.status === 'pending' || r.status === 'assigned' || r.status === 'in_transit')
      ) {
        return false;
      }
      if (tab === 'handover' && !(r.status === 'collected' || r.status === 'verified')) {
        return false;
      }
      if (materialFilter !== 'All' && !r.materials.includes(materialFilter)) return false;
      if (!q) return true;
      return (
        r.citizenName.toLowerCase().includes(q) ||
        r.location.toLowerCase().includes(q) ||
        r.centreName.toLowerCase().includes(q) ||
        r.materials.some((m) => m.toLowerCase().includes(q))
      );
    });
  }, [requests, tab, search, materialFilter, user?.uid]);

  const handleAccept = async (req: CollectionRequest) => {
    if (!user) return;
    setUpdatingId(req.id);
    setNotice(null);
    setError(null);
    try {
      await updateDoc(doc(db, 'collection_requests', req.id), {
        status: 'assigned',
        collectorId: user.uid,
        collectorName: clampStr(profile?.displayName || 'Waste Collector', 100),
        collectorNote: clampStr(noteDrafts[req.id] ?? req.collectorNote ?? '', 400),
        updatedAt: serverTimestamp(),
      });
      setNotice(`Pickup accepted and assigned to ${profile?.displayName || 'you'}.`);
    } catch (err) {
      setError('Could not accept pickup. It may already be assigned to another collector.');
      handleFirestoreError(err, OperationType.UPDATE, `collection_requests/${req.id}`);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleRelease = async (req: CollectionRequest) => {
    if (!user) return;
    setUpdatingId(req.id);
    setNotice(null);
    setError(null);
    try {
      await updateDoc(doc(db, 'collection_requests', req.id), {
        status: 'pending',
        collectorId: '',
        collectorName: '',
        collectorNote: '',
        updatedAt: serverTimestamp(),
      });
      setNoteDrafts((prev) => ({ ...prev, [req.id]: '' }));
      setNotice('Pickup released back to the unassigned pool.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `collection_requests/${req.id}`);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleAdvanceStatus = async (req: CollectionRequest, nextStatus: 'in_transit' | 'collected') => {
    if (!user) return;
    setUpdatingId(req.id);
    setNotice(null);
    setError(null);
    try {
      await updateDoc(doc(db, 'collection_requests', req.id), {
        status: nextStatus,
        collectorNote: clampStr(noteDrafts[req.id] ?? req.collectorNote ?? '', 400),
        updatedAt: serverTimestamp(),
      });
      setNotice(
        nextStatus === 'collected'
          ? 'Marked as collected. Deliver to a recycling centre for final weight verification.'
          : 'Pickup marked as in transit.',
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `collection_requests/${req.id}`);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleSaveNote = async (req: CollectionRequest) => {
    if (!user) return;
    setUpdatingId(req.id);
    setNotice(null);
    setError(null);
    try {
      await updateDoc(doc(db, 'collection_requests', req.id), {
        collectorNote: clampStr(noteDrafts[req.id] ?? '', 400),
        updatedAt: serverTimestamp(),
      });
      setNotice('Field note saved.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `collection_requests/${req.id}`);
    } finally {
      setUpdatingId(null);
    }
  };

  if (!isCollector) {
    return (
      <div className="bg-white border border-[#DCE4DE] rounded-xl p-10 text-center space-y-2">
        <Truck className="w-8 h-8 text-[#7B8E82] mx-auto mb-1" />
        <h1 className="text-lg font-bold text-[#132219]">Collector access required</h1>
        <p className="text-sm text-[#4A5D52] max-w-md mx-auto">
          Only verified waste collectors or administrators can access the pickup dispatch dashboard, claim requests, and update collection status.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#047857] mb-1">Waste Collector Dashboard</p>
          <h1 className="text-2xl font-bold tracking-tight text-[#132219]">
            Pickup Queue & Dispatch
          </h1>
          <p className="text-sm text-[#4A5D52] mt-1">
            Claim unassigned citizen requests, record field notes, and move pickups through handover for recycling centre verification.
          </p>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#DCE4DE] rounded-xl p-4">
          <p className="text-xs font-medium text-[#4A5D52]">Unassigned Pool</p>
          <p className="text-2xl font-bold text-[#92400E] mt-1 tabular-nums">{kpis.pool}</p>
        </div>
        <div className="bg-white border border-[#DCE4DE] rounded-xl p-4">
          <p className="text-xs font-medium text-[#4A5D52]">Assigned to Me</p>
          <p className="text-2xl font-bold text-[#14532D] mt-1 tabular-nums">{kpis.mine}</p>
        </div>
        <div className="bg-white border border-[#DCE4DE] rounded-xl p-4">
          <p className="text-xs font-medium text-[#4A5D52]">In Transit</p>
          <p className="text-2xl font-bold text-[#1E40AF] mt-1 tabular-nums">{kpis.inTransit}</p>
        </div>
        <div className="bg-white border border-[#DCE4DE] rounded-xl p-4">
          <p className="text-xs font-medium text-[#4A5D52]">Awaiting Weighing</p>
          <p className="text-2xl font-bold text-[#6D28D9] mt-1 tabular-nums">{kpis.handover}</p>
        </div>
      </div>

      {/* Controls */}
      <div className="bg-white border border-[#DCE4DE] rounded-xl p-4 space-y-3">
        <div className="flex items-center gap-1 p-1 bg-[#EDF2EE] rounded-lg overflow-x-auto">
          {([
            { key: 'pool', label: `Unassigned (${kpis.pool})` },
            { key: 'mine', label: `My Pickups (${kpis.mine})` },
            { key: 'active', label: 'All Active' },
            { key: 'handover', label: 'Handover & Done' },
            { key: 'all', label: 'All' },
          ] as const).map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer whitespace-nowrap ${
                tab === t.key
                  ? 'bg-white text-[#14532D] shadow-sm'
                  : 'text-[#4A5D52] hover:text-[#132219]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-8 relative">
            <Search className="w-4 h-4 text-[#7B8E82] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by citizen, pickup address, centre, or material..."
              className="w-full pl-9 pr-3.5 py-2 text-sm bg-[#F6F8F6] border border-[#DCE4DE] rounded-lg"
            />
          </div>
          <div className="md:col-span-4">
            <select
              aria-label="Filter pickups by material"
              value={materialFilter}
              onChange={(e) => setMaterialFilter(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-[#F6F8F6] border border-[#DCE4DE] rounded-lg"
            >
              <option value="All">All materials</option>
              {RECYCLABLE_MATERIALS.map((mat) => (
                <option key={mat} value={mat}>
                  {mat}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {notice && (
        <div className="bg-[#E6F4EE] border border-[#B6DFCD] text-[#065F46] px-4 py-3 rounded-lg text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}
      {error && (
        <div className="bg-[#FEE2E2] border border-[#FCA5A5] text-[#991B1B] px-4 py-3 rounded-lg text-sm">
          {error}
        </div>
      )}

      {/* Pickup Cards */}
      {loading ? (
        <div className="bg-white border border-[#DCE4DE] rounded-xl p-10 text-center text-sm text-[#4A5D52]">
          Loading live collection queue...
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white border border-[#DCE4DE] rounded-xl p-10 text-center text-sm text-[#4A5D52]">
          No collection requests match the current view.
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((req) => {
            const statusInfo = STATUS_STYLE[req.status];
            const isAssignedToMe = Boolean(user && req.collectorId === user.uid);
            const isOwnedByOther =
              Boolean(req.collectorId) && req.collectorId !== user?.uid;
            const canOperate = isAssignedToMe || isAdmin;
            const canEditNote =
              canOperate &&
              (req.status === 'assigned' || req.status === 'in_transit' || req.status === 'collected');
            const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(req.location)}`;

            return (
              <article
                key={req.id}
                className="bg-white border border-[#DCE4DE] rounded-xl p-5 space-y-4"
              >
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                      <span className={`font-semibold ${statusInfo.textClass}`}>
                        {statusInfo.label}
                      </span>
                      <span className="text-[#94A3B8]">·</span>
                      <span className="text-[#4A5D52]">
                        {req.citizenName} · Requested {formatFirestoreDate(req.createdAt)}
                      </span>
                    </div>

                    <h2 className="text-base font-bold text-[#132219]">
                      {req.materials.join(', ')} ({req.quantityKg.toFixed(1)} kg est.)
                    </h2>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-[#4A5D52]">
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="w-4 h-4 text-[#14532D] shrink-0" />
                        <span>{req.location}</span>
                        <a
                          href={mapsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-0.5 text-xs font-semibold text-[#14532D] hover:underline ml-1"
                        >
                          Maps
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs">
                        <Calendar className="w-3.5 h-3.5 text-[#14532D]" />
                        Preferred: {req.preferredDate}
                      </span>
                    </div>

                    {req.centreName && (
                      <p className="text-xs text-[#4A5D52]">
                        Destination centre: <strong className="text-[#132219]">{req.centreName}</strong>
                      </p>
                    )}
                    {req.notes && (
                      <p className="text-xs text-[#4A5D52]">Citizen note: {req.notes}</p>
                    )}

                    {req.collectorId && (
                      <p className="inline-flex items-center gap-1.5 text-xs text-[#14532D] font-medium pt-0.5">
                        <UserCheck className="w-3.5 h-3.5" />
                        {isAssignedToMe
                          ? 'Assigned to you'
                          : `Assigned to ${req.collectorName || 'another collector'}`}
                      </p>
                    )}
                  </div>

                  {/* Lifecycle Action Buttons */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {req.status === 'pending' && (
                      <button
                        type="button"
                        disabled={updatingId === req.id}
                        onClick={() => void handleAccept(req)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#14532D] hover:bg-[#0F3F22] rounded-lg cursor-pointer disabled:opacity-50"
                      >
                        {updatingId === req.id && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                        Accept Pickup
                      </button>
                    )}

                    {req.status === 'assigned' && canOperate && (
                      <>
                        <button
                          type="button"
                          disabled={updatingId === req.id}
                          onClick={() => void handleAdvanceStatus(req, 'in_transit')}
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1E40AF] hover:bg-[#1E3A8A] rounded-lg cursor-pointer disabled:opacity-50"
                        >
                          {updatingId === req.id && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                          Start Pickup
                        </button>
                        <button
                          type="button"
                          disabled={updatingId === req.id}
                          onClick={() => void handleRelease(req)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#4A5D52] bg-[#F6F8F6] border border-[#DCE4DE] hover:bg-[#EDF2EE] rounded-lg cursor-pointer disabled:opacity-50"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          Release
                        </button>
                      </>
                    )}

                    {req.status === 'in_transit' && canOperate && (
                      <button
                        type="button"
                        disabled={updatingId === req.id}
                        onClick={() => void handleAdvanceStatus(req, 'collected')}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#047857] hover:bg-[#065F46] rounded-lg cursor-pointer disabled:opacity-50"
                      >
                        {updatingId === req.id && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                        Mark Collected
                      </button>
                    )}

                    {req.status === 'collected' && (
                      <span className="text-xs font-medium text-[#6D28D9]">
                        Handed over — awaiting centre weighing
                      </span>
                    )}

                    {req.status === 'verified' && (
                      <span className="text-xs font-semibold text-[#065F46] tabular-nums">
                        Verified ({req.verifiedKg.toFixed(1)} kg)
                      </span>
                    )}

                    {isOwnedByOther && !isAdmin && req.status !== 'verified' && (
                      <span className="text-xs text-[#7B8E82]">Locked to assigned collector</span>
                    )}
                  </div>
                </div>

                {/* Field note editor for assigned collector/admin */}
                {canEditNote && (
                  <div className="pt-3 border-t border-[#DCE4DE] flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      maxLength={400}
                      value={noteDrafts[req.id] ?? ''}
                      onChange={(e) =>
                        setNoteDrafts((prev) => ({ ...prev, [req.id]: e.target.value }))
                      }
                      placeholder="Add pickup or handover update for the citizen..."
                      className="flex-1 px-3 py-2 text-xs bg-[#F6F8F6] border border-[#DCE4DE] rounded-lg"
                    />
                    <button
                      type="button"
                      disabled={updatingId === req.id}
                      onClick={() => void handleSaveNote(req)}
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#14532D] bg-[#E6F4EE] border border-[#B6DFCD] hover:bg-[#D1EBDD] rounded-lg cursor-pointer whitespace-nowrap disabled:opacity-50"
                    >
                      <Save className="w-3.5 h-3.5" />
                      Save Note
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
