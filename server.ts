import dotenv from 'dotenv';
import express from 'express';
import { createClient } from '@supabase/supabase-js';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { SCENES_LIBRARY, getSceneById } from './src/data/scenes.ts';
import {
  calculateBaselinePoints,
  getRecommendedNextScene,
} from './src/logic/fallback.ts';
import { buildSixPartPromptParts, formatSixPartPrompt } from './src/logic/promptBuilder.ts';
import {
  MAX_FEEDBACK_WORDS,
  countWords,
  truncateToMaxWords,
  validateChildAge,
  validateChildAnswer,
  validateChildName,
} from './src/logic/validation.ts';
import type {
  AnalysisResult,
  AnalyzeAttemptApiError,
  AnalyzeAttemptApiResponse,
  AnalyzeAttemptRequest,
  ChildAttempt,
  GetAttemptsApiResponse,
  SceneActivity,
} from './src/types/huka.ts';

dotenv.config();
dotenv.config({ path: '.env.local' });

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const app = express();

const PORT = Number(process.env.PORT) || 3000;
const GEMINI_MODEL = 'gemini-4-hydrogen';
const GEMINI_FAST_FALLBACK_MODEL = 'gemini-3.1-flash-lite';
const PRIMARY_ATTEMPT_TIMEOUT_MS = 20000;
const SECONDARY_ATTEMPT_TIMEOUT_MS = 18000;
const AI_TIMEOUT_MS = 65000;
const DAILY_QUOTA_COOLDOWN_MS = 5 * 60 * 1000;

const modelDailyQuotaCooldownUntil = new Map<string, number>();

function getQuotaCooldownKey(apiKey: string, modelName: string): string {
  return `${modelName}:${apiKey.length}:${apiKey.slice(-6)}`;
}

function isModelInQuotaCooldown(apiKey: string, modelName: string): boolean {
  const key = getQuotaCooldownKey(apiKey, modelName);
  const until = modelDailyQuotaCooldownUntil.get(key);
  if (!until) return false;
  if (Date.now() >= until) {
    modelDailyQuotaCooldownUntil.delete(key);
    return false;
  }
  return true;
}

function markModelDailyQuotaCooldown(apiKey: string, modelName: string): void {
  const key = getQuotaCooldownKey(apiKey, modelName);
  modelDailyQuotaCooldownUntil.set(key, Date.now() + DAILY_QUOTA_COOLDOWN_MS);
}

function createSupabaseServerClient() {
  const supabaseUrl = process.env.SUPABASE_URL?.trim();
  const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!supabaseUrl || !supabaseServiceRoleKey) {
    return null;
  }
  if (!/^https?:\/\//i.test(supabaseUrl)) {
    console.error('[huka-api][Supabase] Invalid SUPABASE_URL format (must start with http:// or https://).');
    return null;
  }
  try {
    return createClient(supabaseUrl, supabaseServiceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });
  } catch (err) {
    console.error('[huka-api][Supabase] Failed to initialize client:', {
      message: err instanceof Error ? err.message : String(err),
    });
    return null;
  }
}

const supabase = createSupabaseServerClient();

interface GeminiRawAnalysis {
  clarityRating?: unknown;
  strengths?: unknown;
  improvementTip?: unknown;
  nextActivityId?: unknown;
  nextActivityReason?: unknown;
  earnedPoints?: unknown;
}

type GeminiFailureCategory =
  | 'MISSING_API_KEY'
  | 'AUTH_ERROR'
  | 'MODEL_NOT_FOUND'
  | 'RATE_LIMIT'
  | 'NETWORK_ERROR'
  | 'TIMEOUT'
  | 'UPSTREAM_5XX'
  | 'JSON_PARSE_ERROR'
  | 'MALFORMED_RESPONSE'
  | 'UNKNOWN';

class GeminiResponseParseError extends Error {
  readonly category: 'JSON_PARSE_ERROR' | 'MALFORMED_RESPONSE';
  readonly rawResponseSnippet: string;

  constructor(
    category: 'JSON_PARSE_ERROR' | 'MALFORMED_RESPONSE',
    message: string,
    rawResponseText: string,
  ) {
    super(message);
    this.name = 'GeminiResponseParseError';
    this.category = category;
    this.rawResponseSnippet = rawResponseText.slice(0, 500);
  }
}

function getErrorDetails(error: unknown): {
  name: string;
  message: string;
  status?: number;
  code?: string;
  causeCode?: string;
  causeMessage?: string;
  stack?: string;
} {
  const errObj = error as {
    name?: unknown;
    message?: unknown;
    status?: unknown;
    code?: unknown;
    cause?: { code?: unknown; message?: unknown };
    stack?: unknown;
  };
  return {
    name: typeof errObj?.name === 'string' ? errObj.name : 'UnknownError',
    message: error instanceof Error ? error.message : String(error),
    status: typeof errObj?.status === 'number' ? errObj.status : undefined,
    code: typeof errObj?.code === 'string' ? errObj.code : undefined,
    causeCode: typeof errObj?.cause?.code === 'string' ? errObj.cause.code : undefined,
    causeMessage:
      typeof errObj?.cause?.message === 'string' ? errObj.cause.message : undefined,
    stack: error instanceof Error ? error.stack : undefined,
  };
}

function classifyGeminiError(error: unknown): {
  category: GeminiFailureCategory;
  isUnreachable: boolean;
  isTransientRetryable: boolean;
  isDailyQuotaExhausted: boolean;
  httpStatus: number;
  apiErrorCode: AnalyzeAttemptApiError['errorCode'];
  userMessage: string;
} {
  if (error instanceof GeminiResponseParseError) {
    return {
      category: error.category,
      isUnreachable: false,
      isTransientRetryable: true,
      isDailyQuotaExhausted: false,
      httpStatus: 502,
      apiErrorCode: 'AI_RESPONSE_INVALID',
      userMessage: 'استلمنا استجابة غير مكتملة أو غير صالحة من نموذج الذكاء الاصطناعي.',
    };
  }

  const details = getErrorDetails(error);
  const msg = details.message;
  const upperMsg = msg.toUpperCase();
  const status = details.status;
  const networkCode = details.causeCode ?? details.code ?? '';
  const isTimeout =
    msg === 'AI_TIMEOUT' ||
    details.name === 'AbortError' ||
    upperMsg.includes('TIMEOUT') ||
    networkCode === 'ETIMEDOUT' ||
    networkCode === 'UND_ERR_CONNECT_TIMEOUT';

  const isNetworkUnreachable =
    [
      'ENOTFOUND',
      'ECONNREFUSED',
      'ECONNRESET',
      'EAI_AGAIN',
      'EHOSTUNREACH',
      'ENETUNREACH',
      'UND_ERR_SOCKET',
    ].includes(networkCode) ||
    upperMsg.includes('FETCH FAILED') ||
    upperMsg.includes('NETWORK') ||
    upperMsg.includes('ECONNREFUSED') ||
    upperMsg.includes('ENOTFOUND') ||
    upperMsg.includes('ECONNRESET');

  if (
    status === 400 ||
    status === 401 ||
    status === 403 ||
    upperMsg.includes('PERMISSION_DENIED') ||
    upperMsg.includes('API_KEY_INVALID') ||
    upperMsg.includes('API KEY NOT VALID')
  ) {
    return {
      category: 'AUTH_ERROR',
      isUnreachable: false,
      isTransientRetryable: false,
      isDailyQuotaExhausted: false,
      httpStatus: status === 400 ? 400 : 403,
      apiErrorCode: 'AI_UPSTREAM_ERROR',
      userMessage: `يرجى التحقق من صلاحية مفتاح Gemini API في Settings > Secrets (${status ?? 'Auth'}).`,
    };
  }

  if (status === 404 || upperMsg.includes('NOT_FOUND')) {
    return {
      category: 'MODEL_NOT_FOUND',
      isUnreachable: false,
      isTransientRetryable: false,
      isDailyQuotaExhausted: false,
      httpStatus: 502,
      apiErrorCode: 'AI_UPSTREAM_ERROR',
      userMessage: `النموذج المطلوب (${GEMINI_MODEL}) غير متاح أو اسمه غير صحيح (404).`,
    };
  }

  if (status === 429 || upperMsg.includes('RESOURCE_EXHAUSTED') || upperMsg.includes('RATE')) {
    const isDailyQuotaExhausted =
      upperMsg.includes('FREETIER') ||
      upperMsg.includes('FREE_TIER') ||
      upperMsg.includes('GENERATEREQUESTSPERDAY') ||
      upperMsg.includes('EXCEEDED YOUR CURRENT QUOTA');
    return {
      category: 'RATE_LIMIT',
      isUnreachable: false,
      isTransientRetryable: true,
      isDailyQuotaExhausted,
      httpStatus: 429,
      apiErrorCode: 'AI_RATE_LIMITED',
      userMessage: isDailyQuotaExhausted
        ? 'انتهت حصة الاستخدام المجاني اليومية لنموذج التحليل (429). قصتك محفوظة بالكامل؛ يمكنك الترقية أو اختيار مفتاح مدفوع في Settings > Secrets، أو المحاولة لاحقاً.'
        : 'الخدمة مزدحمة الآن (429). قصتك محفوظة، انتظر لحظات ثم اضغط «إعادة الإرسال».',
    };
  }

  if (isTimeout) {
    return {
      category: 'TIMEOUT',
      isUnreachable: true,
      isTransientRetryable: true,
      isDailyQuotaExhausted: false,
      httpStatus: 504,
      apiErrorCode: 'AI_TIMEOUT',
      userMessage:
        'استغرقت قراءة القصة وقتاً أطول من المعتاد. قصتك محفوظة كما هي؛ اضغط «إعادة الإرسال» للمحاولة من جديد.',
    };
  }

  if (isNetworkUnreachable) {
    return {
      category: 'NETWORK_ERROR',
      isUnreachable: true,
      isTransientRetryable: true,
      isDailyQuotaExhausted: false,
      httpStatus: 503,
      apiErrorCode: 'AI_UPSTREAM_ERROR',
      userMessage:
        'تعذر الوصول إلى خادم التحليل حالياً. قصتك محفوظة؛ تحقق من الاتصال ثم اضغط «إعادة الإرسال».',
    };
  }

  if (status !== undefined && status >= 500 && status < 600) {
    return {
      category: 'UPSTREAM_5XX',
      isUnreachable: true,
      isTransientRetryable: true,
      isDailyQuotaExhausted: false,
      httpStatus: 503,
      apiErrorCode: 'AI_UPSTREAM_ERROR',
      userMessage: `تشهد خدمة الذكاء الاصطناعي ضغطاً مؤقتاً الآن (${status}). قصتك محفوظة؛ انتظر لحظات ثم اضغط «إعادة الإرسال».`,
    };
  }

  return {
    category: 'UNKNOWN',
    isUnreachable: false,
    isTransientRetryable: false,
    isDailyQuotaExhausted: false,
    httpStatus: 502,
    apiErrorCode: 'AI_UPSTREAM_ERROR',
    userMessage: 'تعذر إتمام التحليل عبر Gemini بسبب خطأ غير متوقع.',
  };
}

function logGeminiFailure(params: {
  stage: string;
  model: string;
  action: 'retrying' | 'switching_to_fast_gemini' | 'returning_error' | 'last_resort_fallback';
  error: unknown;
  category: GeminiFailureCategory;
}) {
  const details = getErrorDetails(params.error);
  const parseSnippet =
    params.error instanceof GeminiResponseParseError
      ? params.error.rawResponseSnippet
      : undefined;

  const isHandledTransient =
    params.category === 'RATE_LIMIT' ||
    params.category === 'UPSTREAM_5XX' ||
    params.category === 'TIMEOUT' ||
    params.category === 'NETWORK_ERROR';

  const logFn =
    params.action === 'retrying' ||
    params.action === 'switching_to_fast_gemini' ||
    isHandledTransient
      ? console.warn
      : console.error;

  logFn('[huka-api][Gemini] Call failure', {
    timestamp: new Date().toISOString(),
    stage: params.stage,
    model: params.model,
    category: params.category,
    action: params.action,
    status: details.status,
    code: details.code ?? details.causeCode,
    errorName: details.name,
    message: details.message,
    causeMessage: details.causeMessage,
    rawResponseSnippet: parseSnippet,
  });
}

function normalizeAnalysisResult(params: {
  clarityRating: string;
  strengths: string;
  improvementTip: string;
  nextActivityId: string;
  nextActivityReason: string;
  earnedPoints: number;
}): AnalysisResult {
  // Keep Gemini's complete sentences intact without mid-sentence "..." truncation.
  // Only apply a generous safety cap if a field is unexpectedly huge.
  const normalizeField = (value: string, safetyMaxWords: number): string => {
    const cleaned = value.trim().replace(/\s+/g, ' ');
    if (countWords(cleaned) <= safetyMaxWords) {
      return cleaned;
    }
    return truncateToMaxWords(cleaned, safetyMaxWords);
  };

  const clarityRating = normalizeField(params.clarityRating, 40);
  const strengths = normalizeField(params.strengths, 60);
  const improvementTip = normalizeField(params.improvementTip, 60);
  const nextActivityReason = normalizeField(params.nextActivityReason, 40);

  return {
    clarityRating,
    strengths,
    improvementTip,
    nextActivityId: params.nextActivityId,
    nextActivityReason,
    earnedPoints: params.earnedPoints,
    ideaClarity: clarityRating,
    strengthsAndImprovement: `${strengths} ${improvementTip}`.trim(),
    nextSuggestedActivity: nextActivityReason,
    nextSuggestedSceneId: params.nextActivityId,
    pointsAwarded: params.earnedPoints,
    usedFallback: false,
  };
}

function getConfiguredGeminiApiKey(): string | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (
    !apiKey ||
    apiKey === 'MY_GEMINI_API_KEY' ||
    apiKey === 'YOUR_GEMINI_API_KEY'
  ) {
    return null;
  }
  return apiKey;
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = getConfiguredGeminiApiKey();
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function parseAndValidateGeminiResponse(params: {
  rawResponseText: string;
  scene: SceneActivity;
  wordCount: number;
}): AnalysisResult {
  const trimmed = params.rawResponseText.trim();
  if (!trimmed) {
    throw new GeminiResponseParseError(
      'MALFORMED_RESPONSE',
      'Gemini returned an empty text payload.',
      '',
    );
  }

  const cleanedJsonText = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  let parsed: GeminiRawAnalysis;
  try {
    parsed = JSON.parse(cleanedJsonText) as GeminiRawAnalysis;
  } catch (parseErr) {
    const firstBrace = cleanedJsonText.indexOf('{');
    const lastBrace = cleanedJsonText.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      try {
        parsed = JSON.parse(cleanedJsonText.slice(firstBrace, lastBrace + 1)) as GeminiRawAnalysis;
      } catch {
        const parseMessage =
          parseErr instanceof Error ? parseErr.message : 'Invalid JSON syntax';
        throw new GeminiResponseParseError(
          'JSON_PARSE_ERROR',
          `Failed to parse Gemini JSON response: ${parseMessage}`,
          trimmed,
        );
      }
    } else {
      const parseMessage =
        parseErr instanceof Error ? parseErr.message : 'Invalid JSON syntax';
      throw new GeminiResponseParseError(
        'JSON_PARSE_ERROR',
        `Failed to parse Gemini JSON response: ${parseMessage}`,
        trimmed,
      );
    }
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new GeminiResponseParseError(
      'MALFORMED_RESPONSE',
      'Gemini JSON response is not an object.',
      trimmed,
    );
  }

  const clarityRating =
    typeof parsed.clarityRating === 'string' ? parsed.clarityRating.trim() : '';
  const strengths =
    typeof parsed.strengths === 'string' ? parsed.strengths.trim() : '';
  const improvementTip =
    typeof parsed.improvementTip === 'string' ? parsed.improvementTip.trim() : '';
  const nextActivityReason =
    typeof parsed.nextActivityReason === 'string'
      ? parsed.nextActivityReason.trim()
      : '';
  const rawNextActivityId =
    typeof parsed.nextActivityId === 'string' ? parsed.nextActivityId.trim() : '';

  if (!clarityRating || !strengths || !improvementTip || !nextActivityReason) {
    throw new GeminiResponseParseError(
      'MALFORMED_RESPONSE',
      'Gemini JSON response is missing one or more required string fields (clarityRating, strengths, improvementTip, nextActivityReason).',
      trimmed,
    );
  }

  const defaultNextScene = getRecommendedNextScene(params.scene);
  const parsedNextScene = rawNextActivityId
    ? getSceneById(rawNextActivityId)
    : undefined;
  const safeNextActivityId = parsedNextScene ? parsedNextScene.id : defaultNextScene.id;

  const baselinePoints = calculateBaselinePoints(params.wordCount, params.scene.stage);
  const rawPoints = Number(parsed.earnedPoints);
  const safePoints = Number.isFinite(rawPoints)
    ? Math.max(15, Math.min(30, Math.round(rawPoints)))
    : baselinePoints;

  return normalizeAnalysisResult({
    clarityRating,
    strengths,
    improvementTip,
    nextActivityId: safeNextActivityId,
    nextActivityReason,
    earnedPoints: safePoints,
  });
}

async function saveAttempt(params: {
  activityId: string;
  childText: string;
  clarityRating: string;
  strengths: string;
  improvementTip: string;
  nextActivityId: string;
  earnedPoints: number;
  source: 'gemini';
}): Promise<boolean> {
  if (!supabase) {
    console.warn(
      '[huka-api][Supabase] Skipping DB insert: SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is not configured.',
    );
    return false;
  }

  const row = {
    activity_id: params.activityId.trim(),
    child_text: params.childText.trim(),
    clarity_rating: params.clarityRating.trim(),
    strengths: params.strengths.trim(),
    improvement_tip: params.improvementTip.trim(),
    next_activity_id: params.nextActivityId.trim(),
    earned_points: Math.round(params.earnedPoints),
    source: params.source,
  };

  try {
    const insertPromise = supabase.from('attempts').insert(row);
    const timeoutPromise = new Promise<{ error: { message: string; code: string } }>((resolve) => {
      setTimeout(() => {
        resolve({
          error: {
            code: 'SUPABASE_TIMEOUT',
            message: 'Supabase insert timed out after 5000ms.',
          },
        });
      }, 5000);
    });

    const { error } = await Promise.race([insertPromise, timeoutPromise]);

    if (error) {
      const sbErr = error as {
        code?: string;
        message?: string;
        details?: string;
        hint?: string;
      };
      console.error('[huka-api][Supabase] Failed to save attempt to attempts table:', {
        code: sbErr.code,
        message: sbErr.message,
        details: sbErr.details,
        hint: sbErr.hint,
        activity_id: row.activity_id,
      });
      return false;
    }

    return true;
  } catch (err) {
    console.error('[huka-api][Supabase] Unexpected exception during attempts insert:', {
      message: err instanceof Error ? err.message : String(err),
      activity_id: row.activity_id,
    });
    return false;
  }
}

async function runWithTimeout<T>(
  task: (signal: AbortSignal) => Promise<T>,
  timeoutMs: number,
): Promise<T> {
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort(new Error('AI_TIMEOUT'));
  }, timeoutMs);

  try {
    return await Promise.race([
      task(controller.signal),
      new Promise<never>((_, reject) => {
        controller.signal.addEventListener(
          'abort',
          () => {
            reject(new Error(timedOut ? 'AI_TIMEOUT' : 'REQUEST_ABORTED'));
          },
          { once: true },
        );
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

interface SupabaseAttemptRow {
  id?: string | number;
  activity_id?: string;
  child_text?: string;
  clarity_rating?: string;
  strengths?: string;
  improvement_tip?: string;
  next_activity_id?: string;
  earned_points?: number;
  source?: string;
  created_at?: string;
}

function mapSupabaseRowToChildAttempt(
  row: SupabaseAttemptRow,
  index: number,
): ChildAttempt | null {
  const sceneId = typeof row.activity_id === 'string' ? row.activity_id.trim() : '';
  const text = typeof row.child_text === 'string' ? row.child_text.trim() : '';
  if (!sceneId || !text) {
    return null;
  }

  const scene = getSceneById(sceneId);
  const stage = scene?.stage ?? 1;
  const sceneTitle = scene?.title ?? sceneId;
  const clarityRating =
    typeof row.clarity_rating === 'string' ? row.clarity_rating.trim() : '';
  const strengths =
    typeof row.strengths === 'string' ? row.strengths.trim() : '';
  const improvementTip =
    typeof row.improvement_tip === 'string' ? row.improvement_tip.trim() : '';
  const nextActivityId =
    typeof row.next_activity_id === 'string' && row.next_activity_id.trim()
      ? row.next_activity_id.trim()
      : getRecommendedNextScene(scene ?? SCENES_LIBRARY[0]).id;
  const rawPoints = Number(row.earned_points);
  const pointsEarned = Number.isFinite(rawPoints) ? Math.round(rawPoints) : 15;
  const nextScene = getSceneById(nextActivityId);
  const nextActivityReason = nextScene
    ? `الانتقال إلى «${nextScene.title}».`
    : 'متابعة التمرين التالي.';

  return {
    id: row.id !== undefined && row.id !== null ? `sb-${String(row.id)}` : `sb-${index}-${sceneId}`,
    sceneId,
    sceneTitle,
    stage,
    inputMethod: 'text',
    text,
    wordCount: countWords(text),
    createdAt:
      typeof row.created_at === 'string' && row.created_at
        ? row.created_at
        : new Date().toISOString(),
    pointsEarned,
    analysis: {
      clarityRating,
      strengths,
      improvementTip,
      nextActivityId,
      nextActivityReason,
      earnedPoints: pointsEarned,
      ideaClarity: clarityRating,
      strengthsAndImprovement: `${strengths} ${improvementTip}`.trim(),
      nextSuggestedActivity: nextActivityReason,
      nextSuggestedSceneId: nextActivityId,
      pointsAwarded: pointsEarned,
      usedFallback: row.source === 'fallback',
    },
  };
}

// Register middleware & API routes synchronously at top level so Vercel serverless
// exports a fully wired Express app immediately upon import.
app.use(express.json({ limit: '64kb' }));
app.use(
  (
    err: unknown,
    req: express.Request,
    res: express.Response,
    next: express.NextFunction,
  ) => {
    if (err && typeof err === 'object' && 'type' in err && err.type === 'entity.parse.failed') {
      console.error('[huka-api] Invalid JSON request body on', req.path);
      res.status(400).json({
        ok: false,
        errorCode: 'VALIDATION_ERROR',
        message: 'صيغة البيانات المرسلة (JSON) غير صالحة.',
      });
      return;
    }
    next(err);
  },
);

app.get('/api/health', (_req, res) => {
  const hasGeminiKey = Boolean(getConfiguredGeminiApiKey());
  res.json({
    ok: true,
    service: 'huka-api',
    model: GEMINI_MODEL,
    aiConfigured: hasGeminiKey,
    supabaseConfigured: Boolean(supabase),
  });
});

app.get('/api/scenes', (_req, res) => {
  res.json({ ok: true, scenes: SCENES_LIBRARY });
});

app.get('/api/attempts', async (_req, res) => {
  if (!supabase) {
    const emptyRes: GetAttemptsApiResponse = {
      ok: true,
      attempts: [],
      supabaseConfigured: false,
    };
    res.json(emptyRes);
    return;
  }

  try {
    let queryResult = await supabase
      .from('attempts')
      .select(
        'id, activity_id, child_text, clarity_rating, strengths, improvement_tip, next_activity_id, earned_points, source, created_at',
      )
      .order('created_at', { ascending: false })
      .limit(50);

    if (queryResult.error) {
      // Fallback query if optional ordering/id/created_at columns differ in the table schema
      console.warn('[huka-api][Supabase] Ordered select failed, retrying select(*):', {
        code: queryResult.error.code,
        message: queryResult.error.message,
      });
      queryResult = await supabase.from('attempts').select('*').limit(50);
    }

    if (queryResult.error) {
      console.error('[huka-api][Supabase] Failed to fetch attempts:', {
        code: queryResult.error.code,
        message: queryResult.error.message,
        details: queryResult.error.details,
        hint: queryResult.error.hint,
      });
      const errRes: GetAttemptsApiResponse = {
        ok: false,
        attempts: [],
        supabaseConfigured: true,
        message: 'تعذر جلب سجل المحاولات من قاعدة البيانات.',
      };
      res.status(502).json(errRes);
      return;
    }

    const rows = Array.isArray(queryResult.data)
      ? (queryResult.data as SupabaseAttemptRow[])
      : [];
    const attempts = rows
      .map((row, index) => mapSupabaseRowToChildAttempt(row, index))
      .filter((item): item is ChildAttempt => item !== null);

    const okRes: GetAttemptsApiResponse = {
      ok: true,
      attempts,
      supabaseConfigured: true,
    };
    res.json(okRes);
  } catch (err) {
    console.error('[huka-api][Supabase] Unexpected error in GET /api/attempts:', {
      message: err instanceof Error ? err.message : String(err),
    });
    const errRes: GetAttemptsApiResponse = {
      ok: false,
      attempts: [],
      supabaseConfigured: true,
      message: 'حدث خطأ غير متوقع أثناء جلب المحاولات.',
    };
    res.status(500).json(errRes);
  }
});

  app.post('/api/analyze', async (req, res) => {
    const body = (req.body ?? {}) as Partial<AnalyzeAttemptRequest>;

    // 1. Validate age (integer 8..12)
    const rawAge = body.age ?? body.childAge;
    const isAgeEmpty =
      rawAge === undefined ||
      rawAge === null ||
      typeof rawAge === 'boolean' ||
      String(rawAge).trim() === '';
    const ageCheck = isAgeEmpty
      ? {
          isValid: false,
          normalizedAge: null,
          message: 'يرجى إرسال عمر صحيح بالأرقام بين 8 و12 عاماً.',
        }
      : validateChildAge(rawAge);

    if (!ageCheck.isValid || ageCheck.normalizedAge === null) {
      const errRes: AnalyzeAttemptApiResponse = {
        ok: false,
        errorCode: 'VALIDATION_ERROR',
        message: ageCheck.message,
      };
      res.status(400).json(errRes);
      return;
    }

    // 2. Validate sceneId, sceneTitle, scenePrompt
    const sceneId = typeof body.sceneId === 'string' ? body.sceneId.trim() : '';
    const scene = getSceneById(sceneId);
    if (!scene) {
      const errRes: AnalyzeAttemptApiResponse = {
        ok: false,
        errorCode: 'SCENE_NOT_FOUND',
        message: 'المشهد المختار غير موجود في مكتبة الأنشطة.',
      };
      res.status(404).json(errRes);
      return;
    }

    const rawSceneTitle =
      typeof body.sceneTitle === 'string' ? body.sceneTitle.trim().slice(0, 120) : scene.title;
    const rawScenePrompt =
      typeof body.scenePrompt === 'string'
        ? body.scenePrompt.trim().slice(0, 300)
        : scene.promptQuestion;

    if (!rawSceneTitle || !rawScenePrompt) {
      const errRes: AnalyzeAttemptApiResponse = {
        ok: false,
        errorCode: 'VALIDATION_ERROR',
        message: 'بيانات المشهد (العنوان والسؤال التوجيهي) مطلوبة للتحليل.',
      };
      res.status(400).json(errRes);
      return;
    }

    // 3. Validate childName (optional when calling API directly, validated if supplied)
    let normalizedName = 'البطل';
    if (typeof body.childName === 'string' && body.childName.trim().length > 0) {
      const nameCheck = validateChildName(body.childName);
      if (!nameCheck.isValid) {
        const errRes: AnalyzeAttemptApiResponse = {
          ok: false,
          errorCode: 'VALIDATION_ERROR',
          message: nameCheck.message,
        };
        res.status(400).json(errRes);
        return;
      }
      normalizedName = nameCheck.normalizedName;
    }

    // 4. Validate text (10..300 words) before any Gemini call
    const rawText = body.text ?? body.answerText;
    const answerText = typeof rawText === 'string' ? rawText : '';
    if (answerText.length > 4000) {
      const errRes: AnalyzeAttemptApiResponse = {
        ok: false,
        errorCode: 'VALIDATION_ERROR',
        message: 'النص أطول من الحد المسموح به.',
      };
      res.status(400).json(errRes);
      return;
    }

    const answerCheck = validateChildAnswer(answerText);
    if (!answerCheck.isValid) {
      const errRes: AnalyzeAttemptApiResponse = {
        ok: false,
        errorCode: 'VALIDATION_ERROR',
        message: answerCheck.message,
      };
      res.status(400).json(errRes);
      return;
    }

    // 5. Server-side Gemini client check (never masked behind fallback)
    const configuredApiKey = getConfiguredGeminiApiKey();
    const ai = configuredApiKey ? getGeminiClient() : null;
    if (!ai || !configuredApiKey) {
      console.error('[huka-api][Gemini] Missing or placeholder GEMINI_API_KEY on server.', {
        timestamp: new Date().toISOString(),
        sceneId: scene.id,
        category: 'MISSING_API_KEY',
      });
      const errRes: AnalyzeAttemptApiResponse = {
        ok: false,
        errorCode: 'MISSING_API_KEY',
        message: 'مفتاح Gemini API غير مضبوط على الخادم (GEMINI_API_KEY).',
      };
      res.status(503).json(errRes);
      return;
    }

    const promptParts = buildSixPartPromptParts({
      childName: normalizedName,
      childAge: ageCheck.normalizedAge,
      scene,
      sceneTitle: rawSceneTitle,
      scenePrompt: rawScenePrompt,
      answerText,
    });
    const fullPrompt = formatSixPartPrompt({
      childName: normalizedName,
      childAge: ageCheck.normalizedAge,
      scene,
      sceneTitle: rawSceneTitle,
      scenePrompt: rawScenePrompt,
      answerText,
    });

    let lastAttemptedModel = GEMINI_MODEL;
    try {
      const generateAndParseWithModel = async (
        modelName: string,
        thinkingLevel: ThinkingLevel,
        attemptSignal: AbortSignal,
      ): Promise<{ analysis: AnalysisResult; model: string }> => {
        const response = await ai.models.generateContent({
          model: modelName,
          contents: fullPrompt,
          config: {
            abortSignal: attemptSignal,
            systemInstruction: `${promptParts.role} ${promptParts.constraints}`,
            thinkingConfig: { thinkingLevel },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                clarityRating: {
                  type: Type.STRING,
                  description: 'تقييم موجز لوضوح الفكرة وترابط الجمل بالعربية المبسطة.',
                },
                strengths: {
                  type: Type.STRING,
                  description: 'نقطة قوة حقيقية ومحددة في نص الطفل.',
                },
                improvementTip: {
                  type: Type.STRING,
                  description: 'نصيحة تطوير لطيفة ومختصرة تناسب عمر الطفل.',
                },
                nextActivityId: {
                  type: Type.STRING,
                  description: 'معرف المشهد التالي المقترح من مكتبة المشاهد.',
                },
                nextActivityReason: {
                  type: Type.STRING,
                  description: 'سبب مختصر لاقتراح النشاط التالي.',
                },
                earnedPoints: {
                  type: Type.INTEGER,
                  description: 'النقاط المستحقة كرقم صحيح بين 15 و30.',
                },
              },
              required: [
                'clarityRating',
                'strengths',
                'improvementTip',
                'nextActivityId',
                'nextActivityReason',
                'earnedPoints',
              ],
            },
          },
        });

        const finishReason = response.candidates?.[0]?.finishReason;
        const rawText = response.text ?? '';
        if (finishReason && finishReason !== 'STOP') {
          console.warn('[huka-api][Gemini] Non-STOP finishReason:', {
            model: modelName,
            finishReason,
            textLength: rawText.length,
          });
        }

        const analysis = parseAndValidateGeminiResponse({
          rawResponseText: rawText,
          scene,
          wordCount: answerCheck.wordCount,
        });

        return { analysis, model: modelName };
      };

      const callGemini = async (overallSignal: AbortSignal) => {
        const runModelAttempt = (
          modelName: string,
          thinkingLevel: ThinkingLevel,
          timeoutMs: number,
        ) =>
          runWithTimeout((attemptSignal) => {
            if (overallSignal.aborted) {
              return Promise.reject(new Error('AI_TIMEOUT'));
            }
            const combined = AbortSignal.any([overallSignal, attemptSignal]);
            return generateAndParseWithModel(modelName, thinkingLevel, combined);
          }, timeoutMs);

        const allSteps: Array<{
          stage: string;
          model: string;
          thinkingLevel: ThinkingLevel;
          timeoutMs: number;
          backoffBeforeNextMs: number;
        }> = [
          {
            stage: 'primary_attempt_1',
            model: GEMINI_MODEL,
            thinkingLevel: ThinkingLevel.LOW,
            timeoutMs: PRIMARY_ATTEMPT_TIMEOUT_MS,
            backoffBeforeNextMs: 1000,
          },
          {
            stage: 'primary_attempt_2',
            model: GEMINI_MODEL,
            thinkingLevel: ThinkingLevel.LOW,
            timeoutMs: PRIMARY_ATTEMPT_TIMEOUT_MS,
            backoffBeforeNextMs: 2000,
          },
          {
            stage: 'fast_fallback_attempt_1',
            model: GEMINI_FAST_FALLBACK_MODEL,
            thinkingLevel: ThinkingLevel.MINIMAL,
            timeoutMs: SECONDARY_ATTEMPT_TIMEOUT_MS,
            backoffBeforeNextMs: 1000,
          },
          {
            stage: 'fast_fallback_attempt_2',
            model: GEMINI_FAST_FALLBACK_MODEL,
            thinkingLevel: ThinkingLevel.MINIMAL,
            timeoutMs: SECONDARY_ATTEMPT_TIMEOUT_MS,
            backoffBeforeNextMs: 2000,
          },
          {
            stage: 'fast_fallback_attempt_3',
            model: GEMINI_FAST_FALLBACK_MODEL,
            thinkingLevel: ThinkingLevel.MINIMAL,
            timeoutMs: SECONDARY_ATTEMPT_TIMEOUT_MS,
            backoffBeforeNextMs: 0,
          },
        ];

        const attemptsSchedule = allSteps.filter(
          (step) => !isModelInQuotaCooldown(configuredApiKey, step.model),
        );
        const effectiveSchedule = attemptsSchedule.length > 0 ? attemptsSchedule : allSteps;

        let lastError: unknown;
        for (let i = 0; i < effectiveSchedule.length; i += 1) {
          const step = effectiveSchedule[i];
          if (overallSignal.aborted) {
            throw new Error('AI_TIMEOUT');
          }

          lastAttemptedModel = step.model;
          try {
            return await runModelAttempt(step.model, step.thinkingLevel, step.timeoutMs);
          } catch (err) {
            lastError = err;
            if (overallSignal.aborted) {
              throw new Error('AI_TIMEOUT');
            }
            const classified = classifyGeminiError(err);

            if (classified.isDailyQuotaExhausted) {
              markModelDailyQuotaCooldown(configuredApiKey, step.model);
            }

            // If the current model hit a quota/rate limit (429), jump directly to the
            // next available model instead of retrying the same rate-limited model immediately.
            let nextIndex = i + 1;
            if (classified.category === 'RATE_LIMIT') {
              const fallbackIdx = effectiveSchedule.findIndex(
                (candidate, idx) => idx > i && candidate.model !== step.model,
              );
              if (fallbackIdx !== -1) {
                nextIndex = fallbackIdx;
              } else if (classified.isDailyQuotaExhausted) {
                // Daily quota on the last available model cannot recover in 1-2s.
                throw err;
              }
            }

            const hasNextAttempt = nextIndex < effectiveSchedule.length;
            if (!classified.isTransientRetryable || !hasNextAttempt) {
              throw err;
            }

            const nextStep = effectiveSchedule[nextIndex];
            logGeminiFailure({
              stage: step.stage,
              model: step.model,
              action:
                nextStep.model !== step.model ? 'switching_to_fast_gemini' : 'retrying',
              error: err,
              category: classified.category,
            });

            const jitterMs = Math.floor(Math.random() * 250);
            const delayMs =
              nextStep.model !== step.model
                ? 300 + jitterMs
                : (classified.category === 'RATE_LIMIT'
                    ? step.backoffBeforeNextMs + 600
                    : step.backoffBeforeNextMs) + jitterMs;

            await new Promise((r) => setTimeout(r, delayMs));
            i = nextIndex - 1;
          }
        }

        throw lastError;
      };

      const { analysis: normalizedAnalysis, model: usedModel } = await runWithTimeout(
        callGemini,
        AI_TIMEOUT_MS,
      );

      // Verify response completeness before returning HTTP 200
      if (
        !normalizedAnalysis.clarityRating ||
        !normalizedAnalysis.strengths ||
        !normalizedAnalysis.improvementTip ||
        !normalizedAnalysis.nextActivityId ||
        !normalizedAnalysis.nextActivityReason ||
        !Number.isFinite(normalizedAnalysis.earnedPoints)
      ) {
        throw new GeminiResponseParseError(
          'MALFORMED_RESPONSE',
          'Normalized Gemini analysis is missing required fields.',
          JSON.stringify(normalizedAnalysis),
        );
      }

      // Save to Supabase safely before responding; DB failures are logged to console.error
      // and never interrupt or corrupt the HTTP 200 Gemini response.
      const savedToDatabase = await saveAttempt({
        activityId: scene.id,
        childText: answerText,
        clarityRating: normalizedAnalysis.clarityRating,
        strengths: normalizedAnalysis.strengths,
        improvementTip: normalizedAnalysis.improvementTip,
        nextActivityId: normalizedAnalysis.nextActivityId,
        earnedPoints: normalizedAnalysis.earnedPoints,
        source: 'gemini',
      });

      const okRes: AnalyzeAttemptApiResponse = {
        ok: true,
        analysis: normalizedAnalysis,
        wordCount: answerCheck.wordCount,
        promptPreview: fullPrompt,
        model: usedModel,
        savedToDatabase,
      };

      if (!res.headersSent) {
        res.status(200).json(okRes);
      }
    } catch (error) {
      const classified = classifyGeminiError(error);

      logGeminiFailure({
        stage: 'final_catch',
        model: lastAttemptedModel,
        action: 'returning_error',
        error,
        category: classified.category,
      });

      const errRes: AnalyzeAttemptApiResponse = {
        ok: false,
        errorCode: classified.apiErrorCode,
        message: classified.userMessage,
      };
      if (!res.headersSent) {
        res.status(classified.httpStatus).json(errRes);
      }
    }
  });

  // Guarantee /api/* requests never fall through to SPA HTML fallback
  app.use('/api', (_req, res) => {
    res.status(404).json({
      ok: false,
      errorCode: 'API_ROUTE_NOT_FOUND',
      message: 'مسار الخادم المطلوب غير موجود.',
    });
  });

async function startServer() {
  if (process.env.VERCEL === '1') {
    return;
  }

  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== 'production') {
    // Disable HMR & file watching in proxied dev environments so WebSocket disconnects
    // or background writes never trigger Vite's polling auto-reload loop.
    app.get('/@vite/client', (_req, res) => {
      res.type('application/javascript').send(`
const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    style.remove();
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    invalidate() {},
    decline() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url) {
  return url;
}
export class ErrorOverlay extends HTMLElement {}
`);
    });

    const viteReadyPromise = import('vite').then(({ createServer: createViteServer }) =>
      createViteServer({
        server: {
          middlewareMode: true,
          allowedHosts: true,
          hmr: false,
          watch: null,
        },
        appType: 'spa',
      }),
    );

    let viteMiddlewares: express.RequestHandler | null = null;
    app.use(async (req, res, next) => {
      try {
        if (!viteMiddlewares) {
          const vite = await viteReadyPromise;
          viteMiddlewares = vite.middlewares;
        }
        viteMiddlewares(req, res, next);
      } catch (err) {
        next(err);
      }
    });
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    const hasGeminiKey = Boolean(getConfiguredGeminiApiKey());
    console.log(
      `Huka server running on http://0.0.0.0:${PORT} | Gemini primary model: ${GEMINI_MODEL} | GEMINI_API_KEY configured: ${hasGeminiKey} | Supabase configured: ${Boolean(supabase)}`,
    );
  });
}

export default app;

void startServer();
