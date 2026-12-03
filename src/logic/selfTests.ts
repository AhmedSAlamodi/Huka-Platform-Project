import { SCENES_LIBRARY, getSceneById } from '../data/scenes.ts';
import { generateSafeFallbackAnalysis } from './fallback.ts';
import {
  buildProgressSummary,
  compareFirstAndLastAttempts,
  compareSameSceneFirstAndLast,
  computeAdventureMapProgress,
} from './progress.ts';
import { formatSixPartPrompt } from './promptBuilder.ts';
import {
  MAX_FEEDBACK_WORDS,
  countWords,
  validateChildAge,
  validateChildAnswer,
} from './validation.ts';
import type { ChildAttempt, ChildProfile } from '../types/huka.ts';

export interface SelfTestCaseResult {
  id: string;
  name: string;
  passed: boolean;
  details: string;
}

function createUnitTestFixtures(): {
  child: ChildProfile;
  attempts: ChildAttempt[];
} {
  const firstText =
    'يجلس طفلان تحت شجرة خضراء يقرآن قصة جميلة وبجانبهما عصفور وقط صغير.';
  const lastText =
    'في صباح مشمس كانت الطائرة الورقية الحمراء تحلق عالياً في السماء، ثم هبّت ريح خفيفة فجأة فعلقت بين أغصان الشجرة العالية. فكّر الطفلان سريعاً وتعاونا معاً حتى أحضرا سلّماً صغيراً وأنزلا الطائرة بسعادة.';

  return {
    child: {
      id: 'child-test-fixture',
      name: 'سارة',
      age: 10,
      currentStage: 2,
      createdAt: '2026-11-24T09:00:00.000Z',
    },
    attempts: [
      {
        id: 'attempt-test-1',
        sceneId: 'garden-day',
        sceneTitle: 'يوم جميل في الحديقة',
        stage: 1,
        inputMethod: 'text',
        text: firstText,
        wordCount: countWords(firstText),
        createdAt: '2026-11-24T09:15:00.000Z',
        pointsEarned: 15,
        analysis: {
          clarityRating: 'وصف واضح لمشهد الحديقة',
          strengths: 'ذكرتِ الشخصيات والألوان بوضوح.',
          improvementTip: 'أضيفي تفاصيل عن الأصوات والمشاعر.',
          nextActivityId: 'grandma-kitchen',
          nextActivityReason: 'انتقلي للدرس التالي.',
          earnedPoints: 15,
          ideaClarity: 'وصف واضح لمشهد الحديقة',
          strengthsAndImprovement: 'ذكرتِ الشخصيات والألوان بوضوح.',
          nextSuggestedActivity: 'انتقلي للدرس التالي.',
          nextSuggestedSceneId: 'grandma-kitchen',
          pointsAwarded: 15,
          usedFallback: false,
        },
      },
      {
        id: 'attempt-test-2',
        sceneId: 'lost-kite',
        sceneTitle: 'الطائرة الورقية الضائعة',
        stage: 2,
        inputMethod: 'voice',
        text: lastText,
        wordCount: countWords(lastText),
        createdAt: '2026-11-29T16:30:00.000Z',
        pointsEarned: 25,
        analysis: {
          clarityRating: 'سرد مترابط وواضح',
          strengths: 'استخدمتِ أدوات الربط والتسلسل بدقة.',
          improvementTip: 'أضيفي حواراً قصيراً بين الصديقين.',
          nextActivityId: 'rainy-rescue',
          nextActivityReason: 'أكملي الدرس الأخير في الوحدة الأولى.',
          earnedPoints: 25,
          ideaClarity: 'سرد مترابط وواضح',
          strengthsAndImprovement: 'استخدمتِ أدوات الربط والتسلسل بدقة.',
          nextSuggestedActivity: 'أكملي الدرس الأخير في الوحدة الأولى.',
          nextSuggestedSceneId: 'rainy-rescue',
          pointsAwarded: 25,
          usedFallback: false,
        },
      },
    ],
  };
}

export function runLogicSelfTests(): SelfTestCaseResult[] {
  const results: SelfTestCaseResult[] = [];

  // 1. Age validation (8-12)
  const ageTooYoung = validateChildAge(7);
  const ageValidMin = validateChildAge(8);
  const ageValidMax = validateChildAge(12);
  const ageTooOld = validateChildAge(13);
  results.push({
    id: 'age-range',
    name: 'التحقق من نطاق العمر (8 إلى 12 عاماً)',
    passed:
      !ageTooYoung.isValid &&
      ageValidMin.isValid &&
      ageValidMax.isValid &&
      !ageTooOld.isValid,
    details: `عمر 7: ${ageTooYoung.isValid} | عمر 8: ${ageValidMin.isValid} | عمر 12: ${ageValidMax.isValid} | عمر 13: ${ageTooOld.isValid}`,
  });

  // 2. Empty answer
  const emptyRes = validateChildAnswer('   ');
  results.push({
    id: 'empty-answer',
    name: 'رفض الإجابة الفارغة برسالة توجيهية',
    passed: !emptyRes.isValid && emptyRes.code === 'EMPTY' && emptyRes.wordCount === 0,
    details: emptyRes.message,
  });

  // 3. Very short answer (<5 words)
  const veryShortRes = validateChildAnswer('أطفال تحت شجرة');
  results.push({
    id: 'under-5-words',
    name: 'معالجة الإجابات القصيرة جداً (أقل من 5 كلمات)',
    passed:
      !veryShortRes.isValid &&
      veryShortRes.code === 'TOO_SHORT_UNDER_5' &&
      veryShortRes.wordCount === 3,
    details: `عدد الكلمات: ${veryShortRes.wordCount} | الكود: ${veryShortRes.code}`,
  });

  // 4. Short answer (5-9 words)
  const under10Res = validateChildAnswer('يجلس طفلان تحت شجرة خضراء في الحديقة الجميلة');
  results.push({
    id: 'under-10-words',
    name: 'معالجة الإجابات بين 5 و9 كلمات وطلب إكمال 10 كلمات',
    passed:
      !under10Res.isValid &&
      under10Res.code === 'TOO_SHORT_UNDER_10' &&
      under10Res.wordCount === 8,
    details: `عدد الكلمات: ${under10Res.wordCount} | الكود: ${under10Res.code}`,
  });

  // 5. Valid answer (10-300 words)
  const validText =
    'يجلس طفلان تحت شجرة خضراء كبيرة في حديقة مشمسة يقرآن كتاباً مصوراً، وبجانبهما عصفور يغرد وقط صغير يراقب فراشة ملونة.';
  const validRes = validateChildAnswer(validText);
  results.push({
    id: 'valid-answer',
    name: 'قبول الإجابة الصحيحة ضمن النطاق (10–300 كلمة)',
    passed: validRes.isValid && validRes.code === 'VALID' && validRes.wordCount >= 10,
    details: `عدد الكلمات: ${validRes.wordCount}`,
  });

  // 6. Over 300 words
  const tooLongText = Array.from({ length: 305 }, () => 'كلمة').join(' ');
  const tooLongRes = validateChildAnswer(tooLongText);
  results.push({
    id: 'over-300-words',
    name: 'منع الإجابات التي تتجاوز 300 كلمة',
    passed: !tooLongRes.isValid && tooLongRes.code === 'TOO_LONG',
    details: `عدد الكلمات: ${tooLongRes.wordCount} | الكود: ${tooLongRes.code}`,
  });

  // 7. 10 lessons across 2 units (5 each) + garden-day
  const unit1Count = SCENES_LIBRARY.filter((s) => s.unit === 1).length;
  const unit2Count = SCENES_LIBRARY.filter((s) => s.unit === 2).length;
  const gardenScene = getSceneById('garden-day');
  const helperWordsValid = SCENES_LIBRARY.every(
    (s) => s.helperWords.length >= 5 && s.helperWords.length <= 6,
  );
  results.push({
    id: 'scenes-library',
    name: 'خارطة المغامرة (وحدتان × 5 دروس = 10 دروس متدرجة)',
    passed:
      SCENES_LIBRARY.length === 10 &&
      unit1Count === 5 &&
      unit2Count === 5 &&
      Boolean(gardenScene) &&
      helperWordsValid,
    details: `الإجمالي: ${SCENES_LIBRARY.length} | الوحدة 1: ${unit1Count} دروس | الوحدة 2: ${unit2Count} دروس`,
  });

  // 8. Comparison & progress summary
  const fixture = createUnitTestFixtures();
  const comparison = compareFirstAndLastAttempts(fixture.attempts);
  const summary = buildProgressSummary(fixture.child, fixture.attempts);
  results.push({
    id: 'progress-comparison',
    name: 'مقارنة المحاولة الأولى بالأخيرة وحساب النقاط والإنجازات',
    passed:
      comparison.hasComparison &&
      comparison.wordCountDelta > 0 &&
      comparison.pointsDelta > 0 &&
      summary.totalPoints === 40 &&
      summary.achievements.some((a) => a.unlocked),
    details: `فرق الكلمات: +${comparison.wordCountDelta} | فرق النقاط: +${comparison.pointsDelta}`,
  });

  // 9. 6-part prompt + Safe Fallback (<= 80 words)
  if (gardenScene) {
    const prompt = formatSixPartPrompt({
      childName: 'سارة',
      childAge: 10,
      scene: gardenScene,
      answerText: validText,
    });
    const fallback = generateSafeFallbackAnalysis({
      childName: 'سارة',
      scene: gardenScene,
      answerText: validText,
      reason: 'اختبار البديل الآمن',
    });
    const fallbackTotalWords = countWords(
      `${fallback.clarityRating} ${fallback.strengths} ${fallback.improvementTip} ${fallback.nextActivityReason}`,
    );
    results.push({
      id: 'prompt-and-fallback',
      name: 'الأمر الذكي السداسي والبديل الآمن (≤ 80 كلمة)',
      passed:
        prompt.includes('1. الدور:') &&
        prompt.includes('6. المثال المرجعي:') &&
        fallback.usedFallback &&
        Boolean(fallback.clarityRating) &&
        Boolean(fallback.strengths) &&
        Boolean(fallback.improvementTip) &&
        Boolean(fallback.nextActivityId) &&
        Boolean(fallback.nextActivityReason) &&
        fallback.earnedPoints >= 15 &&
        fallbackTotalWords <= MAX_FEEDBACK_WORDS,
      details: `كلمات البديل الآمن: ${fallbackTotalWords} كلمة (الحد الأقصى ${MAX_FEEDBACK_WORDS})`,
    });
  }

  // 10. Same-scene first vs last comparison
  const baseAttempt = fixture.attempts[0];
  const improvedAttempt = {
    ...baseAttempt,
    id: 'attempt-improved-test',
    wordCount: baseAttempt.wordCount + 12,
    pointsEarned: baseAttempt.pointsEarned + 5,
    createdAt: '2026-11-30T10:00:00.000Z',
  };
  const sameSceneComparison = compareSameSceneFirstAndLast([
    ...fixture.attempts,
    improvedAttempt,
  ]);
  results.push({
    id: 'same-scene-comparison',
    name: 'مقارنة المحاولة الأولى بالأخيرة لنفس المشهد',
    passed:
      sameSceneComparison.hasPair &&
      sameSceneComparison.sceneId === baseAttempt.sceneId &&
      sameSceneComparison.wordCountDelta === 12 &&
      sameSceneComparison.pointsDelta === 5,
    details: sameSceneComparison.summaryText,
  });

  // 11. Strict sequential adventure map unlock
  const initialMap = computeAdventureMapProgress(SCENES_LIBRARY, []);
  const afterUnit1Partial = computeAdventureMapProgress(SCENES_LIBRARY, [
    SCENES_LIBRARY[0].id,
    SCENES_LIBRARY[1].id,
  ]);
  const unit1AllIds = SCENES_LIBRARY.slice(0, 5).map((s) => s.id);
  const afterUnit1Complete = computeAdventureMapProgress(SCENES_LIBRARY, unit1AllIds);
  results.push({
    id: 'sequential-unlock',
    name: 'القفل التسلسلي الصارم (فتح الدرس التالي والوحدة 2 بعد إتمام الوحدة 1)',
    passed:
      initialMap.nodes[0].isUnlocked &&
      !initialMap.nodes[1].isUnlocked &&
      !initialMap.isUnit2Unlocked &&
      afterUnit1Partial.nodes[2].isUnlocked &&
      !afterUnit1Partial.nodes[3].isUnlocked &&
      !afterUnit1Partial.isUnit2Unlocked &&
      afterUnit1Complete.isUnit2Unlocked &&
      afterUnit1Complete.nodes[5].isUnlocked &&
      !afterUnit1Complete.nodes[6].isUnlocked,
    details: `البداية: الدرس 1 مفتوح (${initialMap.nodes[0].isUnlocked}) والدرس 2 مقفل (${!initialMap.nodes[1].isUnlocked}) | الوحدة 2 تفتح بعد 5 دروس (${afterUnit1Complete.isUnit2Unlocked})`,
  });

  return results;
}
