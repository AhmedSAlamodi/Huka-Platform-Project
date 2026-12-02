import 'dotenv/config';
import express from 'express';
import { createClient } from '@supabase/supabase-js';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { SCENES_LIBRARY, getSceneById } from './src/data/scenes.ts';
import {
  calculateBaselinePoints,
  generateSafeFallbackAnalysis,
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
  AnalyzeAttemptApiResponse,
  AnalyzeAttemptRequest,
} from './src/types/huka.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const app = express();

const PORT = Number(process.env.PORT) || 3000;
const GEMINI_MODEL = 'gemini-4-hydrogen';
const GEMINI_FAST_FALLBACK_MODEL = 'gemini-3.1-flash-lite';
const PRIMARY_ATTEMPT_TIMEOUT_MS = 12000;
const AI_TIMEOUT_MS = 25000;

const supabaseUrl = process.env.SUPABASE_URL?.trim();
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
const supabase =
  supabaseUrl && supabaseServiceRoleKey
    ? createClient(supabaseUrl, supabaseServiceRoleKey, {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      })
    : null;

interface GeminiRawAnalysis {
  clarityRating?: string;
  strengths?: string;
  improvementTip?: string;
  nextActivityId?: string;
  nextActivityReason?: string;
  earnedPoints?: number;
}

function enforceFeedbackWordLimit(params: {
  clarityRating: string;
  strengths: string;
  improvementTip: string;
  nextActivityId: string;
  nextActivityReason: string;
  earnedPoints: number;
}): AnalysisResult {
  const clarityRating = truncateToMaxWords(params.clarityRating, 14);
  const nextActivityReason = truncateToMaxWords(params.nextActivityReason, 18);
  const usedSoFar = countWords(clarityRating) + countWords(nextActivityReason);
  const remaining = Math.max(20, MAX_FEEDBACK_WORDS - usedSoFar);
  const strengthsLimit = Math.max(10, Math.ceil(remaining * 0.55));
  const tipLimit = Math.max(10, remaining - strengthsLimit);

  const strengths = truncateToMaxWords(params.strengths, strengthsLimit);
  const improvementTip = truncateToMaxWords(params.improvementTip, tipLimit);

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

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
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

async function saveAttempt(params: {
  activityId: string;
  childText: string;
  clarityRating: string;
  strengths: string;
  improvementTip: string;
  nextActivityId: string;
  earnedPoints: number;
  source: 'gemini' | 'fallback';
}): Promise<void> {
  if (!supabase) {
    throw new Error('Supabase server environment variables are not configured.');
  }

  const { error } = await supabase.from('attempts').insert({
    activity_id: params.activityId,
    child_text: params.childText,
    clarity_rating: params.clarityRating,
    strengths: params.strengths,
    improvement_tip: params.improvementTip,
    next_activity_id: params.nextActivityId,
    earned_points: params.earnedPoints,
    source: params.source,
  });

  if (error) {
    throw error;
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

async function startServer() {
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req, res) => {
    const hasGeminiKey = Boolean(getGeminiClient());
    res.json({
      ok: true,
      service: 'huka-api',
      model: GEMINI_MODEL,
      aiConfigured: hasGeminiKey,
    });
  });

  app.get('/api/scenes', (_req, res) => {
    res.json({ ok: true, scenes: SCENES_LIBRARY });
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

    // 5. Server-side Gemini client check
    const ai = getGeminiClient();
    if (!ai) {
      const errRes: AnalyzeAttemptApiResponse = {
        ok: false,
        errorCode: 'MISSING_API_KEY',
        message: 'مفتاح خدمة الذكاء الاصطناعي غير مضبوط على الخادم.',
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

    try {
      const generateWithModel = (
        modelName: string,
        thinkingLevel: ThinkingLevel,
        attemptSignal: AbortSignal,
      ) =>
        ai.models.generateContent({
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
            return generateWithModel(modelName, thinkingLevel, combined);
          }, timeoutMs);

        const isTransientOrTimeout = (err: unknown): boolean => {
          const status = (err as { status?: number })?.status;
          const msg = err instanceof Error ? err.message : '';
          const name = err instanceof Error ? err.name : '';
          return (
            status === 500 ||
            status === 503 ||
            msg === 'AI_TIMEOUT' ||
            name === 'AbortError'
          );
        };

        try {
          return await runModelAttempt(
            GEMINI_MODEL,
            ThinkingLevel.LOW,
            PRIMARY_ATTEMPT_TIMEOUT_MS,
          );
        } catch (firstErr) {
          if (overallSignal.aborted) {
            throw new Error('AI_TIMEOUT');
          }
          if (!isTransientOrTimeout(firstErr)) {
            throw firstErr;
          }

          const firstStatus = (firstErr as { status?: number })?.status;
          if (firstStatus === 500 || firstStatus === 503) {
            await new Promise((r) => setTimeout(r, 400));
            if (overallSignal.aborted) {
              throw new Error('AI_TIMEOUT');
            }
            try {
              return await runModelAttempt(
                GEMINI_MODEL,
                ThinkingLevel.LOW,
                PRIMARY_ATTEMPT_TIMEOUT_MS,
              );
            } catch (retryErr) {
              if (overallSignal.aborted) {
                throw new Error('AI_TIMEOUT');
              }
              if (!isTransientOrTimeout(retryErr)) {
                throw retryErr;
              }
            }
          }

          // Fallback to fast free-tier Gemini model when primary model is overloaded or slow
          return await runModelAttempt(
            GEMINI_FAST_FALLBACK_MODEL,
            ThinkingLevel.MINIMAL,
            PRIMARY_ATTEMPT_TIMEOUT_MS,
          );
        }
      };

      const response = await runWithTimeout(callGemini, AI_TIMEOUT_MS);

      const rawResponseText = (response.text ?? '').trim();
      if (!rawResponseText) {
        throw new Error('EMPTY_AI_RESPONSE');
      }

      const cleanedJsonText = rawResponseText
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/\s*```$/i, '')
        .trim();

      const parsed = JSON.parse(cleanedJsonText) as GeminiRawAnalysis;
      if (
        !parsed.clarityRating?.trim() ||
        !parsed.strengths?.trim() ||
        !parsed.improvementTip?.trim() ||
        !parsed.nextActivityReason?.trim()
      ) {
        throw new Error('MALFORMED_AI_RESPONSE');
      }

      const defaultNextScene = getRecommendedNextScene(scene);
      const parsedNextScene = parsed.nextActivityId
        ? getSceneById(parsed.nextActivityId.trim())
        : undefined;
      const safeNextActivityId = parsedNextScene ? parsedNextScene.id : defaultNextScene.id;

      const baselinePoints = calculateBaselinePoints(answerCheck.wordCount, scene.stage);
      const rawPoints = Number(parsed.earnedPoints);
      const safePoints = Number.isFinite(rawPoints)
        ? Math.max(15, Math.min(30, Math.round(rawPoints)))
        : baselinePoints;

      const normalizedAnalysis = enforceFeedbackWordLimit({
        clarityRating: parsed.clarityRating.trim(),
        strengths: parsed.strengths.trim(),
        improvementTip: parsed.improvementTip.trim(),
        nextActivityId: safeNextActivityId,
        nextActivityReason: parsed.nextActivityReason.trim(),
        earnedPoints: safePoints,
      });

      const okRes: AnalyzeAttemptApiResponse = {
        ok: true,
        analysis: normalizedAnalysis,
        wordCount: answerCheck.wordCount,
        promptPreview: fullPrompt,
      };

      void saveAttempt({
        activityId: scene.id,
        childText: answerText,
        clarityRating: normalizedAnalysis.clarityRating,
        strengths: normalizedAnalysis.strengths,
        improvementTip: normalizedAnalysis.improvementTip,
        nextActivityId: normalizedAnalysis.nextActivityId,
        earnedPoints: normalizedAnalysis.earnedPoints,
        source: 'gemini',
      }).catch((error: unknown) => {
        const message = error instanceof Error ? error.message : String(error);
        console.warn('[huka-api] Failed to save attempt:', message);
      });

      res.json(okRes);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'UNKNOWN_ERROR';
      const rawStatus =
        typeof (error as { status?: unknown })?.status === 'number'
          ? (error as { status: number }).status
          : undefined;
      const isTimeout =
        message === 'AI_TIMEOUT' ||
        (error instanceof Error && error.name === 'AbortError');

      console.warn('[huka-api] /api/analyze fallback trigger:', rawStatus ?? '', message.slice(0, 200));

      let userMessage = rawStatus
        ? `تعذر التحليل الذكي حالياً (رمز ${rawStatus}).`
        : 'تعذر الوصول إلى خدمة التحليل الذكي حالياً.';
      if (isTimeout) {
        userMessage = 'استغرق التحليل الذكي وقتاً أطول من المعتاد.';
      } else if (
        rawStatus === 403 ||
        rawStatus === 400 ||
        message.includes('PERMISSION_DENIED') ||
        message.includes('API_KEY_INVALID') ||
        message.includes('API key not valid')
      ) {
        userMessage = `يرجى التحقق من مفتاح Gemini API في Settings > Secrets (${rawStatus ?? 'Auth'}).`;
      } else if (rawStatus === 404 || message.includes('NOT_FOUND')) {
        userMessage = `النموذج المطلوب (${GEMINI_MODEL}) غير متاح حالياً (404).`;
      } else if (rawStatus === 429 || message.includes('RESOURCE_EXHAUSTED')) {
        userMessage = 'تم تجاوز حد الاستخدام المؤقت لخدمة الذكاء الاصطناعي (429).';
      }

      const isConfigurationError =
        rawStatus === 400 ||
        rawStatus === 403 ||
        message.includes('PERMISSION_DENIED') ||
        message.includes('API_KEY_INVALID') ||
        message.includes('API key not valid');
      const shouldUseFallback =
        !isConfigurationError &&
        (isTimeout ||
          rawStatus === undefined ||
          rawStatus === 404 ||
          rawStatus === 408 ||
          rawStatus === 429 ||
          (rawStatus !== undefined && rawStatus >= 500 && rawStatus < 600));

      if (shouldUseFallback) {
        const fallbackAnalysis = generateSafeFallbackAnalysis({
          childName: normalizedName,
          scene,
          answerText,
          reason: isTimeout
            ? 'AI_TIMEOUT'
            : rawStatus !== undefined
              ? `HTTP_${rawStatus}`
              : 'AI_UPSTREAM_ERROR',
        });
        const fallbackRes: AnalyzeAttemptApiResponse = {
          ok: true,
          analysis: fallbackAnalysis,
          wordCount: answerCheck.wordCount,
          promptPreview: fullPrompt,
        };

        void saveAttempt({
          activityId: scene.id,
          childText: answerText,
          clarityRating: fallbackAnalysis.clarityRating,
          strengths: fallbackAnalysis.strengths,
          improvementTip: fallbackAnalysis.improvementTip,
          nextActivityId: fallbackAnalysis.nextActivityId,
          earnedPoints: fallbackAnalysis.earnedPoints,
          source: 'fallback',
        }).catch((saveError: unknown) => {
          const saveMessage =
            saveError instanceof Error ? saveError.message : String(saveError);
          console.warn('[huka-api] Failed to save fallback attempt:', saveMessage);
        });

        res.json(fallbackRes);
        return;
      }

      const errRes: AnalyzeAttemptApiResponse = {
        ok: false,
        errorCode: isTimeout ? 'AI_TIMEOUT' : 'AI_UPSTREAM_ERROR',
        message: userMessage,
      };
      res.status(isTimeout ? 504 : 502).json(errRes);
    }
  });

  if (process.env.NODE_ENV !== 'production' && process.env.VERCEL !== '1') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (process.env.VERCEL !== '1') {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  if (process.env.VERCEL !== '1') {
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`Huka server running on http://0.0.0.0:${PORT}`);
    });
  }
}

export default app;

startServer();
