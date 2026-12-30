import { useEffect, useState } from 'react';
import {
  collection,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import { CheckCircle2, Factory, Loader2 } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { CO2_SAVED_PER_KG, formatFirestoreDate } from '../lib/constants';
import { publishCommunityImpactSnapshots } from '../lib/impact';
import type { CollectionRequest } from '../types';
import { useAuth } from './AuthContext';

export function RecyclerPortal() {
  const { user, isRecycler } = useAuth();
  const [requests, setRequests] = useState<CollectionRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [weightInputs, setWeightInputs] = useState<Record<string, string>>({});
  const [categoryInputs, setCategoryInputs] = useState<Record<string, 'recyclable' | 'organic' | 'hazardous'>>({});
  const [verifyingId, setVerifyingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadDeliveries = async () => {
    if (!user || !isRecycler) return;
    setLoading(true);
    try {
      const snap = await getDocs(query(collection(db, 'collection_requests'), limit(80)));
      const rows = snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<CollectionRequest, 'id'>) }))
        .filter((r) => r.status === 'collected' || r.status === 'verified');
      rows.sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
      setRequests(rows);

      const nextWeights: Record<string, string> = {};
      rows.forEach((r) => {
        nextWeights[r.id] = r.verifiedKg > 0 ? String(r.verifiedKg) : String(r.quantityKg);
      });
      setWeightInputs(nextWeights);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'collection_requests');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadDeliveries();
  }, [user?.uid, isRecycler]);

  const handleVerifyDelivery = async (req: CollectionRequest) => {
    if (!user) return;
    setError(null);
    setNotice(null);
    const verifiedKg = Number(weightInputs[req.id]);
    if (!Number.isFinite(verifiedKg) || verifiedKg <= 0 || verifiedKg > 5000) {
      setError('Enter a valid weighed amount greater than 0 kg.');
      return;
    }
    const category = categoryInputs[req.id] || 'recyclable';
    const estimatedCo2SavedKg = Math.round(verifiedKg * CO2_SAVED_PER_KG[category] * 100) / 100;

    setVerifyingId(req.id);
    try {
      const batch = writeBatch(db);
      const reqRef = doc(db, 'collection_requests', req.id);
      const impactRef = doc(collection(db, 'impact_records'));

      batch.update(reqRef, {
        status: 'verified',
        verifiedKg: Math.round(verifiedKg * 100) / 100,
        updatedAt: serverTimestamp(),
      });

      batch.set(impactRef, {
        ownerId: req.citizenId,
        requestId: req.id,
        category,
        verifiedKg: Math.round(verifiedKg * 100) / 100,
        estimatedCo2SavedKg,
        centreId: req.centreId || '',
        verifiedByUid: user.uid,
        createdAt: serverTimestamp(),
      });

      await batch.commit();
      try {
        await publishCommunityImpactSnapshots();
        setNotice(`Verified ${verifiedKg.toFixed(2)} kg, recorded an auditable impact entry, and refreshed the community snapshot.`);
      } catch {
        setNotice(`Verified ${verifiedKg.toFixed(2)} kg and recorded an auditable impact entry. Refresh the community snapshot from the Impact Dashboard.`);
      }
      await loadDeliveries();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `collection_requests/${req.id}`);
    } finally {
      setVerifyingId(null);
    }
  };

  if (!isRecycler) {
    return (
      <div className="bg-white border border-[#DCE4DE] rounded-xl p-10 text-center">
        <Factory className="w-8 h-8 text-[#7B8E82] mx-auto mb-3" />
        <h1 className="text-lg font-bold text-[#132219] mb-1">Recycling centre access required</h1>
        <p className="text-sm text-[#4A5D52]">
          Only verified recycling centre operators or administrators can confirm weighed deliveries.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-[#047857] mb-1">Recycling Centre Portal</p>
        <h1 className="text-2xl font-bold tracking-tight text-[#132219]">
          Verify Collected Materials
        </h1>
        <p className="text-sm text-[#4A5D52] mt-1">
          Enter the actual weighed mass for collected pickups. Verification atomically records a ledger entry in the Environmental Impact dashboard.
        </p>
      </div>

      {error && (
        <div className="bg-[#FEE2E2] border border-[#FCA5A5] text-[#991B1B] px-4 py-3 rounded-lg text-sm">
          {error}
        </div>
      )}
      {notice && (
        <div className="bg-[#E6F4EE] border border-[#B6DFCD] text-[#065F46] px-4 py-3 rounded-lg text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      <div className="bg-white border border-[#DCE4DE] rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-sm text-[#4A5D52]">Loading collected deliveries...</div>
        ) : requests.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#4A5D52]">
            No collected deliveries awaiting verification yet. Pickups appear here after a collector marks them collected.
          </div>
        ) : (
          <div className="divide-y divide-[#DCE4DE]">
            {requests.map((req) => (
              <div
                key={req.id}
                className="p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <p className="text-xs text-[#4A5D52]">
                    {req.citizenName} · {formatFirestoreDate(req.createdAt)} · Est. {req.quantityKg.toFixed(1)} kg
                  </p>
                  <h2 className="text-base font-bold text-[#132219]">{req.materials.join(', ')}</h2>
                  <p className="text-xs text-[#4A5D52]">{req.location}</p>
                </div>

                {req.status === 'collected' ? (
                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <select
                      aria-label="Material stream"
                      value={categoryInputs[req.id] || 'recyclable'}
                      onChange={(e) =>
                        setCategoryInputs((prev) => ({
                          ...prev,
                          [req.id]: e.target.value as 'recyclable' | 'organic' | 'hazardous',
                        }))
                      }
                      className="px-2.5 py-2 text-xs bg-white border border-[#DCE4DE] rounded-lg"
                    >
                      <option value="recyclable">Recyclable</option>
                      <option value="organic">Organic</option>
                      <option value="hazardous">Hazardous</option>
                    </select>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min="0.1"
                        max="5000"
                        step="0.1"
                        aria-label="Verified weight in kg"
                        value={weightInputs[req.id] || ''}
                        onChange={(e) =>
                          setWeightInputs((prev) => ({ ...prev, [req.id]: e.target.value }))
                        }
                        className="w-24 px-2.5 py-2 text-xs bg-white border border-[#DCE4DE] rounded-lg tabular-nums"
                      />
                      <span className="text-xs text-[#4A5D52]">kg</span>
                    </div>
                    <button
                      type="button"
                      disabled={verifyingId === req.id}
                      onClick={() => void handleVerifyDelivery(req)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#14532D] hover:bg-[#0F3F22] rounded-lg cursor-pointer disabled:opacity-50"
                    >
                      {verifyingId === req.id && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      Verify & Record
                    </button>
                  </div>
                ) : (
                  <span className="text-xs font-semibold text-[#065F46] whitespace-nowrap">
                    Verified: {req.verifiedKg.toFixed(2)} kg
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
