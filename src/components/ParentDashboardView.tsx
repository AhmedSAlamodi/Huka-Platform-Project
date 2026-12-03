import { useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Lock,
  RefreshCw,
  RotateCcw,
  TrendingUp,
  Trophy,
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
  onRefreshFromDatabase?: () => Promise<boolean>;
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
  onRefreshFromDatabase,
}: ParentDashboardViewProps) {
  const [passcodeInput, setPasscodeInput] = useState('');
  const [passcodeError, setPasscodeError] = useState('');
  const [selectedSceneId, setSelectedSceneId] = useState<string>('');
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState('');

  const summary = useMemo(
    () => buildProgressSummary(appState.child, appState.attempts),
    [appState.child, appState.attempts],
  );

  const unlockedCount = useMemo(
    () => summary.achievements.filter((a) => a.unlocked).length,
    [summary.achievements],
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

  async function handleRefreshClick() {
    if (!onRefreshFromDatabase || isSyncing) {
      return;
    }
    setIsSyncing(true);
    setSyncMessage('');
    try {
      const ok = await onRefreshFromDatabase();
      setSyncMessage(
        ok
          ? 'تم تحديث السجل من قاعدة البيانات بنجاح.'
          : 'السجل محلي حالياً أو تعذر الوصول لقاعدة البيانات.',
      );
    } finally {
      setIsSyncing(false);
    }
  }

  if (!isUnlocked) {
    return (
      <div className="max-w-md mx-auto px-4 py-12">
        <div className="bg-white border border-[#E7E2D8] rounded-3xl p-6 sm:p-8 shadow-[0_8px_28px_rgba(24,34,48,0.04)] space-y-5 text-center">
          <div className="w-12 h-12 rounded-2xl bg-[#EFF8FF] text-[#0284C7] flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" aria-hidden="true" />
          </div>
          <div>
            <h1 className="font-secondary text-2xl font-bold text-[#182230]">لوحة ولي الأمر</h1>
            <p className="text-xs sm:text-sm text-[#475569] mt-1">
              أدخل رمز المتابعة (الرمز الافتراضي: <span className="font-bold text-[#0284C7] tabular-nums">1234</span>)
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
              className="w-full rounded-xl border border-slate-300 bg-[#FAF8F4] px-4 py-3 text-center text-lg tracking-widest tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0284C7]"
            />

            {passcodeError && (
              <p role="alert" className="text-xs font-medium text-amber-900 bg-[#FFFBEB] border border-amber-200 rounded-xl px-3 py-2">
                {passcodeError}
              </p>
            )}

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white font-bold text-sm transition-colors cursor-pointer"
            >
              دخول إلى اللوحة
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-7">
      {/* Header & Session Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#E7E2D8] pb-5">
        <div className="space-y-1">
          <p className="text-xs font-bold text-[#0284C7]">متابعة ولي الأمر</p>
          <h1 className="font-secondary text-2xl sm:text-3xl font-bold text-[#182230]">
            تقدّم {appState.child.name || 'الطفل'} ({appState.child.age} سنوات)
          </h1>
          <p className="text-sm text-[#475569]">
            <span>المرحلة الحالية: {ACTIVITY_STAGES[appState.child.currentStage].title}</span>
            <span className="mx-2 text-slate-300" aria-hidden="true">·</span>
            <span>الأوسمة المحققة: {unlockedCount} من {summary.achievements.length}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {onRefreshFromDatabase && (
            <button
              type="button"
              onClick={handleRefreshClick}
              disabled={isSyncing}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#BAE6FD] bg-[#EFF8FF] hover:bg-sky-100 text-[#0369A1] text-xs sm:text-sm font-bold transition-colors cursor-pointer disabled:opacity-60"
            >
              <RefreshCw
                className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>{isSyncing ? 'جاري التحديث...' : 'تحديث السجل'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onStartNewChild}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#E7E2D8] bg-white hover:bg-[#FAF8F4] text-[#182230] text-xs sm:text-sm font-bold transition-colors cursor-pointer"
          >
            <UserPlus className="w-4 h-4 text-[#0284C7]" aria-hidden="true" />
            <span>طفل جديد</span>
          </button>
          <button
            type="button"
            onClick={onResetToDemo}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#E7E2D8] bg-white hover:bg-[#FFF7ED] text-[#182230] text-xs sm:text-sm font-bold transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4 text-[#EA580C]" aria-hidden="true" />
            <span>بيانات تجريبية</span>
          </button>
        </div>
      </div>

      {syncMessage && (
        <div className="rounded-2xl bg-[#EFF8FF] border border-[#BAE6FD] px-4 py-2.5 text-xs sm:text-sm font-medium text-[#0369A1]">
          {syncMessage}
        </div>
      )}

      {/* Session Summary Metrics */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E7E2D8] rounded-2xl p-5">
          <div className="text-xs font-semibold text-[#475569]">إجمالي المحاولات</div>
          <div className="text-2xl sm:text-3xl font-extrabold text-[#182230] mt-1 tabular-nums">
            {summary.totalAttempts}
          </div>
        </div>
        <div className="bg-white border border-[#E7E2D8] rounded-2xl p-5">
          <div className="text-xs font-semibold text-[#475569]">إجمالي النقاط</div>
          <div className="text-2xl sm:text-3xl font-extrabold text-[#EA580C] mt-1 tabular-nums">
            {summary.totalPoints}
          </div>
        </div>
        <div className="bg-white border border-[#E7E2D8] rounded-2xl p-5">
          <div className="text-xs font-semibold text-[#475569]">المشاهد المكتملة</div>
          <div className="text-2xl sm:text-3xl font-extrabold text-[#0284C7] mt-1 tabular-nums">
            {summary.completedSceneIds.length} / 6
          </div>
        </div>
        <div className="bg-white border border-[#E7E2D8] rounded-2xl p-5">
          <div className="text-xs font-semibold text-[#475569]">متوسط طول الوصف</div>
          <div className="text-2xl sm:text-3xl font-extrabold text-[#059669] mt-1 tabular-nums">
            {summary.averageWordCount} كلمة
          </div>
        </div>
      </section>

      {/* Achievements Grid */}
      <section className="bg-white border border-[#E7E2D8] rounded-3xl p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 text-sm sm:text-base font-bold text-[#182230]">
            <Trophy className="w-4 h-4 text-[#EA580C]" aria-hidden="true" />
            <span>أوسمة الإنجاز</span>
          </div>
          <span className="text-xs font-bold text-[#475569] tabular-nums">
            {unlockedCount} / {summary.achievements.length} مفتوح
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {summary.achievements.map((badge) => (
            <div
              key={badge.id}
              className={`rounded-2xl border p-4 space-y-1.5 ${
                badge.unlocked
                  ? 'bg-[#ECFDF5]/60 border-emerald-200'
                  : 'bg-[#FAF8F4] border-[#E7E2D8] opacity-80'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-[#182230]">{badge.title}</span>
                {badge.unlocked ? (
                  <CheckCircle2 className="w-4 h-4 text-[#059669] shrink-0" aria-hidden="true" />
                ) : (
                  <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                )}
              </div>
              <p className="text-xs text-[#475569] leading-relaxed">{badge.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Same-Scene First vs Last Attempt Comparison */}
      <section className="bg-white border border-[#E7E2D8] rounded-3xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-2 text-sm font-bold text-[#059669]">
              <TrendingUp className="w-4 h-4" aria-hidden="true" />
              <span>مقارنة التطوّر في نفس المشهد</span>
            </div>
            <p className="text-sm sm:text-base font-bold text-[#182230] mt-1">
              {sameSceneComparison.summaryText}
            </p>
          </div>

          {attemptedScenes.length > 0 && (
            <select
              aria-label="اختر المشهد للمقارنة"
              value={sameSceneComparison.sceneId ?? ''}
              onChange={(e) => setSelectedSceneId(e.target.value)}
              className="rounded-xl border border-slate-300 bg-[#FAF8F4] px-3.5 py-2 text-xs sm:text-sm font-bold text-[#182230]"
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
              <div className="rounded-2xl border border-[#E7E2D8] bg-[#FAF8F4] p-4 space-y-2">
                <div className="flex items-center justify-between text-xs text-[#475569] tabular-nums">
                  <strong className="text-[#182230]">المحاولة الأولى</strong>
                  <span>
                    {sameSceneComparison.firstAttempt.wordCount} كلمة · +
                    {sameSceneComparison.firstAttempt.pointsEarned} نقطة
                  </span>
                </div>
                <p className="text-sm text-[#182230] leading-relaxed">
                  {sameSceneComparison.firstAttempt.text}
                </p>
                <div className="text-xs text-[#475569] pt-2 border-t border-[#E7E2D8]">
                  <strong>التقييم:</strong> {sameSceneComparison.firstAttempt.analysis.clarityRating}
                </div>
              </div>

              <div className="rounded-2xl border border-emerald-200 bg-[#ECFDF5]/50 p-4 space-y-2">
                <div className="flex items-center justify-between text-xs text-[#065F46] tabular-nums">
                  <strong>آخر محاولة</strong>
                  <span>
                    {sameSceneComparison.lastAttempt.wordCount} كلمة · +
                    {sameSceneComparison.lastAttempt.pointsEarned} نقطة
                  </span>
                </div>
                <p className="text-sm text-[#182230] leading-relaxed">
                  {sameSceneComparison.lastAttempt.text}
                </p>
                <div className="text-xs text-[#065F46] pt-2 border-t border-emerald-100">
                  <strong>التقييم:</strong> {sameSceneComparison.lastAttempt.analysis.clarityRating}
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-[#E7E2D8] bg-[#FAF8F4] p-4 space-y-2">
              <div className="flex items-center justify-between text-xs text-[#475569] tabular-nums">
                <strong className="text-[#182230]">
                  المحاولة الوحيدة المسجلة ({sameSceneComparison.sceneTitle})
                </strong>
                <span>
                  {sameSceneComparison.firstAttempt.wordCount} كلمة · +
                  {sameSceneComparison.firstAttempt.pointsEarned} نقطة
                </span>
              </div>
              <p className="text-sm text-[#182230] leading-relaxed">
                {sameSceneComparison.firstAttempt.text}
              </p>
            </div>
          )
        ) : (
          <p className="text-sm text-[#475569]">لا توجد محاولات مسجلة بعد.</p>
        )}
      </section>

      {/* Attempt History */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-secondary text-xl font-bold text-[#182230]">سجل المحاولات</h2>
          <span className="text-xs font-semibold text-[#475569] tabular-nums">
            {sortedAttemptsDesc.length} محاولة
          </span>
        </div>

        {sortedAttemptsDesc.length === 0 ? (
          <div className="bg-white border border-[#E7E2D8] rounded-2xl p-6 text-center text-sm text-[#475569]">
            لا توجد محاولات مسجلة حتى الآن.
          </div>
        ) : (
          <div className="space-y-3">
            {sortedAttemptsDesc.map((item) => (
              <article
                key={item.id}
                className="bg-white border border-[#E7E2D8] rounded-2xl p-4 sm:p-5 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <BookOpen className="w-4 h-4 text-[#0284C7] shrink-0" aria-hidden="true" />
                    <h3 className="font-bold text-sm sm:text-base text-[#182230] truncate">
                      {item.sceneTitle}
                    </h3>
                    <span className="text-xs text-[#475569] whitespace-nowrap">
                      · المرحلة {item.stage}
                    </span>
                  </div>
                  <div className="text-xs text-[#475569] tabular-nums flex items-center gap-2">
                    <span>{formatArabicDate(item.createdAt)}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.wordCount} كلمة</span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 font-bold text-[#EA580C]">
                      <Award className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>+{item.pointsEarned}</span>
                    </span>
                  </div>
                </div>

                <p className="text-sm text-[#182230] leading-relaxed">{item.text}</p>

                {item.analysis.clarityRating && (
                  <div className="pt-2 border-t border-[#F3EFE6] text-xs text-[#475569] flex flex-wrap items-center gap-x-4 gap-y-1">
                    <span>
                      <strong className="text-[#059669]">التقييم:</strong> {item.analysis.clarityRating}
                    </span>
                    {item.analysis.strengths && (
                      <span>
                        <strong className="text-[#0284C7]">نقطة القوة:</strong> {item.analysis.strengths}
                      </span>
                    )}
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
