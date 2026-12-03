import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Award,
  BookOpen,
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
  computeAchievements,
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
 * Snake-like winding coordinates inside a 420 x 860 stage.
 * Kept within x=[120..300] so medallions, titles, and popovers stay inside bounds even on 360px screens.
 */
const PATH_NODE_COORDS: ReadonlyArray<{ x: number; y: number }> = [
  { x: 210, y: 86 },
  { x: 298, y: 256 },
  { x: 212, y: 430 },
  { x: 122, y: 604 },
  { x: 210, y: 774 },
];

const STAGE_WIDTH = 420;
const STAGE_HEIGHT = 860;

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
  registerNodeRef: (sceneId: string, el: HTMLDivElement | null) => void;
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
  registerNodeRef,
  onNodeClick,
  onStartLesson,
  onClosePopover,
}: UnitPathTrackProps) {
  const activeTrailColor = unitNumber === 1 ? '#5799D0' : '#F27C68';

  return (
    <div className="relative w-full max-w-[440px] mx-auto h-[800px] sm:h-[860px] select-none">
      {/* Winding Storybook SVG Trail */}
      <svg
        viewBox={`0 0 ${STAGE_WIDTH} ${STAGE_HEIGHT}`}
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full pointer-events-none"
        aria-hidden="true"
      >
        {/* Subtle Storybook Terrain Accents beside the path curves */}
        <g opacity={unitLocked ? 0.35 : 0.75}>
          <path
            d="M52 162 C68 150, 92 154, 98 172 C78 178, 60 176, 52 162 Z"
            fill={unitNumber === 1 ? '#72C9A6' : '#F4C95D'}
            fillOpacity="0.28"
          />
          <circle
            cx="352"
            cy="352"
            r="14"
            fill={unitNumber === 1 ? '#F4C95D' : '#5799D0'}
            fillOpacity="0.18"
          />
          <path
            d="M336 520 Q356 498 372 522 Q352 536 336 520 Z"
            fill="#72C9A6"
            fillOpacity="0.26"
          />
          <circle
            cx="68"
            cy="702"
            r="11"
            fill="#F27C68"
            fillOpacity="0.18"
          />
        </g>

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
              {/* Warm cream cushion over ambient background */}
              <path
                d={d}
                fill="none"
                stroke="#FFF9F0"
                strokeOpacity={isLockedEdge ? '0.78' : '0.96'}
                strokeWidth="24"
                strokeLinecap="round"
              />

              {/* Subtle storybook navy ink contour on unlocked roads */}
              {!isLockedEdge && (
                <path
                  d={d}
                  fill="none"
                  stroke="#26364A"
                  strokeOpacity="0.18"
                  strokeWidth="16"
                  strokeLinecap="round"
                />
              )}

              {/* Primary road stroke */}
              <path
                d={d}
                fill="none"
                stroke={
                  isCompletedEdge
                    ? '#72C9A6'
                    : isLockedEdge
                      ? '#CBD5E1'
                      : isNextMilestone
                        ? '#F4C95D'
                        : activeTrailColor
                }
                strokeWidth={isLockedEdge ? '7' : '11'}
                strokeLinecap="round"
                strokeDasharray={isLockedEdge ? '10 13' : undefined}
              />

              {/* Storybook dashed stitch thread inside unlocked roads */}
              {!isLockedEdge && (
                <path
                  d={d}
                  fill="none"
                  stroke="#FFF9F0"
                  strokeOpacity="0.65"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeDasharray="6 14"
                />
              )}

              {/* Stepping-stone bead at midpoint */}
              <circle
                cx={mid.x}
                cy={mid.y}
                r={isLockedEdge ? 4.5 : 6.5}
                fill={isLockedEdge ? '#F8FAFC' : '#FFF9F0'}
                stroke={
                  isCompletedEdge
                    ? '#26364A'
                    : isLockedEdge
                      ? '#94A3B8'
                      : '#26364A'
                }
                strokeWidth={isLockedEdge ? '2' : '2.5'}
              />
            </g>
          );
        })}
      </svg>

      {/* Lesson Medallion Nodes */}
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
        const showAnchoredPopover =
          !isLocked && activePopoverNodeId === node.scene.id;

        const isRightSideNode = coord.x >= 260;
        const isLeftSideNode = coord.x <= 160;
        const popoverHorizontalClass = isRightSideNode
          ? 'right-[-12px] sm:right-[-20px] lg:left-1/2 lg:right-auto lg:-translate-x-1/2'
          : isLeftSideNode
            ? 'left-[-12px] sm:left-[-20px] lg:left-1/2 lg:-translate-x-1/2'
            : 'left-1/2 -translate-x-1/2';
        const arrowHorizontalClass = isRightSideNode
          ? 'mr-[44px] sm:mr-[56px] lg:mx-auto'
          : isLeftSideNode
            ? 'ml-[44px] sm:ml-[56px] lg:mx-auto'
            : 'mx-auto';

        // Storybook Medallion 3D Bevel Styling
        let medallionSurface =
          'bg-[#F3ECE0] border-2 border-[#26364A]/25 border-b-[6px] border-b-[#26364A]/25 text-[#26364A]/45 shadow-[0_6px_14px_rgba(38,54,74,0.06)] hover:bg-[#EAE1D2]';

        if (isCompleted && isMilestone) {
          medallionSurface =
            'bg-[#F4C95D] border-2 border-[#26364A] border-b-[8px] text-[#26364A] shadow-[0_12px_24px_rgba(244,201,93,0.34)] hover:-translate-y-0.5 hover:brightness-105 active:translate-y-1 active:border-b-[3px]';
        } else if (isCompleted) {
          medallionSurface =
            'bg-[#72C9A6] border-2 border-[#26364A] border-b-[8px] text-[#26364A] shadow-[0_12px_24px_rgba(114,201,166,0.30)] hover:-translate-y-0.5 hover:brightness-105 active:translate-y-1 active:border-b-[3px]';
        } else if (isCurrent && isMilestone) {
          medallionSurface =
            'bg-[#F4C95D] border-2 border-[#26364A] border-b-[8px] text-[#26364A] shadow-[0_0_0_6px_rgba(255,249,240,0.95),0_14px_28px_rgba(242,124,104,0.30)] hover:-translate-y-0.5 hover:brightness-105 active:translate-y-1 active:border-b-[3px]';
        } else if (isCurrent) {
          medallionSurface =
            'bg-[#F27C68] border-2 border-[#26364A] border-b-[8px] text-[#26364A] shadow-[0_0_0_6px_rgba(255,249,240,0.95),0_14px_28px_rgba(242,124,104,0.34)] hover:-translate-y-0.5 hover:brightness-105 active:translate-y-1 active:border-b-[3px]';
        } else if (isLocked && isMilestone) {
          medallionSurface =
            'bg-[#F4C95D]/28 border-2 border-dashed border-[#26364A]/30 border-b-[6px] border-b-[#26364A]/25 text-[#26364A]/55 shadow-[0_6px_14px_rgba(244,201,93,0.12)] hover:bg-[#F4C95D]/38';
        }

        const medallionSize = isMilestone
          ? 'w-[90px] h-[90px] sm:w-[102px] sm:h-[102px]'
          : 'w-[82px] h-[82px] sm:w-[92px] sm:h-[92px]';

        return (
          <div
            key={node.scene.id}
            ref={(el) => registerNodeRef(node.scene.id, el)}
            data-huka-node-wrapper="true"
            style={{ left: `${leftPct}%`, top: `${topPct}%` }}
            className={`absolute -translate-x-1/2 -translate-y-1/2 ${
              showAnchoredPopover || showLockedTooltip
                ? 'z-30'
                : isCurrent
                  ? 'z-20'
                  : 'z-10'
            }`}
          >
            {/* Floating "ابدأ هنا!" Speech Bubble anchored strictly ABOVE the active lesson */}
            {isCurrent && !showAnchoredPopover && (
              <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-3 animate-huka-float pointer-events-none">
                <div className="px-3.5 py-1.5 rounded-2xl bg-[#FFF9F0] border-2 border-[#26364A] text-[#26364A] text-xs font-extrabold shadow-[0_4px_0_#26364A] whitespace-nowrap flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#F27C68] shrink-0" aria-hidden="true" />
                  <span>{isMilestone ? 'تحدي المرحلة · ابدأ!' : 'ابدأ هنا!'}</span>
                </div>
                <div
                  className="w-3 h-3 bg-[#FFF9F0] border-r-2 border-b-2 border-[#26364A] rotate-45 mx-auto -mt-1.5"
                  aria-hidden="true"
                />
              </div>
            )}

            {/* Friendly Locked Explanation Tooltip anchored above tapped locked node */}
            {showLockedTooltip && lockedFeedback && (
              <div
                role="status"
                className="absolute bottom-full left-1/2 -translate-x-1/2 mb-3 w-[225px] sm:w-[252px] animate-huka-pop"
              >
                <div className="px-3.5 py-2.5 rounded-2xl bg-[#26364A] border-2 border-[#26364A] text-[#FFF9F0] text-xs font-bold text-center shadow-xl leading-relaxed">
                  {lockedFeedback.message}
                </div>
                <div
                  className="w-3 h-3 bg-[#26364A] rotate-45 mx-auto -mt-1.5"
                  aria-hidden="true"
                />
              </div>
            )}

            {/* Pulsing Halo Ring on Current Lesson */}
            {isCurrent && (
              <span
                aria-hidden="true"
                className={`absolute inset-[-10px] rounded-full border-[3px] animate-huka-pulse-ring pointer-events-none ${
                  isMilestone ? 'border-[#F4C95D]/80' : 'border-[#F27C68]/70'
                }`}
              />
            )}

            {/* Circular 3D Storybook Medallion Button */}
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
              {/* Inner subtle ring */}
              <span
                aria-hidden="true"
                className={`absolute inset-1.5 rounded-full border pointer-events-none ${
                  isLocked ? 'border-white/50' : 'border-[#26364A]/20'
                }`}
              />

              {/* Circular Scene Artwork Sticker on Unlocked Nodes */}
              {!isLocked && (
                <span className="absolute -top-1.5 -left-1.5 w-8 h-8 sm:w-9 sm:h-9 rounded-full overflow-hidden border-2 border-[#26364A] shadow-sm bg-[#FFF9F0]">
                  <SceneArtwork scene={node.scene} />
                </span>
              )}

              {/* Earned Score Badge on Completed Nodes */}
              {isCompleted && (
                <span className="absolute -bottom-1.5 -right-2 inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-[#26364A] border-2 border-[#FFF9F0] text-[#F4C95D] text-[10px] font-extrabold tabular-nums shadow-sm">
                  <Star className="w-2.5 h-2.5 fill-current" aria-hidden="true" />
                  <span>+{bestPoints ?? 15}</span>
                </span>
              )}

              {/* Node Glyph */}
              {isCompleted && isMilestone ? (
                <Crown className="w-9 h-9 stroke-[2.3]" aria-hidden="true" />
              ) : isCompleted ? (
                <Check className="w-9 h-9 stroke-[3.2]" aria-hidden="true" />
              ) : isCurrent && isMilestone ? (
                <Trophy className="w-9 h-9 stroke-[2.3]" aria-hidden="true" />
              ) : isCurrent ? (
                <Play className="w-8 h-8 fill-current mr-0.5" aria-hidden="true" />
              ) : isMilestone ? (
                <div className="flex flex-col items-center gap-0.5">
                  <Crown className="w-5 h-5" aria-hidden="true" />
                  <Lock className="w-4 h-4" aria-hidden="true" />
                </div>
              ) : (
                <div className="flex flex-col items-center gap-0.5">
                  <Lock className="w-4 h-4" aria-hidden="true" />
                  <span className="text-[11px] font-extrabold tabular-nums">
                    {node.unitOrder}
                  </span>
                </div>
              )}
            </button>

            {/* Clean Typographic Title Label anchored below the medallion */}
            <button
              type="button"
              onClick={() => onNodeClick(node)}
              className="absolute top-full left-1/2 -translate-x-1/2 mt-2 w-[148px] sm:w-[172px] text-center cursor-pointer group focus-visible:outline-offset-2"
            >
              <div
                className={`px-2.5 py-1.5 rounded-2xl transition-all ${
                  isLocked
                    ? 'bg-[#FFF9F0]/75 text-[#26364A]/55 group-hover:bg-white/85'
                    : isCurrent
                      ? 'bg-white/95 border border-[#26364A]/20 shadow-sm text-[#26364A] group-hover:bg-white'
                      : 'bg-white/85 border border-[#26364A]/12 shadow-xs text-[#26364A] group-hover:bg-white'
                }`}
              >
                <div className="text-[11px] sm:text-xs font-extrabold leading-snug line-clamp-2">
                  <span
                    className={`tabular-nums ml-1 ${
                      isLocked
                        ? 'text-[#26364A]/40'
                        : isCurrent
                          ? 'text-[#F27C68]'
                          : isMilestone
                            ? 'text-[#26364A]'
                            : 'text-[#5799D0]'
                    }`}
                  >
                    {node.unitOrder}.
                  </span>
                  {node.scene.title}
                </div>
                <div className="text-[10px] font-bold mt-0.5">
                  {isMilestone && !isLocked && !isCompleted ? (
                    <span className="text-[#C94B37]">تحدي نهاية الوحدة</span>
                  ) : isCompleted ? (
                    <span className="text-[#1D7A59]">مكتمل · أعد</span>
                  ) : isCurrent ? (
                    <span className="text-[#C94B37]">جاهز للبدء</span>
                  ) : isMilestone ? (
                    <span className="text-[#26364A]/55">تحدي مقفل</span>
                  ) : (
                    <span className="text-[#26364A]/45">مقفل</span>
                  )}
                </div>
              </div>
            </button>

            {/* Anchored Touch-Friendly Preview Popover right next to tapped node */}
            {showAnchoredPopover && (
              <div
                ref={(el) => {
                  if (el) {
                    const prefersReducedMotion =
                      typeof window !== 'undefined' &&
                      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
                    window.requestAnimationFrame(() => {
                      el.scrollIntoView({
                        behavior: prefersReducedMotion ? 'auto' : 'smooth',
                        block: 'nearest',
                      });
                    });
                  }
                }}
                className={`absolute ${popoverHorizontalClass} w-[min(268px,calc(100vw-2.5rem))] sm:w-72 z-40 scroll-mt-24 scroll-mb-28 animate-huka-pop ${
                  index === nodes.length - 1 ? 'bottom-full mb-3' : 'top-full mt-3'
                }`}
                role="dialog"
                aria-label={`معاينة درس ${node.scene.title}`}
                onClick={(e) => e.stopPropagation()}
              >
                {index !== nodes.length - 1 && (
                  <div
                    className={`w-3.5 h-3.5 bg-white border-t-2 border-l-2 border-[#26364A] rotate-45 -mb-2 relative z-10 ${arrowHorizontalClass}`}
                    aria-hidden="true"
                  />
                )}
                <div className="relative bg-white border-2 border-[#26364A] rounded-2xl p-3.5 sm:p-4 shadow-[0_10px_0_rgba(38,54,74,0.10),0_18px_36px_rgba(38,54,74,0.18)] space-y-3 text-right">
                  <div className="flex items-start justify-between gap-2">
                    <div className="font-tagline text-xs font-bold text-[#5799D0]">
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
                      className="min-w-[36px] min-h-[36px] -m-1.5 flex items-center justify-center rounded-lg text-[#26364A]/60 hover:text-[#26364A] hover:bg-[#FFF9F0] cursor-pointer"
                    >
                      <X className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="w-16 h-14 rounded-xl overflow-hidden border border-[#26364A]/20 bg-[#FFF9F0] shrink-0">
                      <SceneArtwork scene={node.scene} />
                    </div>
                    <div className="min-w-0 space-y-0.5">
                      <h3 className="font-secondary text-base font-bold text-[#26364A] leading-snug">
                        {node.scene.title}
                      </h3>
                      <p className="text-[11px] font-semibold text-[#26364A]/65">
                        {node.scene.stageLabel}
                      </p>
                    </div>
                  </div>

                  <p className="text-xs text-[#26364A]/80 leading-relaxed line-clamp-2">
                    {node.scene.promptQuestion}
                  </p>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onStartLesson(node.scene);
                    }}
                    className={`w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border-2 border-[#26364A] text-[#26364A] text-xs sm:text-sm font-extrabold shadow-[0_4px_0_#26364A] active:translate-y-0.5 active:shadow-[0_2px_0_#26364A] transition-all cursor-pointer ${
                      isCompleted
                        ? 'bg-[#72C9A6] hover:bg-[#5eb995]'
                        : isMilestone
                          ? 'bg-[#F4C95D] hover:bg-[#ecc04b]'
                          : 'bg-[#F27C68] hover:bg-[#ea6953]'
                    }`}
                  >
                    <span>
                      {isCompleted
                        ? 'أعد الدرس'
                        : isMilestone
                          ? 'ابدأ تحدي الوحدة'
                          : 'ابدأ الدرس'}
                    </span>
                    <ArrowLeft className="w-4 h-4 stroke-[2.4]" aria-hidden="true" />
                  </button>
                </div>
                {index === nodes.length - 1 && (
                  <div
                    className={`w-3.5 h-3.5 bg-white border-r-2 border-b-2 border-[#26364A] rotate-45 -mt-2 relative z-10 ${arrowHorizontalClass}`}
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

  const ribbonColor = isLocked
    ? 'bg-[#EAE2D6] text-[#26364A]/70'
    : isUnit1
      ? 'bg-[#5799D0] text-[#FFF9F0]'
      : 'bg-[#F27C68] text-[#26364A]';

  return (
    <div
      className={`overflow-hidden rounded-[1.75rem_1.25rem_2rem_1.35rem] border-2 transition-all ${
        isLocked
          ? 'bg-white/75 border-dashed border-[#26364A]/30 text-[#26364A]/75'
          : 'bg-white/95 border-[#26364A] text-[#26364A] shadow-[0_8px_0_rgba(38,54,74,0.08)]'
      }`}
    >
      {/* Colored Storybook Chapter Ribbon */}
      <div
        className={`px-5 py-2.5 flex flex-wrap items-center justify-between gap-2 border-b-2 ${
          isLocked ? 'border-dashed border-[#26364A]/20' : 'border-[#26364A]'
        } ${ribbonColor}`}
      >
        <div className="inline-flex items-center gap-2 text-xs font-extrabold">
          {isLocked ? (
            <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          ) : isUnit1 ? (
            <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
          ) : (
            <Trophy className="w-4 h-4 shrink-0" aria-hidden="true" />
          )}
          <span>{unit.badgeLabel}</span>
        </div>

        <div className="text-xs font-extrabold tabular-nums flex items-center gap-2">
          {isComplete && (
            <span className="inline-flex items-center gap-1">
              <Check className="w-3.5 h-3.5 stroke-[3]" aria-hidden="true" />
              <span>مكتملة</span>
            </span>
          )}
          <span>{isLocked ? 'مقفلة (0 / 5)' : `${completedCount} / 5 دروس`}</span>
        </div>
      </div>

      {/* Crisp Chapter Body */}
      <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5 flex-1">
          <h2 className="font-secondary text-xl sm:text-2xl font-bold text-[#26364A] text-balance">
            {unit.title}
          </h2>
          <p className="text-xs sm:text-sm leading-relaxed text-[#26364A]/80 flex items-start gap-2">
            <Target
              className={`w-4 h-4 shrink-0 mt-0.5 ${
                isLocked
                  ? 'text-[#F27C68]'
                  : isUnit1
                    ? 'text-[#5799D0]'
                    : 'text-[#F27C68]'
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

        {/* 5-Lesson Step Meter */}
        <div className="shrink-0 sm:min-w-[164px] space-y-1.5">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            {[1, 2, 3, 4, 5].map((step) => {
              const filled = !isLocked && step <= completedCount;
              return (
                <div
                  key={step}
                  className={`h-2.5 flex-1 rounded-full border transition-all ${
                    isLocked
                      ? 'bg-[#F3ECE0] border-[#26364A]/15'
                      : filled
                        ? isUnit1
                          ? 'bg-[#72C9A6] border-[#26364A]'
                          : 'bg-[#F4C95D] border-[#26364A]'
                        : 'bg-[#FFF9F0] border-[#26364A]/20'
                  }`}
                />
              );
            })}
          </div>
          <div className="text-[11px] font-bold text-[#26364A]/70 tabular-nums sm:text-left">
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

  const achievements = useMemo(() => computeAchievements(attempts), [attempts]);
  const unlockedAchievementsCount = useMemo(
    () => achievements.filter((a) => a.unlocked).length,
    [achievements],
  );
  const totalPoints = useMemo(
    () => attempts.reduce((sum, item) => sum + item.pointsEarned, 0),
    [attempts],
  );

  const [selectedNodeId, setSelectedNodeId] = useState<string>(
    mapProgress.currentLessonScene.id,
  );
  const [activePopoverNodeId, setActivePopoverNodeId] = useState<string | null>(
    null,
  );
  const [lockedFeedback, setLockedFeedback] =
    useState<LockedFeedbackState | null>(null);

  const nodeRefs = useRef<Record<string, HTMLDivElement | null>>({});

  function registerNodeRef(sceneId: string, el: HTMLDivElement | null) {
    nodeRefs.current[sceneId] = el;
  }

  // Sync companion preview when the active current lesson advances
  useEffect(() => {
    setSelectedNodeId(mapProgress.currentLessonScene.id);
    setActivePopoverNodeId(null);
  }, [mapProgress.currentLessonScene.id]);

  // Smoothly scroll directly to the current active lesson whenever opening the Adventure Map
  useEffect(() => {
    const activeSceneId = mapProgress.currentLessonScene.id;
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const timer = window.setTimeout(() => {
      const targetNode = nodeRefs.current[activeSceneId];
      if (targetNode) {
        targetNode.scrollIntoView({
          behavior: prefersReducedMotion ? 'auto' : 'smooth',
          block: 'center',
        });
      }
    }, 140);

    return () => window.clearTimeout(timer);
  }, [mapProgress.currentLessonScene.id]);

  // Close anchored node popover when clicking outside or pressing Escape
  useEffect(() => {
    if (!activePopoverNodeId) {
      return;
    }

    function handleDocClick(e: MouseEvent) {
      const target = e.target as HTMLElement | null;
      if (target && !target.closest('[data-huka-node-wrapper="true"]')) {
        setActivePopoverNodeId(null);
      }
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setActivePopoverNodeId(null);
      }
    }

    document.addEventListener('click', handleDocClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('click', handleDocClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [activePopoverNodeId]);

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
      setActivePopoverNodeId(null);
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

    if (activePopoverNodeId === node.scene.id) {
      onSelectScene(node.scene);
    } else {
      setActivePopoverNodeId(node.scene.id);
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
    <div className="relative overflow-x-clip">
      {/* Dedicated Warm Cream (#FFF9F0) Storybook Backdrop scoped to AdventureMapView */}
      <div
        aria-hidden="true"
        className="fixed inset-0 -z-10 pointer-events-none bg-[#FFF9F0] overflow-hidden"
      >
        <div
          className="absolute -top-28 -right-24 w-[24rem] h-[24rem] sm:w-[36rem] sm:h-[36rem] rounded-full opacity-45 blur-3xl"
          style={{
            background:
              'radial-gradient(circle, rgba(244, 201, 93, 0.32) 0%, rgba(242, 124, 104, 0.12) 55%, transparent 78%)',
          }}
        />
        <div
          className="absolute top-1/3 -left-24 w-[22rem] h-[22rem] sm:w-[34rem] sm:h-[34rem] rounded-full opacity-40 blur-3xl"
          style={{
            background:
              'radial-gradient(circle, rgba(87, 153, 208, 0.26) 0%, rgba(114, 201, 166, 0.12) 55%, transparent 78%)',
          }}
        />
        <div
          className="absolute -bottom-24 right-1/3 w-[22rem] h-[22rem] rounded-full opacity-40 blur-3xl"
          style={{
            background:
              'radial-gradient(circle, rgba(114, 201, 166, 0.24) 0%, rgba(244, 201, 93, 0.12) 55%, transparent 78%)',
          }}
        />
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-5 pb-24 sm:py-8 space-y-7 animate-huka-enter">
        {/* Storybook Journey Header & Real Achievements Strip */}
        <section className="bg-white/90 backdrop-blur-md border-2 border-[#26364A] rounded-[2rem_1.25rem_2.25rem_1.5rem] p-4 sm:p-6 shadow-[0_8px_0_rgba(38,54,74,0.08)] space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="font-secondary text-2xl sm:text-3xl font-bold text-[#26364A] text-balance">
                  خارطة مغامرة {child.name}
                </h1>
                <button
                  type="button"
                  onClick={onEditProfile}
                  className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-[#FFF9F0] hover:bg-[#F4C95D]/35 border border-[#26364A]/25 text-xs font-bold text-[#26364A] transition-colors cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5 text-[#5799D0]" aria-hidden="true" />
                  <span>تعديل الاسم والعمر</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm text-[#26364A]/80 tabular-nums">
                <span>العمر {child.age} سنوات</span>
                <span aria-hidden="true" className="text-[#5799D0]">·</span>
                <span className="font-bold text-[#26364A]">
                  {mapProgress.completedCount} من {mapProgress.totalCount} دروس
                </span>
                <span aria-hidden="true" className="text-[#F4C95D]">·</span>
                <span className="inline-flex items-center gap-1 font-extrabold text-[#C94B37]">
                  <Star className="w-3.5 h-3.5 fill-[#F4C95D] text-[#26364A]" aria-hidden="true" />
                  <span>{totalPoints} نقطة</span>
                </span>
                <span aria-hidden="true" className="text-[#72C9A6]">·</span>
                <span className="inline-flex items-center gap-1 font-bold text-[#1D7A59]">
                  <Award className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{unlockedAchievementsCount}/{achievements.length} أوسمة</span>
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
              {/* Segmented Unit Jump Controls */}
              <div className="flex items-center gap-1 p-1 rounded-xl bg-[#FFF9F0] border border-[#26364A]/20">
                <button
                  type="button"
                  onClick={() => handleJumpToUnit('huka-unit-1')}
                  className="min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-extrabold text-[#26364A] bg-[#5799D0]/18 hover:bg-[#5799D0]/28 transition-colors whitespace-nowrap cursor-pointer"
                >
                  الوحدة 1 ({mapProgress.unit1CompletedCount}/5)
                </button>
                <button
                  type="button"
                  onClick={() => handleJumpToUnit('huka-unit-2')}
                  className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-extrabold transition-colors whitespace-nowrap cursor-pointer ${
                    mapProgress.isUnit2Unlocked
                      ? 'text-[#26364A] hover:bg-[#F27C68]/20'
                      : 'text-[#26364A]/55 hover:bg-[#26364A]/6'
                  }`}
                >
                  الوحدة 2 ({mapProgress.isUnit2Unlocked ? `${mapProgress.unit2CompletedCount}/5` : 'مقفلة'})
                </button>
              </div>

              {/* Direct Resume CTA */}
              <button
                type="button"
                onClick={() => onSelectScene(mapProgress.currentLessonScene)}
                className="w-full sm:w-auto min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#F27C68] hover:bg-[#ea6953] text-[#26364A] border-2 border-[#26364A] text-xs sm:text-sm font-extrabold shadow-[0_4px_0_#26364A] active:translate-y-0.5 active:shadow-[0_2px_0_#26364A] transition-all whitespace-nowrap cursor-pointer"
              >
                <span>
                  {mapProgress.completedCount === mapProgress.totalCount
                    ? 'أعد التحدي الختامي'
                    : 'واصل محطتك الآن'}
                </span>
                <ArrowLeft className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Full-Width Storybook Progress Ribbon */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-bold text-[#26364A]/70 tabular-nums">
              <span className="font-tagline text-xs text-[#5799D0]">
                مسار التقدم الكلّي
              </span>
              <span>{totalCompletionPct}% مكتمل</span>
            </div>
            <div className="h-3 rounded-full bg-[#FFF9F0] border border-[#26364A]/25 overflow-hidden p-0.5">
              <div
                className="h-full rounded-full bg-gradient-to-l from-[#72C9A6] via-[#5799D0] to-[#F27C68] transition-all duration-300"
                style={{ width: `${Math.max(totalCompletionPct, mapProgress.completedCount > 0 ? 4 : 0)}%` }}
              />
            </div>
          </div>

          {/* Compact Real Achievements Strip (Zero Card-in-Card Clutter) */}
          <div className="pt-3 border-t border-[#26364A]/10 flex flex-wrap items-center justify-between gap-2">
            <span className="font-tagline text-xs font-bold text-[#26364A]/75">
              أوسمة القصة:
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {achievements.map((badge) => (
                <div
                  key={badge.id}
                  title={`${badge.title} — ${badge.description}`}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11px] font-bold transition-colors ${
                    badge.unlocked
                      ? 'bg-[#F4C95D]/45 border border-[#26364A] text-[#26364A]'
                      : 'bg-[#FFF9F0] border border-dashed border-[#26364A]/20 text-[#26364A]/45'
                  }`}
                >
                  {badge.unlocked ? (
                    <Award className="w-3.5 h-3.5 text-[#26364A] shrink-0" aria-hidden="true" />
                  ) : (
                    <Lock className="w-3 h-3 shrink-0" aria-hidden="true" />
                  )}
                  <span className="whitespace-nowrap">{badge.title}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Accessible Locked Notice Banner */}
          {lockedFeedback && (
            <div
              role="status"
              className="rounded-2xl bg-[#F4C95D]/35 border-2 border-[#26364A] px-4 py-3 text-xs sm:text-sm font-bold text-[#26364A] flex items-center justify-between gap-3 animate-huka-pop"
            >
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 shrink-0 text-[#26364A]" aria-hidden="true" />
                <span>{lockedFeedback.message}</span>
              </div>
              <button
                type="button"
                onClick={() => setLockedFeedback(null)}
                aria-label="إغلاق التنبيه"
                className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-[#26364A]/75 hover:text-[#26364A] cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          )}
        </section>

        {/* Main 2-Column Roadmap Layout (Winding Path + Desktop Sticky Lesson Companion) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Column 1: Vertical Snake Learning Path */}
          <div className="lg:col-span-7 space-y-6">
            {/* ==================== UNIT 1: التأسيس ==================== */}
            <section id="huka-unit-1" className="space-y-5 scroll-mt-20">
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
                activePopoverNodeId={activePopoverNodeId}
                lockedFeedback={lockedFeedback}
                registerNodeRef={registerNodeRef}
                onNodeClick={handleNodeClick}
                onStartLesson={onSelectScene}
                onClosePopover={() => setActivePopoverNodeId(null)}
              />
            </section>

            {/* Connected Milestone Checkpoint Gate between Unit 1 & Unit 2 */}
            <div className="flex flex-col items-center justify-center py-2 space-y-2">
              <div
                className={`w-1.5 h-8 rounded-full ${
                  mapProgress.isUnit2Unlocked ? 'bg-[#72C9A6]' : 'bg-[#26364A]/20'
                }`}
                aria-hidden="true"
              />
              <div
                className={`inline-flex items-center gap-2.5 px-5 py-3 rounded-2xl border-2 text-xs sm:text-sm font-extrabold text-center shadow-[0_5px_0_rgba(38,54,74,0.08)] ${
                  mapProgress.isUnit2Unlocked
                    ? 'bg-[#72C9A6] border-[#26364A] text-[#26364A]'
                    : 'bg-[#FFF9F0] border-dashed border-[#F27C68] text-[#26364A]'
                }`}
              >
                {mapProgress.isUnit2Unlocked ? (
                  <>
                    <Trophy className="w-5 h-5 text-[#26364A] shrink-0" aria-hidden="true" />
                    <span>اجتزت بوابة التأسيس! الوحدة 2: التطوير مفتوحة الآن</span>
                  </>
                ) : (
                  <>
                    <Flag className="w-4 h-4 text-[#F27C68] shrink-0" aria-hidden="true" />
                    <span>
                      نقطة العبور للوحدة 2: أتمم دروس الوحدة 1 الخمسة ({mapProgress.unit1CompletedCount}/5)
                    </span>
                  </>
                )}
              </div>
              <div
                className={`w-1.5 h-8 rounded-full ${
                  mapProgress.isUnit2Unlocked ? 'bg-[#F27C68]' : 'bg-[#26364A]/20'
                }`}
                aria-hidden="true"
              />
            </div>

            {/* ==================== UNIT 2: التطوير ==================== */}
            <section id="huka-unit-2" className="space-y-5 pb-6 scroll-mt-20">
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
                activePopoverNodeId={activePopoverNodeId}
                lockedFeedback={lockedFeedback}
                registerNodeRef={registerNodeRef}
                onNodeClick={handleNodeClick}
                onStartLesson={onSelectScene}
                onClosePopover={() => setActivePopoverNodeId(null)}
              />
            </section>
          </div>

          {/* Column 2 (Desktop): Sticky Selected Lesson Companion */}
          <aside className="hidden lg:block lg:col-span-5 sticky top-24 space-y-6">
            <div className="relative">
              <div
                aria-hidden="true"
                className="absolute -inset-x-2 top-3 -bottom-2 bg-[#F4C95D]/35 rounded-[2.25rem_1.5rem_2.25rem_1.5rem] -rotate-1"
              />
              <div className="relative bg-white border-2 border-[#26364A] rounded-[2rem_1.25rem_2.25rem_1.5rem] p-6 shadow-[0_12px_28px_rgba(38,54,74,0.08)] space-y-5">
                <div className="flex items-center justify-between gap-2 text-xs font-extrabold">
                  <span className="inline-flex items-center gap-1.5 text-[#5799D0]">
                    <Compass className="w-4 h-4" aria-hidden="true" />
                    <span>
                      الوحدة {selectedNode.scene.unit} · الدرس {selectedNode.unitOrder} من 5
                    </span>
                  </span>
                  <span className="text-[#26364A]/75 tabular-nums">
                    {selectedIsMilestone
                      ? 'محطة تحدي'
                      : selectedIsCompleted
                        ? `مكتمل (+${selectedBestPoints ?? 15} نقطة)`
                        : 'الدرس الحالي'}
                  </span>
                </div>

                <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-[#FFF9F0] border-2 border-[#26364A]">
                  <SceneArtwork scene={selectedNode.scene} />
                </div>

                <div className="space-y-2">
                  <h2 className="font-secondary text-2xl font-bold text-[#26364A] text-balance">
                    {selectedNode.scene.title}
                  </h2>
                  <p className="text-sm text-[#26364A]/80 leading-relaxed">
                    {selectedNode.scene.promptQuestion}
                  </p>
                </div>

                <div className="text-xs text-[#26364A]/75 leading-relaxed">
                  <span className="font-bold text-[#26364A]">كلمات مساعدة: </span>
                  {selectedNode.scene.helperWords.slice(0, 4).join(' · ')}
                </div>

                <button
                  type="button"
                  onClick={() => onSelectScene(selectedNode.scene)}
                  className={`w-full min-h-[52px] inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl border-2 border-[#26364A] text-[#26364A] font-extrabold text-sm shadow-[0_5px_0_#26364A] hover:-translate-y-0.5 hover:shadow-[0_6px_0_#26364A] active:translate-y-0.5 active:shadow-[0_2px_0_#26364A] transition-all cursor-pointer ${
                    selectedIsCompleted
                      ? 'bg-[#72C9A6] hover:bg-[#5eb995]'
                      : selectedIsMilestone
                        ? 'bg-[#F4C95D] hover:bg-[#ecc04b]'
                        : 'bg-[#F27C68] hover:bg-[#ea6953]'
                  }`}
                >
                  <span>
                    {selectedIsCompleted
                      ? 'أعد التمرين وطوّر قصتك'
                      : selectedIsMilestone
                        ? 'ابدأ تحدي نهاية الوحدة'
                        : 'ابدأ هذا الدرس الآن'}
                  </span>
                  <ArrowLeft className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
                </button>

                {/* Hairline Divider & Milestone Tracker */}
                <div className="pt-4 border-t border-[#26364A]/12 space-y-2.5 text-xs">
                  <div className="font-tagline font-extrabold text-[#26364A]">
                    محطات الإنجاز الرئيسية
                  </div>
                  <div className="flex items-center justify-between text-[#26364A]/80 tabular-nums">
                    <span>1. تحدي نهاية التأسيس</span>
                    <span className={mapProgress.isUnit2Unlocked ? 'font-extrabold text-[#1D7A59]' : 'font-bold'}>
                      {mapProgress.isUnit2Unlocked ? 'مُنجز ✓' : `${mapProgress.unit1CompletedCount} / 5`}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[#26364A]/80 tabular-nums">
                    <span>2. كنز المكتبة العائمة (الختام)</span>
                    <span className={mapProgress.completedCount === 10 ? 'font-extrabold text-[#1D7A59]' : 'font-bold'}>
                      {mapProgress.completedCount === 10
                        ? 'مُنجز ✓'
                        : mapProgress.isUnit2Unlocked
                          ? `${mapProgress.unit2CompletedCount} / 5`
                          : 'مقفل'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
