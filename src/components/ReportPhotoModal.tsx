import { useEffect, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { ImageOff, Loader2, X } from 'lucide-react';
import { db } from '../firebase';
import type { CommunityReport, ReportPhotoAttachment } from '../types';
import { REPORT_CATEGORIES } from '../lib/constants';

interface ReportPhotoModalProps {
  report: CommunityReport | null;
  onClose: () => void;
}

export function ReportPhotoModal({ report, onClose }: ReportPhotoModalProps) {
  const [loading, setLoading] = useState(false);
  const [dataUrl, setDataUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!report) {
      setDataUrl(null);
      setError(null);
      return;
    }

    let active = true;
    setLoading(true);
    setDataUrl(null);
    setError(null);

    const loadPhoto = async () => {
      try {
        const snap = await getDoc(doc(db, 'community_reports', report.id, 'attachments', 'photo'));
        if (!active) return;
        if (!snap.exists()) {
          setError(
            report.photoSummary
              ? `No stored image found for this older report (${report.photoSummary}). New reports save compressed photo evidence for review.`
              : 'No stored photo was found for this report.',
          );
          return;
        }
        const data = snap.data() as ReportPhotoAttachment;
        if (typeof data.dataUrl === 'string' && data.dataUrl.startsWith('data:image/jpeg;base64,')) {
          setDataUrl(data.dataUrl);
        } else {
          setError('Stored photo attachment could not be displayed.');
        }
      } catch {
        if (!active) return;
        setError('Unable to load photo evidence. Please confirm you have permission to view this report.');
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadPhoto();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      active = false;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [report?.id, onClose]);

  if (!report) return null;

  const catLabel =
    REPORT_CATEGORIES.find((c) => c.value === report.category)?.label || report.category;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Report photo evidence"
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[1px] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white border border-[#DCE4DE] rounded-xl max-w-2xl w-full overflow-hidden shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-3.5 border-b border-[#DCE4DE] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-[#132219] truncate">
              {catLabel} — Photo Evidence
            </h3>
            <p className="text-xs text-[#4A5D52] truncate">{report.location}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#4A5D52] hover:bg-[#EDF2EE] hover:text-[#132219] cursor-pointer"
            aria-label="Close photo preview"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 bg-[#F6F8F6] min-h-[260px] flex items-center justify-center">
          {loading ? (
            <div className="flex flex-col items-center gap-2 text-sm text-[#4A5D52]">
              <Loader2 className="w-5 h-5 animate-spin text-[#14532D]" />
              <span>Loading photo evidence...</span>
            </div>
          ) : error ? (
            <div className="flex flex-col items-center gap-2 text-center max-w-sm text-sm text-[#4A5D52]">
              <ImageOff className="w-7 h-7 text-[#7B8E82]" />
              <p className="leading-relaxed">{error}</p>
            </div>
          ) : dataUrl ? (
            <img
              src={dataUrl}
              alt={`Submitted waste issue evidence at ${report.location}`}
              className="max-h-[65vh] w-auto rounded-lg border border-[#DCE4DE] object-contain"
            />
          ) : null}
        </div>

        {report.photoSummary && (
          <div className="px-5 py-2.5 border-t border-[#DCE4DE] text-xs text-[#4A5D52]">
            {report.photoSummary}
          </div>
        )}
      </div>
    </div>
  );
}
