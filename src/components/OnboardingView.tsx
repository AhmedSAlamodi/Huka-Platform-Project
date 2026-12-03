import { useState } from 'react';
import { ArrowLeft, BookOpen, Mic, Sparkles } from 'lucide-react';
import { validateChildAge, validateChildName } from '../logic/validation.ts';
import type { ChildProfile } from '../types/huka.ts';
import { HukaLogo } from './HukaLogo.tsx';

interface OnboardingViewProps {
  initialChild: ChildProfile;
  onStartChildJourney: (name: string, age: number) => void;
}

const VALID_AGES = [8, 9, 10, 11, 12];

const JOURNEY_STEPS = [
  {
    number: '01',
    title: 'تأمّل مشهداً قصصياً',
    detail: 'اختر لوحة من 6 مشاهد متدرجة من الوصف البسيط إلى تأليف قصة كاملة.',
    icon: BookOpen,
  },
  {
    number: '02',
    title: 'عبّر بالكتابة أو بصوتك',
    detail: 'صف التفاصيل والأحداث بأسلوبك مع كلمات مساعدة تسهّل البداية.',
    icon: Mic,
  },
  {
    number: '03',
    title: 'احصل على تشجيع وتوجيه ذكي',
    detail: 'تعرّف على نقطة قوّتك ونصيحة لطيفة ترفع مستواك في المشهد التالي.',
    icon: Sparkles,
  },
];

export function OnboardingView({
  initialChild,
  onStartChildJourney,
}: OnboardingViewProps) {
  const [name, setName] = useState(initialChild.name);
  const [age, setAge] = useState<number>(
    initialChild.age >= 8 && initialChild.age <= 12 ? initialChild.age : 10,
  );
  const [errorMessage, setErrorMessage] = useState('');

  function handleQuickFill() {
    setName('ليان');
    setAge(10);
    setErrorMessage('');
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const nameCheck = validateChildName(name);
    if (!nameCheck.isValid) {
      setErrorMessage(nameCheck.message);
      return;
    }
    const ageCheck = validateChildAge(age);
    if (!ageCheck.isValid || ageCheck.normalizedAge === null) {
      setErrorMessage(ageCheck.message);
      return;
    }
    setErrorMessage('');
    onStartChildJourney(nameCheck.normalizedName, ageCheck.normalizedAge);
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Exploratory storytelling introduction */}
        <section className="lg:col-span-6 flex flex-col justify-between bg-[#F3EFE6]/78 backdrop-blur-md border border-[#E7E2D8] rounded-3xl p-6 sm:p-8 space-y-6 shadow-[0_8px_28px_rgba(24,34,48,0.04)]">
          <div className="space-y-4">
            <HukaLogo
              size="lg"
              asHeading
              showTagline
              tagline="مساحة السرد والتعبير الإبداعي (8–12 سنة)"
            />

            <h2 className="font-secondary text-xl sm:text-2xl font-bold text-[#182230] text-balance leading-snug pt-2">
              من صورة صغيرة إلى حكاية كاملة ترويها بأسلوبك
            </h2>
            <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
              تساعدك «حُكا» على ملاحظة التفاصيل، ترتيب أفكارك في جمل مترابطة، وبناء قصص قصيرة خطوة بخطوة في بيئة مشجعة وآمنة.
            </p>
          </div>

          <div className="space-y-4 pt-4 border-t border-[#E7E2D8]">
            {JOURNEY_STEPS.map((step) => {
              const Icon = step.icon;
              return (
                <div key={step.number} className="flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-xl bg-white border border-[#E7E2D8] flex items-center justify-center shrink-0 text-[#0284C7]">
                    <Icon className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-[#182230]">
                      <span className="text-[#EA580C] tabular-nums ml-1.5">{step.number}.</span>
                      {step.title}
                    </div>
                    <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
                      {step.detail}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Child profile setup card */}
        <section className="lg:col-span-6 bg-white/88 backdrop-blur-md border border-[#E7E2D8] rounded-3xl p-6 sm:p-8 shadow-[0_8px_28px_rgba(24,34,48,0.05)] flex flex-col justify-center space-y-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-secondary text-2xl font-bold text-[#182230]">
                ابدأ رحلتك الآن
              </h2>
              <p className="text-sm text-[#475569] mt-1">
                أدخل اسمك واختر عمرك لنجهّز لك التمارين المناسبة.
              </p>
            </div>

            <button
              type="button"
              onClick={handleQuickFill}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#BAE6FD] bg-[#EFF8FF] hover:bg-sky-100 text-[#0369A1] text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>تجربة سريعة</span>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label
                htmlFor="child-name-input"
                className="block text-sm font-bold text-[#182230] mb-2"
              >
                اسم البطل أو البطلة
              </label>
              <input
                id="child-name-input"
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setErrorMessage('');
                }}
                placeholder="مثال: ليان"
                className="w-full rounded-xl border border-slate-300 bg-[#FAF8F4] px-4 py-3 text-base text-[#182230] focus:outline-none focus:ring-2 focus:ring-[#0284C7] focus:border-[#0284C7]"
              />
            </div>

            <div className="space-y-2.5">
              <span className="block text-sm font-bold text-[#182230]">
                العمر (بالسنوات)
              </span>
              <div
                className="grid grid-cols-5 gap-2.5"
                role="radiogroup"
                aria-label="اختر عمر الطفل"
              >
                {VALID_AGES.map((ageOption) => {
                  const isSelected = age === ageOption;
                  return (
                    <button
                      key={ageOption}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      onClick={() => {
                        setAge(ageOption);
                        setErrorMessage('');
                      }}
                      className={`py-2.5 rounded-xl text-sm font-bold tabular-nums border transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#0284C7] text-white border-[#0284C7]'
                          : 'bg-[#FAF8F4] text-[#182230] border-[#E7E2D8] hover:border-[#0284C7]'
                      }`}
                    >
                      {ageOption}
                    </button>
                  );
                })}
              </div>
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="rounded-xl bg-[#FFFBEB] border border-amber-200 px-4 py-3 text-sm font-medium text-amber-900"
              >
                {errorMessage}
              </div>
            )}

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white font-bold text-base transition-colors cursor-pointer"
            >
              <span>انطلق إلى المشاهد</span>
              <ArrowLeft className="w-5 h-5" aria-hidden="true" />
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
