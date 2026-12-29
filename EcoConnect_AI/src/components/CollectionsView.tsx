import { useEffect, useMemo, useState } from 'react';
import {
  addDoc,
  collection,
  doc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Loader2,
  MapPin,
  Pencil,
  Truck,
  UserCheck,
  X,
  XCircle,
} from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  clampStr,
  formatFirestoreDate,
  RECYCLABLE_MATERIALS,
} from '../lib/constants';
import { useTranslations } from '../lib/i18n';
import type { CollectionRequest, RecyclingCentre, RequestStatus } from '../types';
import { useAuth } from './AuthContext';

const STATUS_META: Record<
  RequestStatus,
  { label: string; className: string; stepIndex: number }
> = {
  pending: { label: 'Pending pickup', className: 'text-[#92400E]', stepIndex: 0 },
  assigned: { label: 'Collector assigned', className: 'text-[#1E40AF]', stepIndex: 1 },
  in_transit: { label: 'In transit', className: 'text-[#1E40AF]', stepIndex: 2 },
  collected: { label: 'Collected (unverified)', className: 'text-[#6D28D9]', stepIndex: 3 },
  verified: { label: 'Verified recycled', className: 'text-[#065F46]', stepIndex: 4 },
  cancelled: { label: 'Cancelled', className: 'text-[#64748B]', stepIndex: -1 },
};

const LIFECYCLE_STEPS = ['Pending', 'Assigned', 'In Transit', 'Collected', 'Verified'];

interface CollectionsViewProps {
  preselectedCentre?: RecyclingCentre | null;
  onClearPreselectedCentre?: () => void;
}

export function CollectionsView({
  preselectedCentre,
  onClearPreselectedCentre,
}: CollectionsViewProps) {
  const { user, profile, language } = useAuth();
  const t = useTranslations(language);
  const [centres, setCentres] = useState<RecyclingCentre[]>([]);
  const [requests, setRequests] = useState<CollectionRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusTab, setStatusTab] = useState<'all' | 'pending' | 'active' | 'done' | 'cancelled'>('all');

  // Create form state
  const [selectedMaterials, setSelectedMaterials] = useState<string[]>(['PET Plastic']);
  const [quantityKg, setQuantityKg] = useState('3');
  const [location, setLocation] = useState(profile?.neighborhood || '');
  const [preferredDate, setPreferredDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().split('T')[0];
  });
  const [centreId, setCentreId] = useState(preselectedCentre?.id || '');
  const [notes, setNotes] = useState('');

  // Edit pending request state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editMaterials, setEditMaterials] = useState<string[]>([]);
  const [editQty, setEditQty] = useState('');
  const [editDate, setEditDate] = useState('');
  const [editLocation, setEditLocation] = useState('');
  const [editCentreId, setEditCentreId] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  // Cancel confirmation inline
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (preselectedCentre) {
      setCentreId(preselectedCentre.id);
    }
  }, [preselectedCentre]);

  useEffect(() => {
    if (profile?.neighborhood && !location) {
      setLocation(profile.neighborhood);
    }
  }, [profile?.neighborhood]);

  // Load pickup-capable centres once
  useEffect(() => {
    if (!user) return;
    let active = true;
    const loadCentres = async () => {
      try {
        const snap = await getDocs(
          query(
            collection(db, 'recycling_centres'),
            where('verificationStatus', 'in', ['sample', 'verified']),
            limit(40),
          ),
        );
        if (!active) return;
        setCentres(
          snap.docs
            .map((d) => ({ id: d.id, ...(d.data() as Omit<RecyclingCentre, 'id'>) }))
            .filter((c) => c.acceptsPickup),
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, 'recycling_centres');
      }
    };
    void loadCentres();
    return () => {
      active = false;
    };
  }, [user?.uid]);

  // Real-time citizen collection request stream
  useEffect(() => {
    if (!user) return;
    setLoading(true);
    const reqQuery = query(
      collection(db, 'collection_requests'),
      where('citizenId', '==', user.uid),
      limit(50),
    );
    const unsubscribe = onSnapshot(
      reqQuery,
      (snap) => {
        const rows = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<CollectionRequest, 'id'>),
        }));
        rows.sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
        setRequests(rows);
        setLoading(false);
      },
      (err) => {
        setLoading(false);
        handleFirestoreError(err, OperationType.LIST, 'collection_requests');
      },
    );
    return unsubscribe;
  }, [user?.uid]);

  const kpis = useMemo(() => {
    let pending = 0;
    let active = 0;
    let submittedKg = 0;
    let verifiedKg = 0;
    for (const r of requests) {
      if (r.status !== 'cancelled') {
        submittedKg += Number(r.quantityKg) || 0;
      }
      if (r.status === 'pending') pending += 1;
      if (r.status === 'assigned' || r.status === 'in_transit' || r.status === 'collected') {
        active += 1;
      }
      if (r.status === 'verified') {
        verifiedKg += Number(r.verifiedKg) || 0;
      }
    }
    return { pending, active, submittedKg, verifiedKg };
  }, [requests]);

  const filteredRequests = useMemo(() => {
    return requests.filter((r) => {
      if (statusTab === 'all') return true;
      if (statusTab === 'pending') return r.status === 'pending';
      if (statusTab === 'active') {
        return r.status === 'assigned' || r.status === 'in_transit' || r.status === 'collected';
      }
      if (statusTab === 'done') return r.status === 'verified';
      return r.status === 'cancelled';
    });
  }, [requests, statusTab]);

  const toggleMaterial = (
    list: string[],
    setter: React.Dispatch<React.SetStateAction<string[]>>,
    mat: string,
  ) => {
    setter((prev) => {
      if (prev.includes(mat)) return prev.filter((m) => m !== mat);
      if (prev.length >= 8) return prev;
      return [...prev, mat];
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !profile) return;
    setError(null);
    setSuccess(null);

    if (selectedMaterials.length === 0) {
      setError('Select at least one recyclable material.');
      return;
    }
    const kg = Number(quantityKg);
    if (!Number.isFinite(kg) || kg <= 0 || kg > 5000) {
      setError('Enter a valid approximate weight between 0.1 and 5000 kg.');
      return;
    }
    if (location.trim().length < 4) {
      setError('Enter a valid pickup address or neighborhood landmark.');
      return;
    }
    if (!preferredDate) {
      setError('Choose a preferred pickup date.');
      return;
    }

    const chosenCentre = centres.find((c) => c.id === centreId);
    setSubmitting(true);
    try {
      await addDoc(collection(db, 'collection_requests'), {
        citizenId: user.uid,
        citizenName: clampStr(profile.displayName || 'Citizen', 100),
        materials: selectedMaterials.slice(0, 8),
        quantityKg: Math.round(kg * 100) / 100,
        location: clampStr(location, 240),
        preferredDate: clampStr(preferredDate, 30),
        notes: clampStr(notes, 400),
        centreId: chosenCentre ? chosenCentre.id : '',
        centreName: chosenCentre ? clampStr(chosenCentre.name, 120) : '',
        collectorId: '',
        collectorName: '',
        collectorNote: '',
        status: 'pending',
        verifiedKg: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setSuccess(
        'Collection request submitted and live-synced. It counts toward verified recycling once a recycling centre weighs and confirms it.',
      );
      setNotes('');
      setQuantityKg('3');
      if (onClearPreselectedCentre) onClearPreselectedCentre();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'collection_requests');
    } finally {
      setSubmitting(false);
    }
  };

  const startEdit = (req: CollectionRequest) => {
    setError(null);
    setSuccess(null);
    setConfirmCancelId(null);
    setEditingId(req.id);
    setEditMaterials([...req.materials]);
    setEditQty(String(req.quantityKg));
    setEditDate(req.preferredDate);
    setEditLocation(req.location);
    setEditCentreId(req.centreId || '');
    setEditNotes(req.notes || '');
  };

  const handleSaveEdit = async (req: CollectionRequest) => {
    setError(null);
    setSuccess(null);
    if (editMaterials.length === 0) {
      setError('Select at least one recyclable material.');
      return;
    }
    const kg = Number(editQty);
    if (!Number.isFinite(kg) || kg <= 0 || kg > 5000) {
      setError('Enter a valid approximate weight between 0.1 and 5000 kg.');
      return;
    }
    if (editLocation.trim().length < 4) {
      setError('Pickup address must be at least 4 characters.');
      return;
    }
    const chosenCentre = centres.find((c) => c.id === editCentreId);
    setSavingEdit(true);
    try {
      await updateDoc(doc(db, 'collection_requests', req.id), {
        materials: editMaterials.slice(0, 8),
        quantityKg: Math.round(kg * 100) / 100,
        location: clampStr(editLocation, 240),
        preferredDate: clampStr(editDate, 30),
        notes: clampStr(editNotes, 400),
        centreId: chosenCentre ? chosenCentre.id : '',
        centreName: chosenCentre ? clampStr(chosenCentre.name, 120) : '',
        updatedAt: serverTimestamp(),
      });
      setEditingId(null);
      setSuccess('Pending collection request updated.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `collection_requests/${req.id}`);
    } finally {
      setSavingEdit(false);
    }
  };

  const handleCancel = async (req: CollectionRequest) => {
    if (req.status !== 'pending') return;
    setCancellingId(req.id);
    setError(null);
    setSuccess(null);
    try {
      await updateDoc(doc(db, 'collection_requests', req.id), {
        status: 'cancelled',
        updatedAt: serverTimestamp(),
      });
      setConfirmCancelId(null);
      setSuccess('Collection request cancelled.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `collection_requests/${req.id}`);
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#132219]">
          {t.collectionsTitle}
        </h1>
        <p className="text-sm text-[#4A5D52] mt-1">{t.collectionsSubtitle}</p>
      </div>

      {/* Citizen KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#DCE4DE] rounded-xl p-4">
          <p className="text-xs font-medium text-[#4A5D52]">{t.statusPending}</p>
          <p className="text-2xl font-bold text-[#92400E] mt-1 tabular-nums">{kpis.pending}</p>
        </div>
        <div className="bg-white border border-[#DCE4DE] rounded-xl p-4">
          <p className="text-xs font-medium text-[#4A5D52]">{t.statusInTransit}</p>
          <p className="text-2xl font-bold text-[#1E40AF] mt-1 tabular-nums">{kpis.active}</p>
        </div>
        <div className="bg-white border border-[#DCE4DE] rounded-xl p-4">
          <p className="text-xs font-medium text-[#4A5D52]">Total Estimated</p>
          <p className="text-2xl font-bold text-[#132219] mt-1 tabular-nums">
            {kpis.submittedKg.toFixed(1)} <span className="text-sm font-medium text-[#4A5D52]">kg</span>
          </p>
        </div>
        <div className="bg-white border border-[#DCE4DE] rounded-xl p-4">
          <p className="text-xs font-medium text-[#4A5D52]">{t.verifiedRecycledWaste}</p>
          <p className="text-2xl font-bold text-[#065F46] mt-1 tabular-nums">
            {kpis.verifiedKg.toFixed(1)} <span className="text-sm font-medium text-[#4A5D52]">kg</span>
          </p>
        </div>
      </div>

      {/* Create Request Form */}
      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="bg-white border border-[#DCE4DE] rounded-xl p-6 space-y-6"
      >
        <div>
          <h2 className="text-base font-bold text-[#132219]">New Collection Request</h2>
          <p className="text-xs text-[#4A5D52] mt-0.5">
            Select clean, segregated materials and provide your pickup address.
          </p>
        </div>

        {error && (
          <div className="bg-[#FEE2E2] border border-[#FCA5A5] text-[#991B1B] px-4 py-3 rounded-lg text-sm flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}
        {success && (
          <div className="bg-[#E6F4EE] border border-[#B6DFCD] text-[#065F46] px-4 py-3 rounded-lg text-sm flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{success}</span>
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-[#132219] mb-2">
            Select recyclable materials (up to 8)
          </label>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Select recyclable materials">
            {RECYCLABLE_MATERIALS.map((mat) => {
              const active = selectedMaterials.includes(mat);
              return (
                <button
                  key={mat}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleMaterial(selectedMaterials, setSelectedMaterials, mat)}
                  className={`min-h-[40px] px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#14532D] text-white border-[#14532D]'
                      : 'bg-[#F6F8F6] text-[#4A5D52] border-[#DCE4DE] hover:text-[#132219]'
                  }`}
                >
                  {mat}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label htmlFor="coll-qty" className="block text-xs font-semibold text-[#132219] mb-1.5">
              Approximate quantity (kg)
            </label>
            <input
              id="coll-qty"
              type="number"
              min="0.1"
              max="5000"
              step="0.1"
              required
              value={quantityKg}
              onChange={(e) => setQuantityKg(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DCE4DE] rounded-lg tabular-nums"
            />
          </div>
          <div>
            <label htmlFor="coll-date" className="block text-xs font-semibold text-[#132219] mb-1.5">
              Preferred pickup date
            </label>
            <input
              id="coll-date"
              type="date"
              required
              value={preferredDate}
              onChange={(e) => setPreferredDate(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DCE4DE] rounded-lg"
            />
          </div>
          <div>
            <label htmlFor="coll-centre" className="block text-xs font-semibold text-[#132219] mb-1.5">
              Preferred recycling centre (optional)
            </label>
            <select
              id="coll-centre"
              value={centreId}
              onChange={(e) => setCentreId(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DCE4DE] rounded-lg"
            >
              <option value="">Assign nearest available</option>
              {centres.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="coll-loc" className="block text-xs font-semibold text-[#132219] mb-1.5">
              Collection location / address
            </label>
            <input
              id="coll-loc"
              type="text"
              required
              minLength={4}
              maxLength={240}
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="House/Flat number, street, landmark"
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DCE4DE] rounded-lg"
            />
          </div>
          <div>
            <label htmlFor="coll-notes" className="block text-xs font-semibold text-[#132219] mb-1.5">
              Notes for collector (optional)
            </label>
            <input
              id="coll-notes"
              type="text"
              maxLength={400}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g., Flattened boxes left by gate"
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DCE4DE] rounded-lg"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 text-sm font-semibold text-white bg-[#14532D] hover:bg-[#0F3F22] rounded-lg cursor-pointer disabled:opacity-50"
        >
          {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Truck className="w-4 h-4" />}
          Submit Collection Request
        </button>
      </form>

      {/* Real-time Tracking List */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[#132219]">My Collection Requests</h2>
            <p className="text-xs text-[#4A5D52]">
              Live status updates from collector assignment through verified recycling.
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 bg-[#EDF2EE] rounded-lg overflow-x-auto">
            {([
              { key: 'all', label: 'All' },
              { key: 'pending', label: 'Pending' },
              { key: 'active', label: 'Active' },
              { key: 'done', label: 'Verified' },
              { key: 'cancelled', label: 'Cancelled' },
            ] as const).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusTab(tab.key)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer whitespace-nowrap ${
                  statusTab === tab.key
                    ? 'bg-white text-[#14532D] shadow-sm'
                    : 'text-[#4A5D52] hover:text-[#132219]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="bg-white border border-[#DCE4DE] rounded-xl p-10 text-center text-sm text-[#4A5D52]">
            Loading your requests...
          </div>
        ) : filteredRequests.length === 0 ? (
          <div className="bg-white border border-[#DCE4DE] rounded-xl p-10 text-center text-sm text-[#4A5D52]">
            {requests.length === 0
              ? 'No collection requests submitted yet. Use the form above to schedule a pickup.'
              : 'No collection requests match this status filter.'}
          </div>
        ) : (
          <div className="space-y-4">
            {filteredRequests.map((req) => {
              const meta = STATUS_META[req.status];
              const isEditing = editingId === req.id;

              return (
                <article
                  key={req.id}
                  className="bg-white border border-[#DCE4DE] rounded-xl p-5 space-y-4"
                >
                  {isEditing ? (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-bold text-[#132219]">
                          Edit Pending Request
                        </h3>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="p-1 text-[#4A5D52] hover:text-[#132219] cursor-pointer"
                          aria-label="Close editor"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {RECYCLABLE_MATERIALS.map((mat) => {
                          const active = editMaterials.includes(mat);
                          return (
                            <button
                              key={mat}
                              type="button"
                              onClick={() => toggleMaterial(editMaterials, setEditMaterials, mat)}
                              className={`px-2.5 py-1 text-xs font-semibold rounded-md border cursor-pointer ${
                                active
                                  ? 'bg-[#14532D] text-white border-[#14532D]'
                                  : 'bg-[#F6F8F6] text-[#4A5D52] border-[#DCE4DE]'
                              }`}
                            >
                              {mat}
                            </button>
                          );
                        })}
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <input
                          type="number"
                          min="0.1"
                          max="5000"
                          step="0.1"
                          value={editQty}
                          onChange={(e) => setEditQty(e.target.value)}
                          aria-label="Edited quantity in kg"
                          className="px-3 py-2 text-sm border border-[#DCE4DE] rounded-lg tabular-nums"
                        />
                        <input
                          type="date"
                          value={editDate}
                          onChange={(e) => setEditDate(e.target.value)}
                          aria-label="Edited preferred date"
                          className="px-3 py-2 text-sm border border-[#DCE4DE] rounded-lg"
                        />
                        <select
                          value={editCentreId}
                          onChange={(e) => setEditCentreId(e.target.value)}
                          aria-label="Edited preferred recycling centre"
                          className="px-3 py-2 text-sm border border-[#DCE4DE] rounded-lg"
                        >
                          <option value="">Assign nearest available</option>
                          {centres.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <input
                          type="text"
                          minLength={4}
                          maxLength={240}
                          value={editLocation}
                          onChange={(e) => setEditLocation(e.target.value)}
                          placeholder="Pickup address"
                          className="px-3 py-2 text-sm border border-[#DCE4DE] rounded-lg"
                        />
                        <input
                          type="text"
                          maxLength={400}
                          value={editNotes}
                          onChange={(e) => setEditNotes(e.target.value)}
                          placeholder="Notes for collector"
                          className="px-3 py-2 text-sm border border-[#DCE4DE] rounded-lg"
                        />
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={savingEdit}
                          onClick={() => void handleSaveEdit(req)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#14532D] hover:bg-[#0F3F22] rounded-lg cursor-pointer disabled:opacity-50"
                        >
                          {savingEdit && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                          Save Changes
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="px-4 py-2 text-xs font-semibold text-[#4A5D52] bg-[#F6F8F6] border border-[#DCE4DE] rounded-lg cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                            <span className={`font-semibold ${meta.className}`}>{meta.label}</span>
                            <span className="text-[#94A3B8]">·</span>
                            <span className="text-[#4A5D52]">
                              Requested {formatFirestoreDate(req.createdAt)}
                            </span>
                          </div>
                          <h3 className="text-base font-bold text-[#132219]">
                            {req.materials.join(', ')}
                          </h3>
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#4A5D52]">
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="w-3.5 h-3.5 text-[#14532D]" />
                              {req.location}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Calendar className="w-3.5 h-3.5 text-[#14532D]" />
                              Pickup date: {req.preferredDate}
                            </span>
                          </div>
                          {req.centreName && (
                            <p className="text-xs text-[#4A5D52]">
                              Preferred centre: <strong className="text-[#132219]">{req.centreName}</strong>
                            </p>
                          )}
                          {req.notes && (
                            <p className="text-xs text-[#4A5D52]">Your note: {req.notes}</p>
                          )}
                        </div>

                        <div className="sm:text-right shrink-0">
                          <p className="font-mono text-sm font-bold text-[#132219] tabular-nums">
                            {req.quantityKg.toFixed(1)} kg est.
                          </p>
                          <p className="font-mono text-xs text-[#065F46] tabular-nums">
                            {req.status === 'verified'
                              ? `${req.verifiedKg.toFixed(1)} kg verified`
                              : 'Awaiting final weighing'}
                          </p>
                        </div>
                      </div>

                      {/* Step-by-step lifecycle tracker */}
                      {req.status !== 'cancelled' && (
                        <div className="pt-2">
                          <div className="grid grid-cols-5 gap-1.5">
                            {LIFECYCLE_STEPS.map((step, idx) => {
                              const reached = idx <= meta.stepIndex;
                              return (
                                <div key={step} className="space-y-1">
                                  <div
                                    className={`h-1.5 rounded-full transition-colors ${
                                      reached ? 'bg-[#14532D]' : 'bg-[#E2E8F0]'
                                    }`}
                                  />
                                  <p
                                    className={`text-[10px] sm:text-[11px] font-medium ${
                                      reached ? 'text-[#14532D]' : 'text-[#7B8E82]'
                                    }`}
                                  >
                                    {step}
                                  </p>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Collector Assignment & Actions Footer */}
                      <div className="pt-3 border-t border-[#DCE4DE] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="space-y-0.5 text-xs">
                          {req.collectorId ? (
                            <p className="inline-flex items-center gap-1.5 text-[#132219]">
                              <UserCheck className="w-3.5 h-3.5 text-[#047857]" />
                              <span>
                                Assigned collector:{' '}
                                <strong>{req.collectorName || 'Assigned Collector'}</strong>
                              </span>
                            </p>
                          ) : (
                            <p className="text-[#4A5D52]">
                              {req.status === 'cancelled'
                                ? 'No collector assigned (cancelled).'
                                : 'Waiting for a waste collector to accept this pickup.'}
                            </p>
                          )}
                          {req.collectorNote && (
                            <p className="text-[#065F46]">
                              Collector update: {req.collectorNote}
                            </p>
                          )}
                        </div>

                        {req.status === 'pending' && (
                          <div className="flex items-center gap-2 shrink-0">
                            {confirmCancelId === req.id ? (
                              <>
                                <span className="text-xs text-[#991B1B] font-medium">
                                  Cancel this pickup?
                                </span>
                                <button
                                  type="button"
                                  disabled={cancellingId === req.id}
                                  onClick={() => void handleCancel(req)}
                                  className="px-3 py-1.5 text-xs font-semibold text-white bg-[#991B1B] hover:bg-[#7F1D1D] rounded-lg cursor-pointer disabled:opacity-50"
                                >
                                  Confirm
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmCancelId(null)}
                                  className="px-3 py-1.5 text-xs font-semibold text-[#4A5D52] bg-[#F6F8F6] border border-[#DCE4DE] rounded-lg cursor-pointer"
                                >
                                  Keep
                                </button>
                              </>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() => startEdit(req)}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#14532D] bg-[#E6F4EE] border border-[#B6DFCD] hover:bg-[#D1EBDD] rounded-lg cursor-pointer"
                                >
                                  <Pencil className="w-3 h-3" />
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmCancelId(req.id)}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#991B1B] hover:bg-[#FEE2E2]/60 rounded-lg cursor-pointer"
                                >
                                  <XCircle className="w-3.5 h-3.5" />
                                  Cancel
                                </button>
                              </>
                            )}
                          </div>
                        )}
                      </div>
                    </>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
