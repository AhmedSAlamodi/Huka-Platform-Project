import {
  ArrowLeft,
  Award,
  CheckCircle2,
  Compass,
  Edit3,
  Info,
  LayoutGrid,
  Lightbulb,
  Sparkles,
} from 'lucide-react';
import { getSceneById } from '../data/scenes.ts';
import type { ChildAttempt, SceneActivity } from '../types/huka.ts';
import { SceneArtwork } from './SceneArtwork.tsx';

interface FeedbackViewProps {
  attempt: ChildAttempt;
  childName: string;
  onImproveAttempt: () => void;
  onOpenNextScene: (scene: SceneActivity) => void;
  onBackToLibrary: () => void;
  onOpenParentDashboard: () => void;
}

export function FeedbackView({
  attempt,
  childName,
  onImproveAttempt,
  onOpenNextScene,
  onBackToLibrary,
  onOpenParentDashboard,
}: FeedbackViewProps) {
  const { analysis } = attempt;
  const nextId = analysis.nextActivityId ?? analysis.nextSuggestedSceneId;
  const recommendedScene = nextId ? getSceneById(nextId) : undefined;
  const points = analysis.earnedPoints ?? attempt.pointsEarned;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Main Feedback Card */}
      <section className="bg-white border border-[#E7E2D8] rounded-3xl p-6 sm:p-8 shadow-[0_8px_28px_rgba(24,34,48,0.04)] space-y-6">
        {/* Header: Praise & Points */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#F3EFE6] pb-5">
          <div className="space-y-1.5">
            <p className="text-sm font-bold text-[#059669] inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              <span>أحسنت يا {childName}، تم حفظ محاولتك</span>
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

        {/* Interactive Next Activity Card */}
        {recommendedScene && (
          <div className="rounded-2xl bg-[#EFF8FF]/70 border border-[#BAE6FD] p-4 sm:p-5 flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
            <div className="w-full sm:w-32 aspect-[4/3] rounded-xl overflow-hidden bg-[#F3EFE6] shrink-0">
              <SceneArtwork scene={recommendedScene} />
            </div>

            <div className="flex-1 space-y-1.5 min-w-0">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0284C7]">
                <Compass className="w-4 h-4" aria-hidden="true" />
                <span>النشاط التالي المقترح لك</span>
              </div>
              <h2 className="font-secondary text-lg sm:text-xl font-bold text-[#182230]">
                {recommendedScene.title}
              </h2>
              <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
                {analysis.nextActivityReason || analysis.nextSuggestedActivity}
              </p>
            </div>

            <button
              type="button"
              onClick={() => onOpenNextScene(recommendedScene)}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white font-bold text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>ابدأ النشاط التالي</span>
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        )}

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
              onClick={onBackToLibrary}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#E7E2D8] bg-[#FAF8F4] hover:bg-[#F3EFE6] text-[#182230] font-bold text-sm transition-colors cursor-pointer"
            >
              <LayoutGrid className="w-4 h-4" aria-hidden="true" />
              <span>كل المشاهد</span>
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
