import {
  ArrowLeft,
  Award,
  CheckCircle2,
  Compass,
  Edit3,
  Info,
  Lightbulb,
  Map,
  Sparkles,
  Trophy,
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

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6 animate-huka-enter">
      {/* Main Feedback Card */}
      <section className="bg-white/95 backdrop-blur-sm border border-[#E7E2D8] rounded-3xl p-6 sm:p-8 shadow-[0_8px_28px_rgba(24,34,48,0.05)] space-y-6">
        {/* Header: Praise & Points */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#F3EFE6] pb-5">
          <div className="space-y-1.5">
            <p className="text-sm font-bold text-[#059669] inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              <span>أحسنت يا {childName}، تم حفظ محاولتك وفتح خطوتك التالية</span>
            </p>
            <h1 className="font-secondary text-2xl sm:text-3xl font-bold text-[#182230] text-balance">
              {analysis.clarityRating || analysis.ideaClarity}
            </h1>
            <p className="text-xs sm:text-sm text-[#475569] tabular-nums">
              <span>{attempt.sceneTitle}</span>
              <span className="mx-2 text-slate-300" aria-hidden="true">·</span>
              <span>{attempt.wordCount} كلمة</span>
              <span className="mx-2 text-slate-300" aria-hidden="true">·</span>
              <span>{attempt.inputMethod === 'voice' ? 'إملاء صوتي' : 'كتابة'}</span>
            </p>
          </div>

          <div className="bg-[#FFF7ED] border border-[#FED7AA] rounded-2xl px-5 py-3 text-center shrink-0">
            <div className="inline-flex items-center gap-1.5 text-[#EA580C] text-2xl sm:text-3xl font-extrabold tabular-nums">
              <Award className="w-6 h-6" aria-hidden="true" />
              <span>+{points}</span>
            </div>
            <div className="text-xs font-bold text-[#9A3412]">نقطة مكتسبة</div>
          </div>
        </div>

        {analysis.usedFallback && (
          <div className="flex items-center gap-2.5 rounded-2xl bg-[#EFF8FF] border border-[#BAE6FD] px-4 py-3 text-xs sm:text-sm text-[#0369A1]">
            <Info className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              <strong>تحليل محلي:</strong> تم حفظ محاولتك بنجاح ({analysis.fallbackReason ?? 'وضع المحاكاة'}).
            </span>
          </div>
        )}

        {/* Strengths & Friendly Improvement Tip */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-2xl bg-[#ECFDF5]/70 border border-emerald-200 p-5 space-y-2">
            <div className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#059669]">
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              <span>نقطة قوّتك في هذا النص</span>
            </div>
            <p className="text-sm sm:text-base text-[#182230] leading-relaxed">
              {analysis.strengths || analysis.strengthsAndImprovement}
            </p>
          </div>

          <div className="rounded-2xl bg-[#FFFBEB]/80 border border-amber-200 p-5 space-y-2">
            <div className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#D97706]">
              <Lightbulb className="w-4 h-4" aria-hidden="true" />
              <span>نصيحة ودّية للتطوير</span>
            </div>
            <p className="text-sm sm:text-base text-[#182230] leading-relaxed">
              {analysis.improvementTip || analysis.strengthsAndImprovement}
            </p>
          </div>
        </div>

        {/* Saved Child Story */}
        <div className="space-y-2">
          <div className="text-xs font-bold text-[#475569]">النص الذي كتبته:</div>
          <div className="rounded-2xl bg-[#FAF8F4] border border-[#E7E2D8] p-4 sm:p-5 text-sm sm:text-base text-[#182230] leading-relaxed">
            {attempt.text}
          </div>
        </div>

        {/* Sequential Next Lesson Unlocked Card */}
        {nextUnlockedScene ? (
          <div className="rounded-2xl bg-[#EFF8FF]/80 border border-[#BAE6FD] p-4 sm:p-5 flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
            <div className="w-full sm:w-32 aspect-[4/3] rounded-xl overflow-hidden bg-[#F3EFE6] shrink-0">
              <SceneArtwork scene={nextUnlockedScene} />
            </div>

            <div className="flex-1 space-y-1.5 min-w-0">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0284C7]">
                <Compass className="w-4 h-4" aria-hidden="true" />
                <span>
                  {justUnlockedUnit2
                    ? 'رائع! فتحت الآن الوحدة 2: التطوير — الدرس 1'
                    : `الدرس التالي المفتوح لك · الوحدة ${nextUnlockedScene.unit} (الدرس ${nextUnlockedScene.unitOrder})`}
                </span>
              </div>
              <h2 className="font-secondary text-lg sm:text-xl font-bold text-[#182230]">
                {nextUnlockedScene.title}
              </h2>
              <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
                {analysis.nextActivityReason || nextUnlockedScene.promptQuestion}
              </p>
            </div>

            <button
              type="button"
              onClick={() => onOpenNextScene(nextUnlockedScene)}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white font-bold text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>ابدأ الدرس التالي</span>
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        ) : allLessonsCompleted ? (
          <div className="rounded-2xl bg-[#ECFDF5] border border-emerald-200 p-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-[#059669] text-white flex items-center justify-center shrink-0">
              <Trophy className="w-6 h-6" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <h2 className="font-secondary text-lg font-bold text-[#065F46]">
                بطل الحكايات! أتممت جميع دروس الوحدتين بنجاح
              </h2>
              <p className="text-xs sm:text-sm text-[#047857]">
                أكملت 10 دروس كاملة بين التأسيس والتطوير. يمكنك العودة إلى خارطة المغامرة أو تحسين أي قصة تحبها!
              </p>
            </div>
          </div>
        ) : null}

        {/* Secondary Actions */}
        <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-[#F3EFE6]">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onImproveAttempt}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white font-bold text-sm transition-colors cursor-pointer"
            >
              <Edit3 className="w-4 h-4" aria-hidden="true" />
              <span>حسّن محاولتك</span>
            </button>

            <button
              type="button"
              onClick={onBackToMap}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#E7E2D8] bg-[#FAF8F4] hover:bg-[#F3EFE6] text-[#182230] font-bold text-sm transition-colors cursor-pointer"
            >
              <Map className="w-4 h-4" aria-hidden="true" />
              <span>خارطة المغامرة</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenParentDashboard}
            className="text-xs sm:text-sm font-bold text-[#0284C7] hover:underline px-2 py-2 cursor-pointer"
          >
            عرض في لوحة ولي الأمر
          </button>
        </div>
      </section>
    </div>
  );
}
