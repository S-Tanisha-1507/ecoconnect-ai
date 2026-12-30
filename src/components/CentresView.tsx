import { useEffect, useMemo, useState } from 'react';
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  Phone,
  Search,
  Truck,
} from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  RECYCLABLE_MATERIALS,
  SAMPLE_RECYCLING_CENTRES,
} from '../lib/constants';
import { useTranslations } from '../lib/i18n';
import type { RecyclingCentre } from '../types';
import { useAuth } from './AuthContext';
import { RecyclingMapPanel } from './RecyclingMapPanel';

interface CentresViewProps {
  onRequestPickup: (centre: RecyclingCentre) => void;
}

export function CentresView({ onRequestPickup }: CentresViewProps) {
  const { user, isAdmin, language } = useAuth();
  const t = useTranslations(language);
  const [centres, setCentres] = useState<RecyclingCentre[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [materialFilter, setMaterialFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState<'all' | 'verified' | 'sample'>('all');
  const [seeding, setSeeding] = useState(false);
  const [alreadySeeded, setAlreadySeeded] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadCentres = async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    const path = 'recycling_centres';
    try {
      const q = query(
        collection(db, path),
        where('verificationStatus', 'in', ['sample', 'verified']),
        limit(50),
      );
      const snap = await getDocs(q);
      setCentres(
        snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<RecyclingCentre, 'id'>) })),
      );

      try {
        const sentinel = await getDoc(doc(db, 'meta', 'seed_status'));
        setAlreadySeeded(sentinel.exists() && Boolean(sentinel.data()?.seeded));
      } catch {
        // optional sentinel read
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, path);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadCentres();
  }, [user?.uid]);

  const handleLoadSampleCentres = async () => {
    if (!user || !isAdmin || alreadySeeded) return;
    setSeeding(true);
    setError(null);
    setNotice(null);
    try {
      for (const sample of SAMPLE_RECYCLING_CENTRES) {
        await addDoc(collection(db, 'recycling_centres'), {
          ...sample,
          ownerId: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await setDoc(doc(db, 'meta', 'seed_status'), {
        seeded: true,
        updatedAt: serverTimestamp(),
      });
      setAlreadySeeded(true);
      setNotice('Loaded 4 clearly labeled sample recycling centres for directory exploration.');
      await loadCentres();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'recycling_centres');
    } finally {
      setSeeding(false);
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return centres.filter((c) => {
      if (statusFilter !== 'all' && c.verificationStatus !== statusFilter) return false;
      if (materialFilter !== 'All' && !c.materialsAccepted.includes(materialFilter)) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.district.toLowerCase().includes(q) ||
        c.address.toLowerCase().includes(q) ||
        c.materialsAccepted.some((m) => m.toLowerCase().includes(q))
      );
    });
  }, [centres, search, materialFilter, statusFilter]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#132219]">
            {t.centresTitle}
          </h1>
          <p className="text-sm text-[#4A5D52] mt-1">{t.centresSubtitle}</p>
        </div>

        {isAdmin && !alreadySeeded && (
          <button
            type="button"
            onClick={() => void handleLoadSampleCentres()}
            disabled={seeding}
            className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 text-sm font-semibold text-[#14532D] bg-[#E6F4EE] border border-[#B6DFCD] hover:bg-[#D1EBDD] rounded-lg cursor-pointer whitespace-nowrap disabled:opacity-50"
          >
            {seeding && <Loader2 className="w-4 h-4 animate-spin" />}
            Load Sample Listings (Admin)
          </button>
        )}
      </div>

      {/* Transparency Banner */}
      <div className="bg-[#FEF3C7]/60 border border-[#FCD34D] text-[#78350F] rounded-xl px-4 py-3 text-xs leading-relaxed flex items-start gap-2.5">
        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
        <span>
          <strong>Data Notice:</strong> Live pins on the map come directly from Google Maps. Entries in the Community Directory labeled <em>Sample listing</em> are placeholders for testing filters and pickup routing and are never plotted on the map. Verify material acceptance and hours before visiting.
        </span>
      </div>

      {/* Live Google Maps Locator */}
      <RecyclingMapPanel
        materialFilter={materialFilter}
        onMaterialFilterChange={setMaterialFilter}
      />

      {/* Community Directory (Firestore) */}
      <section className="space-y-4 pt-2 border-t border-[#DCE4DE]">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2 pt-4">
          <div>
            <h2 className="text-lg font-bold text-[#132219]">Community Directory</h2>
            <p className="text-xs text-[#4A5D52] mt-0.5">
              Partnered facilities supporting EcoConnect pickup requests alongside clearly marked sample preview listings.
            </p>
          </div>
          <span className="text-xs text-[#4A5D52] tabular-nums">
            {filtered.length} {filtered.length === 1 ? 'listing' : 'listings'}
          </span>
        </div>

        {notice && (
          <div className="bg-[#E6F4EE] border border-[#B6DFCD] text-[#065F46] rounded-lg px-4 py-3 text-sm flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{notice}</span>
          </div>
        )}

        {error && (
          <div className="bg-[#FEE2E2] border border-[#FCA5A5] text-[#991B1B] rounded-lg px-4 py-3 text-sm">
            {error}
          </div>
        )}

        {/* Directory Search & Filters */}
        <div className="bg-white border border-[#DCE4DE] rounded-xl p-4 grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <label htmlFor="centres-dir-search" className="sr-only">
              Filter directory by centre name, district, or material
            </label>
            <Search className="w-4 h-4 text-[#7B8E82] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              id="centres-dir-search"
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter directory by centre name, district, or material..."
              className="w-full min-h-[42px] pl-9 pr-3.5 py-2 text-sm bg-[#F6F8F6] border border-[#DCE4DE] rounded-lg text-[#132219]"
            />
          </div>
          <div className="md:col-span-4">
            <select
              aria-label="Filter directory by accepted material"
              value={materialFilter}
              onChange={(e) => setMaterialFilter(e.target.value)}
              className="w-full min-h-[42px] px-3 py-2 text-sm bg-[#F6F8F6] border border-[#DCE4DE] rounded-lg text-[#132219]"
            >
              <option value="All">All accepted materials</option>
              {RECYCLABLE_MATERIALS.map((mat) => (
                <option key={mat} value={mat}>
                  {mat}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-3 flex items-center gap-1 p-1 bg-[#EDF2EE] rounded-lg" role="group" aria-label="Filter by listing status">
            {(['all', 'verified', 'sample'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                aria-pressed={statusFilter === mode}
                onClick={() => setStatusFilter(mode)}
                className={`flex-1 min-h-[36px] py-1.5 text-xs font-semibold rounded-md capitalize cursor-pointer transition-colors ${
                  statusFilter === mode
                    ? 'bg-white text-[#14532D] shadow-sm'
                    : 'text-[#4A5D52] hover:text-[#132219]'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>

      {/* Results */}
      {loading ? (
        <div className="bg-white border border-[#DCE4DE] rounded-xl p-10 text-center text-sm text-[#4A5D52]">
          {t.loading}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white border border-[#DCE4DE] rounded-xl p-10 text-center space-y-2">
          <MapPin className="w-7 h-7 text-[#7B8E82] mx-auto" />
          <p className="text-sm font-semibold text-[#132219]">
            {centres.length === 0
              ? 'No recycling centres have been added yet'
              : 'No centres match your current filters'}
          </p>
          <p className="text-xs text-[#4A5D52] max-w-md mx-auto">
            {centres.length === 0
              ? isAdmin
                ? 'You can add verified facilities in the Admin Portal or load clearly marked sample listings above.'
                : 'A community administrator can add verified local facilities or load sample preview listings.'
              : 'Try selecting All materials or clearing your search query.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filtered.map((centre) => (
            <article
              key={centre.id}
              className="bg-white border border-[#DCE4DE] rounded-xl p-6 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-start justify-between gap-3 mb-2">
                  <p className="text-xs text-[#4A5D52]">
                    {centre.district} ·{' '}
                    <span
                      className={
                        centre.verificationStatus === 'verified'
                          ? 'text-[#065F46] font-semibold'
                          : 'text-[#92400E] font-semibold'
                      }
                    >
                      {centre.verificationStatus === 'verified'
                        ? 'Verified facility'
                        : 'Sample listing'}
                    </span>
                  </p>
                </div>

                <h2 className="text-lg font-bold text-[#132219] mb-2">{centre.name}</h2>

                <div className="space-y-1.5 text-sm text-[#4A5D52] mb-4">
                  <p className="flex items-start gap-2">
                    <MapPin className="w-4 h-4 shrink-0 mt-0.5 text-[#14532D]" />
                    <span>{centre.address}</span>
                  </p>
                  {centre.hours && (
                    <p className="flex items-center gap-2">
                      <Clock className="w-4 h-4 shrink-0 text-[#14532D]" />
                      <span>{centre.hours}</span>
                    </p>
                  )}
                  {centre.phone && (
                    <p className="flex items-center gap-2">
                      <Phone className="w-4 h-4 shrink-0 text-[#14532D]" />
                      <span>{centre.phone}</span>
                    </p>
                  )}
                </div>

                <p className="text-xs text-[#4A5D52] mb-3">
                  <strong className="text-[#132219] font-semibold">Accepts:</strong>{' '}
                  {centre.materialsAccepted.join(', ')}
                </p>

                {centre.notes && (
                  <p className="text-xs text-[#4A5D52] leading-relaxed">{centre.notes}</p>
                )}
              </div>

              <div className="pt-4 border-t border-[#DCE4DE] flex items-center justify-between gap-3">
                <span className="text-xs text-[#4A5D52]">
                  {centre.acceptsPickup ? 'Doorstep pickup supported' : 'Drop-off only'}
                </span>
                {centre.acceptsPickup && (
                  <button
                    type="button"
                    onClick={() => onRequestPickup(centre)}
                    className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 text-xs font-semibold text-white bg-[#14532D] hover:bg-[#0F3F22] rounded-lg cursor-pointer whitespace-nowrap"
                  >
                    <Truck className="w-3.5 h-3.5" />
                    Request Pickup
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
      </section>
    </div>
  );
}
