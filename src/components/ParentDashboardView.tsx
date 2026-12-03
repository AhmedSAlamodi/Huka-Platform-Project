import { useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  Compass,
  FileText,
  Layers,
  Lock,
  Mic,
  PenTool,
  RefreshCw,
  Sparkles,
  TrendingUp,
  Trophy,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import {
  ACTIVITY_STAGES,
  ADVENTURE_UNITS,
  SCENES_LIBRARY,
} from '../data/scenes.ts';
import {
  buildProgressSummary,
  compareSameSceneFirstAndLast,
} from '../logic/progress.ts';
import type { ActivityStage, HukaAppState } from '../types/huka.ts';

interface ParentDashboardViewProps {
  appState: HukaAppState;
  onStartNewChild: () => void;
  onRefreshFromDatabase?: () => Promise<boolean>;
}

type HistoryFilter = 'all' | 'text' | 'voice';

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
  onStartNewChild,
  onRefreshFromDatabase,
}: ParentDashboardViewProps) {
  const [selectedSceneId, setSelectedSceneId] = useState<string>('');
  const [historyFilter, setHistoryFilter] = useState<HistoryFilter>('all');
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState('');
  const [syncOk, setSyncOk] = useState<boolean | null>(null);

  const summary = useMemo(
    () => buildProgressSummary(appState.child, appState.attempts),
    [appState.child, appState.attempts],
  );

  const unlockedCount = useMemo(
    () => summary.achievements.filter((a) => a.unlocked).length,
    [summary.achievements],
  );

  const totalWordsWritten = useMemo(
    () => appState.attempts.reduce((sum, item) => sum + item.wordCount, 0),
    [appState.attempts],
  );

  const voiceAttemptsCount = useMemo(
    () => appState.attempts.filter((a) => a.inputMethod === 'voice').length,
    [appState.attempts],
  );

  const textAttemptsCount = useMemo(
    () => appState.attempts.filter((a) => a.inputMethod === 'text').length,
    [appState.attempts],
  );

  const completedSet = useMemo(
    () => new Set(summary.completedSceneIds),
    [summary.completedSceneIds],
  );

  const stageProgressList = useMemo(() => {
    const stages: ActivityStage[] = [1, 2, 3];
    const barColors: Record<ActivityStage, string> = {
      1: 'bg-[#5799D0]',
      2: 'bg-[#72C9A6]',
      3: 'bg-[#F4C95D]',
    };

    return stages.map((stageNum) => {
      const stageDef = ACTIVITY_STAGES[stageNum];
      const stageScenes = SCENES_LIBRARY.filter((s) => s.stage === stageNum);
      const completedInStage = stageScenes.filter((s) => completedSet.has(s.id)).length;
      const attemptsInStage = appState.attempts.filter((a) => a.stage === stageNum).length;
      const percent =
        stageScenes.length > 0
          ? Math.round((completedInStage / stageScenes.length) * 100)
          : 0;

      return {
        stage: stageNum,
        title: stageDef.title,
        description: stageDef.description,
        totalScenes: stageScenes.length,
        completedScenes: completedInStage,
        attemptsCount: attemptsInStage,
        percent,
        barColor: barColors[stageNum],
      };
    });
  }, [appState.attempts, completedSet]);

  const unitProgressList = useMemo(() => {
    return ([1, 2] as const).map((unitId) => {
      const unitDef = ADVENTURE_UNITS[unitId];
      const unitScenes = SCENES_LIBRARY.filter((s) => s.unit === unitId);
      const completedInUnit = unitScenes.filter((s) => completedSet.has(s.id)).length;
      const percent =
        unitScenes.length > 0
          ? Math.round((completedInUnit / unitScenes.length) * 100)
          : 0;
      return {
        unit: unitId,
        title: unitDef.title,
        completed: completedInUnit,
        total: unitScenes.length,
        percent,
      };
    });
  }, [completedSet]);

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

  const filteredAttempts = useMemo(() => {
    if (historyFilter === 'all') {
      return sortedAttemptsDesc;
    }
    return sortedAttemptsDesc.filter((item) => item.inputMethod === historyFilter);
  }, [sortedAttemptsDesc, historyFilter]);

  async function handleRefreshClick() {
    if (!onRefreshFromDatabase || isSyncing) {
      return;
    }
    setIsSyncing(true);
    setSyncMessage('');
    setSyncOk(null);
    try {
      const ok = await onRefreshFromDatabase();
      setSyncOk(ok);
      setSyncMessage(
        ok
          ? 'تم تحديث السجل من قاعدة البيانات بنجاح.'
          : 'السجل محلي حالياً أو تعذر الوصول لقاعدة البيانات.',
      );
    } finally {
      setIsSyncing(false);
    }
  }

  const completedLessonsPercent = Math.round(
    (summary.completedSceneIds.length / SCENES_LIBRARY.length) * 100,
  );
  const childInitial = appState.child.name.trim().charAt(0) || 'ح';

  return (
    <div className="relative overflow-x-clip">
      {/* Scoped Warm Cream (#FFF9F0) Parent Studio Backdrop */}
      <div
        aria-hidden="true"
        className="fixed inset-0 -z-10 pointer-events-none bg-[#FFF9F0] overflow-hidden"
      >
        <div
          className="absolute -top-28 -right-24 w-[24rem] h-[24rem] sm:w-[34rem] sm:h-[34rem] rounded-full opacity-45 blur-3xl"
          style={{
            background:
              'radial-gradient(circle, rgba(87, 153, 208, 0.28) 0%, rgba(114, 201, 166, 0.12) 55%, transparent 78%)',
          }}
        />
        <div
          className="absolute top-1/3 -left-24 w-[22rem] h-[22rem] sm:w-[34rem] sm:h-[34rem] rounded-full opacity-40 blur-3xl"
          style={{
            background:
              'radial-gradient(circle, rgba(244, 201, 93, 0.28) 0%, rgba(242, 124, 104, 0.10) 55%, transparent 78%)',
          }}
        />
        <div
          className="absolute -bottom-24 right-1/3 w-[22rem] h-[22rem] rounded-full opacity-35 blur-3xl"
          style={{
            background:
              'radial-gradient(circle, rgba(114, 201, 166, 0.25) 0%, rgba(87, 153, 208, 0.10) 55%, transparent 78%)',
          }}
        />
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 pb-24 sm:py-9 space-y-6 sm:space-y-7 animate-huka-enter">
        {/* 1. Child Profile Header & Controls */}
        <section className="bg-white/95 border-2 border-[#26364A] rounded-[2rem_1.35rem_2.25rem_1.5rem] p-5 sm:p-7 shadow-[0_10px_0_rgba(38,54,74,0.08)]">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="flex items-start sm:items-center gap-4 min-w-0">
              <div
                aria-hidden="true"
                className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-[#F4C95D] border-2 border-[#26364A] shadow-[0_4px_0_#26364A] flex items-center justify-center shrink-0"
              >
                <span className="font-secondary text-2xl sm:text-3xl font-bold text-[#26364A]">
                  {childInitial}
                </span>
              </div>

              <div className="space-y-1.5 min-w-0">
                <div className="inline-flex items-center gap-1.5 font-tagline text-xs sm:text-sm font-bold text-[#2B6EA8]">
                  <UserCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>لوحة متابعة ولي الأمر</span>
                </div>

                <h1 className="font-secondary text-2xl sm:text-3xl font-bold text-[#26364A] leading-snug text-balance">
                  {appState.child.name
                    ? `تقدّم ${appState.child.name} (${appState.child.age} سنوات)`
                    : 'متابعة تقدّم الطفل'}
                </h1>

                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm font-bold text-[#26364A]/75 tabular-nums">
                  <span>
                    المرحلة الحالية:{' '}
                    <strong className="text-[#26364A]">
                      {ACTIVITY_STAGES[appState.child.currentStage].title}
                    </strong>
                  </span>
                  <span aria-hidden="true" className="text-[#26364A]/30">·</span>
                  <span>
                    الأوسمة المحققة:{' '}
                    <strong className="text-[#1D7A59]">
                      {unlockedCount} من {summary.achievements.length}
                    </strong>
                  </span>
                </div>
              </div>
            </div>

            {/* Parent Controls */}
            <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 shrink-0">
              {onRefreshFromDatabase && (
                <button
                  type="button"
                  onClick={handleRefreshClick}
                  disabled={isSyncing}
                  className="min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-[#5799D0]/18 hover:bg-[#5799D0]/28 text-[#26364A] border-2 border-[#26364A] font-extrabold text-xs sm:text-sm shadow-[0_4px_0_#26364A] hover:-translate-y-0.5 active:translate-y-0.5 active:shadow-[0_1px_0_#26364A] transition-all cursor-pointer disabled:opacity-60 whitespace-nowrap"
                >
                  <RefreshCw
                    className={`w-4 h-4 text-[#2B6EA8] ${isSyncing ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  <span>{isSyncing ? 'جاري التحديث…' : 'تحديث السجل'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={onStartNewChild}
                className="min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-[#FFF9F0] hover:bg-[#F4C95D]/40 text-[#26364A] border-2 border-[#26364A] font-extrabold text-xs sm:text-sm shadow-[0_4px_0_#26364A] hover:-translate-y-0.5 active:translate-y-0.5 active:shadow-[0_1px_0_#26364A] transition-all cursor-pointer whitespace-nowrap"
              >
                <UserPlus className="w-4 h-4 text-[#C94B37]" aria-hidden="true" />
                <span>بدء رحلة طفل جديد</span>
              </button>
            </div>
          </div>

          {syncMessage && (
            <div
              role="status"
              className={`mt-4 rounded-2xl border-2 px-4 py-2.5 text-xs sm:text-sm font-bold animate-huka-pop ${
                syncOk
                  ? 'bg-[#72C9A6]/20 border-[#72C9A6] text-[#26364A]'
                  : 'bg-[#5799D0]/14 border-[#5799D0]/50 text-[#26364A]'
              }`}
            >
              {syncMessage}
            </div>
          )}
        </section>

        {/* 2. Progress Summary Metrics */}
        <section
          aria-label="ملخص التقدّم"
          className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4"
        >
          {/* Total Attempts */}
          <div className="bg-white/95 border-2 border-[#26364A] rounded-[1.5rem_1.1rem_1.65rem_1.2rem] p-4 sm:p-5 shadow-[0_6px_0_rgba(38,54,74,0.06)] space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs sm:text-sm font-bold text-[#26364A]/75">
                إجمالي المحاولات
              </span>
              <span className="w-8 h-8 rounded-xl bg-[#5799D0]/20 border border-[#26364A]/30 flex items-center justify-center text-[#2B6EA8] shrink-0">
                <Layers className="w-4 h-4" aria-hidden="true" />
              </span>
            </div>
            <div className="font-secondary text-3xl sm:text-4xl font-bold text-[#26364A] tabular-nums leading-none">
              {summary.totalAttempts}
            </div>
            <p className="text-xs font-semibold text-[#26364A]/65 tabular-nums">
              {textAttemptsCount} كتابة · {voiceAttemptsCount} صوتي
            </p>
          </div>

          {/* Earned Points */}
          <div className="bg-white/95 border-2 border-[#26364A] rounded-[1.1rem_1.5rem_1.2rem_1.65rem] p-4 sm:p-5 shadow-[0_6px_0_rgba(38,54,74,0.06)] space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs sm:text-sm font-bold text-[#26364A]/75">
                النقاط المكتسبة
              </span>
              <span className="w-8 h-8 rounded-xl bg-[#F4C95D]/50 border border-[#26364A]/30 flex items-center justify-center text-[#26364A] shrink-0">
                <Award className="w-4 h-4" aria-hidden="true" />
              </span>
            </div>
            <div className="font-secondary text-3xl sm:text-4xl font-bold text-[#C94B37] tabular-nums leading-none">
              {summary.totalPoints}
            </div>
            <p className="text-xs font-semibold text-[#26364A]/65 tabular-nums">
              رصيد الإنجاز والتشجيع
            </p>
          </div>

          {/* Completed Activities */}
          <div className="bg-white/95 border-2 border-[#26364A] rounded-[1.5rem_1.1rem_1.65rem_1.2rem] p-4 sm:p-5 shadow-[0_6px_0_rgba(38,54,74,0.06)] space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs sm:text-sm font-bold text-[#26364A]/75">
                الأنشطة المكتملة
              </span>
              <span className="w-8 h-8 rounded-xl bg-[#72C9A6]/35 border border-[#26364A]/30 flex items-center justify-center text-[#1D7A59] shrink-0">
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              </span>
            </div>
            <div className="font-secondary text-3xl sm:text-4xl font-bold text-[#26364A] tabular-nums leading-none">
              {summary.completedSceneIds.length}{' '}
              <span className="text-lg sm:text-xl text-[#26364A]/50">
                / {SCENES_LIBRARY.length}
              </span>
            </div>
            <div className="h-2 rounded-full bg-[#FFF9F0] border border-[#26364A]/20 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#72C9A6] transition-all duration-300"
                style={{ width: `${completedLessonsPercent}%` }}
              />
            </div>
          </div>

          {/* Total Words Written */}
          <div className="bg-white/95 border-2 border-[#26364A] rounded-[1.1rem_1.5rem_1.2rem_1.65rem] p-4 sm:p-5 shadow-[0_6px_0_rgba(38,54,74,0.06)] space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs sm:text-sm font-bold text-[#26364A]/75">
                إجمالي الكلمات المكتوبة
              </span>
              <span className="w-8 h-8 rounded-xl bg-[#F27C68]/25 border border-[#26364A]/30 flex items-center justify-center text-[#C94B37] shrink-0">
                <FileText className="w-4 h-4" aria-hidden="true" />
              </span>
            </div>
            <div className="font-secondary text-3xl sm:text-4xl font-bold text-[#1D7A59] tabular-nums leading-none">
              {totalWordsWritten}
            </div>
            <p className="text-xs font-semibold text-[#26364A]/65 tabular-nums">
              متوسط الوصف: {summary.averageWordCount} كلمة
            </p>
          </div>
        </section>

        {/* 3. Skill Development & Curriculum Progression */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* 3 Stages of Language Skill Development */}
          <div className="lg:col-span-7 bg-white/95 border-2 border-[#26364A] rounded-[1.75rem_1.25rem_2rem_1.35rem] p-5 sm:p-6 shadow-[0_8px_0_rgba(38,54,74,0.06)] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-xl bg-[#5799D0] border-2 border-[#26364A] flex items-center justify-center text-[#FFF9F0] shadow-[0_2px_0_#26364A] shrink-0">
                  <Compass className="w-4 h-4" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="font-secondary text-lg sm:text-xl font-bold text-[#26364A]">
                    تطوّر المهارات التعبيرية
                  </h2>
                  <p className="text-xs font-semibold text-[#26364A]/65">
                    التدرّج عبر المراحل التعليمية الثلاث
                  </p>
                </div>
              </div>
              <span className="text-xs font-bold text-[#2B6EA8] tabular-nums">
                أعلى مرحلة: {summary.highestStageReached} من 3
              </span>
            </div>

            <div className="space-y-3.5">
              {stageProgressList.map((item) => {
                const isDone =
                  item.totalScenes > 0 && item.completedScenes >= item.totalScenes;
                const isStarted = item.completedScenes > 0;
                return (
                  <div
                    key={item.stage}
                    className="rounded-2xl bg-[#FFF9F0] border border-[#26364A]/18 p-4 space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-6 h-6 rounded-lg bg-white border border-[#26364A] text-xs font-extrabold text-[#26364A] flex items-center justify-center shrink-0 tabular-nums">
                          {item.stage}
                        </span>
                        <h3 className="text-sm sm:text-base font-extrabold text-[#26364A]">
                          {item.title}
                        </h3>
                      </div>

                      <div className="flex items-center gap-2 text-xs font-bold tabular-nums">
                        <span
                          className={
                            isDone
                              ? 'text-[#1D7A59]'
                              : isStarted
                                ? 'text-[#2B6EA8]'
                                : 'text-[#26364A]/55'
                          }
                        >
                          {isDone ? 'مكتمل' : isStarted ? 'قيد التقدّم' : 'لم يبدأ'}
                        </span>
                        <span aria-hidden="true" className="text-[#26364A]/30">·</span>
                        <span className="text-[#26364A]">
                          {item.completedScenes} / {item.totalScenes} دروس
                        </span>
                      </div>
                    </div>

                    <p className="text-xs text-[#26364A]/75 leading-relaxed">
                      {item.description}
                    </p>

                    <div className="h-2.5 rounded-full bg-white border border-[#26364A]/20 overflow-hidden p-0.5">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${item.barColor}`}
                        style={{ width: `${item.percent}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Units Progress & Overall Journey Summary */}
          <div className="lg:col-span-5 bg-white/95 border-2 border-[#26364A] rounded-[1.25rem_1.75rem_1.35rem_2rem] p-5 sm:p-6 shadow-[0_8px_0_rgba(38,54,74,0.06)] flex flex-col justify-between gap-5">
            <div className="space-y-4">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-xl bg-[#72C9A6] border-2 border-[#26364A] flex items-center justify-center text-[#26364A] shadow-[0_2px_0_#26364A] shrink-0">
                  <TrendingUp className="w-4 h-4" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="font-secondary text-lg sm:text-xl font-bold text-[#26364A]">
                    ملخص وحدات المنهج
                  </h2>
                  <p className="text-xs font-semibold text-[#26364A]/65">
                    إنجاز الوحدتين ({SCENES_LIBRARY.length} دروس)
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                {unitProgressList.map((u) => (
                  <div
                    key={u.unit}
                    className="rounded-2xl bg-[#FFF9F0] border border-[#26364A]/18 p-3.5 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs sm:text-sm font-extrabold text-[#26364A] tabular-nums">
                      <span>{u.title}</span>
                      <span>
                        {u.completed} / {u.total} ({u.percent}%)
                      </span>
                    </div>
                    <div className="h-2.5 rounded-full bg-white border border-[#26364A]/20 overflow-hidden p-0.5">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          u.unit === 1 ? 'bg-[#5799D0]' : 'bg-[#F27C68]'
                        }`}
                        style={{ width: `${u.percent}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Overall First-to-Last Journey Insight */}
            <div className="rounded-2xl bg-[#F4C95D]/22 border border-[#26364A]/25 p-4 space-y-1.5">
              <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#26364A]">
                <Sparkles className="w-4 h-4 text-[#C94B37]" aria-hidden="true" />
                <span>مؤشر التطوّر العام</span>
              </div>
              <p className="text-xs sm:text-sm font-semibold text-[#26364A] leading-relaxed">
                {summary.comparison.summaryText}
              </p>
            </div>
          </div>
        </section>

        {/* 4. Achievements Grid (Unlocked vs Locked States) */}
        <section className="bg-white/95 border-2 border-[#26364A] rounded-[1.75rem_1.25rem_2rem_1.35rem] p-5 sm:p-6 shadow-[0_8px_0_rgba(38,54,74,0.06)] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-xl bg-[#F4C95D] border-2 border-[#26364A] flex items-center justify-center text-[#26364A] shadow-[0_2px_0_#26364A] shrink-0">
                <Trophy className="w-4 h-4" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-secondary text-lg sm:text-xl font-bold text-[#26364A]">
                  أوسمة الإنجاز
                </h2>
                <p className="text-xs font-semibold text-[#26364A]/65">
                  تُفتح تلقائياً مع تقدّم الطفل في التعبير والسرد
                </p>
              </div>
            </div>
            <span className="text-xs sm:text-sm font-extrabold text-[#26364A] tabular-nums">
              {unlockedCount} / {summary.achievements.length} مفتوح
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {summary.achievements.map((badge) => (
              <div
                key={badge.id}
                className={`rounded-2xl p-4 transition-colors flex items-start gap-3.5 ${
                  badge.unlocked
                    ? 'bg-[#72C9A6]/18 border-2 border-[#26364A] shadow-[0_4px_0_rgba(38,54,74,0.06)]'
                    : 'bg-[#FFF9F0] border-2 border-dashed border-[#26364A]/25 opacity-85'
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    badge.unlocked
                      ? 'bg-[#F4C95D] border-2 border-[#26364A] text-[#26364A] shadow-[0_2px_0_#26364A]'
                      : 'bg-white border border-[#26364A]/25 text-[#26364A]/45'
                  }`}
                >
                  {badge.unlocked ? (
                    <Award className="w-5 h-5" aria-hidden="true" />
                  ) : (
                    <Lock className="w-4 h-4" aria-hidden="true" />
                  )}
                </div>

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-extrabold text-[#26364A] truncate">
                      {badge.title}
                    </h3>
                    <span
                      className={`text-[11px] font-extrabold whitespace-nowrap shrink-0 ${
                        badge.unlocked ? 'text-[#1D7A59]' : 'text-[#26364A]/50'
                      }`}
                    >
                      {badge.unlocked ? 'مفتوح' : 'مقفل'}
                    </span>
                  </div>

                  <p className="text-xs text-[#26364A]/80 leading-relaxed">
                    {badge.description}
                  </p>

                  {badge.unlocked && badge.unlockedAt && (
                    <p className="text-[11px] font-bold text-[#1D7A59] tabular-nums pt-0.5">
                      تحقّق في {formatArabicDate(badge.unlockedAt)}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 5. Same-Scene First vs Last Answer Comparison */}
        <section className="bg-white/95 border-2 border-[#26364A] rounded-[1.75rem_1.25rem_2rem_1.35rem] p-5 sm:p-6 shadow-[0_8px_0_rgba(38,54,74,0.06)] space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-extrabold text-[#1D7A59]">
                <TrendingUp className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>مقارنة التطوّر في نفس المشهد</span>
              </div>
              <h2 className="font-secondary text-lg sm:text-xl font-bold text-[#26364A]">
                {sameSceneComparison.summaryText}
              </h2>
            </div>

            {attemptedScenes.length > 0 && (
              <select
                aria-label="اختر المشهد للمقارنة"
                value={sameSceneComparison.sceneId ?? ''}
                onChange={(e) => setSelectedSceneId(e.target.value)}
                className="min-h-[44px] w-full sm:w-auto rounded-2xl border-2 border-[#26364A] bg-[#FFF9F0] px-4 py-2 text-xs sm:text-sm font-extrabold text-[#26364A] cursor-pointer"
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
              <div className="space-y-3">
                {/* Concise Delta Summary Line */}
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm font-bold text-[#26364A]/80 tabular-nums">
                  <span>
                    المشهد: <strong className="text-[#26364A]">{sameSceneComparison.sceneTitle}</strong>
                  </span>
                  <span aria-hidden="true" className="text-[#26364A]/30">·</span>
                  <span>عدد المحاولات: {sameSceneComparison.attemptCountForScene}</span>
                  <span aria-hidden="true" className="text-[#26364A]/30">·</span>
                  <span
                    className={
                      sameSceneComparison.wordCountDelta >= 0
                        ? 'text-[#1D7A59]'
                        : 'text-[#2B6EA8]'
                    }
                  >
                    فرق الكلمات:{' '}
                    {sameSceneComparison.wordCountDelta > 0
                      ? `+${sameSceneComparison.wordCountDelta}`
                      : sameSceneComparison.wordCountDelta}{' '}
                    كلمة
                  </span>
                  <span aria-hidden="true" className="text-[#26364A]/30">·</span>
                  <span className="text-[#C94B37]">
                    فرق النقاط:{' '}
                    {sameSceneComparison.pointsDelta > 0
                      ? `+${sameSceneComparison.pointsDelta}`
                      : sameSceneComparison.pointsDelta}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* First Attempt */}
                  <div className="rounded-2xl border-2 border-[#26364A]/25 bg-[#FFF9F0] p-4 sm:p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[#26364A]/70 tabular-nums">
                      <strong className="text-sm text-[#26364A]">المحاولة الأولى</strong>
                      <span>
                        {formatArabicDate(sameSceneComparison.firstAttempt.createdAt)} ·{' '}
                        {sameSceneComparison.firstAttempt.wordCount} كلمة · +
                        {sameSceneComparison.firstAttempt.pointsEarned} نقطة
                      </span>
                    </div>
                    <p className="text-sm sm:text-base text-[#26364A] leading-relaxed">
                      {sameSceneComparison.firstAttempt.text}
                    </p>
                    <div className="text-xs font-semibold text-[#26364A]/75 pt-2.5 border-t border-[#26364A]/15">
                      <strong className="text-[#26364A]">التقييم:</strong>{' '}
                      {sameSceneComparison.firstAttempt.analysis.clarityRating}
                    </div>
                  </div>

                  {/* Latest Attempt */}
                  <div className="rounded-2xl border-2 border-[#26364A] bg-[#72C9A6]/18 p-4 sm:p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[#1D7A59] tabular-nums">
                      <strong className="text-sm text-[#26364A]">آخر محاولة</strong>
                      <span>
                        {formatArabicDate(sameSceneComparison.lastAttempt.createdAt)} ·{' '}
                        {sameSceneComparison.lastAttempt.wordCount} كلمة · +
                        {sameSceneComparison.lastAttempt.pointsEarned} نقطة
                      </span>
                    </div>
                    <p className="text-sm sm:text-base text-[#26364A] leading-relaxed">
                      {sameSceneComparison.lastAttempt.text}
                    </p>
                    <div className="text-xs font-semibold text-[#26364A] pt-2.5 border-t border-[#26364A]/15">
                      <strong className="text-[#1D7A59]">التقييم:</strong>{' '}
                      {sameSceneComparison.lastAttempt.analysis.clarityRating}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-[#26364A]/20 bg-[#FFF9F0] p-4 sm:p-5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[#26364A]/75 tabular-nums">
                  <strong className="text-sm text-[#26364A]">
                    المحاولة الوحيدة المسجلة ({sameSceneComparison.sceneTitle})
                  </strong>
                  <span>
                    {sameSceneComparison.firstAttempt.wordCount} كلمة · +
                    {sameSceneComparison.firstAttempt.pointsEarned} نقطة
                  </span>
                </div>
                <p className="text-sm sm:text-base text-[#26364A] leading-relaxed">
                  {sameSceneComparison.firstAttempt.text}
                </p>
              </div>
            )
          ) : (
            <div className="rounded-2xl bg-[#FFF9F0] border border-[#26364A]/15 p-4 text-sm font-medium text-[#26364A]/75">
              لا توجد محاولات مسجلة بعد لعرض المقارنة.
            </div>
          )}
        </section>

        {/* 6. Activity History */}
        <section className="bg-white/95 border-2 border-[#26364A] rounded-[1.75rem_1.25rem_2rem_1.35rem] p-5 sm:p-6 shadow-[0_8px_0_rgba(38,54,74,0.06)] space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-xl bg-[#F27C68] border-2 border-[#26364A] flex items-center justify-center text-[#26364A] shadow-[0_2px_0_#26364A] shrink-0">
                <BookOpen className="w-4 h-4" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-secondary text-lg sm:text-xl font-bold text-[#26364A]">
                  سجل المحاولات
                </h2>
                <p className="text-xs font-semibold text-[#26364A]/65 tabular-nums">
                  {sortedAttemptsDesc.length} محاولة مسجلة
                </p>
              </div>
            </div>

            {sortedAttemptsDesc.length > 0 && (
              <div
                role="group"
                aria-label="تصفية سجل المحاولات"
                className="inline-flex items-center gap-1 p-1 rounded-2xl bg-[#FFF9F0] border-2 border-[#26364A]/20 self-start sm:self-auto"
              >
                <button
                  type="button"
                  onClick={() => setHistoryFilter('all')}
                  className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-extrabold transition-colors cursor-pointer whitespace-nowrap ${
                    historyFilter === 'all'
                      ? 'bg-[#26364A] text-[#FFF9F0]'
                      : 'text-[#26364A]/75 hover:text-[#26364A]'
                  }`}
                >
                  الكل ({sortedAttemptsDesc.length})
                </button>
                <button
                  type="button"
                  onClick={() => setHistoryFilter('text')}
                  className={`min-h-[38px] inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-extrabold transition-colors cursor-pointer whitespace-nowrap ${
                    historyFilter === 'text'
                      ? 'bg-[#5799D0]/25 text-[#26364A] border border-[#26364A]'
                      : 'text-[#26364A]/75 hover:text-[#26364A]'
                  }`}
                >
                  <PenTool className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>كتابة ({textAttemptsCount})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setHistoryFilter('voice')}
                  className={`min-h-[38px] inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-extrabold transition-colors cursor-pointer whitespace-nowrap ${
                    historyFilter === 'voice'
                      ? 'bg-[#F27C68]/30 text-[#26364A] border border-[#26364A]'
                      : 'text-[#26364A]/75 hover:text-[#26364A]'
                  }`}
                >
                  <Mic className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>صوتي ({voiceAttemptsCount})</span>
                </button>
              </div>
            )}
          </div>

          {sortedAttemptsDesc.length === 0 ? (
            <div className="rounded-2xl bg-[#FFF9F0] border border-[#26364A]/18 p-6 sm:p-8 text-center space-y-2">
              <BookOpen className="w-8 h-8 text-[#5799D0] mx-auto" aria-hidden="true" />
              <p className="text-sm sm:text-base font-bold text-[#26364A]">
                لم تُسجّل أي محاولة بعد
              </p>
              <p className="text-xs sm:text-sm text-[#26364A]/75 max-w-md mx-auto leading-relaxed">
                ستظهر هنا قصص الطفل وتقييماته تلقائياً بمجرد إكماله أول درس في خارطة المغامرة.
              </p>
            </div>
          ) : filteredAttempts.length === 0 ? (
            <div className="rounded-2xl bg-[#FFF9F0] border border-[#26364A]/18 p-6 text-center text-sm font-bold text-[#26364A]/75">
              لا توجد محاولات مسجلة بهذه الطريقة حتى الآن.
            </div>
          ) : (
            <div className="space-y-3.5">
              {filteredAttempts.map((item) => (
                <article
                  key={item.id}
                  className="rounded-2xl bg-[#FFF9F0] border border-[#26364A]/20 p-4 sm:p-5 space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 min-w-0">
                      <h3 className="font-extrabold text-sm sm:text-base text-[#26364A]">
                        {item.sceneTitle}
                      </h3>
                      <span aria-hidden="true" className="text-[#26364A]/30">·</span>
                      <span className="text-xs font-bold text-[#2B6EA8] whitespace-nowrap">
                        المرحلة {item.stage}
                      </span>
                      <span aria-hidden="true" className="text-[#26364A]/30">·</span>
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[#26364A]/75 whitespace-nowrap">
                        {item.inputMethod === 'voice' ? (
                          <>
                            <Mic className="w-3.5 h-3.5 text-[#C94B37]" aria-hidden="true" />
                            <span>إملاء صوتي</span>
                          </>
                        ) : (
                          <>
                            <PenTool className="w-3.5 h-3.5 text-[#2B6EA8]" aria-hidden="true" />
                            <span>كتابة</span>
                          </>
                        )}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-bold text-[#26364A]/70 tabular-nums shrink-0">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{formatArabicDate(item.createdAt)}</span>
                      </span>
                      <span aria-hidden="true" className="text-[#26364A]/30">·</span>
                      <span>{item.wordCount} كلمة</span>
                      <span aria-hidden="true" className="text-[#26364A]/30">·</span>
                      <span className="inline-flex items-center gap-1 font-extrabold text-[#C94B37]">
                        <Award className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>+{item.pointsEarned} نقطة</span>
                      </span>
                    </div>
                  </div>

                  <p className="text-sm sm:text-base text-[#26364A] leading-[1.85] bg-white rounded-xl border border-[#26364A]/12 p-3.5">
                    {item.text}
                  </p>

                  {(item.analysis.clarityRating ||
                    item.analysis.strengths ||
                    item.analysis.improvementTip) && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs text-[#26364A]/85 pt-1">
                      {item.analysis.clarityRating && (
                        <div>
                          <strong className="text-[#1D7A59]">التقييم: </strong>
                          <span>{item.analysis.clarityRating}</span>
                        </div>
                      )}
                      {item.analysis.strengths && (
                        <div>
                          <strong className="text-[#2B6EA8]">نقطة القوة: </strong>
                          <span>{item.analysis.strengths}</span>
                        </div>
                      )}
                      {item.analysis.improvementTip && (
                        <div className="md:col-span-2">
                          <strong className="text-[#8A5A00]">توصية التطوير: </strong>
                          <span>{item.analysis.improvementTip}</span>
                        </div>
                      )}
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
