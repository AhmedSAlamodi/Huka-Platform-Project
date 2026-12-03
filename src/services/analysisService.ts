import { getSceneById } from '../data/scenes.ts';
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

const CLIENT_TIMEOUT_MS = 65000;
const PROXY_WARMUP_RETRY_DELAYS_MS = [1500, 2500, 3500];

function isHtmlPayload(contentType: string, rawText: string): boolean {
  const lowerType = contentType.toLowerCase();
  const trimmed = rawText.trimStart().toLowerCase();
  return (
    lowerType.includes('text/html') ||
    trimmed.startsWith('<!doctype') ||
    trimmed.startsWith('<html')
  );
}

function waitWithSignal(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(new DOMException('Aborted', 'AbortError'));
      return;
    }
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(new DOMException('Aborted', 'AbortError'));
    };
    signal.addEventListener('abort', onAbort, { once: true });
  });
}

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
}): Promise<SubmitAttemptOutcome> {
  const { state, sceneId, answerText, inputMethod } = params;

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

    let response: Response | null = null;
    let contentType = '';
    let rawText = '';
    let payload: AnalyzeAttemptApiResponse | null = null;
    let transientAiRetryUsed = false;

    for (let attemptIdx = 0; attemptIdx <= PROXY_WARMUP_RETRY_DELAYS_MS.length; attemptIdx += 1) {
      response = await fetch('/api/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        signal: controller.signal,
        body: JSON.stringify(requestPayload),
      });

      contentType = response.headers.get('content-type') ?? '';
      rawText = await response.text();

      const isTransientWarmupHtml = isHtmlPayload(contentType, rawText);
      const isTransientGatewayStatus =
        (response.status === 502 || response.status === 503 || response.status === 504) &&
        !contentType.toLowerCase().includes('application/json');

      if (isTransientWarmupHtml || isTransientGatewayStatus) {
        if (attemptIdx < PROXY_WARMUP_RETRY_DELAYS_MS.length) {
          await waitWithSignal(PROXY_WARMUP_RETRY_DELAYS_MS[attemptIdx], controller.signal);
          continue;
        }
        return {
          ok: false,
          errorCode: 'SERVER_STARTING',
          validationError:
            'الخادم ما زال يجهّز الاتصال الآن، انتظر بضع ثوانٍ ثم اضغط «أرسل قصتي» مرة أخرى.',
        };
      }

      try {
        payload = rawText ? (JSON.parse(rawText) as AnalyzeAttemptApiResponse) : null;
      } catch {
        payload = null;
      }

      const isTransientUpstreamBusy =
        !response.ok &&
        payload &&
        !payload.ok &&
        (payload.errorCode === 'AI_UPSTREAM_ERROR' || payload.errorCode === 'AI_RATE_LIMITED') &&
        (response.status === 502 || response.status === 429);

      if (isTransientUpstreamBusy && !transientAiRetryUsed) {
        transientAiRetryUsed = true;
        await waitWithSignal(1800, controller.signal);
        continue;
      }

      break;
    }

    if (!response) {
      return {
        ok: false,
        errorCode: 'NETWORK_ERROR',
        validationError: 'تعذر الاتصال بالخادم. يرجى المحاولة مرة أخرى.',
      };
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
          : 'تعذر إكمال التحليل حالياً. انتظر لحظات ثم أعد المحاولة.';

      return {
        ok: false,
        errorCode,
        validationError: errorMessage,
      };
    }
  } catch (error) {
    const isAbort = error instanceof Error && error.name === 'AbortError';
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
    const contentType = response.headers.get('content-type') ?? '';
    const rawText = await response.text();
    if (!response.ok || isHtmlPayload(contentType, rawText)) {
      return { ok: false, attempts: [], supabaseConfigured: false };
    }
    const payload = rawText ? (JSON.parse(rawText) as GetAttemptsApiResponse) : null;
    if (!payload || !payload.ok || !Array.isArray(payload.attempts)) {
      return { ok: false, attempts: [], supabaseConfigured: false };
    }
    return payload;
  } catch {
    return { ok: false, attempts: [], supabaseConfigured: false };
  }
}
