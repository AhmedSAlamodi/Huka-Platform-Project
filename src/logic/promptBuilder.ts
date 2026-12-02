import { SCENES_LIBRARY } from '../data/scenes.ts';
import type { SceneActivity } from '../types/huka.ts';

export interface StructuredPromptParts {
  role: string;
  context: string;
  task: string;
  constraints: string;
  outputFormat: string;
  referenceExample: string;
}

export function buildSixPartPromptParts(params: {
  childName: string;
  childAge: number;
  scene: SceneActivity;
  sceneTitle?: string;
  scenePrompt?: string;
  answerText: string;
}): StructuredPromptParts {
  const {
    childName,
    childAge,
    scene,
    sceneTitle = scene.title,
    scenePrompt = scene.promptQuestion,
    answerText,
  } = params;

  const availableSceneIds = SCENES_LIBRARY.map((s) => `${s.id} (${s.title})`).join('، ');

  return {
    role: 'أنت معلم لغة عربية وميسر سرد إبداعي للأطفال من عمر 8 إلى 12 عاماً.',
    context: `طفل اسمه "${childName}" عمره ${childAge} سنوات، في المرحلة ${scene.stage} (${scene.stageLabel})، يصف مشهد "${sceneTitle}": ${scene.sceneDescription}. السؤال: "${scenePrompt}". إجابة الطفل: "${answerText}". المشاهد المتاحة: ${availableSceneIds}.`,
    task: 'قيّم وضوح الفكرة وترابط الجمل، اذكر نقطة قوة حقيقية من نص الطفل، قدّم نصيحة تطوير لطيفة ومختصرة، واقترح النشاط التالي.',
    constraints:
      'استخدم عربية مبسطة ومشجعة للأطفال دون مصطلحات معقدة. يجب ألا يتجاوز مجموع كلمات الحقول النصية (clarityRating + strengths + improvementTip + nextActivityReason) 80 كلمة إجمالاً.',
    outputFormat:
      'أعد JSON فقط بالحقول: clarityRating (تقييم موجز لوضوح الفكرة)، strengths (نقطة قوة محددة)، improvementTip (نصيحة تطوير مختصرة)، nextActivityId (معرف المشهد التالي من القائمة)، nextActivityReason (سبب اقتراح النشاط التالي)، earnedPoints (رقم صحيح بين 15 و30).',
    referenceExample:
      'مثال: clarityRating="وصف واضح ومترابط" | strengths="ذكرتَ الألوان والأفعال بدقة" | improvementTip="أضف صوتاً أو شعوراً" | nextActivityId="grandma-kitchen" | nextActivityReason="لتصف التفاصيل الحسية" | earnedPoints=20.',
  };
}

export function formatSixPartPrompt(params: {
  childName: string;
  childAge: number;
  scene: SceneActivity;
  sceneTitle?: string;
  scenePrompt?: string;
  answerText: string;
}): string {
  const parts = buildSixPartPromptParts(params);
  return [
    `1. الدور: ${parts.role}`,
    `2. السياق: ${parts.context}`,
    `3. المهمة: ${parts.task}`,
    `4. القيود: ${parts.constraints}`,
    `5. صيغة المخرج: ${parts.outputFormat}`,
    `6. المثال المرجعي: ${parts.referenceExample}`,
  ].join('\n');
}
