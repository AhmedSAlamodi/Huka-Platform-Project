import { useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Mic,
  MicOff,
  Plus,
  Send,
} from 'lucide-react';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition.ts';
import {
  MAX_ANSWER_WORDS,
  MIN_ANSWER_WORDS,
  countWords,
  validateChildAnswer,
} from '../logic/validation.ts';
import { analyzeAndSaveAttempt } from '../services/analysisService.ts';
import type { ChildAttempt, HukaAppState, InputMethod, SceneActivity } from '../types/huka.ts';
import { SceneArtwork } from './SceneArtwork.tsx';

interface PracticeViewProps {
  appState: HukaAppState;
  scene: SceneActivity;
  initialText?: string;
  onBackToLibrary: () => void;
  onCompleteAttempt: (nextState: HukaAppState, attempt: ChildAttempt) => void;
}

export function PracticeView({
  appState,
  scene,
  initialText = '',
  onBackToLibrary,
  onCompleteAttempt,
}: PracticeViewProps) {
  const [answerText, setAnswerText] = useState(initialText);
  const [inputMethod, setInputMethod] = useState<InputMethod>('text');
  const [hasAttemptedSubmit, setHasAttemptedSubmit] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const {
    isSupported: isSpeechSupported,
    isListening,
    interimText,
    errorMessage: speechErrorMessage,
    startListening,
    stopListening,
    clearError: clearSpeechError,
  } = useSpeechRecognition((transcript) => {
    setInputMethod('voice');
    setAnswerText((prev) => {
      const trimmed = prev.trimEnd();
      return trimmed ? `${trimmed} ${transcript}` : transcript;
    });
    setSubmitError('');
  });

  const liveWordCount = countWords(answerText);
  const answerValidation = validateChildAnswer(answerText);

  function handleInsertHelperWord(word: string) {
    setAnswerText((prev) => {
      const trimmed = prev.trimEnd();
      return trimmed ? `${trimmed} ${word} ` : `${word} `;
    });
    setSubmitError('');
    textareaRef.current?.focus();
  }

  function handleToggleVoice() {
    clearSpeechError();
    if (isListening) {
      stopListening();
    } else {
      setInputMethod('voice');
      startListening();
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setHasAttemptedSubmit(true);
    setSubmitError('');

    if (isListening) {
      stopListening();
    }

    if (!answerValidation.isValid) {
      setSubmitError(answerValidation.message);
      textareaRef.current?.focus();
      return;
    }

    setIsSubmitting(true);
    try {
      const outcome = await analyzeAndSaveAttempt({
        state: appState,
        sceneId: scene.id,
        answerText,
        inputMethod,
      });

      if (!outcome.ok || !outcome.attempt || !outcome.nextState) {
        setSubmitError(outcome.validationError ?? 'تحقق من إجابتك ثم أعد المحاولة.');
        return;
      }

      onCompleteAttempt(outcome.nextState, outcome.attempt);
    } finally {
      setIsSubmitting(false);
    }
  }

  const showValidationGuidance =
    Boolean(submitError) ||
    (hasAttemptedSubmit && !answerValidation.isValid) ||
    (liveWordCount > 0 && liveWordCount < MIN_ANSWER_WORDS);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-5">
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => {
            if (isListening) stopListening();
            onBackToLibrary();
          }}
          className="inline-flex items-center gap-2 text-sm font-bold text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
        >
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
          <span>العودة للمشاهد</span>
        </button>

        <span className="text-xs sm:text-sm font-semibold text-slate-500">
          المرحلة {scene.stage} · {scene.stageLabel}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Scene Prompt & Visual */}
        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
          <div className="aspect-[4/3] bg-slate-100">
            <SceneArtwork scene={scene} />
          </div>
          <div className="p-5 sm:p-6 space-y-2">
            <h1 className="font-secondary text-2xl font-bold text-slate-900">
              {scene.title}
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              {scene.sceneDescription}
            </p>
            <p className="text-base font-bold text-[#0EA5E9] pt-1">
              {scene.promptQuestion}
            </p>
          </div>
        </section>

        {/* Attempt Workspace */}
        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm space-y-4">
          {/* Voice Recording Button */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleToggleVoice}
              disabled={isSubmitting}
              className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-bold text-sm transition-colors cursor-pointer ${
                isListening
                  ? 'bg-rose-600 hover:bg-rose-700 text-white'
                  : 'bg-[#0EA5E9] hover:bg-sky-600 text-white'
              }`}
            >
              {isListening ? (
                <>
                  <MicOff className="w-4 h-4" aria-hidden="true" />
                  <span>إيقاف التسجيل</span>
                </>
              ) : (
                <>
                  <Mic className="w-4 h-4" aria-hidden="true" />
                  <span>التسجيل الصوتي</span>
                </>
              )}
            </button>

            <span className="text-xs font-semibold text-slate-500">
              طريقة الإدخال: {inputMethod === 'voice' ? 'صوت' : 'كتابة'}
            </span>
          </div>

          {isListening && (
            <div className="rounded-xl bg-sky-50 border border-sky-200 px-3.5 py-2 text-xs sm:text-sm text-sky-900 font-bold">
              جاري الاستماع... {interimText ? `(${interimText})` : 'تحدّث بوضوح'}
            </div>
          )}

          {!isSpeechSupported && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2 text-xs text-amber-900">
              المتصفح لا يدعم التسجيل الصوتي؛ اكتب إجابتك في المربع بالأسفل.
            </div>
          )}

          {speechErrorMessage && isSpeechSupported && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2 text-xs text-amber-900">
              {speechErrorMessage}
            </div>
          )}

          {/* Helper Words */}
          <div className="space-y-1.5">
            <span className="block text-xs font-bold text-slate-600">كلمات مساعدة:</span>
            <div className="flex flex-wrap gap-1.5">
              {scene.helperWords.map((word) => (
                <button
                  key={word}
                  type="button"
                  onClick={() => handleInsertHelperWord(word)}
                  disabled={isSubmitting}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl border border-slate-200 bg-[#FFFDF9] hover:bg-sky-50 hover:border-[#0EA5E9] text-slate-800 text-xs sm:text-sm font-medium transition-colors cursor-pointer"
                >
                  <Plus className="w-3 h-3 text-[#0EA5E9]" aria-hidden="true" />
                  <span>{word}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Writing Area & Live Counter */}
          <form onSubmit={handleSubmit} className="space-y-3">
            <textarea
              ref={textareaRef}
              id="child-story-input"
              aria-label="نص الوصف أو القصة"
              rows={6}
              value={answerText}
              onChange={(e) => {
                setAnswerText(e.target.value);
                setSubmitError('');
              }}
              disabled={isSubmitting}
              placeholder="اكتب 10 كلمات على الأقل تصف فيها المشهد..."
              className="w-full rounded-xl border border-slate-300 bg-[#FFFDF9] p-4 text-base text-slate-900 leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#0EA5E9] focus:border-[#0EA5E9]"
            />

            <div className="flex items-center justify-between text-xs font-semibold tabular-nums">
              <span className="text-slate-600">
                <strong className="text-slate-900">{liveWordCount}</strong> / {MAX_ANSWER_WORDS} كلمة
              </span>
              <span
                className={`inline-flex items-center gap-1 font-bold ${
                  answerValidation.isValid ? 'text-[#10B981]' : 'text-[#F97316]'
                }`}
              >
                {answerValidation.isValid ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>جاهز للإرسال</span>
                  </>
                ) : (
                  <span>الحد الأدنى: {MIN_ANSWER_WORDS} كلمات</span>
                )}
              </span>
            </div>

            {showValidationGuidance && (
              <div
                role="status"
                className="flex items-start gap-2 rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs sm:text-sm text-amber-900"
              >
                <AlertCircle className="w-4 h-4 text-[#F97316] shrink-0 mt-0.5" aria-hidden="true" />
                <span>{submitError || answerValidation.message}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#10B981] hover:bg-emerald-600 disabled:opacity-60 text-white font-bold text-base transition-colors cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
                  <span>جاري التحليل...</span>
                </>
              ) : (
                <>
                  <Send className="w-5 h-5" aria-hidden="true" />
                  <span>إرسال للتحليل</span>
                </>
              )}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
