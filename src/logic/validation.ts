import type { AgeValidationResult, AnswerValidationResult } from '../types/huka.ts';

export const MIN_CHILD_AGE = 8;
export const MAX_CHILD_AGE = 12;

export const MIN_ANSWER_WORDS = 10;
export const VERY_SHORT_WORD_THRESHOLD = 5;
export const MAX_ANSWER_WORDS = 300;
export const MAX_FEEDBACK_WORDS = 80;

export function countWords(text: string): number {
  const cleaned = text
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .replace(/[،؛؟!.,:«»"'()[\]{}\-—_/\\]+/g, ' ')
    .trim();

  if (!cleaned) {
    return 0;
  }

  return cleaned
    .split(/\s+/)
    .filter((token) => /[\p{L}\p{N}]/u.test(token)).length;
}

export function validateChildAge(ageInput: number | string): AgeValidationResult {
  const parsed =
    typeof ageInput === 'number' ? ageInput : Number(String(ageInput).trim());

  if (!Number.isFinite(parsed) || !Number.isInteger(parsed)) {
    return {
      isValid: false,
      normalizedAge: null,
      message: 'يرجى إدخال عمر صحيح بالأرقام بين 8 و12 عاماً.',
    };
  }

  if (parsed < MIN_CHILD_AGE || parsed > MAX_CHILD_AGE) {
    return {
      isValid: false,
      normalizedAge: null,
      message: `منصة حُكا مخصصة للأطفال من عمر ${MIN_CHILD_AGE} إلى ${MAX_CHILD_AGE} عاماً.`,
    };
  }

  return {
    isValid: true,
    normalizedAge: parsed,
    message: 'العمر مناسب ومعتمد.',
  };
}

export function validateChildName(nameInput: string): {
  isValid: boolean;
  normalizedName: string;
  message: string;
} {
  const normalizedName = nameInput.trim().replace(/\s+/g, ' ');
  if (normalizedName.length < 2) {
    return {
      isValid: false,
      normalizedName,
      message: 'يرجى كتابة اسم أو لقب الطفل (حرفين على الأقل).',
    };
  }
  if (normalizedName.length > 40) {
    return {
      isValid: false,
      normalizedName,
      message: 'يرجى اختيار اسم أو لقب أقصر (بحد أقصى 40 حرفاً).',
    };
  }
  return {
    isValid: true,
    normalizedName,
    message: 'الاسم معتمد.',
  };
}

export function validateChildAnswer(text: string): AnswerValidationResult {
  const wordCount = countWords(text);

  if (wordCount === 0) {
    return {
      isValid: false,
      code: 'EMPTY',
      wordCount: 0,
      message: 'الحقل فارغ! اكتب وصفك للصورة أو سجّل صوتك أولاً لنقرأ إبداعك.',
    };
  }

  if (wordCount < VERY_SHORT_WORD_THRESHOLD) {
    return {
      isValid: false,
      code: 'TOO_SHORT_UNDER_5',
      wordCount,
      message: `بداية لطيفة (${wordCount} كلمات)! أضف تفاصيل من الصورة مثل الألوان والصفات والأفعال أو ماذا يحدث لتصل إلى ${MIN_ANSWER_WORDS} كلمات على الأقل.`,
    };
  }

  if (wordCount < MIN_ANSWER_WORDS) {
    const remaining = MIN_ANSWER_WORDS - wordCount;
    return {
      isValid: false,
      code: 'TOO_SHORT_UNDER_10',
      wordCount,
      message: `أنت قريب جداً! كتبت ${wordCount} كلمات؛ أضف ${remaining} كلمات أخرى تصف فيها الألوان أو الصفات أو الأحداث لتصل إلى ${MIN_ANSWER_WORDS} كلمات.`,
    };
  }

  if (wordCount > MAX_ANSWER_WORDS) {
    return {
      isValid: false,
      code: 'TOO_LONG',
      wordCount,
      message: `وصفك غني جداً (${wordCount} كلمة)! حاول تلخيصه ليبقى ضمن ${MAX_ANSWER_WORDS} كلمة كحد أقصى.`,
    };
  }

  return {
    isValid: true,
    code: 'VALID',
    wordCount,
    message: `ممتاز! إجابتك مكونة من ${wordCount} كلمة وجاهزة للتحليل.`,
  };
}

export function truncateToMaxWords(text: string, maxWords: number = MAX_FEEDBACK_WORDS): string {
  const normalized = text.trim().replace(/\s+/g, ' ');
  if (!normalized) {
    return '';
  }
  const words = normalized.split(' ');
  if (words.length <= maxWords) {
    return normalized;
  }
  return `${words.slice(0, maxWords).join(' ')}...`;
}
