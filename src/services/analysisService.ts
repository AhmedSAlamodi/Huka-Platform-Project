import { getSceneById } from '../data/scenes.ts';
import { generateSafeFallbackAnalysis } from '../logic/fallback.ts';
import { appendAttemptToState } from '../logic/storage.ts';
import { validateChildAge, validateChildAnswer, validateChildName } from '../logic/validation.ts';
import type {
  AnalyzeAttemptApiResponse,
  AnalyzeAttemptRequest,
  ChildAttempt,
  HukaAppState,
  InputMethod,
} from '../types/huka.ts';

const CLIENT_TIMEOUT_MS = 28000;

export interface SubmitAttemptOutcome {
  ok: boolean;
  validationError?: string;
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

      let payload: AnalyzeAttemptApiResponse | null = null;
      try {
        payload = (await response.json()) as AnalyzeAttemptApiResponse;
      } catch {
        payload = null;
      }

      if (response.ok && payload && payload.ok) {
        analysis = payload.analysis;
        promptPreview = payload.promptPreview;
      } else {
        const reason =
          payload && !payload.ok
            ? payload.message
            : `استجابة غير مكتملة من الخادم (${response.status})`;
        analysis = generateSafeFallbackAnalysis({
          childName: nameCheck.normalizedName,
          scene,
          answerText: answerText.trim(),
          reason,
        });
      }
    } catch (error) {
      const isAbort = error instanceof Error && error.name === 'AbortError';
      analysis = generateSafeFallbackAnalysis({
        childName: nameCheck.normalizedName,
        scene,
        answerText: answerText.trim(),
        reason: isAbort
          ? 'انتهت مهلة انتظار الاستجابة من الذكاء الاصطناعي.'
          : 'تعذر الاتصال بالخادم، تم تفعيل البديل الآمن.',
      });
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
