import {
  ArrowLeft,
  Award,
  CheckCircle2,
  Edit3,
  Info,
  LayoutGrid,
} from 'lucide-react';
import { getSceneById } from '../data/scenes.ts';
import type { ChildAttempt, SceneActivity } from '../types/huka.ts';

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
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 space-y-5">
      <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="space-y-1">
            <p className="text-sm font-bold text-[#10B981] inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              <span>تم حفظ المحاولة يا {childName}</span>
            </p>
            <h1 className="text-2xl font-extrabold text-slate-900">
              {analysis.clarityRating || analysis.ideaClarity}
            </h1>
            <p className="text-xs text-slate-500 tabular-nums">
              {attempt.sceneTitle} · {attempt.wordCount} كلمة ·{' '}
              {attempt.inputMethod === 'voice' ? 'صوت' : 'كتابة'}
            </p>
          </div>

          <div className="bg-orange-50 border border-orange-200 rounded-xl px-4 py-2.5 text-center shrink-0">
            <div className="inline-flex items-center gap-1.5 text-[#F97316] text-2xl font-extrabold tabular-nums">
              <Award className="w-5 h-5" aria-hidden="true" />
              <span>+{points}</span>
            </div>
            <div className="text-xs font-bold text-orange-900">نقطة</div>
          </div>
        </div>

        {analysis.usedFallback && (
          <div className="flex items-center gap-2 rounded-xl bg-sky-50 border border-sky-200 px-3.5 py-2.5 text-xs sm:text-sm text-sky-900">
            <Info className="w-4 h-4 text-[#0EA5E9] shrink-0" aria-hidden="true" />
            <span>
              <strong>تحليل بديل آمن:</strong> تم حفظ محاولتك بنجاح ({analysis.fallbackReason ?? 'تعذر الاتصال المؤقت'}).
            </span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="rounded-xl bg-emerald-50/60 border border-emerald-100 p-4 space-y-1">
            <h2 className="text-xs font-bold text-[#10B981]">نقطة القوة</h2>
            <p className="text-sm text-slate-800 leading-relaxed">
              {analysis.strengths || analysis.strengthsAndImprovement}
            </p>
          </div>
          <div className="rounded-xl bg-orange-50/60 border border-orange-100 p-4 space-y-1">
            <h2 className="text-xs font-bold text-[#F97316]">نصيحة التطوير</h2>
            <p className="text-sm text-slate-800 leading-relaxed">
              {analysis.improvementTip || analysis.strengthsAndImprovement}
            </p>
          </div>
        </div>

        <div className="rounded-xl bg-slate-50 border border-slate-100 p-4 text-sm text-slate-700 leading-relaxed">
          {attempt.text}
        </div>

        {/* Core Actions: Improve Attempt + Next Scene */}
        <div className="pt-2 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onImproveAttempt}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#0EA5E9] hover:bg-sky-600 text-white font-bold text-sm transition-colors cursor-pointer"
          >
            <Edit3 className="w-4 h-4" aria-hidden="true" />
            <span>تحسين المحاولة</span>
          </button>

          {recommendedScene && (
            <button
              type="button"
              onClick={() => onOpenNextScene(recommendedScene)}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#F97316] hover:bg-orange-600 text-white font-bold text-sm transition-colors cursor-pointer"
            >
              <span>المشهد التالي: {recommendedScene.title}</span>
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            </button>
          )}

          <button
            type="button"
            onClick={onBackToLibrary}
            className="inline-flex items-center gap-1.5 px-4 py-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-sm transition-colors cursor-pointer"
          >
            <LayoutGrid className="w-4 h-4" aria-hidden="true" />
            <span>كل المشاهد</span>
          </button>

          <button
            type="button"
            onClick={onOpenParentDashboard}
            className="text-xs font-bold text-[#0EA5E9] hover:underline px-2 py-2 cursor-pointer"
          >
            عرض في لوحة ولي الأمر
          </button>
        </div>
      </section>
    </div>
  );
}
