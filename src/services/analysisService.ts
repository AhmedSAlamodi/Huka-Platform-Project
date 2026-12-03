import { getSceneById } from '../data/scenes.ts';
import { generateSafeFallbackAnalysis } from '../logic/fallback.ts';
import { appendAttemptToState } from '../logic/storage.ts';
import { validateChildAge, validateChildAnswer, validateChildName } from '../logic/validation.ts';
import type {
  AnalyzeAttemptApiResponse,
  AnalyzeAttemptRequest,
  ChildAttempt,
  GetAttemptsApiResponse,
  HukaAppState,
  InputMethod,
} from '../types/huka.ts';

const CLIENT_TIMEOUT_MS = 50000;

export interface SubmitAttemptOutcome {
  ok: boolean;
  validationError?: string;
  errorCode?: string;
  attempt?: ChildAttempt;
  nextState?: HukaAppState;
  promptPreview?: string;
}

export async function analyzeAndSaveAttempt(params: {
  state: HukaAppState;
  sceneId: string;
  answerText: string;
  inputMethod: InputMethod;
  simulateFailure?: boolean;
}): Promise<SubmitAttemptOutcome> {
  const { state, sceneId, answerText, inputMethod, simulateFailure = false } = params;

  const nameCheck = validateChildName(state.child.name);
  if (!nameCheck.isValid) {
    return { ok: false, validationError: nameCheck.message };
  }

  const ageCheck = validateChildAge(state.child.age);
  if (!ageCheck.isValid || ageCheck.normalizedAge === null) {
    return { ok: false, validationError: ageCheck.message };
  }

  const answerCheck = validateChildAnswer(answerText);
  if (!answerCheck.isValid) {
    return { ok: false, validationError: answerCheck.message };
  }

  const scene = getSceneById(sceneId);
  if (!scene) {
    return { ok: false, validationError: 'المشهد المختار غير متوفر.' };
  }

  let analysis;
  let promptPreview: string | undefined;

  if (simulateFailure) {
    analysis = generateSafeFallbackAnalysis({
      childName: nameCheck.normalizedName,
      scene,
      answerText: answerText.trim(),
      reason: 'محاكاة انقطاع الاتصال بالذكاء الاصطناعي',
    });
  } else {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), CLIENT_TIMEOUT_MS);

    try {
      const requestPayload: AnalyzeAttemptRequest = {
        age: ageCheck.normalizedAge,
        sceneId: scene.id,
        sceneTitle: scene.title,
        scenePrompt: scene.promptQuestion,
        text: answerText.trim(),
        childName: nameCheck.normalizedName,
        inputMethod,
      };

      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify(requestPayload),
      });

      const contentType = response.headers.get('content-type') ?? '';
      let payload: AnalyzeAttemptApiResponse | null = null;
      let rawText = '';
      try {
        rawText = await response.text();
        payload = rawText ? (JSON.parse(rawText) as AnalyzeAttemptApiResponse) : null;
      } catch (parseError) {
        console.error('[huka-client] Failed to parse JSON from /api/analyze', {
          status: response.status,
          contentType,
          error: parseError instanceof Error ? parseError.message : String(parseError),
          rawBodySnippet: rawText.slice(0, 400),
        });
        payload = null;
      }

      const hasCompleteAnalysis =
        Boolean(payload && payload.ok && payload.analysis) &&
        Boolean(payload && payload.ok && payload.analysis.clarityRating?.trim()) &&
        Boolean(payload && payload.ok && payload.analysis.strengths?.trim()) &&
        Boolean(payload && payload.ok && payload.analysis.improvementTip?.trim()) &&
        Boolean(payload && payload.ok && payload.analysis.nextActivityId?.trim()) &&
        Boolean(
          payload &&
            payload.ok &&
            Number.isFinite(payload.analysis.earnedPoints ?? payload.analysis.pointsAwarded),
        );

      if (response.ok && payload && payload.ok && hasCompleteAnalysis) {
        analysis = payload.analysis;
        promptPreview = payload.promptPreview;
      } else {
        const errorCode =
          payload && !payload.ok
            ? payload.errorCode
            : response.ok
              ? 'INCOMPLETE_RESPONSE'
              : 'HTTP_ERROR';
        const errorMessage =
          payload && !payload.ok
            ? payload.message
            : `استجابة غير مكتملة من الخادم (HTTP ${response.status})`;

        console.error('[huka-client] /api/analyze did not return a complete Gemini analysis:', {
          status: response.status,
          contentType,
          errorCode,
          message: errorMessage,
          payload,
          rawBodySnippet: payload ? undefined : rawText.slice(0, 400),
        });

        return {
          ok: false,
          errorCode,
          validationError: errorMessage,
        };
      }
    } catch (error) {
      const isAbort = error instanceof Error && error.name === 'AbortError';
      const errorMessage = error instanceof Error ? error.message : String(error);
      console.error('[huka-client] Network/timeout failure calling /api/analyze:', {
        isAbort,
        message: errorMessage,
      });

      return {
        ok: false,
        errorCode: isAbort ? 'AI_TIMEOUT' : 'NETWORK_ERROR',
        validationError: isAbort
          ? 'انتهت مهلة انتظار الاستجابة من الخادم. يرجى المحاولة مرة أخرى.'
          : 'تعذر الاتصال بالخادم عبر الشبكة. تحقق من الاتصال ثم أعد المحاولة.',
      };
    } finally {
      clearTimeout(timer);
    }
  }

  const attempt: ChildAttempt = {
    id: `attempt-${Date.now()}`,
    sceneId: scene.id,
    sceneTitle: scene.title,
    stage: scene.stage,
    inputMethod,
    text: answerText.trim(),
    wordCount: answerCheck.wordCount,
    createdAt: new Date().toISOString(),
    pointsEarned: analysis.earnedPoints ?? analysis.pointsAwarded,
    analysis,
  };

  const nextState = appendAttemptToState(state, attempt);

  return {
    ok: true,
    attempt,
    nextState,
    promptPreview,
  };
}

export async function fetchRemoteAttempts(): Promise<GetAttemptsApiResponse> {
  try {
    const response = await fetch('/api/attempts', {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) {
      console.warn('[huka-client] GET /api/attempts failed with status:', response.status);
      return { ok: false, attempts: [], supabaseConfigured: false };
    }
    const payload = (await response.json()) as GetAttemptsApiResponse;
    if (!payload || !payload.ok || !Array.isArray(payload.attempts)) {
      return { ok: false, attempts: [], supabaseConfigured: false };
    }
    return payload;
  } catch (error) {
    console.warn('[huka-client] Could not fetch /api/attempts:', error instanceof Error ? error.message : String(error));
    return { ok: false, attempts: [], supabaseConfigured: false };
  }
}
