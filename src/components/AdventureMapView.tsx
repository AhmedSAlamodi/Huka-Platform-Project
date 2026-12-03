import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Compass,
  Crown,
  Edit3,
  Flag,
  Lock,
  Play,
  Sparkles,
  Star,
  Target,
  Trophy,
  X,
} from 'lucide-react';
import { ADVENTURE_UNITS, SCENES_LIBRARY } from '../data/scenes.ts';
import {
  computeAdventureMapProgress,
  type AdventureLessonNode,
} from '../logic/progress.ts';
import type { ChildAttempt, ChildProfile, SceneActivity } from '../types/huka.ts';
import { SceneArtwork } from './SceneArtwork.tsx';

interface AdventureMapViewProps {
  child: ChildProfile;
  attempts: ChildAttempt[];
  completedSceneIds: string[];
  onSelectScene: (scene: SceneActivity) => void;
  onEditProfile: () => void;
}

/**
 * Snake-like winding coordinates inside a 420 x 880 responsive stage.
 * Kept safely within x=[106..314] so labels and medallions never clip on narrow 360px phones.
 */
const PATH_NODE_COORDS: ReadonlyArray<{ x: number; y: number }> = [
  { x: 210, y: 88 },
  { x: 306, y: 262 },
  { x: 214, y: 440 },
  { x: 114, y: 618 },
  { x: 210, y: 792 },
];

const STAGE_WIDTH = 420;
const STAGE_HEIGHT = 880;

function buildSnakeCurvePath(
  from: { x: number; y: number },
  to: { x: number; y: number },
): string {
  const dy = to.y - from.y;
  const c1x = from.x;
  const c1y = from.y + dy * 0.54;
  const c2x = to.x;
  const c2y = to.y - dy * 0.46;
  return `M ${from.x} ${from.y} C ${c1x} ${c1y}, ${c2x} ${c2y}, ${to.x} ${to.y}`;
}

function getCubicMidpoint(
  from: { x: number; y: number },
  to: { x: number; y: number },
): { x: number; y: number } {
  return {
    x: (from.x + to.x) / 2,
    y: (from.y + to.y) / 2,
  };
}

interface LockedFeedbackState {
  nodeId: string;
  message: string;
}

interface UnitPathTrackProps {
  nodes: AdventureLessonNode[];
  unitNumber: 1 | 2;
  unitLocked: boolean;
  pointsByScene: Map<string, number>;
  activePopoverNodeId: string | null;
  lockedFeedback: LockedFeedbackState | null;
  onNodeClick: (node: AdventureLessonNode) => void;
  onStartLesson: (scene: SceneActivity) => void;
  onClosePopover: () => void;
}

function UnitPathTrack({
  nodes,
  unitNumber,
  unitLocked,
  pointsByScene,
  activePopoverNodeId,
  lockedFeedback,
  onNodeClick,
  onStartLesson,
  onClosePopover,
}: UnitPathTrackProps) {
  const activeTrailColor = unitNumber === 1 ? '#0284C7' : '#EA580C';

  return (
    <div className="relative w-full max-w-[440px] mx-auto h-[880px] select-none">
      {/* Winding SVG Snake Trail — aligned center-to-center with medallions */}
      <svg
        viewBox={`0 0 ${STAGE_WIDTH} ${STAGE_HEIGHT}`}
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full pointer-events-none"
        aria-hidden="true"
      >
        {nodes.slice(0, -1).map((node, index) => {
          const from = PATH_NODE_COORDS[index];
          const to = PATH_NODE_COORDS[index + 1];
          const nextNode = nodes[index + 1];
          const d = buildSnakeCurvePath(from, to);
          const mid = getCubicMidpoint(from, to);

          const isCompletedEdge = node.isCompleted && nextNode.isUnlocked;
          const isLockedEdge = unitLocked || !nextNode.isUnlocked;
          const isNextMilestone = nextNode.unitOrder === 5;

          return (
            <g key={`${node.scene.id}-to-${nextNode.scene.id}`}>
              {/* Soft outer halo cushion over the live background */}
              <path
                d={d}
                fill="none"
                stroke={
                  isLockedEdge
                    ? 'rgba(226, 232, 240, 0.55)'
                    : 'rgba(255, 255, 255, 0.85)'
                }
                strokeWidth="22"
                strokeLinecap="round"
              />

              {/* Primary road stroke */}
              <path
                d={d}
                fill="none"
                stroke={
                  isCompletedEdge
                    ? '#10B981'
                    : isLockedEdge
                      ? '#CBD5E1'
                      : isNextMilestone
                        ? '#F59E0B'
                        : activeTrailColor
                }
                strokeWidth={isLockedEdge ? '7' : '10'}
                strokeLinecap="round"
                strokeDasharray={isLockedEdge ? '11 13' : undefined}
              />

              {/* Subtle inner highlight thread on unlocked segments */}
              {!isLockedEdge && (
                <path
                  d={d}
                  fill="none"
                  stroke="rgba(255, 255, 255, 0.42)"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeDasharray="6 15"
                />
              )}

              {/* Stepping-stone marker at midpoint */}
              <circle
                cx={mid.x}
                cy={mid.y}
                r={isLockedEdge ? 4.5 : 6}
                fill={
                  isCompletedEdge
                    ? '#ECFDF5'
                    : isLockedEdge
                      ? '#F1F5F9'
                      : '#FFFFFF'
                }
                stroke={
                  isCompletedEdge
                    ? '#059669'
                    : isLockedEdge
                      ? '#94A3B8'
                      : isNextMilestone
                        ? '#D97706'
                        : activeTrailColor
                }
                strokeWidth="2.5"
              />
            </g>
          );
        })}
      </svg>

      {/* Lesson Medallion Nodes — strictly centered at (leftPct%, topPct%) */}
      {nodes.map((node, index) => {
        const coord = PATH_NODE_COORDS[index];
        const leftPct = (coord.x / STAGE_WIDTH) * 100;
        const topPct = (coord.y / STAGE_HEIGHT) * 100;
        const bestPoints = pointsByScene.get(node.scene.id);

        const isCompleted = node.status === 'completed';
        const isCurrent = node.status === 'current';
        const isLocked = node.status === 'locked';
        const isMilestone = node.unitOrder === 5;
        const showLockedTooltip = lockedFeedback?.nodeId === node.scene.id;
        const showDesktopPopover =
          !isLocked && activePopoverNodeId === node.scene.id;

        // Medallion surface & 3D bevel gradients
        let medallionSurface =
          'bg-gradient-to-b from-[#F1F5F9] to-[#E2E8F0] border-b-[6px] border-[#CBD5E1] text-slate-400 shadow-[0_6px_14px_rgba(15,23,42,0.06)] hover:from-[#E2E8F0] hover:to-[#CBD5E1]/90';

        if (isCompleted && isMilestone) {
          medallionSurface =
            'bg-gradient-to-b from-[#FBBF24] via-[#F59E0B] to-[#D97706] border-b-[8px] border-[#92400E] text-white shadow-[0_12px_26px_rgba(217,119,6,0.34)] hover:-translate-y-0.5 hover:brightness-105 active:translate-y-1 active:border-b-[2px]';
        } else if (isCompleted) {
          medallionSurface =
            'bg-gradient-to-b from-[#34D399] via-[#10B981] to-[#059669] border-b-[8px] border-[#047857] text-white shadow-[0_12px_24px_rgba(5,150,105,0.28)] hover:-translate-y-0.5 hover:brightness-105 active:translate-y-1 active:border-b-[2px]';
        } else if (isCurrent && isMilestone) {
          medallionSurface =
            'bg-gradient-to-b from-[#8B5CF6] via-[#7C3AED] to-[#6D28D9] border-b-[8px] border-[#4C1D95] text-white shadow-[0_0_0_6px_rgba(255,255,255,0.92),0_14px_30px_rgba(109,40,217,0.36)] hover:-translate-y-0.5 hover:brightness-105 active:translate-y-1 active:border-b-[2px]';
        } else if (isCurrent) {
          medallionSurface =
            'bg-gradient-to-b from-[#FB923C] via-[#F97316] to-[#EA580C] border-b-[8px] border-[#9A3412] text-white shadow-[0_0_0_6px_rgba(255,255,255,0.92),0_14px_30px_rgba(234,88,12,0.34)] hover:-translate-y-0.5 hover:brightness-105 active:translate-y-1 active:border-b-[2px]';
        } else if (isLocked && isMilestone) {
          medallionSurface =
            'bg-gradient-to-b from-[#FEF3C7]/90 to-[#FDE68A]/75 border-b-[6px] border-[#F59E0B]/45 text-[#B45309]/70 shadow-[0_6px_16px_rgba(217,119,6,0.10)] hover:brightness-98';
        }

        const medallionSize = isMilestone
          ? 'w-[92px] h-[92px] sm:w-[102px] sm:h-[102px]'
          : 'w-[84px] h-[84px] sm:w-[92px] sm:h-[92px]';

        return (
          <div
            key={node.scene.id}
            style={{ left: `${leftPct}%`, top: `${topPct}%` }}
            className={`absolute -translate-x-1/2 -translate-y-1/2 ${
              showDesktopPopover || showLockedTooltip
                ? 'z-30'
                : isCurrent
                  ? 'z-20'
                  : 'z-10'
            }`}
          >
            {/* Floating "ابدأ هنا!" Speech Bubble anchored strictly ABOVE the medallion */}
            {isCurrent && !showDesktopPopover && (
              <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-3 animate-huka-float pointer-events-none">
                <div
                  className={`px-3.5 py-1.5 rounded-2xl bg-white border-2 text-xs font-extrabold shadow-md whitespace-nowrap flex items-center gap-1.5 ${
                    isMilestone
                      ? 'border-[#7C3AED] text-[#6D28D9]'
                      : 'border-[#EA580C] text-[#EA580C]'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{isMilestone ? 'تحدي المرحلة · ابدأ!' : 'ابدأ هنا!'}</span>
                </div>
                <div
                  className={`w-3 h-3 bg-white border-r-2 border-b-2 rotate-45 mx-auto -mt-1.5 ${
                    isMilestone ? 'border-[#7C3AED]' : 'border-[#EA580C]'
                  }`}
                  aria-hidden="true"
                />
              </div>
            )}

            {/* Friendly Locked Explanation Tooltip anchored above tapped locked node */}
            {showLockedTooltip && lockedFeedback && (
              <div
                role="status"
                className="absolute bottom-full left-1/2 -translate-x-1/2 mb-3 w-[225px] sm:w-[250px] animate-huka-pop"
              >
                <div className="px-3.5 py-2.5 rounded-2xl bg-[#182230] text-white text-xs font-bold text-center shadow-xl leading-relaxed">
                  {lockedFeedback.message}
                </div>
                <div
                  className="w-3 h-3 bg-[#182230] rotate-45 mx-auto -mt-1.5"
                  aria-hidden="true"
                />
              </div>
            )}

            {/* Pulsing Halo Ring on Active Lesson */}
            {isCurrent && (
              <span
                aria-hidden="true"
                className={`absolute inset-[-10px] rounded-full border-[3px] animate-huka-pulse-ring pointer-events-none ${
                  isMilestone ? 'border-[#7C3AED]/55' : 'border-[#EA580C]/55'
                }`}
              />
            )}

            {/* Circular 3D Medallion Button */}
            <button
              type="button"
              onClick={() => onNodeClick(node)}
              aria-label={
                isLocked
                  ? `${node.scene.title} — مقفل حتى إتمام الدرس السابق`
                  : `${node.scene.title} — ${isCompleted ? 'مكتمل، اضغط للمعاينة أو البدء' : 'الدرس الحالي، اضغط للمعاينة أو البدء'}`
              }
              className={`group relative ${medallionSize} rounded-full flex items-center justify-center transition-all duration-150 cursor-pointer focus-visible:outline-offset-4 ${medallionSurface}`}
            >
              {/* Inner crisp highlight ring */}
              <span
                aria-hidden="true"
                className={`absolute inset-1.5 rounded-full border pointer-events-none ${
                  isLocked ? 'border-white/55' : 'border-white/40'
                }`}
              />

              {/* Circular Story Artwork Badge on Unlocked Nodes */}
              {!isLocked && (
                <span className="absolute -top-1.5 -left-1.5 w-8 h-8 sm:w-9 sm:h-9 rounded-full overflow-hidden border-[2.5px] border-white shadow-md bg-white">
                  <SceneArtwork scene={node.scene} />
                </span>
              )}

              {/* Earned Score Badge on Completed Nodes */}
              {isCompleted && (
                <span className="absolute -bottom-1 -right-2 inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-[#182230] border-2 border-white text-[#FBBF24] text-[10px] font-extrabold tabular-nums shadow-sm">
                  <Star className="w-2.5 h-2.5 fill-current" aria-hidden="true" />
                  <span>+{bestPoints ?? 15}</span>
                </span>
              )}

              {/* Node Glyph */}
              {isCompleted && isMilestone ? (
                <Crown className="w-10 h-10 stroke-[2.4]" aria-hidden="true" />
              ) : isCompleted ? (
                <Check className="w-9 h-9 stroke-[3.2]" aria-hidden="true" />
              ) : isCurrent && isMilestone ? (
                <Trophy className="w-9 h-9 stroke-[2.3]" aria-hidden="true" />
              ) : isCurrent ? (
                <Play className="w-9 h-9 fill-current mr-0.5" aria-hidden="true" />
              ) : isMilestone ? (
                <div className="flex flex-col items-center gap-0.5">
                  <Crown className="w-5 h-5" aria-hidden="true" />
                  <Lock className="w-4 h-4" aria-hidden="true" />
                </div>
              ) : (
                <div className="flex flex-col items-center gap-0.5">
                  <Lock className="w-5 h-5 text-slate-500" aria-hidden="true" />
                  <span className="text-[10px] font-extrabold text-slate-500 tabular-nums">
                    {node.unitOrder}
                  </span>
                </div>
              )}
            </button>

            {/* Clean Typographic Title Label anchored strictly BELOW the medallion */}
            <button
              type="button"
              onClick={() => onNodeClick(node)}
              className="absolute top-full left-1/2 -translate-x-1/2 mt-2 w-[152px] sm:w-[176px] text-center cursor-pointer group focus-visible:outline-offset-2"
            >
              <div
                className={`px-2.5 py-1.5 rounded-2xl backdrop-blur-md transition-all ${
                  isLocked
                    ? 'bg-white/55 text-slate-500 group-hover:bg-white/75'
                    : isCurrent
                      ? 'bg-white/88 shadow-sm text-[#182230] group-hover:bg-white'
                      : 'bg-white/80 shadow-xs text-[#182230] group-hover:bg-white'
                }`}
              >
                <div className="text-[11px] sm:text-xs font-extrabold leading-snug line-clamp-2">
                  <span
                    className={`tabular-nums ml-1 ${
                      isLocked
                        ? 'text-slate-400'
                        : isMilestone
                          ? 'text-[#D97706]'
                          : isCurrent
                            ? 'text-[#EA580C]'
                            : 'text-[#059669]'
                    }`}
                  >
                    {node.unitOrder}.
                  </span>
                  {node.scene.title}
                </div>
                <div className="text-[10px] font-bold mt-0.5">
                  {isMilestone && !isLocked && !isCompleted ? (
                    <span className="text-[#7C3AED]">تحدي نهاية الوحدة</span>
                  ) : isCompleted ? (
                    <span className="text-[#059669]">مكتمل</span>
                  ) : isCurrent ? (
                    <span className="text-[#EA580C]">جاهز للبدء</span>
                  ) : isMilestone ? (
                    <span className="text-[#B45309]/80">تحدي مقفل</span>
                  ) : (
                    <span className="text-slate-400">مقفل</span>
                  )}
                </div>
              </div>
            </button>

            {/* Desktop Duolingo-style Quick-Start Popover anchored to tapped unlocked node */}
            {showDesktopPopover && (
              <div
                className={`hidden lg:block absolute left-1/2 -translate-x-1/2 w-64 z-40 animate-huka-pop ${
                  index === nodes.length - 1 ? 'bottom-full mb-3' : 'top-full mt-3'
                }`}
                role="dialog"
                aria-label={`معاينة درس ${node.scene.title}`}
              >
                {index !== nodes.length - 1 && (
                  <div
                    className="w-3.5 h-3.5 bg-white border-t border-l border-[#E7E2D8] rotate-45 mx-auto -mb-2 relative z-10"
                    aria-hidden="true"
                  />
                )}
                <div className="relative bg-white/98 backdrop-blur-md border border-[#E7E2D8] rounded-2xl p-4 shadow-[0_18px_40px_rgba(24,34,48,0.16)] space-y-3 text-right">
                  <div className="flex items-start justify-between gap-2">
                    <div className="text-[11px] font-bold text-[#0284C7]">
                      الوحدة {node.scene.unit} · الدرس {node.unitOrder}
                      {isMilestone ? ' · محطة تحدي' : ''}
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onClosePopover();
                      }}
                      aria-label="إغلاق المعاينة"
                      className="text-slate-400 hover:text-[#182230] p-0.5 cursor-pointer"
                    >
                      <X className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>

                  <h3 className="font-secondary text-base font-bold text-[#182230] leading-snug">
                    {node.scene.title}
                  </h3>

                  <p className="text-xs text-[#475569] leading-relaxed line-clamp-2">
                    {node.scene.promptQuestion}
                  </p>

                  <button
                    type="button"
                    onClick={() => onStartLesson(node.scene)}
                    className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-white text-xs font-extrabold transition-all cursor-pointer ${
                      isCompleted
                        ? 'bg-[#059669] hover:bg-emerald-700 shadow-[0_3px_0_#065F46]'
                        : isMilestone
                          ? 'bg-[#7C3AED] hover:bg-violet-700 shadow-[0_3px_0_#4C1D95]'
                          : 'bg-[#EA580C] hover:bg-[#C2410C] shadow-[0_3px_0_#9A3412]'
                    }`}
                  >
                    <span>
                      {isCompleted ? 'أعد التمرين وطوّره' : 'ابدأ هذا الدرس'}
                    </span>
                    <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
                {index === nodes.length - 1 && (
                  <div
                    className="w-3.5 h-3.5 bg-white border-r border-b border-[#E7E2D8] rotate-45 mx-auto -mt-2 relative z-10"
                    aria-hidden="true"
                  />
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

interface UnitSectionBannerProps {
  unitNumber: 1 | 2;
  completedCount: number;
  isLocked: boolean;
  unit1RemainingCount?: number;
}

function UnitSectionBanner({
  unitNumber,
  completedCount,
  isLocked,
  unit1RemainingCount = 0,
}: UnitSectionBannerProps) {
  const unit = ADVENTURE_UNITS[unitNumber];
  const pct = Math.round((completedCount / 5) * 100);
  const isComplete = completedCount >= 5;
  const isUnit1 = unitNumber === 1;

  const bannerStyle = isLocked
    ? 'bg-white/60 backdrop-blur-md border-2 border-dashed border-slate-300/90 text-slate-700'
    : isUnit1
      ? 'bg-gradient-to-l from-[#0284C7] via-[#0EA5E9] to-[#0284C7] text-white shadow-[0_12px_30px_rgba(2,132,199,0.22)]'
      : 'bg-gradient-to-l from-[#EA580C] via-[#F59E0B] to-[#EA580C] text-white shadow-[0_12px_30px_rgba(234,88,12,0.22)]';

  return (
    <div className={`rounded-3xl p-5 sm:p-6 transition-all ${bannerStyle}`}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5 flex-1">
          <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold">
            <span
              className={`inline-flex items-center gap-1.5 ${
                isLocked ? 'text-slate-500' : 'text-white/90'
              }`}
            >
              {isLocked ? (
                <Lock className="w-3.5 h-3.5" aria-hidden="true" />
              ) : isUnit1 ? (
                <Star className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
              ) : (
                <Trophy className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>{unit.badgeLabel}</span>
            </span>

            {isComplete && (
              <>
                <span aria-hidden="true" className="opacity-60">·</span>
                <span className="inline-flex items-center gap-1 text-emerald-100">
                  <Check className="w-3.5 h-3.5 stroke-[3]" aria-hidden="true" />
                  <span>مكتملة بالكامل</span>
                </span>
              </>
            )}
          </div>

          <h2 className="font-secondary text-xl sm:text-2xl font-bold text-balance">
            {unit.title}
          </h2>

          <p
            className={`text-xs sm:text-sm leading-relaxed flex items-start gap-1.5 ${
              isLocked ? 'text-slate-600' : 'text-white/95'
            }`}
          >
            <Target
              className={`w-4 h-4 shrink-0 mt-0.5 ${
                isLocked ? 'text-[#EA580C]' : 'text-white/90'
              }`}
              aria-hidden="true"
            />
            <span>
              {isLocked
                ? `${unit.description} (تُفتح بعد إتمام الوحدة 1 — متبقي ${unit1RemainingCount} ${unit1RemainingCount === 1 ? 'درس' : 'دروس'}).`
                : unit.description}
            </span>
          </p>
        </div>

        {/* 5-Lesson Progress Indicator */}
        <div
          className={`shrink-0 rounded-2xl px-4 py-3 min-w-[168px] space-y-2 ${
            isLocked
              ? 'bg-white/75 border border-slate-200 text-slate-600'
              : 'bg-white/16 backdrop-blur-xs border border-white/25 text-white'
          }`}
        >
          <div className="flex items-center justify-between gap-3 text-xs font-extrabold tabular-nums">
            <span>{isLocked ? 'مقفلة' : 'تقدّم الوحدة'}</span>
            <span>{isLocked ? '0 / 5' : `${completedCount} / 5`}</span>
          </div>

          <div className="flex items-center gap-1.5" aria-hidden="true">
            {[1, 2, 3, 4, 5].map((step) => {
              const filled = !isLocked && step <= completedCount;
              return (
                <div
                  key={step}
                  className={`h-2 flex-1 rounded-full transition-all ${
                    isLocked
                      ? 'bg-slate-200'
                      : filled
                        ? 'bg-white'
                        : 'bg-white/30'
                  }`}
                />
              );
            })}
          </div>

          <div
            className={`text-[11px] font-bold tabular-nums ${
              isLocked ? 'text-slate-500' : 'text-white/90'
            }`}
          >
            {isLocked ? 'أتمم الوحدة 1 أولاً' : `${pct}% مكتمل`}
          </div>
        </div>
      </div>
    </div>
  );
}

export function AdventureMapView({
  child,
  attempts,
  completedSceneIds,
  onSelectScene,
  onEditProfile,
}: AdventureMapViewProps) {
  const mapProgress = useMemo(
    () => computeAdventureMapProgress(SCENES_LIBRARY, completedSceneIds),
    [completedSceneIds],
  );

  const [selectedNodeId, setSelectedNodeId] = useState<string>(
    mapProgress.currentLessonScene.id,
  );
  const [desktopPopoverNodeId, setDesktopPopoverNodeId] = useState<string | null>(
    null,
  );
  const [mobileSheetNode, setMobileSheetNode] =
    useState<AdventureLessonNode | null>(null);
  const [lockedFeedback, setLockedFeedback] =
    useState<LockedFeedbackState | null>(null);

  // Sync companion preview when the active current lesson advances
  useEffect(() => {
    setSelectedNodeId(mapProgress.currentLessonScene.id);
    setDesktopPopoverNodeId(null);
    setMobileSheetNode(null);
  }, [mapProgress.currentLessonScene.id]);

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

  const selectedNode = useMemo(
    () =>
      mapProgress.nodes.find((n) => n.scene.id === selectedNodeId) ??
      mapProgress.nodes.find(
        (n) => n.scene.id === mapProgress.currentLessonScene.id,
      ) ??
      mapProgress.nodes[0],
    [mapProgress, selectedNodeId],
  );

  const totalCompletionPct = Math.round(
    (mapProgress.completedCount / Math.max(1, mapProgress.totalCount)) * 100,
  );
  const unit1Remaining = Math.max(0, 5 - mapProgress.unit1CompletedCount);

  function handleNodeClick(node: AdventureLessonNode) {
    if (!node.isUnlocked) {
      setDesktopPopoverNodeId(null);
      const previousNode = mapProgress.nodes[node.globalIndex - 1];
      if (node.scene.unit === 2 && !mapProgress.isUnit2Unlocked) {
        setLockedFeedback({
          nodeId: node.scene.id,
          message: `الوحدة 2 مقفلة حتى إتمام الوحدة 1 (${mapProgress.unit1CompletedCount}/5) — أكمل «${mapProgress.currentLessonScene.title}» أولاً.`,
        });
      } else {
        setLockedFeedback({
          nodeId: node.scene.id,
          message: `أتمم الدرس السابق «${previousNode?.scene.title ?? ''}» أولاً لفتح درس «${node.scene.title}».`,
        });
      }
      return;
    }

    setLockedFeedback(null);
    setSelectedNodeId(node.scene.id);

    // Responsive interaction: mobile/tablet opens slide-up lesson preview sheet;
    // desktop opens inline Duolingo popover (and clicking a second time launches directly).
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setMobileSheetNode(node);
      return;
    }

    if (desktopPopoverNodeId === node.scene.id) {
      onSelectScene(node.scene);
    } else {
      setDesktopPopoverNodeId(node.scene.id);
    }
  }

  function handleJumpToUnit(elementId: string) {
    const el = document.getElementById(elementId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  const selectedIsCompleted = selectedNode.isCompleted;
  const selectedIsMilestone = selectedNode.unitOrder === 5;
  const selectedBestPoints = pointsByScene.get(selectedNode.scene.id);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 sm:py-8 space-y-7 animate-huka-enter">
      {/* Translucent Atmospheric Header Strip (blends into InteractiveBackground) */}
      <section className="bg-white/55 backdrop-blur-md border border-white/75 rounded-3xl p-4 sm:p-6 shadow-[0_10px_32px_rgba(24,34,48,0.05)] space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="font-secondary text-2xl sm:text-3xl font-bold text-[#182230] text-balance">
                خارطة مغامرة {child.name}
              </h1>
              <button
                type="button"
                onClick={onEditProfile}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white/80 hover:bg-white border border-[#E7E2D8] text-xs font-bold text-[#475569] hover:text-[#182230] transition-colors cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>تعديل الاسم والعمر</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-[#475569] tabular-nums">
              <span>العمر {child.age} سنوات</span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span>
                التقدّم العام: {mapProgress.completedCount} من {mapProgress.totalCount} دروس
              </span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span>التقدّم بالتسلسل درساً بعد درس</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Segmented Unit Jump Controls */}
            <div className="flex items-center gap-1 p-1 rounded-xl bg-white/75 border border-[#E7E2D8]">
              <button
                type="button"
                onClick={() => handleJumpToUnit('huka-unit-1')}
                className="px-3 py-1.5 rounded-lg text-xs font-bold text-[#0284C7] hover:bg-[#EFF8FF] transition-colors whitespace-nowrap cursor-pointer"
              >
                الوحدة 1 ({mapProgress.unit1CompletedCount}/5)
              </button>
              <button
                type="button"
                onClick={() => handleJumpToUnit('huka-unit-2')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                  mapProgress.isUnit2Unlocked
                    ? 'text-[#EA580C] hover:bg-[#FFF7ED]'
                    : 'text-slate-500 hover:bg-slate-100'
                }`}
              >
                الوحدة 2 ({mapProgress.isUnit2Unlocked ? `${mapProgress.unit2CompletedCount}/5` : 'مقفلة'})
              </button>
            </div>

            {/* Direct Resume CTA */}
            <button
              type="button"
              onClick={() => onSelectScene(mapProgress.currentLessonScene)}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white text-xs sm:text-sm font-extrabold shadow-[0_4px_0_#9A3412] active:translate-y-0.5 active:shadow-[0_2px_0_#9A3412] transition-all whitespace-nowrap cursor-pointer"
            >
              <span>
                {mapProgress.completedCount === mapProgress.totalCount
                  ? 'أعد التحدي الختامي'
                  : 'واصل محطتك الآن'}
              </span>
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Full-Width Progress Bar */}
        <div className="space-y-1.5">
          <div className="h-2.5 rounded-full bg-white/80 border border-[#E7E2D8]/80 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-l from-[#10B981] via-[#0EA5E9] to-[#EA580C] transition-all duration-300"
              style={{ width: `${totalCompletionPct}%` }}
            />
          </div>
        </div>

        {/* Accessible Locked Notice Banner if User Tapped a Locked Lesson */}
        {lockedFeedback && (
          <div
            role="status"
            className="rounded-2xl bg-[#FFFBEB]/95 border border-amber-300 px-4 py-3 text-xs sm:text-sm font-bold text-amber-900 flex items-center justify-between gap-3 animate-huka-pop"
          >
            <div className="flex items-center gap-2">
              <Lock className="w-4 h-4 shrink-0 text-[#D97706]" aria-hidden="true" />
              <span>{lockedFeedback.message}</span>
            </div>
            <button
              type="button"
              onClick={() => setLockedFeedback(null)}
              aria-label="إغلاق التنبيه"
              className="text-amber-700 hover:text-amber-950 p-1 cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        )}
      </section>

      {/* Main 2-Column Roadmap Layout (Snake Path + Desktop Sticky Lesson Companion) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Column 1: Vertical Snake Learning Path directly over InteractiveBackground */}
        <div className="lg:col-span-7 space-y-6">
          {/* ==================== UNIT 1: التأسيس ==================== */}
          <section id="huka-unit-1" className="space-y-4 scroll-mt-20">
            <UnitSectionBanner
              unitNumber={1}
              completedCount={mapProgress.unit1CompletedCount}
              isLocked={false}
            />

            <UnitPathTrack
              nodes={mapProgress.unit1Nodes}
              unitNumber={1}
              unitLocked={false}
              pointsByScene={pointsByScene}
              activePopoverNodeId={desktopPopoverNodeId}
              lockedFeedback={lockedFeedback}
              onNodeClick={handleNodeClick}
              onStartLesson={onSelectScene}
              onClosePopover={() => setDesktopPopoverNodeId(null)}
            />
          </section>

          {/* Connected Milestone Checkpoint Gate between Unit 1 & Unit 2 */}
          <div className="flex flex-col items-center justify-center py-2 space-y-2">
            <div
              className={`w-1.5 h-8 rounded-full ${
                mapProgress.isUnit2Unlocked ? 'bg-[#10B981]' : 'bg-slate-300/80'
              }`}
              aria-hidden="true"
            />
            <div
              className={`inline-flex items-center gap-2.5 px-5 py-3 rounded-2xl border text-xs sm:text-sm font-bold backdrop-blur-md shadow-sm text-center ${
                mapProgress.isUnit2Unlocked
                  ? 'bg-emerald-50/95 border-emerald-300 text-[#065F46]'
                  : 'bg-white/75 border-[#FDBA74] text-[#9A3412]'
              }`}
            >
              {mapProgress.isUnit2Unlocked ? (
                <>
                  <Trophy className="w-5 h-5 text-[#059669] shrink-0" aria-hidden="true" />
                  <span>اجتزت بوابة التأسيس! الوحدة 2: التطوير مفتوحة الآن</span>
                </>
              ) : (
                <>
                  <Flag className="w-4 h-4 text-[#EA580C] shrink-0" aria-hidden="true" />
                  <span>
                    نقطة العبور للوحدة 2: أتمم دروس الوحدة 1 الخمسة ({mapProgress.unit1CompletedCount}/5)
                  </span>
                </>
              )}
            </div>
            <div
              className={`w-1.5 h-8 rounded-full ${
                mapProgress.isUnit2Unlocked ? 'bg-[#EA580C]' : 'bg-slate-300/80'
              }`}
              aria-hidden="true"
            />
          </div>

          {/* ==================== UNIT 2: التطوير ==================== */}
          <section id="huka-unit-2" className="space-y-4 pb-10 scroll-mt-20">
            <UnitSectionBanner
              unitNumber={2}
              completedCount={mapProgress.unit2CompletedCount}
              isLocked={!mapProgress.isUnit2Unlocked}
              unit1RemainingCount={unit1Remaining}
            />

            <UnitPathTrack
              nodes={mapProgress.unit2Nodes}
              unitNumber={2}
              unitLocked={!mapProgress.isUnit2Unlocked}
              pointsByScene={pointsByScene}
              activePopoverNodeId={desktopPopoverNodeId}
              lockedFeedback={lockedFeedback}
              onNodeClick={handleNodeClick}
              onStartLesson={onSelectScene}
              onClosePopover={() => setDesktopPopoverNodeId(null)}
            />
          </section>
        </div>

        {/* Column 2 (Desktop): Sticky Selected Lesson Companion & Checkpoint Tracker */}
        <aside className="hidden lg:block lg:col-span-5 sticky top-24 space-y-6">
          <div className="bg-white/78 backdrop-blur-md border border-white/85 rounded-3xl p-6 shadow-[0_14px_38px_rgba(24,34,48,0.07)] space-y-5">
            <div className="flex items-center justify-between gap-2 text-xs font-extrabold">
              <span className="inline-flex items-center gap-1.5 text-[#0284C7]">
                <Compass className="w-4 h-4" aria-hidden="true" />
                <span>
                  الوحدة {selectedNode.scene.unit} · الدرس {selectedNode.unitOrder} من 5
                </span>
              </span>
              <span className="text-[#475569]">
                {selectedIsMilestone
                  ? 'محطة تحدي'
                  : selectedIsCompleted
                    ? `مكتمل (+${selectedBestPoints ?? 15} نقطة)`
                    : 'الدرس الحالي'}
              </span>
            </div>

            <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-[#F3EFE6] border border-[#E7E2D8]">
              <SceneArtwork scene={selectedNode.scene} />
            </div>

            <div className="space-y-2">
              <h2 className="font-secondary text-2xl font-bold text-[#182230] text-balance">
                {selectedNode.scene.title}
              </h2>
              <p className="text-sm text-[#475569] leading-relaxed">
                {selectedNode.scene.promptQuestion}
              </p>
            </div>

            <div className="text-xs text-[#475569] leading-relaxed">
              <span className="font-bold text-[#182230]">كلمات مساعدة: </span>
              {selectedNode.scene.helperWords.slice(0, 4).join(' · ')}
            </div>

            <button
              type="button"
              onClick={() => onSelectScene(selectedNode.scene)}
              className={`w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl text-white font-extrabold text-sm transition-all cursor-pointer ${
                selectedIsCompleted
                  ? 'bg-[#059669] hover:bg-emerald-700 shadow-[0_4px_0_#065F46]'
                  : selectedIsMilestone
                    ? 'bg-[#7C3AED] hover:bg-violet-700 shadow-[0_4px_0_#4C1D95]'
                    : 'bg-[#EA580C] hover:bg-[#C2410C] shadow-[0_4px_0_#9A3412]'
              }`}
            >
              <span>
                {selectedIsCompleted
                  ? 'أعد التمرين وطوّر قصتك'
                  : selectedIsMilestone
                    ? 'ابدأ تحدي نهاية الوحدة'
                    : 'ابدأ هذا الدرس الآن'}
              </span>
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            </button>

            {/* Hairline Divider & Milestone Summary (Whitespace over nested cards) */}
            <div className="pt-4 border-t border-[#E7E2D8]/80 space-y-2.5 text-xs">
              <div className="font-extrabold text-[#182230]">محطات الإنجاز الرئيسية</div>
              <div className="flex items-center justify-between text-[#475569] tabular-nums">
                <span>1. تحدي نهاية التأسيس</span>
                <span className={mapProgress.isUnit2Unlocked ? 'font-bold text-[#059669]' : 'font-semibold'}>
                  {mapProgress.isUnit2Unlocked ? 'مُنجز ✓' : `${mapProgress.unit1CompletedCount} / 5`}
                </span>
              </div>
              <div className="flex items-center justify-between text-[#475569] tabular-nums">
                <span>2. كنز المكتبة العائمة (الختام)</span>
                <span className={mapProgress.completedCount === 10 ? 'font-bold text-[#059669]' : 'font-semibold'}>
                  {mapProgress.completedCount === 10
                    ? 'مُنجز ✓'
                    : mapProgress.isUnit2Unlocked
                      ? `${mapProgress.unit2CompletedCount} / 5`
                      : 'مقفل'}
                </span>
              </div>
            </div>
          </div>
        </aside>
      </div>

      {/* Mobile Slide-Up Lesson Preview Bottom Sheet (when an unlocked node is tapped on mobile) */}
      {mobileSheetNode && (
        <div
          className="fixed inset-0 z-40 lg:hidden flex items-end justify-center bg-slate-900/40 backdrop-blur-xs"
          onClick={() => setMobileSheetNode(null)}
          role="dialog"
          aria-modal="true"
          aria-label={`معاينة درس ${mobileSheetNode.scene.title}`}
        >
          <div
            className="w-full max-w-lg bg-white rounded-t-3xl p-5 pb-7 shadow-2xl space-y-4 animate-huka-sheet"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1.5 bg-slate-300 rounded-full mx-auto" aria-hidden="true" />

            <div className="flex items-start justify-between gap-3">
              <div className="space-y-0.5">
                <div className="text-xs font-extrabold text-[#0284C7]">
                  الوحدة {mobileSheetNode.scene.unit} · الدرس {mobileSheetNode.unitOrder} من 5
                  {mobileSheetNode.unitOrder === 5 ? ' · تحدي المرحلة' : ''}
                </div>
                <h2 className="font-secondary text-xl font-bold text-[#182230]">
                  {mobileSheetNode.scene.title}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setMobileSheetNode(null)}
                aria-label="إغلاق المعاينة"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex items-center gap-3.5">
              <div className="w-24 aspect-[4/3] rounded-xl overflow-hidden bg-[#F3EFE6] border border-[#E7E2D8] shrink-0">
                <SceneArtwork scene={mobileSheetNode.scene} />
              </div>
              <p className="text-xs sm:text-sm text-[#475569] leading-relaxed line-clamp-3">
                {mobileSheetNode.scene.promptQuestion}
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                const sceneToOpen = mobileSheetNode.scene;
                setMobileSheetNode(null);
                onSelectScene(sceneToOpen);
              }}
              className={`w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl text-white font-extrabold text-sm transition-all cursor-pointer ${
                mobileSheetNode.isCompleted
                  ? 'bg-[#059669] hover:bg-emerald-700 shadow-[0_4px_0_#065F46]'
                  : mobileSheetNode.unitOrder === 5
                    ? 'bg-[#7C3AED] hover:bg-violet-700 shadow-[0_4px_0_#4C1D95]'
                    : 'bg-[#EA580C] hover:bg-[#C2410C] shadow-[0_4px_0_#9A3412]'
              }`}
            >
              <span>
                {mobileSheetNode.isCompleted
                  ? 'أعد التمرين وطوّر نتيجتك'
                  : mobileSheetNode.unitOrder === 5
                    ? 'ابدأ تحدي المرحلة'
                    : 'ابدأ التمرين الآن'}
              </span>
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
