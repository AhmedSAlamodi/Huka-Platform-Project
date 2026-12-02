import { useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Lock,
  RotateCcw,
  TrendingUp,
  UserPlus,
} from 'lucide-react';
import { ACTIVITY_STAGES } from '../data/scenes.ts';
import {
  buildProgressSummary,
  compareSameSceneFirstAndLast,
} from '../logic/progress.ts';
import type { HukaAppState } from '../types/huka.ts';

interface ParentDashboardViewProps {
  appState: HukaAppState;
  isUnlocked: boolean;
  onUnlock: () => void;
  onResetToDemo: () => void;
  onStartNewChild: () => void;
}

const DEFAULT_PARENT_PASSCODE = '1234';

function formatArabicDate(isoDate: string): string {
  try {
    return new Intl.DateTimeFormat('ar-SA', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(new Date(isoDate));
  } catch {
    return isoDate.slice(0, 10);
  }
}

export function ParentDashboardView({
  appState,
  isUnlocked,
  onUnlock,
  onResetToDemo,
  onStartNewChild,
}: ParentDashboardViewProps) {
  const [passcodeInput, setPasscodeInput] = useState('');
  const [passcodeError, setPasscodeError] = useState('');
  const [selectedSceneId, setSelectedSceneId] = useState<string>('');

  const summary = useMemo(
    () => buildProgressSummary(appState.child, appState.attempts),
    [appState.child, appState.attempts],
  );

  const attemptedScenes = useMemo(() => {
    const map = new Map<string, { id: string; title: string; count: number }>();
    for (const attempt of appState.attempts) {
      const existing = map.get(attempt.sceneId);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(attempt.sceneId, {
          id: attempt.sceneId,
          title: attempt.sceneTitle,
          count: 1,
        });
      }
    }
    return Array.from(map.values());
  }, [appState.attempts]);

  const sameSceneComparison = useMemo(
    () => compareSameSceneFirstAndLast(appState.attempts, selectedSceneId || undefined),
    [appState.attempts, selectedSceneId],
  );

  const sortedAttemptsDesc = useMemo(
    () =>
      [...appState.attempts].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      ),
    [appState.attempts],
  );

  function handleUnlockSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (passcodeInput.trim() === DEFAULT_PARENT_PASSCODE) {
      setPasscodeError('');
      setPasscodeInput('');
      onUnlock();
      return;
    }
    setPasscodeError('رمز المرور غير صحيح (الرمز الافتراضي: 1234).');
  }

  if (!isUnlocked) {
    return (
      <div className="max-w-md mx-auto px-4 py-12">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm space-y-5 text-center">
          <div className="w-12 h-12 rounded-xl bg-sky-50 text-[#0EA5E9] flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-slate-900">لوحة ولي الأمر</h1>
            <p className="text-xs font-bold text-[#0EA5E9] mt-1">
              الرمز الافتراضي: <span className="tabular-nums">1234</span>
            </p>
          </div>

          <form onSubmit={handleUnlockSubmit} className="space-y-4 text-right">
            <input
              id="parent-passcode"
              type="password"
              inputMode="numeric"
              aria-label="رمز مرور ولي الأمر"
              value={passcodeInput}
              onChange={(e) => {
                setPasscodeInput(e.target.value);
                setPasscodeError('');
              }}
              placeholder="1234"
              className="w-full rounded-xl border border-slate-300 bg-[#FFFDF9] px-4 py-3 text-center text-lg tracking-widest tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0EA5E9]"
            />

            {passcodeError && (
              <p role="alert" className="text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                {passcodeError}
              </p>
            )}

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-[#0EA5E9] hover:bg-sky-600 text-white font-bold text-sm transition-colors cursor-pointer"
            >
              دخول
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-7">
      {/* Header & Session Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <p className="text-xs font-bold text-[#0EA5E9]">لوحة ولي الأمر</p>
          <h1 className="text-2xl font-extrabold text-slate-900">
            ملخص جلسة {appState.child.name || 'الطفل'} ({appState.child.age} سنوات)
          </h1>
          <p className="text-sm text-slate-600">
            المرحلة الحالية: {ACTIVITY_STAGES[appState.child.currentStage].title}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onStartNewChild}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-xs sm:text-sm font-bold cursor-pointer"
          >
            <UserPlus className="w-4 h-4 text-[#0EA5E9]" aria-hidden="true" />
            <span>طفل جديد</span>
          </button>
          <button
            type="button"
            onClick={onResetToDemo}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-orange-50 text-slate-800 text-xs sm:text-sm font-bold cursor-pointer"
          >
            <RotateCcw className="w-4 h-4 text-[#F97316]" aria-hidden="true" />
            <span>بيانات تجريبية</span>
          </button>
        </div>
      </div>

      {/* Session Summary Metrics */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="text-xs text-slate-500">إجمالي المحاولات</div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">
            {summary.totalAttempts}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="text-xs text-slate-500">إجمالي النقاط</div>
          <div className="text-2xl font-extrabold text-[#F97316] mt-1 tabular-nums">
            {summary.totalPoints}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="text-xs text-slate-500">المشاهد المكتملة</div>
          <div className="text-2xl font-extrabold text-[#0EA5E9] mt-1 tabular-nums">
            {summary.completedSceneIds.length} / 6
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="text-xs text-slate-500">متوسط الكلمات</div>
          <div className="text-2xl font-extrabold text-[#10B981] mt-1 tabular-nums">
            {summary.averageWordCount} كلمة
          </div>
        </div>
      </section>

      {/* Primary Requirement: Same-Scene First vs Last Attempt Comparison */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-2 text-sm font-bold text-[#10B981]">
              <TrendingUp className="w-4 h-4" aria-hidden="true" />
              <span>مقارنة المحاولة الأولى بآخر محاولة لنفس المشهد</span>
            </div>
            <p className="text-sm font-bold text-slate-900 mt-1">
              {sameSceneComparison.summaryText}
            </p>
          </div>

          {attemptedScenes.length > 0 && (
            <select
              aria-label="اختر المشهد للمقارنة"
              value={sameSceneComparison.sceneId ?? ''}
              onChange={(e) => setSelectedSceneId(e.target.value)}
              className="rounded-xl border border-slate-300 bg-[#FFFDF9] px-3 py-2 text-xs sm:text-sm font-bold text-slate-800"
            >
              {attemptedScenes.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.title} ({item.count} {item.count === 1 ? 'محاولة' : 'محاولات'})
                </option>
              ))}
            </select>
          )}
        </div>

        {sameSceneComparison.firstAttempt && sameSceneComparison.lastAttempt ? (
          sameSceneComparison.hasPair ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-xl border border-slate-200 bg-[#FFFDF9] p-4 space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-500 tabular-nums">
                  <strong className="text-slate-800">المحاولة الأولى</strong>
                  <span>
                    {sameSceneComparison.firstAttempt.wordCount} كلمة · +
                    {sameSceneComparison.firstAttempt.pointsEarned} نقطة
                  </span>
                </div>
                <p className="text-sm text-slate-700 leading-relaxed">
                  {sameSceneComparison.firstAttempt.text}
                </p>
                <div className="text-xs text-slate-600 pt-1 border-t border-slate-100">
                  <strong>التقييم:</strong> {sameSceneComparison.firstAttempt.analysis.clarityRating}
                </div>
              </div>

              <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 space-y-2">
                <div className="flex items-center justify-between text-xs text-emerald-900 tabular-nums">
                  <strong>آخر محاولة</strong>
                  <span>
                    {sameSceneComparison.lastAttempt.wordCount} كلمة · +
                    {sameSceneComparison.lastAttempt.pointsEarned} نقطة
                  </span>
                </div>
                <p className="text-sm text-slate-800 leading-relaxed">
                  {sameSceneComparison.lastAttempt.text}
                </p>
                <div className="text-xs text-emerald-950 pt-1 border-t border-emerald-100">
                  <strong>التقييم:</strong> {sameSceneComparison.lastAttempt.analysis.clarityRating}
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200 bg-[#FFFDF9] p-4 space-y-2">
              <div className="flex items-center justify-between text-xs text-slate-500 tabular-nums">
                <strong className="text-slate-800">
                  المحاولة الوحيدة المسجلة ({sameSceneComparison.sceneTitle})
                </strong>
                <span>
                  {sameSceneComparison.firstAttempt.wordCount} كلمة · +
                  {sameSceneComparison.firstAttempt.pointsEarned} نقطة
                </span>
              </div>
              <p className="text-sm text-slate-700 leading-relaxed">
                {sameSceneComparison.firstAttempt.text}
              </p>
            </div>
          )
        ) : (
          <p className="text-sm text-slate-600">لا توجد محاولات مسجلة بعد.</p>
        )}
      </section>

      {/* Attempt History */}
      <section className="space-y-3">
        <h2 className="text-lg font-bold text-slate-900">سجل المحاولات</h2>
        {sortedAttemptsDesc.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 text-center text-sm text-slate-600">
            لا توجد محاولات مسجلة حتى الآن.
          </div>
        ) : (
          <div className="space-y-3">
            {sortedAttemptsDesc.map((item) => (
              <article
                key={item.id}
                className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-[#0EA5E9]" aria-hidden="true" />
                    <h3 className="font-bold text-sm sm:text-base text-slate-900">
                      {item.sceneTitle}
                    </h3>
                  </div>
                  <div className="text-xs text-slate-500 tabular-nums flex items-center gap-2">
                    <span>{formatArabicDate(item.createdAt)}</span>
                    <span>·</span>
                    <span>{item.wordCount} كلمة</span>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1 font-bold text-[#F97316]">
                      <Award className="w-3.5 h-3.5" aria-hidden="true" />
                      +{item.pointsEarned}
                    </span>
                  </div>
                </div>
                <p className="text-sm text-slate-700">{item.text}</p>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
