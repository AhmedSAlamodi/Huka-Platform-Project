import { countWords } from '../logic/validation.ts';
import type { ChildAttempt, ChildProfile, HukaAppState } from '../types/huka.ts';

export const DEMO_CHILD_PROFILE: ChildProfile = {
  id: 'child-demo-1',
  name: 'ليان',
  age: 10,
  currentStage: 2,
  createdAt: '2026-11-24T09:00:00.000Z',
};

const FIRST_DEMO_TEXT =
  'يجلس طفلان تحت شجرة خضراء يقرآن قصة جميلة وبجانبهما عصفور وقط صغير.';

const LAST_DEMO_TEXT =
  'في صباح مشمس كانت الطائرة الورقية الحمراء تحلق عالياً في السماء، ثم هبّت ريح خفيفة فجأة فعلقت بين أغصان الشجرة العالية. فكّر الطفلان سريعاً وتعاونا معاً حتى أحضرا سلّماً صغيراً وأنزلا الطائرة بسعادة.';

export const DEMO_ATTEMPTS: ChildAttempt[] = [
  {
    id: 'attempt-demo-1',
    sceneId: 'garden-day',
    sceneTitle: 'يوم جميل في الحديقة',
    stage: 1,
    inputMethod: 'text',
    text: FIRST_DEMO_TEXT,
    wordCount: countWords(FIRST_DEMO_TEXT),
    createdAt: '2026-11-24T09:15:00.000Z',
    pointsEarned: 15,
    analysis: {
      clarityRating: 'وصف واضح وبداية جميلة لمشهد الحديقة',
      strengths: 'أحسنتِ في ذكر الطفلين والشجرة والعصفور والقط.',
      improvementTip: 'أضيفي ألوان السماء أو الفراشة وشعور الطفلين أثناء القراءة.',
      nextActivityId: 'grandma-kitchen',
      nextActivityReason: 'جرّبي وصف «مطبخ الجدّة الدافئ» مع إضافة ألوان وصفات أكثر.',
      earnedPoints: 15,
      ideaClarity: 'وصف واضح وبداية جميلة لمشهد الحديقة',
      strengthsAndImprovement:
        'أحسنتِ في ذكر الطفلين والشجرة والعصفور والقط. أضيفي ألوان السماء أو الفراشة وشعور الطفلين أثناء القراءة.',
      nextSuggestedActivity: 'جرّبي وصف «مطبخ الجدّة الدافئ» مع إضافة ألوان وصفات أكثر.',
      nextSuggestedSceneId: 'grandma-kitchen',
      pointsAwarded: 15,
      usedFallback: false,
    },
  },
  {
    id: 'attempt-demo-2',
    sceneId: 'lost-kite',
    sceneTitle: 'الطائرة الورقية الضائعة',
    stage: 2,
    inputMethod: 'voice',
    text: LAST_DEMO_TEXT,
    wordCount: countWords(LAST_DEMO_TEXT),
    createdAt: '2026-11-29T16:30:00.000Z',
    pointsEarned: 25,
    analysis: {
      clarityRating: 'سرد مترابط وواضح التسلسل الزمني',
      strengths: 'استخدمتِ أدوات الربط «ثم» و«حتى» ووصفتِ التعاون بدقة.',
      improvementTip: 'جرّبي في الخطوة القادمة إضافة حوار قصير بين الصديقين.',
      nextActivityId: 'space-voyage',
      nextActivityReason: 'أنتِ مستعدة لتأليف قصة قصيرة في «رحلة إلى الكوكب الأزرق».',
      earnedPoints: 25,
      ideaClarity: 'سرد مترابط وواضح التسلسل الزمني',
      strengthsAndImprovement:
        'استخدمتِ أدوات الربط «ثم» و«حتى» ووصفتِ التعاون بدقة. جرّبي في الخطوة القادمة إضافة حوار قصير بين الصديقين.',
      nextSuggestedActivity: 'أنتِ مستعدة لتأليف قصة قصيرة في «رحلة إلى الكوكب الأزرق».',
      nextSuggestedSceneId: 'space-voyage',
      pointsAwarded: 25,
      usedFallback: false,
    },
  },
];

export function createInitialDemoState(): HukaAppState {
  return {
    child: { ...DEMO_CHILD_PROFILE },
    attempts: DEMO_ATTEMPTS.map((attempt) => ({
      ...attempt,
      analysis: { ...attempt.analysis },
    })),
  };
}
