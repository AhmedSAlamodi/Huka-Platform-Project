import { SCENES_LIBRARY } from '../data/scenes.ts';
import type { AnalysisResult, SceneActivity } from '../types/huka.ts';
import { countWords, truncateToMaxWords } from './validation.ts';

export function getRecommendedNextScene(currentScene: SceneActivity): SceneActivity {
  const currentIndex = SCENES_LIBRARY.findIndex((s) => s.id === currentScene.id);
  if (currentIndex >= 0 && currentIndex + 1 < SCENES_LIBRARY.length) {
    return SCENES_LIBRARY[currentIndex + 1];
  }
  return SCENES_LIBRARY[SCENES_LIBRARY.length - 1];
}

export function calculateBaselinePoints(wordCount: number, stage: SceneActivity['stage']): number {
  const stageBonus = stage === 1 ? 15 : stage === 2 ? 20 : 25;
  const richnessBonus = wordCount >= 35 ? 5 : wordCount >= 20 ? 3 : 0;
  return Math.min(30, stageBonus + richnessBonus);
}

export function generateSafeFallbackAnalysis(params: {
  childName: string;
  scene: SceneActivity;
  answerText: string;
  reason: string;
}): AnalysisResult {
  const { childName, scene, answerText, reason } = params;
  const wordCount = countWords(answerText);
  const usedHelperWords = scene.helperWords.filter((word) => answerText.includes(word));
  const nextScene = getRecommendedNextScene(scene);
  const earnedPoints = calculateBaselinePoints(wordCount, scene.stage);

  let clarityRating = 'بداية جميلة وفكرة واضحة تناسب المشهد';
  if (scene.stage === 2 && wordCount >= 20) {
    clarityRating = 'جمل واضحة ومترابطة تعبّر عن تسلسل الأحداث';
  } else if (scene.stage === 3 && wordCount >= 25) {
    clarityRating = 'سرد قصصي متكامل ومشوق يعكس خيالاً جميلاً';
  }

  const strengths = truncateToMaxWords(
    usedHelperWords.length > 0
      ? `أحسنت يا ${childName} في توظيف «${usedHelperWords.slice(0, 2).join('، ')}» لوصف «${scene.title}».`
      : `مجهود رائع يا ${childName} في وصف مشهد «${scene.title}» بوضوح.`,
    22,
  );

  const improvementTip = truncateToMaxWords(
    scene.stage === 1
      ? 'أضف صفات للألوان والأصوات والمشاعر لتجعل المشهد ينبض بالحياة.'
      : scene.stage === 2
        ? 'استخدم كلمات ربط مثل «ثم» و«فجأة» لإبراز تسلسل الأحداث.'
        : 'أضف حواراً قصيراً أو نهاية مفاجئة تزيد القصة تشويقاً.',
    20,
  );

  const nextActivityReason = truncateToMaxWords(
    nextScene.id !== scene.id
      ? `الانتقال إلى «${nextScene.title}» لممارسة ${nextScene.stageLabel}.`
      : `إعادة صياغة «${scene.title}» بنهاية جديدة مبتكرة.`,
    18,
  );

  const strengthsAndImprovement = truncateToMaxWords(`${strengths} ${improvementTip}`, 45);

  return {
    clarityRating,
    strengths,
    improvementTip,
    nextActivityId: nextScene.id,
    nextActivityReason,
    earnedPoints,
    ideaClarity: clarityRating,
    strengthsAndImprovement,
    nextSuggestedActivity: nextActivityReason,
    nextSuggestedSceneId: nextScene.id,
    pointsAwarded: earnedPoints,
    usedFallback: true,
    fallbackReason: reason,
  };
}
