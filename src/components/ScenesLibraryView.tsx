import { useMemo } from 'react';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { ACTIVITY_STAGES, SCENES_LIBRARY } from '../data/scenes.ts';
import type { ChildAttempt, ChildProfile, SceneActivity } from '../types/huka.ts';
import { SceneArtwork } from './SceneArtwork.tsx';

interface ScenesLibraryViewProps {
  child: ChildProfile;
  attempts: ChildAttempt[];
  completedSceneIds: string[];
  onSelectScene: (scene: SceneActivity) => void;
}

export function ScenesLibraryView({
  child,
  attempts,
  completedSceneIds,
  onSelectScene,
}: ScenesLibraryViewProps) {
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

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white border border-slate-200 rounded-2xl p-5">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">
            اختر مشهداً لتبدأ يا {child.name}
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            المرحلة الحالية: {ACTIVITY_STAGES[child.currentStage].title}
          </p>
        </div>

        <div className="text-sm font-bold text-slate-700 tabular-nums">
          المكتمل: <span className="text-[#10B981]">{completedSceneIds.length}</span> /{' '}
          {SCENES_LIBRARY.length}
        </div>
      </section>

      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {SCENES_LIBRARY.map((scene, index) => {
          const isCompleted = completedSceneIds.includes(scene.id);
          const bestPoints = pointsByScene.get(scene.id);

          return (
            <article
              key={scene.id}
              className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col justify-between shadow-sm"
            >
              <div>
                <div className="aspect-[4/3] bg-slate-100">
                  <SceneArtwork scene={scene} />
                </div>

                <div className="p-5 space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs font-bold tabular-nums">
                    <span className="text-slate-500">
                      {index + 1}. المرحلة {scene.stage}
                    </span>

                    {isCompleted ? (
                      <span className="inline-flex items-center gap-1 text-[#10B981]">
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>مكتمل (+{bestPoints ?? 15} نقطة)</span>
                      </span>
                    ) : (
                      <span className="text-[#0EA5E9]">جديد</span>
                    )}
                  </div>

                  <h2 className="font-secondary text-lg font-bold text-slate-900">
                    {scene.title}
                  </h2>

                  <p className="text-sm text-slate-600 line-clamp-2">
                    {scene.promptQuestion}
                  </p>
                </div>
              </div>

              <div className="px-5 pb-5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => onSelectScene(scene)}
                  className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-colors cursor-pointer ${
                    isCompleted
                      ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-200'
                      : 'bg-[#F97316] hover:bg-orange-600 text-white'
                  }`}
                >
                  <span>{isCompleted ? 'فتح المشهد مجدداً' : 'ابدأ المشهد'}</span>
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
