import { useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Eye,
  Lightbulb,
  Loader2,
  Mic,
  MicOff,
  PenTool,
  Plus,
  Send,
  Sparkles,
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
  const [showExamples, setShowExamples] = useState(false);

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
  const minProgressPercent = Math.min(
    100,
    Math.round((liveWordCount / MIN_ANSWER_WORDS) * 100),
  );

  // Determine current active visual step (1: Observe, 2: Write/Speak, 3: Submit/Feedback)
  const activeStep = isSubmitting ? 3 : liveWordCount > 0 ? 2 : 1;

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

  const steps = [
    { id: 1, label: '1. تأمّل المشهد', icon: Eye },
    { id: 2, label: '2. اكتب أو سجّل وصفك', icon: PenTool },
    { id: 3, label: '3. استلم التشجيع والخطوة التالية', icon: Sparkles },
  ];

  const unitTitle = scene.unit === 1 ? 'الوحدة 1: التأسيس' : 'الوحدة 2: التطوير';

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6 animate-huka-enter">
      {/* Top Navigation & Unit/Lesson Context */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => {
            if (isListening) stopListening();
            onBackToLibrary();
          }}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/90 hover:bg-white border border-[#E7E2D8] hover:border-[#0284C7] text-xs sm:text-sm font-bold text-[#182230] shadow-xs transition-all cursor-pointer"
        >
          <ArrowRight className="w-4 h-4 text-[#0284C7]" aria-hidden="true" />
          <span>العودة إلى خارطة المغامرة</span>
        </button>

        <div className="inline-flex flex-wrap items-center gap-2 px-3.5 py-1.5 rounded-xl bg-white/90 border border-[#E7E2D8] text-xs sm:text-sm font-bold text-[#475569]">
          <span className={scene.unit === 1 ? 'text-[#0284C7]' : 'text-[#EA580C]'}>
            {unitTitle}
          </span>
          <span className="text-slate-300" aria-hidden="true">·</span>
          <span>الدرس {scene.unitOrder} من 5</span>
          <span className="text-slate-300" aria-hidden="true">·</span>
          <span className="text-[#182230]">{scene.stageLabel}</span>
        </div>
      </div>

      {/* 3-Step Guided Exercise Strip */}
      <div
        aria-label="خطوات التمرين"
        className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-white border border-[#E7E2D8] rounded-2xl p-3"
      >
        {steps.map((step) => {
          const Icon = step.icon;
          const isCurrent = activeStep === step.id;
          const isDone = activeStep > step.id || (step.id === 2 && answerValidation.isValid && !isSubmitting);
          return (
            <div
              key={step.id}
              className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-colors ${
                isCurrent
                  ? 'bg-[#EFF8FF] text-[#0369A1] border border-[#BAE6FD]'
                  : isDone
                    ? 'bg-[#ECFDF5] text-[#065F46] border border-emerald-200'
                    : 'bg-[#FAF8F4] text-[#475569] border border-transparent'
              }`}
            >
              {isDone && !isCurrent ? (
                <CheckCircle2 className="w-4 h-4 text-[#059669] shrink-0" aria-hidden="true" />
              ) : (
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
              )}
              <span className="truncate">{step.label}</span>
            </div>
          );
        })}
      </div>

      {/* Main Two-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Step 1: Observe the Scene */}
        <section className="lg:col-span-6 bg-white border border-[#E7E2D8] rounded-3xl overflow-hidden shadow-[0_6px_24px_rgba(24,34,48,0.03)]">
          <div className="aspect-[4/3] bg-[#F3EFE6]">
            <SceneArtwork scene={scene} />
          </div>

          <div className="p-5 sm:p-6 space-y-4">
            <div className="space-y-1.5">
              <div className="text-xs font-bold text-[#EA580C]">
                الخطوة الأولى · تأمّل التفاصيل
              </div>
              <h1 className="font-secondary text-2xl sm:text-3xl font-bold text-[#182230]">
                {scene.title}
              </h1>
              <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
                {scene.sceneDescription}
              </p>
            </div>

            <div className="rounded-2xl bg-[#EFF8FF] border border-[#BAE6FD] p-4 space-y-1.5">
              <div className="text-xs font-bold text-[#0369A1]">سؤال المشهد</div>
              <p className="text-sm sm:text-base font-bold text-[#182230] leading-relaxed">
                {scene.promptQuestion}
              </p>
            </div>

            {scene.vocabularyHint && (
              <div className="flex items-start gap-2.5 text-xs sm:text-sm text-[#475569] pt-1">
                <Lightbulb className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" aria-hidden="true" />
                <span>{scene.vocabularyHint}</span>
              </div>
            )}

            {scene.encouragingExamples && scene.encouragingExamples.length > 0 && (
              <div className="pt-2 border-t border-[#F3EFE6]">
                <button
                  type="button"
                  onClick={() => setShowExamples((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#0284C7] hover:text-[#0369A1] cursor-pointer"
                >
                  <span>{showExamples ? 'إخفاء بدايات مقترحة' : 'تحتاج فكرة للبداية؟ شاهد أمثلة'}</span>
                  {showExamples ? (
                    <ChevronUp className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>

                {showExamples && (
                  <ul className="mt-3 space-y-2 text-xs sm:text-sm text-[#475569] bg-[#FAF8F4] rounded-2xl p-3.5 border border-[#E7E2D8]">
                    {scene.encouragingExamples.map((example, idx) => (
                      <li key={idx} className="leading-relaxed">
                        • {example}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Step 2: Write or Dictate the Story */}
        <section className="lg:col-span-6 bg-white border border-[#E7E2D8] rounded-3xl p-5 sm:p-6 shadow-[0_6px_24px_rgba(24,34,48,0.03)] space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs font-bold text-[#0284C7]">
                الخطوة الثانية · عبّر بأسلوبك
              </div>
              <h2 className="font-secondary text-xl font-bold text-[#182230]">
                اكتب وصفك أو احكِه بصوتك
              </h2>
            </div>

            <button
              type="button"
              onClick={handleToggleVoice}
              disabled={isSubmitting}
              className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition-colors cursor-pointer shrink-0 ${
                isListening
                  ? 'bg-[#DC2626] hover:bg-red-700 text-white'
                  : 'bg-[#0284C7] hover:bg-[#0369A1] text-white'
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
          </div>

          {isListening && (
            <div className="rounded-2xl bg-[#EFF8FF] border border-[#BAE6FD] px-4 py-2.5 text-xs sm:text-sm text-[#0369A1] font-bold">
              جاري الاستماع الآن... {interimText ? `(${interimText})` : 'تحدّث بوضوح وسنكتب كلامك تلقائياً'}
            </div>
          )}

          {!isSpeechSupported && (
            <div className="rounded-2xl bg-[#FFFBEB] border border-amber-200 px-4 py-2.5 text-xs text-amber-900">
              المتصفح الحالي لا يدعم التسجيل الصوتي؛ يمكنك كتابة إجابتك مباشرة في المربع بالأسفل.
            </div>
          )}

          {speechErrorMessage && isSpeechSupported && (
            <div className="rounded-2xl bg-[#FFFBEB] border border-amber-200 px-4 py-2.5 text-xs text-amber-900">
              {speechErrorMessage}
            </div>
          )}

          {/* Helper Words */}
          <div className="space-y-2">
            <span className="block text-xs font-bold text-[#475569]">
              كلمات مساعدة (اضغط لإضافتها إلى نصّك):
            </span>
            <div className="flex flex-wrap gap-2">
              {scene.helperWords.map((word) => (
                <button
                  key={word}
                  type="button"
                  onClick={() => handleInsertHelperWord(word)}
                  disabled={isSubmitting}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-[#E7E2D8] bg-[#FAF8F4] hover:bg-[#EFF8FF] hover:border-[#0284C7] text-[#182230] text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5 text-[#0284C7]" aria-hidden="true" />
                  <span>{word}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Writing Area & Live Progress */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <textarea
              ref={textareaRef}
              id="child-story-input"
              aria-label="نص الوصف أو القصة"
              rows={7}
              value={answerText}
              onChange={(e) => {
                setAnswerText(e.target.value);
                setSubmitError('');
              }}
              disabled={isSubmitting}
              placeholder="اكتب 10 كلمات على الأقل تصف فيها ما تراه في المشهد..."
              className="w-full rounded-2xl border border-slate-300 bg-[#FAF8F4] p-4 text-base text-[#182230] leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#0284C7] focus:border-[#0284C7]"
            />

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold tabular-nums">
                <span className="text-[#475569]">
                  <strong className="text-[#182230]">{liveWordCount}</strong> / {MAX_ANSWER_WORDS} كلمة
                  <span className="mx-2 text-slate-300" aria-hidden="true">·</span>
                  <span>الإدخال: {inputMethod === 'voice' ? 'صوت' : 'كتابة'}</span>
                </span>

                <span
                  className={`inline-flex items-center gap-1 font-bold ${
                    answerValidation.isValid ? 'text-[#059669]' : 'text-[#D97706]'
                  }`}
                >
                  {answerValidation.isValid ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>جاهز للاستلام والتقييم</span>
                    </>
                  ) : (
                    <span>الهدف الأول: {MIN_ANSWER_WORDS} كلمات</span>
                  )}
                </span>
              </div>

              <div className="h-2 rounded-full bg-[#F3EFE6] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-200 ${
                    answerValidation.isValid ? 'bg-[#059669]' : 'bg-[#EA580C]'
                  }`}
                  style={{ width: `${minProgressPercent}%` }}
                />
              </div>
            </div>

            {showValidationGuidance && (
              <div
                role="status"
                className={`flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-xs sm:text-sm ${
                  submitError
                    ? 'bg-[#FEF2F2] border-red-200 text-red-900'
                    : 'bg-[#FFFBEB] border-amber-200 text-amber-900'
                }`}
              >
                <AlertCircle
                  className={`w-4 h-4 shrink-0 mt-0.5 ${
                    submitError ? 'text-[#DC2626]' : 'text-[#D97706]'
                  }`}
                  aria-hidden="true"
                />
                <span>{submitError || answerValidation.message}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#059669] hover:bg-emerald-700 disabled:opacity-60 text-white font-bold text-base transition-colors cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
                  <span>جاري قراءة إبداعك وتقييمه...</span>
                </>
              ) : (
                <>
                  <Send className="w-5 h-5" aria-hidden="true" />
                  <span>أرسل للتحليل والتشجيع</span>
                </>
              )}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
