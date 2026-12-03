import { useMemo, useState } from 'react';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { ACTIVITY_STAGES, SCENES_LIBRARY } from '../data/scenes.ts';
import type { ActivityStage, ChildAttempt, ChildProfile, SceneActivity } from '../types/huka.ts';
import { SceneArtwork } from './SceneArtwork.tsx';

interface ScenesLibraryViewProps {
  child: ChildProfile;
  attempts: ChildAttempt[];
  completedSceneIds: string[];
  onSelectScene: (scene: SceneActivity) => void;
}

type StageFilter = 'all' | ActivityStage;

const STAGE_FILTERS: Array<{ id: StageFilter; label: string }> = [
  { id: 'all', label: 'كل المشاهد' },
  { id: 1, label: 'المرحلة 1 · وصف مشهد' },
  { id: 2, label: 'المرحلة 2 · جمل متسلسلة' },
  { id: 3, label: 'المرحلة 3 · تأليف قصة' },
];

export function ScenesLibraryView({
  child,
  attempts,
  completedSceneIds,
  onSelectScene,
}: ScenesLibraryViewProps) {
  const [stageFilter, setStageFilter] = useState<StageFilter>('all');

  const pointsByScene = useMemo(() => {
    const map = new Map<string, number>();
    for (const attempt of attempts) {
      const existing = map.get(attempt.sceneId) ?? 0;
      if (attempt.pointsEarned > existing) {
        map.set(attempt.sceneId, attempt.pointsEarned);
      }
    }
    return map;
  }, [attempts]);

  const filteredScenes = useMemo(() => {
    if (stageFilter === 'all') {
      return SCENES_LIBRARY;
    }
    return SCENES_LIBRARY.filter((scene) => scene.stage === stageFilter);
  }, [stageFilter]);

  const completionRatio = Math.round(
    (completedSceneIds.length / Math.max(1, SCENES_LIBRARY.length)) * 100,
  );

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Header & progress summary */}
      <section className="bg-white border border-[#E7E2D8] rounded-3xl p-5 sm:p-6 shadow-[0_6px_24px_rgba(24,34,48,0.03)] space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className="font-secondary text-2xl sm:text-3xl font-bold text-[#182230]">
              اختر مشهداً لتبدأ يا {child.name}
            </h1>
            <p className="text-sm text-[#475569]">
              مرحلتك الحالية: <strong className="text-[#182230]">{ACTIVITY_STAGES[child.currentStage].title}</strong>
              <span className="mx-2 text-slate-300" aria-hidden="true">·</span>
              <span>{ACTIVITY_STAGES[child.currentStage].description}</span>
            </p>
          </div>

          <div className="shrink-0 min-w-[180px] space-y-1.5">
            <div className="flex items-center justify-between text-xs font-bold tabular-nums">
              <span className="text-[#475569]">تقدّم المشاهد</span>
              <span className="text-[#059669]">
                {completedSceneIds.length} / {SCENES_LIBRARY.length}
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-[#F3EFE6] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#059669] transition-all duration-300"
                style={{ width: `${completionRatio}%` }}
              />
            </div>
          </div>
        </div>

        {/* Interactive Stage Filter Tabs */}
        <div
          className="flex flex-wrap items-center gap-1.5 p-1.5 bg-[#F3EFE6] rounded-2xl w-fit"
          role="tablist"
          aria-label="تصفية المشاهد حسب المرحلة"
        >
          {STAGE_FILTERS.map((tab) => {
            const isActive = stageFilter === tab.id;
            return (
              <button
                key={String(tab.id)}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setStageFilter(tab.id)}
                className={`px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-white text-[#182230] shadow-sm'
                    : 'text-[#475569] hover:text-[#182230]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Scenes Grid */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredScenes.map((scene) => {
          const originalIndex = SCENES_LIBRARY.findIndex((s) => s.id === scene.id);
          const isCompleted = completedSceneIds.includes(scene.id);
          const bestPoints = pointsByScene.get(scene.id);

          return (
            <article
              key={scene.id}
              className="bg-white border border-[#E7E2D8] rounded-3xl overflow-hidden flex flex-col justify-between shadow-[0_6px_24px_rgba(24,34,48,0.03)] hover:border-[#BAE6FD] transition-colors"
            >
              <div>
                <div className="aspect-[4/3] bg-[#F3EFE6] overflow-hidden">
                  <SceneArtwork scene={scene} />
                </div>

                <div className="p-5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-xs font-bold tabular-nums">
                    <span className="text-[#475569]">
                      {originalIndex + 1}. المرحلة {scene.stage} · {scene.stageLabel}
                    </span>

                    {isCompleted ? (
                      <span className="inline-flex items-center gap-1 text-[#059669] whitespace-nowrap shrink-0">
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>مكتمل (+{bestPoints ?? 15})</span>
                      </span>
                    ) : (
                      <span className="text-[#0284C7] whitespace-nowrap shrink-0">جديد</span>
                    )}
                  </div>

                  <h2 className="font-secondary text-xl font-bold text-[#182230]">
                    {scene.title}
                  </h2>

                  <p className="text-sm text-[#475569] leading-relaxed line-clamp-2">
                    {scene.promptQuestion}
                  </p>
                </div>
              </div>

              <div className="px-5 pb-5 pt-3 border-t border-[#F3EFE6]">
                <button
                  type="button"
                  onClick={() => onSelectScene(scene)}
                  className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-colors cursor-pointer ${
                    isCompleted
                      ? 'bg-[#ECFDF5] hover:bg-emerald-100 text-[#065F46] border border-emerald-200'
                      : 'bg-[#EA580C] hover:bg-[#C2410C] text-white'
                  }`}
                >
                  <span>{isCompleted ? 'أعد كتابة المشهد' : 'ابدأ المشهد'}</span>
                  <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
}
