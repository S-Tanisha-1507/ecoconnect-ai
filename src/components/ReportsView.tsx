import { useEffect, useMemo, useRef, useState } from 'react';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Image as ImageIcon,
  Loader2,
  MapPin,
  Pencil,
  Upload,
  X,
} from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  clampStr,
  formatFirestoreDate,
  REPORT_CATEGORIES,
} from '../lib/constants';
import { useTranslations } from '../lib/i18n';
import type { CommunityReport, ReportCategory, ReportStatus } from '../types';
import { useAuth } from './AuthContext';
import { ReportPhotoModal } from './ReportPhotoModal';

const MAX_ATTACHMENT_DATAURL_LEN = 145_000;

const REPORT_STATUS_META: Record<
  ReportStatus,
  { label: string; className: string; stepIndex: number }
> = {
  open: { label: 'Open', className: 'text-[#92400E]', stepIndex: 0 },
  reviewing: { label: 'Under review', className: 'text-[#1E40AF]', stepIndex: 1 },
  resolved: { label: 'Resolved', className: 'text-[#065F46]', stepIndex: 2 },
  dismissed: { label: 'Dismissed', className: 'text-[#64748B]', stepIndex: -1 },
};

const REPORT_STEPS = ['Submitted', 'Under Review', 'Resolved'];

interface CompressedPhoto {
  dataUrl: string;
  sizeBytes: number;
  width: number;
  height: number;
  summary: string;
}

async function compressReportImage(file: File): Promise<CompressedPhoto> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not decode image file.'));
      el.src = objectUrl;
    });

    const attempts: Array<{ maxDim: number; quality: number }> = [
      { maxDim: 680, quality: 0.72 },
      { maxDim: 600, quality: 0.62 },
      { maxDim: 500, quality: 0.52 },
      { maxDim: 420, quality: 0.44 },
      { maxDim: 360, quality: 0.36 },
    ];

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Image compression is not supported in this browser.');

    for (const { maxDim, quality } of attempts) {
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));
      canvas.width = w;
      canvas.height = h;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);

      const dataUrl = canvas.toDataURL('image/jpeg', quality);
      if (dataUrl.length <= MAX_ATTACHMENT_DATAURL_LEN) {
        const kb = Math.max(1, Math.round((dataUrl.length * 0.75) / 1024));
        return {
          dataUrl,
          sizeBytes: dataUrl.length,
          width: w,
          height: h,
          summary: `${clampStr(file.name, 70)} · ${w}×${h} JPEG (${kb} KB saved)`,
        };
      }
    }

    throw new Error('This image is too detailed to compress safely. Try a smaller photo or tighter crop.');
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function ReportsView() {
  const { user, profile, language } = useAuth();
  const t = useTranslations(language);
  const fileRef = useRef<HTMLInputElement>(null);

  const [reports, setReports] = useState<CommunityReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusTab, setStatusTab] = useState<'all' | ReportStatus>('all');
  const [dragging, setDragging] = useState(false);

  // Create form state
  const [category, setCategory] = useState<ReportCategory>('illegal_dumping');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [compressing, setCompressing] = useState(false);
  const [photo, setPhoto] = useState<CompressedPhoto | null>(null);

  // Edit open report state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editCategory, setEditCategory] = useState<ReportCategory>('illegal_dumping');
  const [editLocation, setEditLocation] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  // Photo viewer modal
  const [viewingReport, setViewingReport] = useState<CommunityReport | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Real-time stream of citizen's submitted reports
  useEffect(() => {
    if (!user) return;
    setLoading(true);
    const q = query(
      collection(db, 'community_reports'),
      where('reporterId', '==', user.uid),
      limit(40),
    );
    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        const rows = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<CommunityReport, 'id'>),
        }));
        rows.sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
        setReports(rows);
        setLoading(false);
      },
      (err) => {
        setLoading(false);
        handleFirestoreError(err, OperationType.LIST, 'community_reports');
      },
    );
    return unsubscribe;
  }, [user?.uid]);

  const kpis = useMemo(() => {
    let open = 0;
    let reviewing = 0;
    let resolved = 0;
    for (const r of reports) {
      if (r.status === 'open') open += 1;
      if (r.status === 'reviewing') reviewing += 1;
      if (r.status === 'resolved') resolved += 1;
    }
    return { open, reviewing, resolved, total: reports.length };
  }, [reports]);

  const filteredReports = useMemo(() => {
    if (statusTab === 'all') return reports;
    return reports.filter((r) => r.status === statusTab);
  }, [reports, statusTab]);

  const handlePhotoSelect = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    if (!file.type.startsWith('image/')) {
      setError('Please choose a valid image file (JPEG, PNG, or WebP).');
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setError('Please choose an image smaller than 15 MB.');
      return;
    }
    setCompressing(true);
    try {
      const compressed = await compressReportImage(file);
      setPhoto(compressed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to process image.');
    } finally {
      setCompressing(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    void handlePhotoSelect(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !profile) return;
    setError(null);
    setSuccess(null);

    if (location.trim().length < 3) {
      setError('Please enter a location or nearby landmark.');
      return;
    }
    if (description.trim().length < 8) {
      setError('Please describe the waste issue (at least 8 characters).');
      return;
    }

    setSubmitting(true);
    try {
      const batch = writeBatch(db);
      const reportRef = doc(collection(db, 'community_reports'));

      batch.set(reportRef, {
        reporterId: user.uid,
        reporterName: clampStr(profile.displayName || 'Citizen', 100),
        category,
        description: clampStr(description, 800),
        location: clampStr(location, 240),
        hasPhotoAttached: Boolean(photo),
        photoSummary: photo ? clampStr(photo.summary, 200) : '',
        status: 'open',
        adminNotes: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      if (photo) {
        const attachmentRef = doc(db, 'community_reports', reportRef.id, 'attachments', 'photo');
        batch.set(attachmentRef, {
          ownerId: user.uid,
          mimeType: 'image/jpeg',
          dataUrl: photo.dataUrl,
          sizeBytes: photo.sizeBytes,
          createdAt: serverTimestamp(),
        });
      }

      await batch.commit();
      setSuccess(
        photo
          ? 'Issue report and photo evidence submitted for administrator review.'
          : 'Issue report submitted for administrator review.',
      );
      setLocation('');
      setDescription('');
      setPhoto(null);
      if (fileRef.current) fileRef.current.value = '';
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'community_reports');
    } finally {
      setSubmitting(false);
    }
  };

  const startEdit = (rep: CommunityReport) => {
    setError(null);
    setSuccess(null);
    setEditingId(rep.id);
    setEditCategory(rep.category);
    setEditLocation(rep.location);
    setEditDescription(rep.description);
  };

  const handleSaveEdit = async (rep: CommunityReport) => {
    setError(null);
    setSuccess(null);
    if (editLocation.trim().length < 3) {
      setError('Location must be at least 3 characters.');
      return;
    }
    if (editDescription.trim().length < 8) {
      setError('Description must be at least 8 characters.');
      return;
    }
    setSavingEdit(true);
    try {
      await updateDoc(doc(db, 'community_reports', rep.id), {
        category: editCategory,
        location: clampStr(editLocation, 240),
        description: clampStr(editDescription, 800),
        updatedAt: serverTimestamp(),
      });
      setEditingId(null);
      setSuccess('Report details updated.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `community_reports/${rep.id}`);
    } finally {
      setSavingEdit(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#132219]">
          {t.reportsTitle}
        </h1>
        <p className="text-sm text-[#4A5D52] mt-1">{t.reportsSubtitle}</p>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#DCE4DE] rounded-xl p-4">
          <p className="text-xs font-medium text-[#4A5D52]">Open Reports</p>
          <p className="text-2xl font-bold text-[#92400E] mt-1 tabular-nums">{kpis.open}</p>
        </div>
        <div className="bg-white border border-[#DCE4DE] rounded-xl p-4">
          <p className="text-xs font-medium text-[#4A5D52]">Under Review</p>
          <p className="text-2xl font-bold text-[#1E40AF] mt-1 tabular-nums">{kpis.reviewing}</p>
        </div>
        <div className="bg-white border border-[#DCE4DE] rounded-xl p-4">
          <p className="text-xs font-medium text-[#4A5D52]">Resolved</p>
          <p className="text-2xl font-bold text-[#065F46] mt-1 tabular-nums">{kpis.resolved}</p>
        </div>
        <div className="bg-white border border-[#DCE4DE] rounded-xl p-4">
          <p className="text-xs font-medium text-[#4A5D52]">Total Submitted</p>
          <p className="text-2xl font-bold text-[#132219] mt-1 tabular-nums">{kpis.total}</p>
        </div>
      </div>

      {/* Create Report Form */}
      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="bg-white border border-[#DCE4DE] rounded-xl p-6 space-y-5"
      >
        <div>
          <h2 className="text-base font-bold text-[#132219]">Submit a New Issue Report</h2>
          <p className="text-xs text-[#4A5D52] mt-0.5">
            Only you and verified community administrators can view your submitted photos and details.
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

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="rep-cat" className="block text-xs font-semibold text-[#132219] mb-1.5">
              Issue category
            </label>
            <select
              id="rep-cat"
              value={category}
              onChange={(e) => setCategory(e.target.value as ReportCategory)}
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DCE4DE] rounded-lg"
            >
              {REPORT_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="rep-loc" className="block text-xs font-semibold text-[#132219] mb-1.5">
              Location / street landmark
            </label>
            <input
              id="rep-loc"
              type="text"
              required
              minLength={3}
              maxLength={240}
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g., Corner of 2nd Main & Bus Stop"
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DCE4DE] rounded-lg"
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="rep-desc" className="text-xs font-semibold text-[#132219]">
              Description
            </label>
            <span className="text-[11px] text-[#7B8E82] tabular-nums">
              {description.length}/800
            </span>
          </div>
          <textarea
            id="rep-desc"
            required
            minLength={8}
            maxLength={800}
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe what waste is present, approximate size, and any safety hazards..."
            className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DCE4DE] rounded-lg"
          />
        </div>

        {/* Drag-and-drop Photo Upload */}
        <div className="space-y-2">
          <p className="text-xs font-semibold text-[#132219]">Photo evidence (optional)</p>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => void handlePhotoSelect(e.target.files?.[0])}
          />
          {photo ? (
            <div className="flex items-center gap-3 p-3 bg-[#F6F8F6] border border-[#DCE4DE] rounded-xl">
              <img
                src={photo.dataUrl}
                alt="Compressed report evidence preview"
                className="w-16 h-16 object-cover rounded-lg border border-[#DCE4DE]"
              />
              <div className="flex-1 min-w-0 text-xs text-[#4A5D52]">
                <p className="font-semibold text-[#132219]">Photo compressed & ready to upload</p>
                <p className="truncate">{photo.summary}</p>
                <p className="text-[11px] text-[#065F46] mt-0.5">
                  Saved securely alongside your report for administrator review.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setPhoto(null);
                  if (fileRef.current) fileRef.current.value = '';
                }}
                className="p-1.5 text-[#4A5D52] hover:text-[#991B1B] cursor-pointer"
                aria-label="Remove photo"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={handleDrop}
              className={`border-2 border-dashed rounded-xl p-5 text-center transition-colors ${
                dragging
                  ? 'border-[#14532D] bg-[#E6F4EE]/60'
                  : 'border-[#CBD5CE] bg-[#F6F8F6]'
              }`}
            >
              {compressing ? (
                <div className="flex items-center justify-center gap-2 text-xs text-[#4A5D52] py-2">
                  <Loader2 className="w-4 h-4 animate-spin text-[#14532D]" />
                  <span>Compressing photo for upload...</span>
                </div>
              ) : (
                <div className="space-y-2">
                  <Upload className="w-5 h-5 text-[#14532D] mx-auto" />
                  <p className="text-xs text-[#4A5D52]">
                    Drag and drop a photo here, or select from your device. Automatically resized for fast storage.
                  </p>
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 text-xs font-semibold text-[#132219] bg-white border border-[#DCE4DE] hover:bg-[#EDF2EE] rounded-lg cursor-pointer"
                  >
                    <Camera className="w-3.5 h-3.5 text-[#14532D]" />
                    Choose or Capture Photo
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={submitting || compressing}
          className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 text-sm font-semibold text-white bg-[#14532D] hover:bg-[#0F3F22] rounded-lg cursor-pointer disabled:opacity-50"
        >
          {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <ClipboardCheck className="w-4 h-4" />}
          Submit Issue Report
        </button>
      </form>

      {/* Report Tracking List */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[#132219]">My Submitted Reports</h2>
            <p className="text-xs text-[#4A5D52]">
              Live status updates as community administrators review each issue.
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 bg-[#EDF2EE] rounded-lg overflow-x-auto">
            {([
              { key: 'all', label: 'All' },
              { key: 'open', label: 'Open' },
              { key: 'reviewing', label: 'Reviewing' },
              { key: 'resolved', label: 'Resolved' },
              { key: 'dismissed', label: 'Dismissed' },
            ] as const).map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setStatusTab(t.key)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer whitespace-nowrap ${
                  statusTab === t.key
                    ? 'bg-white text-[#14532D] shadow-sm'
                    : 'text-[#4A5D52] hover:text-[#132219]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="bg-white border border-[#DCE4DE] rounded-xl p-10 text-center text-sm text-[#4A5D52]">
            Loading your reports...
          </div>
        ) : filteredReports.length === 0 ? (
          <div className="bg-white border border-[#DCE4DE] rounded-xl p-10 text-center text-sm text-[#4A5D52]">
            {reports.length === 0
              ? 'No community waste reports submitted yet.'
              : 'No reports match this status filter.'}
          </div>
        ) : (
          <div className="space-y-4">
            {filteredReports.map((rep) => {
              const catLabel =
                REPORT_CATEGORIES.find((c) => c.value === rep.category)?.label || rep.category;
              const meta = REPORT_STATUS_META[rep.status];
              const isEditing = editingId === rep.id;

              return (
                <article
                  key={rep.id}
                  className="bg-white border border-[#DCE4DE] rounded-xl p-5 space-y-4"
                >
                  {isEditing ? (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-bold text-[#132219]">Edit Open Report</h3>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="p-1 text-[#4A5D52] hover:text-[#132219] cursor-pointer"
                          aria-label="Close editor"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <select
                          aria-label="Edit issue category"
                          value={editCategory}
                          onChange={(e) => setEditCategory(e.target.value as ReportCategory)}
                          className="px-3 py-2 text-sm border border-[#DCE4DE] rounded-lg"
                        >
                          {REPORT_CATEGORIES.map((c) => (
                            <option key={c.value} value={c.value}>
                              {c.label}
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          minLength={3}
                          maxLength={240}
                          value={editLocation}
                          onChange={(e) => setEditLocation(e.target.value)}
                          placeholder="Location"
                          className="px-3 py-2 text-sm border border-[#DCE4DE] rounded-lg"
                        />
                      </div>
                      <textarea
                        rows={3}
                        minLength={8}
                        maxLength={800}
                        value={editDescription}
                        onChange={(e) => setEditDescription(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-[#DCE4DE] rounded-lg"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={savingEdit}
                          onClick={() => void handleSaveEdit(rep)}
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
                        <div className="space-y-1.5 max-w-2xl">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                            <span className={`font-semibold ${meta.className}`}>{meta.label}</span>
                            <span className="text-[#94A3B8]">·</span>
                            <span className="font-medium text-[#132219]">{catLabel}</span>
                            <span className="text-[#94A3B8]">·</span>
                            <span className="text-[#4A5D52]">
                              Submitted {formatFirestoreDate(rep.createdAt)}
                            </span>
                          </div>
                          <p className="inline-flex items-center gap-1 text-xs text-[#4A5D52]">
                            <MapPin className="w-3.5 h-3.5 text-[#14532D] shrink-0" />
                            <span>{rep.location}</span>
                          </p>
                          <p className="text-sm text-[#132219] leading-relaxed">{rep.description}</p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {rep.hasPhotoAttached && (
                            <button
                              type="button"
                              onClick={() => setViewingReport(rep)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#14532D] bg-[#E6F4EE] border border-[#B6DFCD] hover:bg-[#D1EBDD] rounded-lg cursor-pointer"
                            >
                              <ImageIcon className="w-3.5 h-3.5" />
                              View Photo
                            </button>
                          )}
                          {rep.status === 'open' && (
                            <button
                              type="button"
                              onClick={() => startEdit(rep)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#132219] bg-[#F6F8F6] border border-[#DCE4DE] hover:bg-[#EDF2EE] rounded-lg cursor-pointer"
                            >
                              <Pencil className="w-3 h-3" />
                              Edit
                            </button>
                          )}
                        </div>
                      </div>

                      {/* 3-step report lifecycle bar */}
                      {rep.status !== 'dismissed' && (
                        <div className="grid grid-cols-3 gap-2 pt-1">
                          {REPORT_STEPS.map((label, idx) => {
                            const reached = idx <= meta.stepIndex;
                            return (
                              <div key={label} className="space-y-1">
                                <div
                                  className={`h-1.5 rounded-full ${
                                    reached ? 'bg-[#14532D]' : 'bg-[#E2E8F0]'
                                  }`}
                                />
                                <p
                                  className={`text-[11px] font-medium ${
                                    reached ? 'text-[#14532D]' : 'text-[#7B8E82]'
                                  }`}
                                >
                                  {label}
                                </p>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {rep.adminNotes && (
                        <div className="pt-3 border-t border-[#DCE4DE] text-xs text-[#065F46]">
                          <strong>Administrator update:</strong> {rep.adminNotes}
                        </div>
                      )}
                    </>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      <ReportPhotoModal report={viewingReport} onClose={() => setViewingReport(null)} />
    </div>
  );
}
