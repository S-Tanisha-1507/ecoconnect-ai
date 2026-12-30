import { useEffect, useRef, useState } from 'react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Edit3,
  Eye,
  HelpCircle,
  Languages,
  Layers,
  ListChecks,
  Loader2,
  MapPin,
  Mic,
  MicOff,
  Recycle,
  RefreshCw,
  Save,
  ShieldAlert,
  Trash2,
  Truck,
  Upload,
  X,
} from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  ACCEPTABILITY_META,
  clampStr,
  CONDITION_LEVEL_META,
  CONTAMINATION_LEVEL_META,
  formatFirestoreDate,
  INHERENT_STREAM_META,
  LANGUAGES,
  MULTI_LAYER_RISK_LABELS,
  WASTE_CATEGORY_META,
} from '../lib/constants';
import { useTranslations } from '../lib/i18n';
import {
  createSpeechRecognition,
  isSpeechInputSupported,
  type SpeechRecognitionLike,
} from '../lib/speech';
import type {
  AppView,
  ConditionLevel,
  ConfidenceLevel,
  ContaminationLevel,
  WasteCategory,
  WasteListing,
  WasteScanResult,
} from '../types';
import { useAuth } from './AuthContext';
import { VoiceReadButton } from './VoiceReadButton';

function confidenceBarClass(level: ConfidenceLevel): string {
  if (level === 'high') return 'bg-[#047857]';
  if (level === 'medium') return 'bg-[#B45309]';
  return 'bg-[#B91C1C]';
}

function ConfidenceMeter({
  label,
  percent,
  level,
}: {
  label: string;
  percent: number;
  level: ConfidenceLevel;
}) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-[11px] text-[#4A5D52]">
        <span>{label}</span>
        <span className="font-mono font-semibold text-[#132219] tabular-nums">
          {percent}% ({level})
        </span>
      </div>
      <div className="w-full h-1.5 bg-[#DCE4DE] rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full ${confidenceBarClass(level)}`}
          style={{ width: `${Math.max(4, Math.min(100, percent))}%` }}
        />
      </div>
    </div>
  );
}

interface CompressedImage {
  dataUrl: string;
  mimeType: 'image/jpeg';
  width: number;
  height: number;
  sizeKb: number;
}

function estimateDataUrlKb(dataUrl: string): number {
  const base64 = dataUrl.split(',')[1] || '';
  return Math.max(1, Math.round((base64.length * 3) / 4 / 1024));
}

function compressImageToDataUrl(
  file: File,
  maxDim = 1200,
): Promise<CompressedImage> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Selected file is not a valid image.'));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Unable to process image in this browser.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
        resolve({
          dataUrl,
          mimeType: 'image/jpeg',
          width,
          height,
          sizeKb: estimateDataUrlKb(dataUrl),
        });
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

interface WasteScannerViewProps {
  onNavigate?: (view: AppView) => void;
}

export function WasteScannerView({ onNavigate }: WasteScannerViewProps) {
  const { user, language, setLanguage } = useAuth();
  const t = useTranslations(language);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [imageMeta, setImageMeta] = useState<{ label: string; width: number; height: number; sizeKb: number } | null>(null);
  const [mimeType, setMimeType] = useState<'image/jpeg' | 'image/png' | 'image/webp' | 'image/gif'>('image/jpeg');
  const [isDragging, setIsDragging] = useState(false);

  // Live camera capture state
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const [userNote, setUserNote] = useState('');
  const [isDictating, setIsDictating] = useState(false);
  const [dictationError, setDictationError] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [result, setResult] = useState<WasteScanResult | null>(null);

  // Correction fields before saving
  const [finalCategory, setFinalCategory] = useState<WasteCategory>('recyclable');
  const [correctedMaterial, setCorrectedMaterial] = useState('');
  const [correctedCondition, setCorrectedCondition] = useState<ConditionLevel>('clean_intact');
  const [correctedContamination, setCorrectedContamination] = useState<ContaminationLevel>('none_visible');
  const [correctionNote, setCorrectionNote] = useState('');
  const [estimatedKg, setEstimatedKg] = useState('0.2');
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  // Saved scan history
  const [history, setHistory] = useState<WasteListing[]>([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editCategory, setEditCategory] = useState<WasteCategory>('recyclable');
  const [editMaterial, setEditMaterial] = useState('');
  const [editCondition, setEditCondition] = useState<ConditionLevel | ''>('');
  const [editContamination, setEditContamination] = useState<ContaminationLevel | ''>('');
  const [editNote, setEditNote] = useState('');

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => {
      stopCamera();
      abortRef.current?.abort();
      recognitionRef.current?.stop();
    };
  }, []);

  const speechInputSupported = isSpeechInputSupported();
  const activeLangMeta = LANGUAGES.find((l) => l.code === language) || LANGUAGES[0];

  const toggleNoteDictation = () => {
    if (!speechInputSupported) {
      setDictationError('Voice input is not supported in this browser. Please type your note instead.');
      return;
    }
    if (isDictating) {
      recognitionRef.current?.stop();
      setIsDictating(false);
      return;
    }
    const rec = createSpeechRecognition(language);
    if (!rec) return;
    try {
      setDictationError(null);
      rec.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript || '';
        if (transcript) {
          setUserNote((prev) => clampStr(prev ? `${prev} ${transcript}` : transcript, 300));
        }
      };
      rec.onerror = () => {
        setIsDictating(false);
        setDictationError('Could not capture audio. Check microphone permissions and try again.');
      };
      rec.onend = () => setIsDictating(false);
      recognitionRef.current = rec;
      rec.start();
      setIsDictating(true);
    } catch {
      setIsDictating(false);
      setDictationError('Could not start voice dictation.');
    }
  };

  const loadHistory = async () => {
    if (!user) return;
    setHistoryLoading(true);
    const path = 'waste_listings';
    try {
      const q = query(
        collection(db, path),
        where('ownerId', '==', user.uid),
        orderBy('createdAt', 'desc'),
        limit(20),
      );
      const snap = await getDocs(q);
      setHistory(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<WasteListing, 'id'>) })));
    } catch (error) {
      try {
        const q2 = query(
          collection(db, path),
          where('ownerId', '==', user.uid),
          limit(20),
        );
        const snap2 = await getDocs(q2);
        const rows = snap2.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<WasteListing, 'id'>) }));
        rows.sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
        setHistory(rows);
      } catch (err2) {
        handleFirestoreError(err2, OperationType.LIST, path);
      }
      void error;
    } finally {
      setHistoryLoading(false);
    }
  };

  useEffect(() => {
    void loadHistory();
  }, [user?.uid]);

  const handleFileSelected = async (file: File | undefined) => {
    if (!file) return;
    stopCamera();
    setCameraError(null);
    setAnalysisError(null);
    setSaveMessage(null);
    setResult(null);

    if (!file.type.startsWith('image/')) {
      setAnalysisError('Please select a valid image file (JPEG, PNG, WebP, or GIF).');
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      setAnalysisError('Image file is too large. Please choose a photo smaller than 12 MB.');
      return;
    }

    try {
      const compressed = await compressImageToDataUrl(file);
      setPreviewUrl(compressed.dataUrl);
      setImageBase64(compressed.dataUrl);
      setMimeType(compressed.mimeType);
      setImageMeta({
        label: clampStr(file.name, 48) || 'Uploaded image',
        width: compressed.width,
        height: compressed.height,
        sizeKb: compressed.sizeKb,
      });
    } catch (error) {
      setAnalysisError(error instanceof Error ? error.message : 'Unable to load image.');
    }
  };

  const startCamera = async () => {
    setCameraError(null);
    setAnalysisError(null);
    setSaveMessage(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      // Fallback to native mobile camera file input
      cameraInputRef.current?.click();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play();
        }
      });
    } catch {
      setCameraError('Camera access was blocked or unavailable. You can still upload a photo from your device.');
      cameraInputRef.current?.click();
    }
  };

  const captureFromCamera = () => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0) {
      setCameraError('Camera is still warming up. Please try again in a moment.');
      return;
    }
    const maxDim = 1200;
    const scale = Math.min(1, maxDim / Math.max(video.videoWidth, video.videoHeight));
    const width = Math.max(1, Math.round(video.videoWidth * scale));
    const height = Math.max(1, Math.round(video.videoHeight * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, width, height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
    stopCamera();
    setResult(null);
    setSaveMessage(null);
    setAnalysisError(null);
    setPreviewUrl(dataUrl);
    setImageBase64(dataUrl);
    setMimeType('image/jpeg');
    setImageMeta({
      label: 'Camera snapshot',
      width,
      height,
      sizeKb: estimateDataUrlKb(dataUrl),
    });
  };

  const clearImage = () => {
    stopCamera();
    abortRef.current?.abort();
    setIsAnalyzing(false);
    setPreviewUrl(null);
    setImageBase64(null);
    setImageMeta(null);
    setResult(null);
    setAnalysisError(null);
    setCameraError(null);
    setSaveMessage(null);
    setCorrectionNote('');
    setCorrectedMaterial('');
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (cameraInputRef.current) cameraInputRef.current.value = '';
  };

  const cancelAnalysis = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsAnalyzing(false);
    setAnalysisError('Analysis cancelled.');
  };

  const handleAnalyze = async () => {
    if (!imageBase64) {
      setAnalysisError('Please upload or capture a photo first.');
      return;
    }
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setIsAnalyzing(true);
    setAnalysisError(null);
    setSaveMessage(null);
    try {
      const response = await fetch('/api/ai/scan-waste', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64,
          mimeType,
          userNote: userNote.trim() || undefined,
          language,
        }),
        signal: controller.signal,
      });

      const contentType = response.headers.get('content-type') || '';
      const data = contentType.includes('application/json') ? await response.json() : null;
      if (!response.ok) {
        throw new Error(data?.error || `Analysis failed (HTTP ${response.status}).`);
      }
      if (
        !data ||
        typeof data.itemName !== 'string' ||
        !data.material ||
        !data.condition ||
        !data.contamination ||
        !data.disposal
      ) {
        throw new Error('Received an unexpected response from the server. Please retry.');
      }

      const parsed = data as WasteScanResult;
      setResult(parsed);
      setFinalCategory(parsed.disposal.recommendedCategory);
      setCorrectedMaterial(parsed.material.materialType);
      setCorrectedCondition(parsed.condition.level);
      setCorrectedContamination(parsed.contamination.level);
      setEstimatedKg(String(parsed.disposal.estimatedKg || 0.2));
      setCorrectionNote('');
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        return;
      }
      setAnalysisError(
        error instanceof Error ? error.message : 'Unable to analyze this image right now. Please try again.',
      );
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
      }
      setIsAnalyzing(false);
    }
  };

  const handleSaveListing = async () => {
    if (!user || !result) return;
    const kgNum = Number(estimatedKg);
    if (!Number.isFinite(kgNum) || kgNum <= 0 || kgNum > 1000) {
      setAnalysisError('Estimated weight must be between 0.01 and 1000 kg.');
      return;
    }

    setIsSaving(true);
    setAnalysisError(null);
    setSaveMessage(null);
    const cleanedMat = clampStr(correctedMaterial, 100);
    const matChanged = cleanedMat.length > 0 && cleanedMat !== result.material.materialType;
    const condChanged = correctedCondition !== result.condition.level;
    const contChanged = correctedContamination !== result.contamination.level;
    const catChanged = finalCategory !== result.disposal.recommendedCategory;
    const userCorrected = catChanged || matChanged || condChanged || contChanged || correctionNote.trim().length > 0;
    const path = 'waste_listings';

    // Recompute effective acceptance flag safely: never log heavily contaminated items as accepted recyclable.
    const effectiveAcceptability =
      correctedContamination === 'heavy' || correctedCondition === 'heavily_soiled'
        ? 'not_accepted_as_recyclable'
        : contChanged || condChanged
          ? correctedContamination === 'none_visible' && finalCategory === 'recyclable'
            ? result.contamination.acceptability
            : correctedContamination === 'light' || correctedContamination === 'moderate'
              ? 'clean_before_recycling'
              : 'uncertain_check_local'
          : result.contamination.acceptability;
    const effectiveAccepted =
      !contChanged && !condChanged && !catChanged
        ? result.disposal.acceptedAsRecyclable
        : finalCategory === 'recyclable' &&
          correctedContamination === 'none_visible' &&
          correctedCondition === 'clean_intact' &&
          result.material.inherentStream === 'recyclable';

    try {
      await addDoc(collection(db, path), {
        ownerId: user.uid,
        itemName: clampStr(result.material.itemName, 120) || 'Scanned Item',
        predictedCategory: result.disposal.recommendedCategory,
        finalCategory,
        materialType: clampStr(result.material.materialType, 100) || 'Uncertain',
        inherentStream: result.material.inherentStream,
        conditionLevel: result.condition.level,
        contaminationLevel: result.contamination.level,
        acceptabilityStatus: effectiveAcceptability,
        acceptedAsRecyclable: effectiveAccepted,
        confidence: result.confidence,
        confidencePercent: Math.max(0, Math.min(100, Math.round(result.confidencePercent))),
        conditionConfidencePercent: Math.max(0, Math.min(100, Math.round(result.condition.confidencePercent))),
        contaminationConfidencePercent: Math.max(0, Math.min(100, Math.round(result.contamination.confidencePercent))),
        uncertaintyNote: clampStr(result.overallUncertaintyNote, 450),
        explanation: clampStr(result.material.evidence, 600),
        disposalGuidance: clampStr(result.disposal.guidance, 700),
        userCorrected,
        correctionNote: clampStr(correctionNote, 300),
        correctedMaterial: matChanged ? cleanedMat : '',
        correctedCondition: condChanged ? correctedCondition : '',
        correctedContamination: contChanged ? correctedContamination : '',
        estimatedKg: Math.round(kgNum * 100) / 100,
        status: 'logged',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setSaveMessage(
        userCorrected
          ? 'Saved with your corrections (original AI assessment preserved for transparency). Logged items are not counted as verified recycling.'
          : 'Saved to your personal waste log.',
      );
      await loadHistory();
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveCorrection = async (item: WasteListing) => {
    const path = `waste_listings/${item.id}`;
    const cleanedMat = clampStr(editMaterial, 100);
    const matChanged = cleanedMat.length > 0 && cleanedMat !== item.materialType;
    const condChanged = editCondition !== '' && editCondition !== item.conditionLevel;
    const contChanged = editContamination !== '' && editContamination !== item.contaminationLevel;
    const userCorrected =
      editCategory !== item.predictedCategory ||
      matChanged ||
      condChanged ||
      contChanged ||
      editNote.trim().length > 0;

    try {
      await updateDoc(doc(db, 'waste_listings', item.id), {
        finalCategory: editCategory,
        correctedMaterial: matChanged ? cleanedMat : '',
        correctedCondition: condChanged ? editCondition : '',
        correctedContamination: contChanged ? editContamination : '',
        userCorrected,
        correctionNote: clampStr(editNote, 300),
        updatedAt: serverTimestamp(),
      });
      setEditingId(null);
      await loadHistory();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const handleDelete = async (id: string) => {
    const path = `waste_listings/${id}`;
    try {
      await deleteDoc(doc(db, 'waste_listings', id));
      setHistory((prev) => prev.filter((item) => item.id !== id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#132219]">{t.scannerTitle}</h1>
          <p className="text-sm text-[#4A5D52] mt-1">{t.scannerSubtitle}</p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <label htmlFor="scanner-lang" className="text-xs font-medium text-[#4A5D52]">
            {t.responseLanguage}
          </label>
          <select
            id="scanner-lang"
            value={language}
            onChange={(e) => void setLanguage(e.target.value as typeof language)}
            className="min-h-[40px] text-sm bg-white border border-[#DCE4DE] rounded-lg px-3 py-2 text-[#132219]"
          >
            {LANGUAGES.map((lang) => (
              <option key={lang.code} value={lang.code}>
                {lang.nativeLabel}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Scanner Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 bg-white border border-[#DCE4DE] rounded-xl p-6 space-y-5">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => void handleFileSelected(e.target.files?.[0])}
          />
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => void handleFileSelected(e.target.files?.[0])}
          />

          {cameraActive ? (
            <div className="space-y-3">
              <div className="relative rounded-xl overflow-hidden border border-[#DCE4DE] bg-[#132219] aspect-[4/3]">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={captureFromCamera}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#14532D] hover:bg-[#0F3F22] rounded-lg cursor-pointer"
                >
                  <Camera className="w-4 h-4" />
                  Capture Photo
                </button>
                <button
                  type="button"
                  onClick={stopCamera}
                  className="px-4 py-2.5 text-sm font-semibold text-[#132219] bg-white border border-[#DCE4DE] hover:bg-[#EDF2EE] rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : previewUrl ? (
            <div className="space-y-2.5">
              <div className="relative rounded-xl overflow-hidden border border-[#DCE4DE] bg-[#EDF2EE] aspect-[4/3]">
                <img
                  src={previewUrl}
                  alt="Waste item selected for analysis"
                  className="w-full h-full object-contain bg-[#132219]/5"
                />
                <button
                  type="button"
                  onClick={clearImage}
                  className="absolute top-3 right-3 p-2 bg-white/95 hover:bg-white text-[#132219] rounded-lg border border-[#DCE4DE] cursor-pointer"
                  aria-label="Remove photo"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex items-center justify-between gap-2 text-xs text-[#4A5D52]">
                <span className="truncate">
                  {imageMeta ? `${imageMeta.label} · ${imageMeta.width}×${imageMeta.height} · ${imageMeta.sizeKb} KB` : 'Image ready'}
                </span>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="font-semibold text-[#14532D] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Replace photo
                </button>
              </div>
            </div>
          ) : (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                void handleFileSelected(e.dataTransfer.files?.[0]);
              }}
              className={`border-2 border-dashed rounded-xl p-8 text-center transition-colors ${
                isDragging
                  ? 'border-[#047857] bg-[#E6F4EE]/70'
                  : 'border-[#CBD6CE] bg-[#F6F8F6]'
              }`}
            >
              <Camera className="w-8 h-8 text-[#14532D] mx-auto mb-3" />
              <p className="text-sm font-semibold text-[#132219] mb-1">
                {isDragging ? 'Drop your image here' : 'Upload, drag & drop, or capture a photo'}
              </p>
              <p className="text-xs text-[#4A5D52] mb-5">
                JPEG, PNG, or WebP up to 12 MB. Clear daylight improves accuracy.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 text-sm font-semibold text-white bg-[#14532D] hover:bg-[#0F3F22] rounded-lg cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  {t.uploadPhoto}
                </button>
                <button
                  type="button"
                  onClick={() => void startCamera()}
                  className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 text-sm font-semibold text-[#132219] bg-white border border-[#DCE4DE] hover:bg-[#EDF2EE] rounded-lg cursor-pointer"
                >
                  <Camera className="w-4 h-4" />
                  {t.useCamera}
                </button>
              </div>
            </div>
          )}

          {cameraError && (
            <p className="text-xs text-[#92400E] bg-[#FEF3C7]/70 border border-[#FCD34D] rounded-lg px-3 py-2">
              {cameraError}
            </p>
          )}

          <div className="space-y-1.5">
            <label htmlFor="scan-note" className="block text-xs font-semibold text-[#132219]">
              {t.optionalNoteLabel}
            </label>
            <div className="flex items-center gap-2">
              <input
                id="scan-note"
                type="text"
                maxLength={300}
                value={userNote}
                onChange={(e) => setUserNote(e.target.value)}
                placeholder="Example: Contains foil lining inside"
                className="flex-1 min-w-0 min-h-[42px] px-3.5 py-2.5 text-sm bg-white border border-[#DCE4DE] rounded-lg text-[#132219] placeholder:text-[#7B8E82]"
              />
              <button
                type="button"
                onClick={toggleNoteDictation}
                aria-pressed={isDictating}
                aria-label={
                  isDictating
                    ? t.stopListening
                    : `${t.voiceInput} (${activeLangMeta.label})`
                }
                title={
                  speechInputSupported
                    ? `${t.voiceInput} (${activeLangMeta.label})`
                    : 'Voice input unavailable in this browser'
                }
                className={`inline-flex items-center justify-center min-h-[42px] min-w-[42px] rounded-lg border transition-colors cursor-pointer shrink-0 ${
                  isDictating
                    ? 'bg-[#FEE2E2] border-[#FCA5A5] text-[#991B1B]'
                    : 'bg-[#F6F8F6] border-[#DCE4DE] text-[#14532D] hover:bg-[#E6F4EE]'
                }`}
              >
                {isDictating ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>
            </div>
            {isDictating && (
              <p className="text-xs text-[#991B1B] font-medium" role="status" aria-live="polite">
                {t.listeningIn} {activeLangMeta.nativeLabel}...
              </p>
            )}
            {dictationError && (
              <p className="text-xs text-[#92400E]" role="alert">
                {dictationError}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => void handleAnalyze()}
              disabled={!imageBase64 || isAnalyzing}
              className="flex-1 inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-3 text-sm font-semibold text-white bg-[#14532D] hover:bg-[#0F3F22] rounded-lg transition-colors cursor-pointer disabled:opacity-50"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  {t.analyzing}
                </>
              ) : (
                t.analyzeItem
              )}
            </button>
            {isAnalyzing && (
              <button
                type="button"
                onClick={cancelAnalysis}
                className="px-4 py-3 text-sm font-semibold text-[#132219] bg-white border border-[#DCE4DE] hover:bg-[#EDF2EE] rounded-lg cursor-pointer"
              >
                Cancel
              </button>
            )}
          </div>

          <p className="text-xs text-[#4A5D52] leading-relaxed">
            Images are resized in your browser and analyzed via our server-side Gemini endpoint without storing photo files in the database.
          </p>
        </div>

        {/* Result & Correction Panel */}
        <div className="lg:col-span-7 bg-white border border-[#DCE4DE] rounded-xl p-6 min-h-[360px]">
          {analysisError && (
            <div className="mb-5 bg-[#FEE2E2] border border-[#FCA5A5] text-[#991B1B] px-4 py-3 rounded-lg text-sm flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 min-w-0">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{analysisError}</span>
              </div>
              {imageBase64 && !isAnalyzing && (
                <button
                  type="button"
                  onClick={() => void handleAnalyze()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#991B1B] bg-white border border-[#FCA5A5] hover:bg-[#FEE2E2] rounded-md cursor-pointer shrink-0"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Retry
                </button>
              )}
            </div>
          )}

          {saveMessage && (
            <div className="mb-5 bg-[#E6F4EE] border border-[#B6DFCD] text-[#065F46] px-4 py-3 rounded-lg text-sm flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{saveMessage}</span>
            </div>
          )}

          {!result && !isAnalyzing && (
            <div className="h-full flex flex-col items-center justify-center text-center py-12 px-4">
              <div className="w-12 h-12 rounded-xl bg-[#EDF2EE] text-[#14532D] flex items-center justify-center mb-4">
                <Camera className="w-6 h-6" />
              </div>
              <h2 className="text-base font-bold text-[#132219] mb-1">{t.readyTitle}</h2>
              <p className="text-sm text-[#4A5D52] max-w-md">{t.readyDesc}</p>
            </div>
          )}

          {isAnalyzing && (
            <div className="py-16 text-center space-y-3" role="status" aria-live="polite">
              <Loader2 className="w-7 h-7 animate-spin text-[#14532D] mx-auto" />
              <p className="text-sm font-medium text-[#132219]">{t.analyzing}</p>
              <p className="text-xs text-[#4A5D52]">
                Evaluating conservatively for visual ambiguity
              </p>
            </div>
          )}

          {result && !isAnalyzing && (
            <div className="space-y-4">
              {/* Item Title & Overall Status */}
              <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#DCE4DE]">
                <div>
                  <p className="text-xs text-[#4A5D52] mb-0.5">
                    Photo-based estimate · always confirm locally before recycling
                  </p>
                  <h2 className="text-xl font-bold text-[#132219]">{result.material.itemName}</h2>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <VoiceReadButton
                    text={`${result.material.itemName}. ${t.secMaterial}: ${result.material.materialType}. ${t.secCondition}: ${CONDITION_LEVEL_META[result.condition.level].label}. ${t.secRecyclability}: ${ACCEPTABILITY_META[result.contamination.acceptability].label}. ${t.secLocalDisposal}: ${result.disposal.guidance}`}
                    lang={language}
                    readLabel={t.readResultAloud}
                    stopLabel={t.stopAudio}
                  />
                  <span
                    className={`px-3 py-1.5 rounded-lg border text-xs font-semibold ${ACCEPTABILITY_META[result.contamination.acceptability].bgClass} ${ACCEPTABILITY_META[result.contamination.acceptability].textClass} ${ACCEPTABILITY_META[result.contamination.acceptability].borderClass}`}
                  >
                    {ACCEPTABILITY_META[result.contamination.acceptability].label}
                  </span>
                  <span
                    className={`px-3 py-1.5 rounded-lg border text-xs font-semibold ${WASTE_CATEGORY_META[result.disposal.recommendedCategory].bgClass} ${WASTE_CATEGORY_META[result.disposal.recommendedCategory].textClass} ${WASTE_CATEGORY_META[result.disposal.recommendedCategory].borderClass}`}
                  >
                    {WASTE_CATEGORY_META[result.disposal.recommendedCategory].label}
                  </span>
                </div>
              </div>

              {/* Safety Handling Warning */}
              {result.disposal.safetyWarning && (
                <div className="p-4 rounded-xl bg-[#FEE2E2]/80 border border-[#FCA5A5] text-xs text-[#991B1B] flex items-start gap-2.5 leading-relaxed">
                  <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                  <div>
                    <strong className="font-semibold block mb-0.5">Please handle carefully</strong>
                    <span>{result.disposal.safetyWarning}</span>
                  </div>
                </div>
              )}

              {/* Automatic Safeguard Notice */}
              {result.disposal.overrideApplied && result.disposal.overrideReason && (
                <div className="p-4 rounded-xl bg-[#FEF3C7]/80 border border-[#F59E0B] text-xs text-[#78350F] flex items-start gap-2.5 leading-relaxed">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#B45309]" />
                  <div>
                    <strong className="font-semibold block mb-0.5">
                      Not automatically marked as accepted recyclable waste
                    </strong>
                    <span>{result.disposal.overrideReason}</span>
                  </div>
                </div>
              )}

              {/* Section 1 & 2: Material Identified & Condition */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <section className="p-4 rounded-xl bg-[#F6F8F6] border border-[#DCE4DE] space-y-3">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-[#E6F4EE] text-[#14532D] flex items-center justify-center shrink-0">
                      <Layers className="w-4 h-4" />
                    </div>
                    <h3 className="text-sm font-bold text-[#132219]">{t.secMaterial}</h3>
                  </div>

                  <div>
                    <p className="text-base font-bold text-[#132219]">{result.material.materialType}</p>
                    <p className="text-xs text-[#4A5D52] mt-1">
                      When clean & unmixed:{' '}
                      <span
                        className={`inline-flex px-1.5 py-0.5 rounded border text-[11px] font-semibold ${INHERENT_STREAM_META[result.material.inherentStream].bgClass} ${INHERENT_STREAM_META[result.material.inherentStream].textClass} ${INHERENT_STREAM_META[result.material.inherentStream].borderClass}`}
                      >
                        {INHERENT_STREAM_META[result.material.inherentStream].label}
                      </span>
                    </p>
                  </div>

                  <div className="text-xs text-[#4A5D52] space-y-1.5 leading-relaxed">
                    <p>
                      <strong className="text-[#132219]">Printed code / marking:</strong>{' '}
                      {result.material.resinOrCode || 'Not clearly visible in this photo.'}
                    </p>
                    <p>
                      <strong className="text-[#132219]">Hidden layers check:</strong>{' '}
                      {MULTI_LAYER_RISK_LABELS[result.material.multiLayerRisk]}.
                    </p>
                  </div>

                  <ConfidenceMeter
                    label="How sure this material looks"
                    percent={result.material.confidencePercent}
                    level={result.material.confidence}
                  />
                </section>

                <section className="p-4 rounded-xl bg-[#F6F8F6] border border-[#DCE4DE] space-y-3">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-[#E6F4EE] text-[#14532D] flex items-center justify-center shrink-0">
                      <Eye className="w-4 h-4" />
                    </div>
                    <h3 className="text-sm font-bold text-[#132219]">{t.secCondition}</h3>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex px-2.5 py-1 rounded-md border text-xs font-semibold ${CONDITION_LEVEL_META[result.condition.level].bgClass} ${CONDITION_LEVEL_META[result.condition.level].textClass} ${CONDITION_LEVEL_META[result.condition.level].borderClass}`}
                    >
                      {CONDITION_LEVEL_META[result.condition.level].label}
                    </span>
                    <span className="text-xs text-[#4A5D52]">{result.condition.label}</span>
                  </div>

                  <div className="text-xs text-[#4A5D52] space-y-1.5 leading-relaxed">
                    <p>
                      <strong className="text-[#132219]">What we can see:</strong>{' '}
                      {result.condition.observations || 'Surface condition could not be judged reliably.'}
                    </p>
                    <p>
                      <strong className="text-[#132219]">What we cannot see:</strong>{' '}
                      {result.condition.visibilityLimit}
                    </p>
                  </div>

                  <ConfidenceMeter
                    label="How sure the visible condition is"
                    percent={result.condition.confidencePercent}
                    level={result.condition.confidence}
                  />
                </section>
              </div>

              {/* Section 3: Recyclability Guidance */}
              <section className="p-4 rounded-xl bg-[#F6F8F6] border border-[#DCE4DE] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-[#E6F4EE] text-[#14532D] flex items-center justify-center shrink-0">
                      <Recycle className="w-4 h-4" />
                    </div>
                    <h3 className="text-sm font-bold text-[#132219]">{t.secRecyclability}</h3>
                  </div>
                  <span
                    className={`inline-flex px-2.5 py-0.5 rounded-md border text-xs font-semibold ${CONTAMINATION_LEVEL_META[result.contamination.level].bgClass} ${CONTAMINATION_LEVEL_META[result.contamination.level].textClass} ${CONTAMINATION_LEVEL_META[result.contamination.level].borderClass}`}
                  >
                    {CONTAMINATION_LEVEL_META[result.contamination.level].label} contamination
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
                  <div className="md:col-span-7 space-y-2 text-xs text-[#4A5D52] leading-relaxed">
                    <p className="text-sm font-semibold text-[#132219]">
                      {ACCEPTABILITY_META[result.contamination.acceptability].label}
                    </p>
                    <p>{ACCEPTABILITY_META[result.contamination.acceptability].shortHint}</p>
                    <p>{result.contamination.notes}</p>
                    {result.contamination.detectedIssues.length > 0 && (
                      <div className="pt-1">
                        <p className="text-[11px] font-semibold text-[#132219] mb-1">
                          Possible issues spotted:
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {result.contamination.detectedIssues.map((issue, i) => (
                            <span
                              key={i}
                              className="px-2 py-0.5 rounded bg-white border border-[#DCE4DE] text-[11px] text-[#132219]"
                            >
                              {issue}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="md:col-span-5 space-y-2">
                    <ConfidenceMeter
                      label="Cleanliness & contamination certainty"
                      percent={result.contamination.confidencePercent}
                      level={result.contamination.confidence}
                    />
                    <p className="text-[11px] text-[#4A5D52] leading-relaxed">
                      {result.contamination.canBeCleaned
                        ? 'Simple rinsing and drying at home may help make this suitable for recycling, if accepted in your area.'
                        : 'A quick rinse usually cannot fix this level of dirt, grease, or material risk.'}
                    </p>
                  </div>
                </div>
              </section>

              {/* Section 4: Why AI Made This Prediction */}
              <section className="p-4 rounded-xl bg-white border border-[#DCE4DE] space-y-3">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-[#EDF2EE] text-[#14532D] flex items-center justify-center shrink-0">
                    <HelpCircle className="w-4 h-4" />
                  </div>
                  <h3 className="text-sm font-bold text-[#132219]">{t.secWhy}</h3>
                </div>
                <p className="text-sm text-[#4A5D52] leading-relaxed">
                  {result.material.evidence || 'The photo did not show enough clear detail to be certain.'}
                </p>
                <div className="space-y-2 text-xs text-[#78350F] bg-[#FEF3C7]/55 border border-[#FCD34D] rounded-lg px-3.5 py-2.5 leading-relaxed">
                  <p>
                    <strong className="text-[#78350F]">What a photo cannot prove:</strong>{' '}
                    {result.material.uncertainty}
                  </p>
                  <p>{result.overallUncertaintyNote}</p>
                </div>
              </section>

              {/* Section 5: Preparation Steps */}
              <section className="p-4 rounded-xl bg-white border border-[#DCE4DE] space-y-3">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-[#E6F4EE] text-[#14532D] flex items-center justify-center shrink-0">
                    <ListChecks className="w-4 h-4" />
                  </div>
                  <h3 className="text-sm font-bold text-[#132219]">{t.secPrepSteps}</h3>
                </div>
                {result.disposal.preparationSteps.length > 0 ? (
                  <ol className="space-y-2">
                    {result.disposal.preparationSteps.map((step, idx) => (
                      <li key={idx} className="flex items-start gap-2.5 text-sm text-[#4A5D52] leading-relaxed">
                        <span className="w-5 h-5 rounded-full bg-[#E6F4EE] text-[#14532D] text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                          {idx + 1}
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="text-sm text-[#4A5D52]">
                    Keep this item separate and check the label or ask your local collection team before discarding it.
                  </p>
                )}
              </section>

              {/* Section 6: Local Disposal Recommendation */}
              <section className="p-4 rounded-xl bg-[#E6F4EE]/45 border border-[#B6DFCD] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-[#14532D] text-white flex items-center justify-center shrink-0">
                      <MapPin className="w-4 h-4" />
                    </div>
                    <h3 className="text-sm font-bold text-[#132219]">{t.secLocalDisposal}</h3>
                  </div>
                  <span className="px-2.5 py-1 rounded-md bg-white border border-[#B6DFCD] text-xs font-semibold text-[#14532D]">
                    {result.disposal.binStream}
                  </span>
                </div>

                <p className="text-sm text-[#132219] leading-relaxed">
                  {result.disposal.guidance}
                </p>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#B6DFCD]/70">
                  <p className="text-xs text-[#4A5D52] leading-relaxed max-w-md">
                    Recycling rules vary by city and neighbourhood. Please check with your local waste authority or a verified drop-off centre.
                  </p>
                  {onNavigate && (
                    <button
                      type="button"
                      onClick={() => onNavigate('centres')}
                      className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 text-xs font-semibold text-[#14532D] bg-white border border-[#B6DFCD] hover:bg-[#E6F4EE] rounded-lg cursor-pointer shrink-0"
                    >
                      <MapPin className="w-3.5 h-3.5" />
                      {t.findNearbyCentres}
                    </button>
                  )}
                </div>
              </section>

              {/* Citizen Correction & Save to Firestore */}
              <div className="pt-5 border-t border-[#DCE4DE] space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[#132219]">
                    <Edit3 className="w-4 h-4 text-[#14532D]" />
                    <span>{t.correctHeading}</span>
                  </div>
                  <span className="text-[11px] text-[#4A5D52]">
                    Original AI output is preserved alongside your corrections
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  <div>
                    <label htmlFor="corr-material" className="block text-xs font-medium text-[#4A5D52] mb-1">
                      Material
                    </label>
                    <input
                      id="corr-material"
                      type="text"
                      maxLength={100}
                      value={correctedMaterial}
                      onChange={(e) => setCorrectedMaterial(e.target.value)}
                      placeholder="e.g., Clear PET Plastic"
                      className="w-full px-3 py-2 text-sm bg-white border border-[#DCE4DE] rounded-lg text-[#132219]"
                    />
                  </div>
                  <div>
                    <label htmlFor="corr-condition" className="block text-xs font-medium text-[#4A5D52] mb-1">
                      Visible condition
                    </label>
                    <select
                      id="corr-condition"
                      value={correctedCondition}
                      onChange={(e) => setCorrectedCondition(e.target.value as ConditionLevel)}
                      className="w-full px-3 py-2 text-sm bg-white border border-[#DCE4DE] rounded-lg text-[#132219]"
                    >
                      <option value="clean_intact">Clean & intact</option>
                      <option value="lightly_soiled">Lightly soiled</option>
                      <option value="damaged_crushed">Damaged / crushed</option>
                      <option value="wet_greasy">Wet / greasy</option>
                      <option value="heavily_soiled">Heavily soiled</option>
                      <option value="unverifiable">Not fully visible</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="corr-contam" className="block text-xs font-medium text-[#4A5D52] mb-1">
                      Contamination level
                    </label>
                    <select
                      id="corr-contam"
                      value={correctedContamination}
                      onChange={(e) => {
                        const next = e.target.value as ContaminationLevel;
                        setCorrectedContamination(next);
                        if (next === 'heavy' && finalCategory === 'recyclable') {
                          setFinalCategory('general');
                        }
                      }}
                      className="w-full px-3 py-2 text-sm bg-white border border-[#DCE4DE] rounded-lg text-[#132219]"
                    >
                      <option value="none_visible">None visible</option>
                      <option value="light">Light</option>
                      <option value="moderate">Moderate</option>
                      <option value="heavy">Heavy (not recyclable)</option>
                      <option value="unknown">Unknown</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="final-cat" className="block text-xs font-medium text-[#4A5D52] mb-1">
                      Final disposal category
                    </label>
                    <select
                      id="final-cat"
                      value={finalCategory}
                      onChange={(e) => setFinalCategory(e.target.value as WasteCategory)}
                      className="w-full px-3 py-2 text-sm bg-white border border-[#DCE4DE] rounded-lg text-[#132219]"
                    >
                      <option value="recyclable">Recyclable</option>
                      <option value="organic">Organic / Compost</option>
                      <option value="general">General Waste</option>
                      <option value="hazardous">Hazardous / E-Waste</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="est-kg" className="block text-xs font-medium text-[#4A5D52] mb-1">
                      Est. weight (kg)
                    </label>
                    <input
                      id="est-kg"
                      type="number"
                      min="0.05"
                      max="1000"
                      step="0.05"
                      value={estimatedKg}
                      onChange={(e) => setEstimatedKg(e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-white border border-[#DCE4DE] rounded-lg text-[#132219] tabular-nums"
                    />
                  </div>
                  <div>
                    <label htmlFor="corr-note" className="block text-xs font-medium text-[#4A5D52] mb-1">
                      Correction note (optional)
                    </label>
                    <input
                      id="corr-note"
                      type="text"
                      maxLength={300}
                      value={correctionNote}
                      onChange={(e) => setCorrectionNote(e.target.value)}
                      placeholder="e.g., Actually rinsed inside"
                      className="w-full px-3 py-2 text-sm bg-white border border-[#DCE4DE] rounded-lg text-[#132219]"
                    />
                  </div>
                </div>

                {(correctedContamination === 'heavy' || correctedCondition === 'heavily_soiled') &&
                  finalCategory === 'recyclable' && (
                    <p className="text-xs text-[#991B1B] bg-[#FEE2E2]/80 border border-[#FCA5A5] rounded-lg px-3 py-2">
                      Note: Heavily contaminated or soiled items are usually rejected at recycling centres and can spoil an entire batch. It will be saved as &ldquo;Not accepted as recyclable.&rdquo;
                    </p>
                  )}

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => void handleSaveListing()}
                    disabled={isSaving}
                    className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 text-sm font-semibold text-white bg-[#14532D] hover:bg-[#0F3F22] rounded-lg cursor-pointer disabled:opacity-50"
                  >
                    {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                    {t.saveToLog}
                  </button>
                  {onNavigate &&
                    finalCategory === 'recyclable' &&
                    correctedContamination !== 'heavy' &&
                    correctedCondition !== 'heavily_soiled' && (
                      <button
                        type="button"
                        onClick={() => onNavigate('collections')}
                        className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2.5 text-sm font-semibold text-[#132219] bg-[#F6F8F6] border border-[#DCE4DE] hover:bg-[#EDF2EE] rounded-lg cursor-pointer"
                      >
                        <Truck className="w-4 h-4 text-[#14532D]" />
                        {t.navCollections}
                      </button>
                    )}
                  {onNavigate && (
                    <button
                      type="button"
                      onClick={() => onNavigate('assistant')}
                      className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2.5 text-sm font-semibold text-[#132219] bg-[#F6F8F6] border border-[#DCE4DE] hover:bg-[#EDF2EE] rounded-lg cursor-pointer"
                    >
                      <Languages className="w-4 h-4 text-[#14532D]" />
                      {t.askAiAssistant}
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Saved Scan Log */}
      <section className="bg-white border border-[#DCE4DE] rounded-xl overflow-hidden">
        <div className="px-4 sm:px-6 py-4 border-b border-[#DCE4DE] flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-[#132219]">{t.savedHistory}</h2>
            <p className="text-xs text-[#4A5D52]">
              Logged items help track household habits. They are not counted as verified recycling until weighed at a centre.
            </p>
          </div>
          <span className="text-xs font-mono text-[#4A5D52] tabular-nums">{history.length} items</span>
        </div>

        {historyLoading ? (
          <div className="p-8 text-center text-sm text-[#4A5D52]">Loading your scan history...</div>
        ) : history.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#4A5D52]">
            No scanned items saved yet. Analyze a waste photo above and save it to keep a record.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F6F8F6] text-xs font-semibold text-[#4A5D52] border-b border-[#DCE4DE]">
                <tr>
                  <th className="px-6 py-3">Item & Material</th>
                  <th className="px-6 py-3">Condition / Contamination</th>
                  <th className="px-6 py-3">Disposal</th>
                  <th className="px-6 py-3">Confidence</th>
                  <th className="px-6 py-3 text-right">Est. Weight</th>
                  <th className="px-6 py-3">Date</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE4DE]">
                {history.map((item) => {
                  const displayMaterial = item.correctedMaterial || item.materialType;
                  const displayCondition = item.correctedCondition || item.conditionLevel;
                  const displayContam = item.correctedContamination || item.contaminationLevel;
                  return (
                    <tr key={item.id} className="hover:bg-[#F6F8F6]/60">
                      <td className="px-6 py-3.5">
                        <p className="font-semibold text-[#132219]">{item.itemName}</p>
                        <p className="text-xs text-[#4A5D52]">
                          {displayMaterial}
                          {item.userCorrected ? ' · Corrected by you' : ''}
                        </p>
                        {item.correctionNote && editingId !== item.id && (
                          <p className="text-[11px] text-[#047857] mt-0.5">Note: {item.correctionNote}</p>
                        )}
                        {editingId === item.id && (
                          <div className="mt-2.5 p-3 rounded-lg bg-[#F6F8F6] border border-[#DCE4DE] space-y-2 max-w-md">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              <input
                                type="text"
                                value={editMaterial}
                                onChange={(e) => setEditMaterial(e.target.value)}
                                placeholder="Material"
                                maxLength={100}
                                className="text-xs border border-[#DCE4DE] rounded px-2 py-1.5 bg-white"
                              />
                              <select
                                value={editCategory}
                                onChange={(e) => setEditCategory(e.target.value as WasteCategory)}
                                className="text-xs border border-[#DCE4DE] rounded px-2 py-1.5 bg-white"
                              >
                                <option value="recyclable">Recyclable</option>
                                <option value="organic">Organic</option>
                                <option value="general">General Waste</option>
                                <option value="hazardous">Hazardous</option>
                              </select>
                              <select
                                value={editCondition}
                                onChange={(e) => setEditCondition(e.target.value as ConditionLevel | '')}
                                className="text-xs border border-[#DCE4DE] rounded px-2 py-1.5 bg-white"
                              >
                                <option value="">Condition (unchanged)</option>
                                <option value="clean_intact">Clean & intact</option>
                                <option value="lightly_soiled">Lightly soiled</option>
                                <option value="damaged_crushed">Damaged / crushed</option>
                                <option value="wet_greasy">Wet / greasy</option>
                                <option value="heavily_soiled">Heavily soiled</option>
                                <option value="unverifiable">Not fully visible</option>
                              </select>
                              <select
                                value={editContamination}
                                onChange={(e) => setEditContamination(e.target.value as ContaminationLevel | '')}
                                className="text-xs border border-[#DCE4DE] rounded px-2 py-1.5 bg-white"
                              >
                                <option value="">Contamination (unchanged)</option>
                                <option value="none_visible">None visible</option>
                                <option value="light">Light</option>
                                <option value="moderate">Moderate</option>
                                <option value="heavy">Heavy</option>
                                <option value="unknown">Unknown</option>
                              </select>
                            </div>
                            <input
                              type="text"
                              value={editNote}
                              onChange={(e) => setEditNote(e.target.value)}
                              placeholder="Correction note"
                              maxLength={300}
                              className="w-full text-xs border border-[#DCE4DE] rounded px-2 py-1.5 bg-white"
                            />
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => void handleSaveCorrection(item)}
                                className="text-xs font-semibold text-white bg-[#14532D] px-3 py-1 rounded cursor-pointer"
                              >
                                Save Corrections
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingId(null)}
                                className="text-xs text-[#4A5D52] px-2 py-1 cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-3.5 text-xs whitespace-nowrap">
                        {displayCondition || displayContam ? (
                          <div className="space-y-1">
                            {displayCondition && (
                              <span
                                className={`inline-block px-2 py-0.5 rounded border text-[11px] font-medium ${CONDITION_LEVEL_META[displayCondition].bgClass} ${CONDITION_LEVEL_META[displayCondition].textClass} ${CONDITION_LEVEL_META[displayCondition].borderClass}`}
                              >
                                {CONDITION_LEVEL_META[displayCondition].label}
                              </span>
                            )}
                            {displayContam && (
                              <div className={`text-[11px] font-medium ${CONTAMINATION_LEVEL_META[displayContam].textClass}`}>
                                {CONTAMINATION_LEVEL_META[displayContam].label} contamination
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="text-[#7B8E82]">Not recorded</span>
                        )}
                      </td>
                      <td className="px-6 py-3.5 whitespace-nowrap">
                        <span className={`font-medium ${WASTE_CATEGORY_META[item.finalCategory].textClass}`}>
                          {WASTE_CATEGORY_META[item.finalCategory].label}
                        </span>
                      </td>
                      <td className="px-6 py-3.5 font-mono text-xs text-[#4A5D52] tabular-nums whitespace-nowrap">
                        {item.confidencePercent}% · {item.confidence}
                      </td>
                      <td className="px-6 py-3.5 text-right font-mono text-xs text-[#132219] tabular-nums whitespace-nowrap">
                        {item.estimatedKg.toFixed(2)} kg
                      </td>
                      <td className="px-6 py-3.5 text-xs text-[#4A5D52] whitespace-nowrap">
                        {formatFirestoreDate(item.createdAt)}
                      </td>
                      <td className="px-6 py-3.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(item.id);
                            setEditCategory(item.finalCategory);
                            setEditMaterial(item.correctedMaterial || item.materialType);
                            setEditCondition(item.correctedCondition || item.conditionLevel || '');
                            setEditContamination(item.correctedContamination || item.contaminationLevel || '');
                            setEditNote(item.correctionNote || '');
                          }}
                          className="p-1.5 text-[#4A5D52] hover:text-[#14532D] cursor-pointer"
                          aria-label={`Correct ${item.itemName}`}
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDelete(item.id)}
                          className="p-1.5 text-[#4A5D52] hover:text-[#991B1B] cursor-pointer ml-1"
                          aria-label={`Delete ${item.itemName}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
