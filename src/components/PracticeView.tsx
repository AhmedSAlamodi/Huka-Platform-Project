import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Check,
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
  RefreshCw,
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

function getDraftStorageKey(sceneId: string): string {
  return `huka_story_draft_v1_${sceneId}`;
}

function readSavedDraft(sceneId: string): string {
  try {
    return window.sessionStorage.getItem(getDraftStorageKey(sceneId)) ?? '';
  } catch {
    return '';
  }
}

function writeSavedDraft(sceneId: string, text: string) {
  try {
    if (text.trim()) {
      window.sessionStorage.setItem(getDraftStorageKey(sceneId), text);
    } else {
      window.sessionStorage.removeItem(getDraftStorageKey(sceneId));
    }
  } catch {
    // Ignore storage quota/restriction errors
  }
}

function clearSavedDraft(sceneId: string) {
  try {
    window.sessionStorage.removeItem(getDraftStorageKey(sceneId));
  } catch {
    // Ignore storage errors
  }
}

export function PracticeView({
  appState,
  scene,
  initialText = '',
  onBackToLibrary,
  onCompleteAttempt,
}: PracticeViewProps) {
  const [answerText, setAnswerText] = useState(() =>
    initialText ? initialText : readSavedDraft(scene.id),
  );
  const [inputMethod, setInputMethod] = useState<InputMethod>('text');
  const [hasAttemptedSubmit, setHasAttemptedSubmit] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [canRetrySubmit, setCanRetrySubmit] = useState(false);
  const [retryAttemptsCount, setRetryAttemptsCount] = useState(0);
  const [showExamples, setShowExamples] = useState(false);
  const [recentlyAddedWord, setRecentlyAddedWord] = useState<string | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const addedWordTimerRef = useRef<number | null>(null);

  useEffect(() => {
    writeSavedDraft(scene.id, answerText);
  }, [scene.id, answerText]);

  useEffect(() => {
    return () => {
      if (addedWordTimerRef.current !== null) {
        window.clearTimeout(addedWordTimerRef.current);
      }
    };
  }, []);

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
  const wordsRemainingForMin = Math.max(0, MIN_ANSWER_WORDS - liveWordCount);

  // Determine current active visual step (1: Observe, 2: Write/Speak, 3: Submit/Feedback)
  const activeStep = isSubmitting ? 3 : liveWordCount > 0 ? 2 : 1;

  function handleInsertHelperWord(word: string) {
    setAnswerText((prev) => {
      const trimmed = prev.trimEnd();
      return trimmed ? `${trimmed} ${word} ` : `${word} `;
    });
    setSubmitError('');
    setRecentlyAddedWord(word);
    if (addedWordTimerRef.current !== null) {
      window.clearTimeout(addedWordTimerRef.current);
    }
    addedWordTimerRef.current = window.setTimeout(() => {
      setRecentlyAddedWord(null);
    }, 1400);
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

  async function submitStory(isManualRetry = false) {
    if (isSubmitting) {
      return;
    }

    setHasAttemptedSubmit(true);
    setSubmitError('');
    setCanRetrySubmit(false);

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
        setCanRetrySubmit(Boolean(outcome.isRetryableError));
        if (isManualRetry) {
          setRetryAttemptsCount((prev) => prev + 1);
        }
        return;
      }

      clearSavedDraft(scene.id);
      setRetryAttemptsCount(0);
      onCompleteAttempt(outcome.nextState, outcome.attempt);
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await submitStory(false);
  }

  const showValidationGuidance =
    Boolean(submitError) ||
    (hasAttemptedSubmit && !answerValidation.isValid) ||
    (liveWordCount > 0 && liveWordCount < MIN_ANSWER_WORDS);

  const steps = [
    { id: 1, label: '1. تأمّل المشهد', icon: Eye },
    { id: 2, label: '2. اكتب أو سجّل قصتك', icon: PenTool },
    { id: 3, label: '3. استلم التشجيع', icon: Sparkles },
  ];

  const unitTitle = scene.unit === 1 ? 'الوحدة 1: التأسيس' : 'الوحدة 2: التطوير';

  return (
    <div className="relative overflow-x-clip">
      {/* Dedicated Warm Cream (#FFF9F0) Storybook Studio Backdrop scoped to PracticeView */}
      <div
        aria-hidden="true"
        className="fixed inset-0 -z-10 pointer-events-none bg-[#FFF9F0] overflow-hidden"
      >
        <div
          className="absolute -top-28 -right-24 w-[24rem] h-[24rem] sm:w-[34rem] sm:h-[34rem] rounded-full opacity-45 blur-3xl"
          style={{
            background:
              'radial-gradient(circle, rgba(244, 201, 93, 0.30) 0%, rgba(242, 124, 104, 0.12) 55%, transparent 78%)',
          }}
        />
        <div
          className="absolute top-1/3 -left-24 w-[22rem] h-[22rem] sm:w-[34rem] sm:h-[34rem] rounded-full opacity-40 blur-3xl"
          style={{
            background:
              'radial-gradient(circle, rgba(87, 153, 208, 0.28) 0%, rgba(114, 201, 166, 0.12) 55%, transparent 78%)',
          }}
        />
        <div
          className="absolute -bottom-24 right-1/4 w-[22rem] h-[22rem] rounded-full opacity-35 blur-3xl"
          style={{
            background:
              'radial-gradient(circle, rgba(114, 201, 166, 0.26) 0%, rgba(244, 201, 93, 0.10) 55%, transparent 78%)',
          }}
        />
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-5 pb-24 sm:py-8 space-y-5 sm:space-y-6 animate-huka-enter">
        {/* Top Navigation & Unit/Lesson Context */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              if (isListening) stopListening();
              onBackToLibrary();
            }}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-white/95 hover:bg-white border-2 border-[#26364A] text-xs sm:text-sm font-extrabold text-[#26364A] shadow-[0_3px_0_#26364A] hover:-translate-y-0.5 active:translate-y-0.5 active:shadow-[0_1px_0_#26364A] transition-all cursor-pointer"
          >
            <ArrowRight className="w-4 h-4 text-[#5799D0] stroke-[2.5]" aria-hidden="true" />
            <span>العودة إلى خارطة المغامرة</span>
          </button>

          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs sm:text-sm font-bold text-[#26364A]/80 tabular-nums">
            <span className={scene.unit === 1 ? 'text-[#5799D0]' : 'text-[#F27C68]'}>
              {unitTitle}
            </span>
            <span aria-hidden="true" className="text-[#26364A]/30">·</span>
            <span>الدرس {scene.unitOrder} من 5</span>
            <span aria-hidden="true" className="text-[#26364A]/30">·</span>
            <span className="text-[#26364A]">{scene.stageLabel}</span>
          </div>
        </div>

        {/* 3-Step Guided Exercise Strip */}
        <div
          aria-label="خطوات التمرين"
          className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3 bg-white/90 border-2 border-[#26364A] rounded-2xl sm:rounded-3xl p-2.5 sm:p-3 shadow-[0_6px_0_rgba(38,54,74,0.06)]"
        >
          {steps.map((step) => {
            const Icon = step.icon;
            const isCurrent = activeStep === step.id;
            const isDone =
              activeStep > step.id ||
              (step.id === 2 && answerValidation.isValid && !isSubmitting);
            return (
              <div
                key={step.id}
                className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold transition-all duration-200 ${
                  isCurrent
                    ? 'bg-[#F4C95D] text-[#26364A] border-2 border-[#26364A] shadow-[0_3px_0_#26364A]'
                    : isDone
                      ? 'bg-[#72C9A6]/35 text-[#26364A] border border-[#72C9A6]'
                      : 'bg-[#FFF9F0] text-[#26364A]/65 border border-transparent'
                }`}
              >
                <span
                  className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                    isCurrent
                      ? 'bg-[#FFF9F0] text-[#26364A] border border-[#26364A]'
                      : isDone
                        ? 'bg-[#72C9A6] text-[#26364A]'
                        : 'bg-[#26364A]/8 text-[#26364A]/60'
                  }`}
                >
                  {isDone && !isCurrent ? (
                    <CheckCircle2 className="w-4 h-4 stroke-[2.4]" aria-hidden="true" />
                  ) : (
                    <Icon className="w-4 h-4 stroke-[2.2]" aria-hidden="true" />
                  )}
                </span>
                <span className="truncate">{step.label}</span>
              </div>
            );
          })}
        </div>

        {/* Main Two-Column Storybook Studio Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-7 items-start">
          {/* Step 1: Observe the Scene (Dominant Educational Visual + Story Prompt) */}
          <section className="lg:col-span-6 space-y-5">
            {/* Sculpted Storybook Picture Frame */}
            <div className="relative pt-1 pb-2">
              <div
                aria-hidden="true"
                className="hidden sm:block absolute inset-x-3 top-4 -bottom-1 bg-[#F4C95D]/40 rounded-[2.25rem_1.25rem_2.5rem_1.5rem] -rotate-1"
              />
              <div className="relative z-10 overflow-hidden rounded-[1.75rem_1.25rem_2rem_1.35rem] sm:rounded-[2.15rem_1.35rem_2.35rem_1.5rem] border-2 border-[#26364A] bg-[#FFF9F0] shadow-[0_12px_28px_rgba(38,54,74,0.12)]">
                <div className="aspect-[16/11] sm:aspect-[4/3] w-full bg-[#FFF9F0]">
                  <SceneArtwork scene={scene} />
                </div>
              </div>
            </div>

            {/* Scene Title, Description & Engaging Question Box */}
            <div className="bg-white/95 border-2 border-[#26364A] rounded-[1.75rem_1.25rem_2rem_1.35rem] p-5 sm:p-6 shadow-[0_8px_0_rgba(38,54,74,0.06)] space-y-4">
              <div className="space-y-1.5">
                <div className="font-tagline text-xs sm:text-sm font-bold text-[#F27C68]">
                  الخطوة الأولى · تأمّل التفاصيل
                </div>
                <h1 className="font-secondary text-2xl sm:text-3xl font-bold text-[#26364A] leading-snug text-balance">
                  {scene.title}
                </h1>
                <p className="text-sm sm:text-base text-[#26364A]/85 leading-relaxed">
                  {scene.sceneDescription}
                </p>
              </div>

              {/* Engaging Child Question Visual Callout */}
              <div className="rounded-2xl bg-[#5799D0]/14 border-2 border-[#26364A] p-4 sm:p-5 space-y-2">
                <div className="flex items-center gap-2">
                  <span className="w-7 h-7 rounded-lg bg-[#5799D0] border border-[#26364A] flex items-center justify-center text-[#FFF9F0] shrink-0">
                    <BookOpen className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <span className="font-tagline text-xs sm:text-sm font-bold text-[#26364A]">
                    سؤال المشهد
                  </span>
                </div>
                <p className="text-sm sm:text-base font-extrabold text-[#26364A] leading-relaxed">
                  {scene.promptQuestion}
                </p>
              </div>

              {scene.vocabularyHint && (
                <div className="flex items-start gap-2.5 text-xs sm:text-sm text-[#26364A]/80 pt-0.5">
                  <span className="w-6 h-6 rounded-lg bg-[#F4C95D]/60 border border-[#26364A]/30 flex items-center justify-center shrink-0 mt-0.5">
                    <Lightbulb className="w-3.5 h-3.5 text-[#26364A]" aria-hidden="true" />
                  </span>
                  <span className="leading-relaxed">{scene.vocabularyHint}</span>
                </div>
              )}

              {scene.encouragingExamples && scene.encouragingExamples.length > 0 && (
                <div className="pt-2 border-t border-[#26364A]/10">
                  <button
                    type="button"
                    onClick={() => setShowExamples((prev) => !prev)}
                    className="min-h-[40px] inline-flex items-center gap-1.5 text-xs sm:text-sm font-extrabold text-[#5799D0] hover:text-[#26364A] transition-colors cursor-pointer"
                  >
                    <span>
                      {showExamples ? 'إخفاء الأمثلة' : 'تحتاج فكرة للبداية؟ شاهد أمثلة'}
                    </span>
                    {showExamples ? (
                      <ChevronUp className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>

                  {showExamples && (
                    <ul className="mt-2.5 space-y-2 text-xs sm:text-sm text-[#26364A]/85 bg-[#FFF9F0] rounded-2xl p-3.5 border border-[#26364A]/20 animate-huka-pop">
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

          {/* Step 2: Friendly Creative Writing & Voice Workspace */}
          <section className="lg:col-span-6 bg-white/95 border-2 border-[#26364A] rounded-[1.75rem_1.25rem_2rem_1.35rem] p-5 sm:p-6 shadow-[0_10px_0_rgba(38,54,74,0.08)] space-y-5">
            {/* Workspace Heading & Clear Voice/Text Discovery */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="font-tagline text-xs sm:text-sm font-bold text-[#5799D0]">
                  الخطوة الثانية · عبّر بأسلوبك
                </div>
                <h2 className="font-secondary text-xl sm:text-2xl font-bold text-[#26364A]">
                  اكتب وصفك أو احكِه بصوتك
                </h2>
              </div>

              <button
                type="button"
                onClick={handleToggleVoice}
                disabled={isSubmitting}
                className={`min-h-[48px] inline-flex items-center justify-center gap-2.5 px-4 py-2.5 rounded-2xl border-2 border-[#26364A] font-extrabold text-xs sm:text-sm transition-all cursor-pointer shrink-0 ${
                  isListening
                    ? 'bg-[#F27C68] text-[#26364A] shadow-[0_4px_0_#26364A]'
                    : 'bg-[#FFF9F0] hover:bg-[#5799D0]/18 text-[#26364A] shadow-[0_4px_0_#26364A] hover:-translate-y-0.5 active:translate-y-0.5 active:shadow-[0_1px_0_#26364A]'
                }`}
              >
                <span
                  className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                    isListening
                      ? 'bg-[#26364A] text-[#FFF9F0] animate-pulse'
                      : 'bg-[#5799D0] text-[#FFF9F0]'
                  }`}
                >
                  {isListening ? (
                    <MicOff className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <Mic className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                </span>
                <span>{isListening ? 'إيقاف التسجيل' : 'التسجيل الصوتي'}</span>
              </button>
            </div>

            {/* Friendly Recording Animation Banner */}
            {isListening && (
              <div
                role="status"
                className="rounded-2xl bg-[#F27C68]/15 border-2 border-[#F27C68] px-4 py-3 text-xs sm:text-sm text-[#26364A] font-bold flex items-center gap-3 animate-huka-pop"
              >
                <span className="relative flex h-3.5 w-3.5 shrink-0" aria-hidden="true">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#F27C68] opacity-75" />
                  <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-[#F27C68] border border-[#26364A]" />
                </span>
                <span className="leading-relaxed">
                  جاري الاستماع الآن…{' '}
                  {interimText
                    ? `(${interimText})`
                    : 'تحدّث بوضوح وسنكتب كلامك تلقائياً في قصتك'}
                </span>
              </div>
            )}

            {!isSpeechSupported && (
              <div className="rounded-2xl bg-[#F4C95D]/25 border border-[#26364A]/25 px-4 py-2.5 text-xs font-medium text-[#26364A]">
                التسجيل الصوتي غير متاح في هذا المتصفح؛ يمكنك كتابة قصتك مباشرة في المربع بالأسفل.
              </div>
            )}

            {speechErrorMessage && isSpeechSupported && (
              <div className="rounded-2xl bg-[#F4C95D]/30 border border-[#26364A]/30 px-4 py-2.5 text-xs font-semibold text-[#26364A]">
                {speechErrorMessage}
              </div>
            )}

            {/* Interactive Helper Words Palette */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs sm:text-sm font-bold text-[#26364A]">
                  كلمات تساعدك (اضغط لإضافتها إلى قصتك):
                </span>
                {recentlyAddedWord && (
                  <span
                    role="status"
                    className="font-tagline text-xs font-bold text-[#1D7A59] animate-huka-pop"
                  >
                    أُضيفت «{recentlyAddedWord}» ✓
                  </span>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                {scene.helperWords.map((word) => {
                  const isUsed = answerText.includes(word);
                  const isJustAdded = recentlyAddedWord === word;
                  return (
                    <button
                      key={word}
                      type="button"
                      onClick={() => handleInsertHelperWord(word)}
                      disabled={isSubmitting}
                      className={`min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border-2 text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                        isJustAdded
                          ? 'bg-[#72C9A6] border-[#26364A] text-[#26364A] scale-[1.04] shadow-[0_3px_0_#26364A]'
                          : isUsed
                            ? 'bg-[#72C9A6]/35 border-[#26364A]/45 text-[#26364A]'
                            : 'bg-[#FFF9F0] border-[#26364A]/20 hover:bg-[#F4C95D]/40 hover:border-[#26364A] hover:-translate-y-0.5 active:translate-y-0 text-[#26364A]'
                      }`}
                    >
                      {isUsed ? (
                        <Check className="w-3.5 h-3.5 text-[#1D7A59] stroke-[2.8]" aria-hidden="true" />
                      ) : (
                        <Plus className="w-3.5 h-3.5 text-[#5799D0] stroke-[2.6]" aria-hidden="true" />
                      )}
                      <span>{word}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Creative Writing Notebook Area & 10-Word Progress Indicator */}
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-[#26364A]/70">
                  <label htmlFor="child-story-input" className="text-[#26364A]">
                    مساحة كتابة القصة
                  </label>
                  <span>
                    طريقة الإدخال: {inputMethod === 'voice' ? 'صوت + كتابة' : 'كتابة'}
                  </span>
                </div>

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
                  placeholder="ابدأ بوصف الألوان والشخصيات وما يحدث في الصورة… (10 كلمات على الأقل)"
                  className="w-full rounded-2xl border-2 border-[#26364A]/25 bg-[#FFF9F0] focus:bg-white focus:border-[#5799D0] p-4 text-base text-[#26364A] leading-[1.85] placeholder:text-[#26364A]/40 focus:outline-none transition-colors"
                />
              </div>

              {/* Word Counter & 10-Word Progress Bar */}
              <div className="rounded-2xl bg-[#FFF9F0] border border-[#26364A]/15 p-3.5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm font-bold tabular-nums">
                  <span className="text-[#26364A]/80">
                    <strong className="text-base text-[#26364A]">{liveWordCount}</strong> /{' '}
                    {MAX_ANSWER_WORDS} كلمة
                  </span>

                  <span
                    className={`inline-flex items-center gap-1.5 font-extrabold ${
                      answerValidation.isValid ? 'text-[#1D7A59]' : 'text-[#C94B37]'
                    }`}
                  >
                    {answerValidation.isValid ? (
                      <>
                        <CheckCircle2 className="w-4 h-4 text-[#1D7A59]" aria-hidden="true" />
                        <span>ممتاز! قصتك جاهزة للإرسال</span>
                      </>
                    ) : liveWordCount > 0 ? (
                      <span>
                        متبقي {wordsRemainingForMin}{' '}
                        {wordsRemainingForMin === 1 ? 'كلمة' : wordsRemainingForMin <= 10 ? 'كلمات' : 'كلمة'}{' '}
                        للوصول إلى {MIN_ANSWER_WORDS}
                      </span>
                    ) : (
                      <span>الهدف الأول: {MIN_ANSWER_WORDS} كلمات</span>
                    )}
                  </span>
                </div>

                <div className="h-3 rounded-full bg-white border border-[#26364A]/20 overflow-hidden p-0.5">
                  <div
                    className={`h-full rounded-full transition-all duration-200 ${
                      answerValidation.isValid
                        ? 'bg-[#72C9A6]'
                        : liveWordCount >= 5
                          ? 'bg-[#F4C95D]'
                          : 'bg-[#F27C68]'
                    }`}
                    style={{ width: `${Math.max(minProgressPercent, liveWordCount > 0 ? 6 : 0)}%` }}
                  />
                </div>
              </div>

              {showValidationGuidance && (
                <div
                  role="status"
                  className={`rounded-2xl border-2 px-4 py-3.5 text-xs sm:text-sm font-bold animate-huka-pop space-y-3 ${
                    submitError
                      ? 'bg-[#FFF9F0] border-[#F27C68] text-[#26364A] shadow-[0_4px_0_rgba(242,124,104,0.25)]'
                      : 'bg-[#F4C95D]/30 border-[#26364A]/35 text-[#26364A]'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <AlertCircle
                      className={`w-4 h-4 shrink-0 mt-0.5 ${
                        submitError ? 'text-[#C94B37]' : 'text-[#26364A]'
                      }`}
                      aria-hidden="true"
                    />
                    <div className="space-y-1 flex-1">
                      {submitError && canRetrySubmit && (
                        <p className="font-extrabold text-[#26364A]">
                          لا تقلق! نص قصتك محفوظ بالكامل ولن يضيع.
                        </p>
                      )}
                      <p className="leading-relaxed">
                        {submitError || answerValidation.message}
                      </p>
                      {submitError && canRetrySubmit && retryAttemptsCount >= 1 && (
                        <p className="text-xs font-semibold text-[#26364A]/75 leading-relaxed">
                          ما زال الخادم مزدحماً في هذه اللحظة؛ يمكنك الانتظار بضع ثوانٍ ثم الضغط على «إعادة الإرسال».
                        </p>
                      )}
                    </div>
                  </div>

                  {submitError && canRetrySubmit && (
                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      <button
                        type="button"
                        onClick={() => void submitStory(true)}
                        disabled={isSubmitting}
                        className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[#F4C95D] hover:bg-[#ecc04e] text-[#26364A] border-2 border-[#26364A] font-extrabold text-xs sm:text-sm shadow-[0_3px_0_#26364A] hover:-translate-y-0.5 active:translate-y-0.5 active:shadow-[0_1px_0_#26364A] transition-all cursor-pointer disabled:opacity-60"
                      >
                        <RefreshCw className="w-4 h-4 stroke-[2.4]" aria-hidden="true" />
                        <span>إعادة الإرسال الآن</span>
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Prominent Encouraging Submission Button */}
              <button
                type="submit"
                disabled={isSubmitting}
                className={`w-full min-h-[56px] inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-2xl border-2 border-[#26364A] text-[#26364A] font-extrabold text-base sm:text-lg shadow-[0_6px_0_#26364A] hover:-translate-y-0.5 hover:shadow-[0_8px_0_#26364A] active:translate-y-1 active:shadow-[0_2px_0_#26364A] disabled:opacity-65 disabled:translate-y-0 transition-all cursor-pointer ${
                  answerValidation.isValid
                    ? 'bg-[#72C9A6] hover:bg-[#5eb995]'
                    : 'bg-[#F27C68] hover:bg-[#ea6953]'
                }`}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
                    <span>نقرأ قصتك الآن…</span>
                  </>
                ) : (
                  <>
                    <Send className="w-5 h-5 stroke-[2.4]" aria-hidden="true" />
                    <span>أرسل قصتي</span>
                  </>
                )}
              </button>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
}
