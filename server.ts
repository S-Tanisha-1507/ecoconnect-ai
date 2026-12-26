import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-helium';

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

app.use(express.json({ limit: '8mb' }));

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY' || apiKey.trim().length === 0) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

const LANGUAGE_LABELS: Record<'en' | 'ta' | 'te' | 'hi', string> = {
  en: 'English',
  ta: 'Tamil (தமிழ்)',
  te: 'Telugu (తెలుగు)',
  hi: 'Hindi (हिन्दी)',
};

const scanWasteSchema = z.object({
  imageBase64: z.string().min(40, 'Image data is required.').max(6_500_000, 'Image payload is too large (max ~4.5 MB).'),
  mimeType: z.enum(['image/jpeg', 'image/png', 'image/webp', 'image/gif']),
  userNote: z.string().max(300).optional(),
  language: z.enum(['en', 'ta', 'te', 'hi']).default('en'),
});

const assistantSchema = z.object({
  message: z.string().trim().min(1, 'Please enter a question.').max(1500, 'Message is too long.'),
  language: z.enum(['en', 'ta', 'te', 'hi']).default('en'),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        text: z.string().max(2000),
      }),
    )
    .max(12)
    .default([]),
});

const WASTE_SCAN_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    material: {
      type: 'object',
      description: 'Stage 1: Identify ONLY the likely base material independently of dirt, grease, or damage.',
      properties: {
        itemName: {
          type: 'string',
          description: 'Plain name of the most likely item(s) seen in the photo.',
        },
        materialType: {
          type: 'string',
          description: 'Dominant base material (e.g., Clear PET Plastic, Corrugated Cardboard, Aluminum Can, Food Scraps, Alkaline Battery, Mixed/Uncertain).',
        },
        inherentStream: {
          type: 'string',
          enum: ['recyclable', 'organic', 'general', 'hazardous', 'unknown'],
          description: 'What stream the base material typically belongs to IF clean and uncontaminated (e.g., PET plastic is recyclable even if soiled).',
        },
        resinOrCode: {
          type: 'string',
          description: 'Visible resin code or material marking if readable, otherwise an honest note like "Not visible in photo" or empty string.',
        },
        multiLayerRisk: {
          type: 'string',
          enum: ['low', 'moderate', 'high'],
          description: 'Risk that the item has hidden plastic/foil laminations or composite layers.',
        },
        confidence: {
          type: 'string',
          enum: ['high', 'medium', 'low'],
          description: 'Visual certainty for MATERIAL identification alone.',
        },
        confidencePercent: {
          type: 'integer',
          description: 'Conservative 0-100 confidence score for material identification alone.',
        },
        evidence: {
          type: 'string',
          description: 'Concise visual cues used to infer the base material.',
        },
        uncertainty: {
          type: 'string',
          description: 'What cannot be confirmed about the material from a photo alone (resin stamp, inner liner, polymer grade).',
        },
      },
      required: [
        'itemName',
        'materialType',
        'inherentStream',
        'resinOrCode',
        'multiLayerRisk',
        'confidence',
        'confidencePercent',
        'evidence',
        'uncertainty',
      ],
    },
    condition: {
      type: 'object',
      description: 'Stage 2: Assess ONLY the visible physical state and cleanliness seen in the photo.',
      properties: {
        level: {
          type: 'string',
          enum: ['clean_intact', 'lightly_soiled', 'damaged_crushed', 'wet_greasy', 'heavily_soiled', 'unverifiable'],
          description: 'Visible physical and surface condition. Use unverifiable if interior/underside cannot be inspected.',
        },
        label: {
          type: 'string',
          description: 'Short plain-language description of the visible condition.',
        },
        confidence: {
          type: 'string',
          enum: ['high', 'medium', 'low'],
          description: 'Visual certainty for CONDITION assessment alone.',
        },
        confidencePercent: {
          type: 'integer',
          description: 'Conservative 0-100 confidence score for visible condition.',
        },
        observations: {
          type: 'string',
          description: 'Factual observation of stains, grease, liquid, moisture, dirt, dents, tears, caps, or labels.',
        },
        visibilityLimit: {
          type: 'string',
          description: 'Surfaces hidden from camera view (inside of bottle/box, underside, behind label).',
        },
      },
      required: ['level', 'label', 'confidence', 'confidencePercent', 'observations', 'visibilityLimit'],
    },
    contamination: {
      type: 'object',
      description: 'Stage 3: Assess contamination risk and whether standard recycling can safely accept it.',
      properties: {
        level: {
          type: 'string',
          enum: ['none_visible', 'light', 'moderate', 'heavy', 'unknown'],
          description: 'Level of visible contamination (food residue, oil soak, paint, chemical residue, mixed non-recyclables). Use unknown if cleanliness cannot be verified.',
        },
        acceptability: {
          type: 'string',
          enum: [
            'accepted_if_confirmed',
            'clean_before_recycling',
            'not_accepted_as_recyclable',
            'special_handling',
            'uncertain_check_local',
          ],
          description: 'Never choose accepted_if_confirmed when contamination is moderate, heavy, or unknown.',
        },
        confidence: {
          type: 'string',
          enum: ['high', 'medium', 'low'],
          description: 'Visual certainty for CONTAMINATION assessment alone.',
        },
        confidencePercent: {
          type: 'integer',
          description: 'Conservative 0-100 confidence score for contamination assessment.',
        },
        detectedIssues: {
          type: 'array',
          items: { type: 'string' },
          description: 'List of 0 to 5 concise contamination issues observed (e.g., Oil stain, Leftover food, Foil liner). Empty if none visible.',
        },
        notes: {
          type: 'string',
          description: 'Short explanation of contamination findings and impact on recyclability.',
        },
        canBeCleaned: {
          type: 'boolean',
          description: 'True only if ordinary household rinsing/wiping could realistically clean it (false for oil-soaked paper/cardboard, chemical residue, or hazardous items).',
        },
      },
      required: ['level', 'acceptability', 'confidence', 'confidencePercent', 'detectedIssues', 'notes', 'canBeCleaned'],
    },
    disposal: {
      type: 'object',
      description: 'Stage 4: Practical disposal recommendation combining material, condition, and contamination.',
      properties: {
        recommendedCategory: {
          type: 'string',
          enum: ['recyclable', 'organic', 'general', 'hazardous'],
          description: 'Recommended disposal category AFTER factoring in condition and contamination. Never mark heavily contaminated items as recyclable.',
        },
        binStream: {
          type: 'string',
          description: 'Recommended household bin or drop-off stream label.',
        },
        acceptedAsRecyclable: {
          type: 'boolean',
          description: 'True ONLY if the item is both inherently recyclable AND appears clean enough (no heavy/moderate/unknown contamination) with adequate confidence.',
        },
        guidance: {
          type: 'string',
          description: 'Clear, actionable household disposal recommendation that explicitly references contamination status.',
        },
        preparationSteps: {
          type: 'array',
          items: { type: 'string' },
          description: '2 to 4 short actionable steps before discarding or recycling.',
        },
        safetyWarning: {
          type: 'string',
          description: 'Short safety note only when there is a real risk (batteries, sharp glass, chemicals, needles, medicines, pressurized cans). Empty string otherwise.',
        },
        estimatedKg: {
          type: 'number',
          description: 'Conservative rough weight estimate in kilograms (between 0.05 and 10).',
        },
      },
      required: [
        'recommendedCategory',
        'binStream',
        'acceptedAsRecyclable',
        'guidance',
        'preparationSteps',
        'safetyWarning',
        'estimatedKg',
      ],
    },
    overallUncertaintyNote: {
      type: 'string',
      description: 'Brief plain-language summary of overall limits of photo-based waste sorting and why local facility rules apply.',
    },
  },
  required: ['material', 'condition', 'contamination', 'disposal', 'overallUncertaintyNote'],
};

function mapGeminiError(error: unknown): { status: number; message: string } {
  const raw = error instanceof Error ? error.message : String(error);
  if (raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED') || raw.includes('403')) {
    return {
      status: 502,
      message: 'The AI service could not authenticate. Please verify the Gemini API key in Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message: 'The AI service is temporarily rate-limited. Please wait a moment and try again.',
    };
  }
  if (raw.includes('NOT_FOUND') || raw.includes('404')) {
    return {
      status: 502,
      message: 'The requested AI model is currently unavailable. Please try again later.',
    };
  }
  return {
    status: 500,
    message: 'Unable to complete the AI request right now. Please try again.',
  };
}

function isTransientGeminiError(error: unknown): boolean {
  const raw = error instanceof Error ? error.message : String(error);
  return (
    raw.includes('503') ||
    raw.includes('UNAVAILABLE') ||
    raw.includes('DEADLINE_EXCEEDED') ||
    raw.includes('ECONNRESET') ||
    raw.includes('ETIMEDOUT')
  );
}

async function runWithRetry<T>(fn: () => Promise<T>, maxRetries = 1): Promise<T> {
  let attempt = 0;
  while (true) {
    try {
      return await fn();
    } catch (error) {
      if (attempt >= maxRetries || !isTransientGeminiError(error)) {
        throw error;
      }
      attempt += 1;
      await new Promise((resolve) => setTimeout(resolve, 450 * Math.pow(2, attempt - 1)));
    }
  }
}

function parseJsonObjectSafe(rawText: string): Record<string, unknown> | null {
  const stripped = rawText
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  try {
    const parsed = JSON.parse(stripped);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', service: 'ecoconnect-ai' });
});

const PPTX_MIME =
  'application/vnd.openxmlformats-officedocument.presentationml.presentation';

function sendPitchDeck(res: Response, asAttachment: boolean) {
  const candidates = [
    path.resolve(__dirname, 'public/EcoConnect-AI-Pitch-Deck.pptx'),
    path.resolve(__dirname, 'EcoConnect-AI-Pitch-Deck.pptx'),
  ];
  const filePath = candidates.find((p) => fs.existsSync(p));
  if (!filePath) {
    res.status(404).json({ error: 'Pitch deck file not found.' });
    return;
  }
  res.setHeader('Content-Type', PPTX_MIME);
  res.setHeader(
    'Content-Disposition',
    `${asAttachment ? 'attachment' : 'inline'}; filename="EcoConnect-AI-Pitch-Deck.pptx"`,
  );
  res.setHeader('Cache-Control', 'no-cache');
  res.sendFile(filePath);
}

app.get('/api/pitch-deck/download', (_req: Request, res: Response) => {
  sendPitchDeck(res, true);
});

app.get('/EcoConnect-AI-Pitch-Deck.pptx', (_req: Request, res: Response) => {
  sendPitchDeck(res, true);
});

app.post('/api/ai/scan-waste', async (req: Request, res: Response) => {
  const parsed = scanWasteSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message || 'Invalid image scan request.',
    });
    return;
  }

  const ai = getAiClient();
  if (!ai) {
    res.status(503).json({
      error: 'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets.',
    });
    return;
  }

  const { imageBase64, mimeType, userNote, language } = parsed.data;
  const cleanedBase64 = imageBase64
    .replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '')
    .replace(/\s+/g, '');
  if (!/^[A-Za-z0-9+/=]+$/.test(cleanedBase64)) {
    res.status(400).json({ error: 'Invalid base64 image encoding.' });
    return;
  }
  const approxBytes = Math.floor((cleanedBase64.length * 3) / 4);
  if (approxBytes > 5 * 1024 * 1024) {
    res.status(413).json({ error: 'Image is too large after encoding. Please upload a smaller image (under 5 MB).' });
    return;
  }

  const targetLang = LANGUAGE_LABELS[language];
  const prompt = [
    `Analyze the household waste item(s) visible in this photograph in four STRICTLY SEPARATED stages:`,
    `1. MATERIAL IDENTIFICATION: Identify the base material (e.g., PET plastic, corrugated cardboard, glass, aluminum) separately from whether it is clean or dirty. Note resin/code only if actually legible.`,
    `2. VISIBLE CONDITION ASSESSMENT: Describe physical state (clean/intact, lightly soiled, damaged/crushed, wet/greasy, heavily soiled, or unverifiable) and explicitly mention hidden surfaces you cannot see (inside, underside).`,
    `3. CONTAMINATION ASSESSMENT: Evaluate visible residue, grease soak, liquid, chemicals, or mixed materials independently. Never assume an opaque or unexamined interior is clean — use "unknown" if you cannot inspect it.`,
    `4. DISPOSAL RECOMMENDATION: Combine stages 1–3. NEVER recommend accepting heavily contaminated or heavily soiled material as recyclable waste. If material is recyclable (like PET or cardboard) but contaminated, keep material.inherentStream as "recyclable" while setting contamination.acceptability appropriately and disposal.acceptedAsRecyclable to false.`,
    userNote ? `Citizen note: "${userNote.trim()}"` : '',
    `Respond in ${targetLang} for all free-text fields. Keep all enum fields strictly in English as defined in the schema.`,
    `Be honest and conservative with every confidencePercent score (separate scores for material, condition, and contamination). If the image is blurry, dark, or does not clearly show waste, set confidence to "low", confidencePercent under 35, contamination.level to "unknown", and disposal.acceptedAsRecyclable to false.`,
    `Only populate disposal.safetyWarning for real physical/chemical risks (batteries, sharp glass, medical waste, chemicals, pressurized aerosols); otherwise return an empty string.`,
  ]
    .filter(Boolean)
    .join('\n');

  try {
    const interaction = await runWithRetry(() =>
      ai.interactions.create({
        model: MODEL_NAME,
        system_instruction:
          'You are EcoConnect AI, an accurate, conservative, and honest community waste segregation assistant. Always separate material identity from visible condition, contamination, and disposal recommendation. Never pretend photo recognition can confirm exact resin codes, hidden coatings, or interior cleanliness. Never mark heavily contaminated or oil-soaked items as accepted recyclable waste.',
        input: [
          {
            type: 'image',
            mime_type: mimeType,
            data: cleanedBase64,
          },
          {
            type: 'text',
            text: prompt,
          },
        ],
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: WASTE_SCAN_RESPONSE_SCHEMA,
        },
        generation_config: {
          thinking_level: 'low',
        },
        store: false,
      }),
    );

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      res.status(502).json({ error: 'The AI returned an empty response. Please try another photo.' });
      return;
    }

    const result = parseJsonObjectSafe(rawText);
    if (!result) {
      res.status(502).json({ error: 'Could not parse the AI classification result. Please retry.' });
      return;
    }

    const asObj = (v: unknown): Record<string, unknown> =>
      v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
    const clampPct = (v: unknown, fallback = 40): number => {
      const n = Number(v);
      return Number.isFinite(n) ? Math.max(0, Math.min(100, Math.round(n))) : fallback;
    };
    const pickEnum = <T extends string>(v: unknown, allowed: readonly T[], fallback: T): T => {
      const s = String(v);
      return (allowed as readonly string[]).includes(s) ? (s as T) : fallback;
    };
    const confFromPct = (pct: number, raw: unknown): 'high' | 'medium' | 'low' => {
      const c = pickEnum(raw, ['high', 'medium', 'low'] as const, 'low');
      if (pct < 45) return 'low';
      if (pct < 75 && c === 'high') return 'medium';
      return c;
    };

    const rawMat = asObj(result.material);
    const rawCond = asObj(result.condition);
    const rawCont = asObj(result.contamination);
    const rawDisp = asObj(result.disposal);

    const matPct = clampPct(rawMat.confidencePercent, 45);
    const matConfidence = confFromPct(matPct, rawMat.confidence);
    const inherentStream = pickEnum(
      rawMat.inherentStream,
      ['recyclable', 'organic', 'general', 'hazardous', 'unknown'] as const,
      'unknown',
    );
    const multiLayerRisk = pickEnum(rawMat.multiLayerRisk, ['low', 'moderate', 'high'] as const, 'moderate');

    const condPct = clampPct(rawCond.confidencePercent, 40);
    const condConfidence = confFromPct(condPct, rawCond.confidence);
    const conditionLevel = pickEnum(
      rawCond.level,
      ['clean_intact', 'lightly_soiled', 'damaged_crushed', 'wet_greasy', 'heavily_soiled', 'unverifiable'] as const,
      'unverifiable',
    );

    const contPct = clampPct(rawCont.confidencePercent, 35);
    const contConfidence = confFromPct(contPct, rawCont.confidence);
    const contaminationLevel = pickEnum(
      rawCont.level,
      ['none_visible', 'light', 'moderate', 'heavy', 'unknown'] as const,
      'unknown',
    );
    let acceptability = pickEnum(
      rawCont.acceptability,
      [
        'accepted_if_confirmed',
        'clean_before_recycling',
        'not_accepted_as_recyclable',
        'special_handling',
        'uncertain_check_local',
      ] as const,
      'uncertain_check_local',
    );
    const canBeCleaned = Boolean(rawCont.canBeCleaned);

    let recommendedCategory = pickEnum(
      rawDisp.recommendedCategory,
      ['recyclable', 'organic', 'general', 'hazardous'] as const,
      inherentStream === 'hazardous' ? 'hazardous' : inherentStream === 'organic' ? 'organic' : 'general',
    );
    let acceptedAsRecyclable = Boolean(rawDisp.acceptedAsRecyclable);

    // Server-side deterministic safeguard: NEVER auto-accept heavily contaminated,
    // heavily soiled, hazardous, unknown-contamination, or very low-confidence items as recyclable.
    let overrideApplied = false;
    let overrideReason = '';

    if (inherentStream === 'hazardous' || recommendedCategory === 'hazardous') {
      recommendedCategory = 'hazardous';
      acceptedAsRecyclable = false;
      acceptability = 'special_handling';
    } else if (contaminationLevel === 'heavy' || conditionLevel === 'heavily_soiled') {
      if (acceptedAsRecyclable || recommendedCategory === 'recyclable' || acceptability === 'accepted_if_confirmed') {
        overrideApplied = true;
        overrideReason =
          'Safety rule applied: Heavily contaminated or soiled material cannot be automatically marked as accepted recyclable waste. Treat as general waste unless your facility confirms safe cleaning is possible.';
      }
      acceptedAsRecyclable = false;
      acceptability = 'not_accepted_as_recyclable';
      if (recommendedCategory === 'recyclable') {
        recommendedCategory = 'general';
      }
    } else if (contaminationLevel === 'moderate' || conditionLevel === 'wet_greasy') {
      if (acceptedAsRecyclable || acceptability === 'accepted_if_confirmed') {
        overrideApplied = true;
        overrideReason = canBeCleaned
          ? 'Safety rule applied: Moderate contamination or moisture/grease was detected, so this item is not marked as ready-to-recycle until cleaned and dried.'
          : 'Safety rule applied: Visible grease, moisture, or contamination that cannot be reliably cleaned prevents automatic acceptance as recyclable waste.';
      }
      acceptedAsRecyclable = false;
      if (canBeCleaned && inherentStream === 'recyclable') {
        acceptability = 'clean_before_recycling';
      } else {
        acceptability = 'not_accepted_as_recyclable';
        if (recommendedCategory === 'recyclable') {
          recommendedCategory = 'general';
        }
      }
    } else if (contaminationLevel === 'light') {
      if (inherentStream === 'recyclable' && canBeCleaned) {
        if (acceptedAsRecyclable || acceptability === 'accepted_if_confirmed') {
          overrideApplied = true;
          overrideReason =
            'Notice: Light residue was detected. Rinse and dry the item before placing it in recycling.';
        }
        acceptedAsRecyclable = false;
        acceptability = 'clean_before_recycling';
      } else if (inherentStream === 'recyclable' && !canBeCleaned) {
        acceptedAsRecyclable = false;
        acceptability = 'not_accepted_as_recyclable';
        if (recommendedCategory === 'recyclable') {
          recommendedCategory = 'general';
        }
      }
    } else if (contaminationLevel === 'unknown' || conditionLevel === 'unverifiable') {
      if (acceptedAsRecyclable || acceptability === 'accepted_if_confirmed') {
        overrideApplied = true;
        overrideReason =
          'Safety rule applied: Cleanliness or interior contamination could not be verified from the photo, so automatic recyclable acceptance is disabled.';
      }
      acceptedAsRecyclable = false;
      acceptability = 'uncertain_check_local';
    } else if (inherentStream !== 'recyclable') {
      acceptedAsRecyclable = false;
      if (acceptability === 'accepted_if_confirmed') {
        acceptability = inherentStream === 'unknown' ? 'uncertain_check_local' : 'not_accepted_as_recyclable';
      }
    } else if (matPct < 45 || contPct < 40 || matConfidence === 'low' || contConfidence === 'low') {
      if (acceptedAsRecyclable || acceptability === 'accepted_if_confirmed') {
        overrideApplied = true;
        overrideReason =
          'Safety rule applied: Visual confidence is too low to confirm this item as accepted recyclable waste. Verify material markings and local rules manually.';
      }
      acceptedAsRecyclable = false;
      acceptability = 'uncertain_check_local';
    } else if (recommendedCategory !== 'recyclable') {
      acceptedAsRecyclable = false;
    }

    const defaultStreamMap: Record<string, string> = {
      recyclable: 'Dry Recyclables Bin',
      organic: 'Wet / Compost Bin',
      general: 'General Residual Bin',
      hazardous: 'Authorized Hazardous / E-Waste Drop-Off',
    };

    const rawKg = Number(rawDisp.estimatedKg);
    const estimatedKg = Number.isFinite(rawKg)
      ? Math.max(0.05, Math.min(25, Math.round(rawKg * 100) / 100))
      : 0.2;

    const itemName = String(rawMat.itemName || 'Unidentified item').slice(0, 120);
    const materialType = String(rawMat.materialType || 'Uncertain material').slice(0, 100);
    const binStream =
      overrideApplied && recommendedCategory === 'general'
        ? defaultStreamMap.general
        : String(rawDisp.binStream || defaultStreamMap[recommendedCategory]).slice(0, 100);
    const materialEvidence = String(rawMat.evidence || '').slice(0, 600);
    const materialUncertainty = String(
      rawMat.uncertainty || 'Photo inspection cannot confirm exact resin codes or hidden inner layers.',
    ).slice(0, 450);
    const conditionObservations = String(rawCond.observations || '').slice(0, 450);
    const visibilityLimit = String(rawCond.visibilityLimit || 'Hidden or interior surfaces were not visible.').slice(0, 350);
    const contaminationNotes = String(rawCont.notes || '').slice(0, 450);
    const detectedIssues = Array.isArray(rawCont.detectedIssues)
      ? rawCont.detectedIssues.map((s) => String(s).trim().slice(0, 120)).filter(Boolean).slice(0, 5)
      : [];
    const guidance = String(rawDisp.guidance || '').slice(0, 700);
    const preparationSteps = Array.isArray(rawDisp.preparationSteps)
      ? rawDisp.preparationSteps.map((s) => String(s).trim().slice(0, 200)).filter(Boolean).slice(0, 5)
      : [];
    const safetyWarning = String(rawDisp.safetyWarning || '').trim().slice(0, 320);
    const overallUncertaintyNote = String(
      result.overallUncertaintyNote ||
        'Photo-based analysis cannot guarantee material composition, resin codes, internal contamination, or local municipal acceptance rules.',
    ).slice(0, 450);

    // Conservative overall summary confidence reflects the weakest link between material & contamination.
    const overallPct = Math.min(matPct, contPct);
    const overallConfidence = confFromPct(overallPct, overallPct >= 75 ? 'high' : overallPct >= 45 ? 'medium' : 'low');

    res.json({
      material: {
        itemName,
        materialType,
        inherentStream,
        resinOrCode: String(rawMat.resinOrCode || '').slice(0, 100),
        multiLayerRisk,
        confidence: matConfidence,
        confidencePercent: matPct,
        evidence: materialEvidence,
        uncertainty: materialUncertainty,
      },
      condition: {
        level: conditionLevel,
        label: String(rawCond.label || conditionLevel.replace(/_/g, ' ')).slice(0, 80),
        confidence: condConfidence,
        confidencePercent: condPct,
        observations: conditionObservations,
        visibilityLimit,
      },
      contamination: {
        level: contaminationLevel,
        acceptability,
        confidence: contConfidence,
        confidencePercent: contPct,
        detectedIssues,
        notes: contaminationNotes,
        canBeCleaned,
      },
      disposal: {
        recommendedCategory,
        binStream,
        acceptedAsRecyclable,
        guidance,
        preparationSteps,
        safetyWarning,
        overrideApplied,
        overrideReason,
        estimatedKg,
      },
      overallUncertaintyNote,

      // Top-level compatibility summary fields
      itemName,
      predictedCategory: recommendedCategory,
      materialType,
      binStream,
      confidence: overallConfidence,
      confidencePercent: overallPct,
      explanation: materialEvidence,
      disposalGuidance: guidance,
      preparationSteps,
      uncertaintyNote: overallUncertaintyNote,
      safetyWarning,
      estimatedKg,
    });
  } catch (error) {
    console.error('Error in /api/ai/scan-waste:', error);
    const mapped = mapGeminiError(error);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

app.post('/api/ai/assistant', async (req: Request, res: Response) => {
  const parsed = assistantSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message || 'Invalid assistant request.',
    });
    return;
  }

  const ai = getAiClient();
  if (!ai) {
    res.status(503).json({
      error: 'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets.',
    });
    return;
  }

  const { message, language, history } = parsed.data;
  const targetLang = LANGUAGE_LABELS[language];

  const systemInstruction = [
    `You are the EcoConnect AI Multilingual Assistant, built under the vision "AI for Every Citizen".`,
    `Always reply ONLY in ${targetLang} using simple, warm, clear, everyday words that anyone can understand regardless of age or education.`,
    `Stay strictly focused on waste management: sorting waste (recyclable, organic/wet, general/landfill, hazardous/e-waste), preparing items before recycling, home composting, safe disposal of batteries/medicines/sharps, reducing household waste, and community cleanliness.`,
    `If the user asks about something unrelated to waste management or environmental cleanliness, politely explain in ${targetLang} that you focus on waste management and recycling, and invite a related question.`,
    `Keep replies concise (short paragraphs or plain numbered steps). Avoid jargon and markdown symbols like asterisks.`,
    `Never invent street addresses, phone numbers, or opening hours for real recycling centres. Remind users to confirm local rules with their municipality or verified facility.`,
  ].join('\n');

  const inputBlocks: Array<
    | { type: 'user_input'; content: Array<{ type: 'text'; text: string }> }
    | { type: 'model_output'; content: Array<{ type: 'text'; text: string }> }
  > = [];

  for (const turn of history) {
    inputBlocks.push({
      type: turn.role === 'user' ? 'user_input' : 'model_output',
      content: [{ type: 'text', text: turn.text }],
    });
  }
  inputBlocks.push({
    type: 'user_input',
    content: [{ type: 'text', text: message }],
  });

  try {
    const interaction = await runWithRetry(() =>
      ai.interactions.create({
        model: MODEL_NAME,
        system_instruction: systemInstruction,
        input: inputBlocks,
        generation_config: {
          thinking_level: 'low',
        },
        store: false,
      }),
    );

    const reply = interaction.output_text?.trim();
    if (!reply) {
      res.status(502).json({ error: 'The assistant returned an empty reply. Please try again.' });
      return;
    }

    res.json({ reply, language });
  } catch (error) {
    console.error('Error in /api/ai/assistant:', error);
    const mapped = mapGeminiError(error);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  const distPath = path.resolve(__dirname, 'dist');

  if (!isProd || !fs.existsSync(distPath)) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distPath));
    app.get('*', (req: Request, res: Response) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'API route not found.' });
        return;
      }
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`EcoConnect AI server listening on port ${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
