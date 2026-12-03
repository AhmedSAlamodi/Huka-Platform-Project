import {
  ArrowLeft,
  Award,
  BookOpen,
  CheckCircle2,
  Compass,
  Edit3,
  Info,
  Lightbulb,
  Map,
  Quote,
  Sparkles,
  Star,
  Trophy,
  UserCheck,
} from 'lucide-react';
import { SCENES_LIBRARY } from '../data/scenes.ts';
import { getNextUnlockedSceneAfter } from '../logic/progress.ts';
import type { ChildAttempt, SceneActivity } from '../types/huka.ts';
import { SceneArtwork } from './SceneArtwork.tsx';

interface FeedbackViewProps {
  attempt: ChildAttempt;
  childName: string;
  completedSceneIds: string[];
  onImproveAttempt: () => void;
  onOpenNextScene: (scene: SceneActivity) => void;
  onBackToMap: () => void;
  onOpenParentDashboard: () => void;
}

export function FeedbackView({
  attempt,
  childName,
  completedSceneIds,
  onImproveAttempt,
  onOpenNextScene,
  onBackToMap,
  onOpenParentDashboard,
}: FeedbackViewProps) {
  const { analysis } = attempt;
  const nextUnlockedScene = getNextUnlockedSceneAfter(
    SCENES_LIBRARY,
    attempt.sceneId,
    completedSceneIds,
  );
  const allLessonsCompleted = completedSceneIds.length >= SCENES_LIBRARY.length;
  const justUnlockedUnit2 =
    nextUnlockedScene?.unit === 2 && nextUnlockedScene?.unitOrder === 1;
  const points = analysis.earnedPoints ?? attempt.pointsEarned;
  const completedCount = completedSceneIds.length;
  const totalLessonsCount = SCENES_LIBRARY.length;

  return (
    <div className="relative overflow-x-clip">
      {/* Scoped Warm Cream (#FFF9F0) Storybook Celebration Backdrop */}
      <div
        aria-hidden="true"
        className="fixed inset-0 -z-10 pointer-events-none bg-[#FFF9F0] overflow-hidden"
      >
        <div
          className="absolute -top-24 right-1/4 w-[24rem] h-[24rem] sm:w-[36rem] sm:h-[36rem] rounded-full opacity-50 blur-3xl"
          style={{
            background:
              'radial-gradient(circle, rgba(244, 201, 93, 0.34) 0%, rgba(242, 124, 104, 0.14) 55%, transparent 78%)',
          }}
        />
        <div
          className="absolute top-1/3 -left-24 w-[22rem] h-[22rem] sm:w-[34rem] sm:h-[34rem] rounded-full opacity-45 blur-3xl"
          style={{
            background:
              'radial-gradient(circle, rgba(114, 201, 166, 0.28) 0%, rgba(87, 153, 208, 0.14) 55%, transparent 78%)',
          }}
        />
        <div
          className="absolute -bottom-24 right-1/3 w-[22rem] h-[22rem] rounded-full opacity-40 blur-3xl"
          style={{
            background:
              'radial-gradient(circle, rgba(87, 153, 208, 0.26) 0%, rgba(244, 201, 93, 0.12) 55%, transparent 78%)',
          }}
        />
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-6 pb-24 sm:py-10 space-y-6 sm:space-y-7 animate-huka-enter">
        {/* 1. Hero Achievement & Celebration Banner */}
        <section className="relative bg-white/95 border-2 border-[#26364A] rounded-[2rem_1.35rem_2.25rem_1.5rem] p-5 sm:p-8 shadow-[0_10px_0_rgba(38,54,74,0.08)] overflow-hidden">
          {/* Subtle Decorative Storybook Celebration Confetti Accents */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-4 left-6 hidden sm:flex items-center gap-3 opacity-80"
          >
            <Star className="w-4 h-4 text-[#F4C95D] fill-[#F4C95D] animate-huka-float" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#72C9A6] border border-[#26364A]/40" />
            <span className="w-2 h-2 rotate-45 bg-[#F27C68] border border-[#26364A]/40" />
          </div>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            {/* Editorial Praise & Headline */}
            <div className="space-y-3 min-w-0 flex-1">
              <div className="inline-flex items-center gap-2 font-tagline text-xs sm:text-sm font-bold text-[#1D7A59]">
                <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5 text-[#1D7A59] shrink-0" aria-hidden="true" />
                <span>أحسنت يا {childName}! حفظنا قصتك وفتحنا لك الخطوة التالية</span>
              </div>

              <h1 className="font-secondary text-2xl sm:text-3xl lg:text-[2.15rem] font-bold text-[#26364A] leading-snug text-balance">
                {analysis.clarityRating || analysis.ideaClarity}
              </h1>

              {/* Unboxed Clean Metadata */}
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm font-bold text-[#26364A]/75 tabular-nums">
                <span className="text-[#26364A]">{attempt.sceneTitle}</span>
                <span aria-hidden="true" className="text-[#26364A]/30">·</span>
                <span>{attempt.wordCount} كلمة</span>
                <span aria-hidden="true" className="text-[#26364A]/30">·</span>
                <span>{attempt.inputMethod === 'voice' ? 'إملاء صوتي' : 'كتابة'}</span>
                <span aria-hidden="true" className="text-[#26364A]/30">·</span>
                <span className="text-[#2B6EA8]">
                  أتممت {completedCount} من {totalLessonsCount} دروس
                </span>
              </div>

              {justUnlockedUnit2 && (
                <div className="inline-flex items-center gap-2 pt-1 font-tagline text-xs sm:text-sm font-bold text-[#C94B37] animate-huka-pop">
                  <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>إنجاز رائع! فتحت الآن مغامرات الوحدة الثانية</span>
                </div>
              )}
            </div>

            {/* Exciting Points Medal Spotlight */}
            <div className="relative shrink-0 self-stretch sm:self-center md:self-auto">
              <div className="relative bg-[#F4C95D] border-2 border-[#26364A] rounded-[1.5rem_1.1rem_1.65rem_1.2rem] px-6 py-4 sm:px-7 sm:py-5 shadow-[0_6px_0_#26364A] text-center flex md:flex-col items-center justify-center gap-3 md:gap-1.5 sm:-rotate-1 animate-huka-pop">
                <div className="w-11 h-11 rounded-2xl bg-[#FFF9F0] border-2 border-[#26364A] flex items-center justify-center text-[#26364A] shadow-[0_2px_0_#26364A] shrink-0">
                  <Award className="w-6 h-6 text-[#F27C68] stroke-[2.4]" aria-hidden="true" />
                </div>
                <div className="text-right md:text-center">
                  <div className="font-secondary text-3xl sm:text-4xl font-bold text-[#26364A] leading-none tabular-nums">
                    +{points}
                  </div>
                  <div className="text-xs sm:text-sm font-extrabold text-[#26364A]/85 mt-1">
                    نقطة مكتسبة
                  </div>
                </div>
              </div>
            </div>
          </div>

          {analysis.usedFallback && (
            <div className="mt-5 flex items-start sm:items-center gap-2.5 rounded-2xl bg-[#5799D0]/14 border-2 border-[#5799D0]/45 px-4 py-3 text-xs sm:text-sm font-semibold text-[#26364A]">
              <Info className="w-4 h-4 text-[#2B6EA8] shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
              <span>
                <strong>تشجيع سريع:</strong> تم حفظ قصتك بنجاح وإعداد التقييم المبدئي لك.
              </span>
            </div>
          )}
        </section>

        {/* 2. Friendly Educational Feedback: Strengths & Improvement Tip */}
        <section
          aria-label="التقييم والتطوير"
          className="grid grid-cols-1 md:grid-cols-2 gap-5"
        >
          {/* Strengths Callout */}
          <div className="bg-[#72C9A6]/20 border-2 border-[#26364A] rounded-[1.75rem_1.25rem_2rem_1.35rem] p-5 sm:p-6 shadow-[0_8px_0_rgba(38,54,74,0.06)] flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-xl bg-[#72C9A6] border-2 border-[#26364A] flex items-center justify-center text-[#26364A] shadow-[0_3px_0_#26364A] shrink-0">
                <Sparkles className="w-5 h-5 stroke-[2.2]" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-secondary text-lg sm:text-xl font-bold text-[#26364A]">
                  نقطة جميلة في كتابتك
                </h2>
                <p className="font-tagline text-xs font-bold text-[#1D7A59]">
                  ما ميّز قصتك اليوم
                </p>
              </div>
            </div>

            <p className="text-sm sm:text-base font-medium text-[#26364A] leading-[1.85]">
              {analysis.strengths || analysis.strengthsAndImprovement}
            </p>
          </div>

          {/* Friendly Improvement Tip Callout */}
          <div className="bg-[#F4C95D]/24 border-2 border-[#26364A] rounded-[1.25rem_1.75rem_1.35rem_2rem] p-5 sm:p-6 shadow-[0_8px_0_rgba(38,54,74,0.06)] flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-xl bg-[#F4C95D] border-2 border-[#26364A] flex items-center justify-center text-[#26364A] shadow-[0_3px_0_#26364A] shrink-0">
                <Lightbulb className="w-5 h-5 stroke-[2.2]" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-secondary text-lg sm:text-xl font-bold text-[#26364A]">
                  فكرة لتطوير قصتك أكثر
                </h2>
                <p className="font-tagline text-xs font-bold text-[#8A5A00]">
                  لمسة إضافية تصنع فرقاً جميلاً
                </p>
              </div>
            </div>

            <p className="text-sm sm:text-base font-medium text-[#26364A] leading-[1.85]">
              {analysis.improvementTip || analysis.strengthsAndImprovement}
            </p>
          </div>
        </section>

        {/* 3. Child's Submitted Story Showcase */}
        <section className="bg-white/95 border-2 border-[#26364A] rounded-[1.75rem_1.25rem_2rem_1.35rem] p-5 sm:p-7 shadow-[0_8px_0_rgba(38,54,74,0.06)] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-xl bg-[#5799D0] border-2 border-[#26364A] flex items-center justify-center text-[#FFF9F0] shadow-[0_2px_0_#26364A] shrink-0">
                <BookOpen className="w-4 h-4 stroke-[2.3]" aria-hidden="true" />
              </span>
              <h2 className="font-secondary text-lg sm:text-xl font-bold text-[#26364A]">
                القصة التي كتبتها
              </h2>
            </div>

            <span className="text-xs sm:text-sm font-bold text-[#26364A]/65 tabular-nums">
              {attempt.wordCount} كلمة · {attempt.sceneTitle}
            </span>
          </div>

          <div className="relative rounded-2xl bg-[#FFF9F0] border border-[#26364A]/18 p-4 sm:p-6">
            <Quote
              className="w-5 h-5 text-[#5799D0]/55 mb-2"
              aria-hidden="true"
            />
            <p className="text-base sm:text-lg text-[#26364A] font-medium leading-[1.95] whitespace-pre-line">
              {attempt.text}
            </p>
          </div>
        </section>

        {/* 4. Next Recommended Activity Spotlight (or All Lessons Completed Celebration) */}
        {nextUnlockedScene ? (
          <section className="bg-[#5799D0]/14 border-2 border-[#26364A] rounded-[2rem_1.35rem_2.25rem_1.5rem] p-5 sm:p-6 shadow-[0_10px_0_rgba(38,54,74,0.08)]">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-5">
              <div className="w-full sm:w-44 aspect-[4/3] rounded-2xl overflow-hidden border-2 border-[#26364A] bg-[#FFF9F0] shadow-[0_4px_0_#26364A] shrink-0">
                <SceneArtwork scene={nextUnlockedScene} />
              </div>

              <div className="flex-1 space-y-2 min-w-0">
                <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-extrabold text-[#2B6EA8]">
                  <Compass className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>
                    {justUnlockedUnit2
                      ? 'رائع! فتحت الآن الوحدة 2: التطوير — الدرس 1'
                      : `الدرس التالي المفتوح لك · الوحدة ${nextUnlockedScene.unit} (الدرس ${nextUnlockedScene.unitOrder})`}
                  </span>
                </div>

                <h2 className="font-secondary text-xl sm:text-2xl font-bold text-[#26364A] leading-snug">
                  {nextUnlockedScene.title}
                </h2>

                <p className="text-sm sm:text-base text-[#26364A]/85 leading-relaxed">
                  {analysis.nextActivityReason || nextUnlockedScene.promptQuestion}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onOpenNextScene(nextUnlockedScene)}
                className="min-h-[52px] w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-2xl bg-[#F27C68] hover:bg-[#ea6953] text-[#26364A] border-2 border-[#26364A] font-extrabold text-sm sm:text-base shadow-[0_5px_0_#26364A] hover:-translate-y-0.5 hover:shadow-[0_7px_0_#26364A] active:translate-y-0.5 active:shadow-[0_2px_0_#26364A] transition-all cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>ابدأ الدرس التالي</span>
                <ArrowLeft className="w-4 h-4 stroke-[2.6]" aria-hidden="true" />
              </button>
            </div>
          </section>
        ) : allLessonsCompleted ? (
          <section className="bg-[#72C9A6]/25 border-2 border-[#26364A] rounded-[2rem_1.35rem_2.25rem_1.5rem] p-5 sm:p-7 shadow-[0_10px_0_rgba(38,54,74,0.08)] flex flex-col sm:flex-row items-start sm:items-center gap-4 sm:gap-5">
            <div className="w-14 h-14 rounded-2xl bg-[#F4C95D] border-2 border-[#26364A] text-[#26364A] flex items-center justify-center shadow-[0_4px_0_#26364A] shrink-0 animate-huka-float">
              <Trophy className="w-7 h-7 stroke-[2.2]" aria-hidden="true" />
            </div>
            <div className="space-y-1.5">
              <h2 className="font-secondary text-xl sm:text-2xl font-bold text-[#26364A]">
                بطل الحكايات! أتممت جميع دروس الوحدتين بنجاح
              </h2>
              <p className="text-sm sm:text-base text-[#26364A]/85 leading-relaxed">
                أكملت 10 دروس كاملة بين التأسيس والتطوير. يمكنك العودة إلى خارطة المغامرة أو تحسين أي قصة تحبها!
              </p>
            </div>
          </section>
        ) : null}

        {/* 5. Navigation & Secondary Actions Bar */}
        <section
          aria-label="إجراءات المتابعة"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1"
        >
          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3">
            <button
              type="button"
              onClick={onImproveAttempt}
              className="min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-[#F4C95D] hover:bg-[#ecc04e] text-[#26364A] border-2 border-[#26364A] font-extrabold text-sm sm:text-base shadow-[0_4px_0_#26364A] hover:-translate-y-0.5 active:translate-y-0.5 active:shadow-[0_1px_0_#26364A] transition-all cursor-pointer whitespace-nowrap"
            >
              <Edit3 className="w-4 h-4 stroke-[2.4]" aria-hidden="true" />
              <span>حسّن قصتك</span>
            </button>

            <button
              type="button"
              onClick={onBackToMap}
              className="min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-white hover:bg-[#FFF9F0] text-[#26364A] border-2 border-[#26364A] font-extrabold text-sm sm:text-base shadow-[0_4px_0_#26364A] hover:-translate-y-0.5 active:translate-y-0.5 active:shadow-[0_1px_0_#26364A] transition-all cursor-pointer whitespace-nowrap"
            >
              <Map className="w-4 h-4 text-[#5799D0] stroke-[2.4]" aria-hidden="true" />
              <span>خارطة المغامرة</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenParentDashboard}
            className="min-h-[44px] inline-flex items-center justify-center sm:justify-start gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold text-[#26364A] hover:text-[#2B6EA8] hover:bg-white/70 transition-colors cursor-pointer whitespace-nowrap"
          >
            <UserCheck className="w-4 h-4 text-[#5799D0]" aria-hidden="true" />
            <span>عرض في لوحة ولي الأمر</span>
          </button>
        </section>
      </div>
    </div>
  );
}
