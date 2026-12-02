import { createInitialDemoState } from '../data/demoData.ts';
import { SCENES_LIBRARY, getSceneById } from '../data/scenes.ts';
import { generateSafeFallbackAnalysis } from './fallback.ts';
import {
  buildProgressSummary,
  compareFirstAndLastAttempts,
  compareSameSceneFirstAndLast,
} from './progress.ts';
import { formatSixPartPrompt } from './promptBuilder.ts';
import {
  MAX_FEEDBACK_WORDS,
  countWords,
  validateChildAge,
  validateChildAnswer,
} from './validation.ts';

export interface SelfTestCaseResult {
  id: string;
  name: string;
  passed: boolean;
  details: string;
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

  // 7. 6 scenes distributed evenly across 3 stages + garden-day
  const stage1 = SCENES_LIBRARY.filter((s) => s.stage === 1).length;
  const stage2 = SCENES_LIBRARY.filter((s) => s.stage === 2).length;
  const stage3 = SCENES_LIBRARY.filter((s) => s.stage === 3).length;
  const gardenScene = getSceneById('garden-day');
  const helperWordsValid = SCENES_LIBRARY.every(
    (s) => s.helperWords.length >= 5 && s.helperWords.length <= 6,
  );
  results.push({
    id: 'scenes-library',
    name: 'مكتبة المشاهد الستة المتدرجة (مشهدان لكل مرحلة + كلمات مساعدة)',
    passed:
      SCENES_LIBRARY.length === 6 &&
      stage1 === 2 &&
      stage2 === 2 &&
      stage3 === 2 &&
      Boolean(gardenScene) &&
      helperWordsValid,
    details: `الإجمالي: ${SCENES_LIBRARY.length} | المراحل: ${stage1}-${stage2}-${stage3} | يوم في الحديقة: ${gardenScene ? 'موجود' : 'مفقود'}`,
  });

  // 8. Demo comparison (first vs last) & progress summary
  const demoState = createInitialDemoState();
  const comparison = compareFirstAndLastAttempts(demoState.attempts);
  const summary = buildProgressSummary(demoState.child, demoState.attempts);
  results.push({
    id: 'demo-comparison',
    name: 'مقارنة المحاولة الأولى بالأخيرة وحساب النقاط والإنجازات',
    passed:
      comparison.hasComparison &&
      comparison.wordCountDelta > 0 &&
      comparison.pointsDelta > 0 &&
      summary.totalPoints === 40 &&
      summary.achievements.some((a) => a.unlocked),
    details: `فرق الكلمات: +${comparison.wordCountDelta} | فرق النقاط: +${comparison.pointsDelta} | ${comparison.summaryText}`,
  });

  // 9. 6-part prompt + Safe Fallback (<= 80 words)
  if (gardenScene) {
    const prompt = formatSixPartPrompt({
      childName: 'ليان',
      childAge: 10,
      scene: gardenScene,
      answerText: validText,
    });
    const fallback = generateSafeFallbackAnalysis({
      childName: 'ليان',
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
      details: `كلمات البديل الآمن: ${fallbackTotalWords} كلمة (الحد الأقصى ${MAX_FEEDBACK_WORDS}) | النقاط: +${fallback.earnedPoints}`,
    });
  }

  // 10. Same-scene first vs last comparison
  const baseAttempt = demoState.attempts[0];
  const improvedAttempt = {
    ...baseAttempt,
    id: 'attempt-improved-test',
    wordCount: baseAttempt.wordCount + 12,
    pointsEarned: baseAttempt.pointsEarned + 5,
    createdAt: '2026-11-30T10:00:00.000Z',
  };
  const sameSceneComparison = compareSameSceneFirstAndLast([
    ...demoState.attempts,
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

  return results;
}
