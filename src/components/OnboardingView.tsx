import { useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Compass, Mic, Sparkles } from 'lucide-react';
import { validateChildAge, validateChildName } from '../logic/validation.ts';
import type { ChildProfile } from '../types/huka.ts';
import { HukaLogo } from './HukaLogo.tsx';

const VALID_AGES = [8, 9, 10, 11, 12];

const PLATFORM_PILLARS = [
  {
    number: '01',
    title: 'تأمّل المشهد',
    detail: 'صور قصصية ممتعة تثير الفضول والملاحظة.',
    icon: BookOpen,
  },
  {
    number: '02',
    title: 'اكتب أو تحدّث',
    detail: 'عبّر بكلماتك أو بصوتك بحرية مع كلمات مساعدة.',
    icon: Mic,
  },
  {
    number: '03',
    title: 'ارتقِ في الخارطة',
    detail: 'توجيه ذكي يفتح لك مراحل المغامرة درساً بعد درس.',
    icon: Compass,
  },
];

interface WelcomeViewProps {
  onEnter: () => void;
}

/**
 * Step 1: Simple, clear, inviting introduction to منصة حُكا with a single primary «دخول» CTA.
 */
export function WelcomeView({ onEnter }: WelcomeViewProps) {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-14">
      <section className="bg-white/88 backdrop-blur-md border border-[#E7E2D8] rounded-3xl p-6 sm:p-10 shadow-[0_12px_36px_rgba(24,34,48,0.06)] text-center space-y-8">
        <div className="flex flex-col items-center space-y-5">
          <HukaLogo size="lg" />

          <div className="space-y-3 max-w-2xl">
            <h1 className="font-secondary text-2xl sm:text-4xl font-bold text-[#182230] text-balance leading-snug">
              من صورة جميلة إلى حكاية ترويها بثقة وإبداع
            </h1>
            <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
              مساحة تفاعلية مشجّعة للأطفال من <strong>8 إلى 12 سنة</strong> لتنمية مهارات الوصف، ترتيب الأفكار، وتأليف القصص عبر خارطة مغامرات ممتعة.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-right">
          {PLATFORM_PILLARS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.number}
                className="rounded-2xl bg-[#FAF8F4]/90 border border-[#E7E2D8] p-4 space-y-2"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-white border border-[#E7E2D8] flex items-center justify-center text-[#0284C7] shrink-0">
                    <Icon className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <span className="text-xs font-extrabold text-[#EA580C] tabular-nums">
                    {item.number}
                  </span>
                </div>
                <h2 className="text-sm sm:text-base font-bold text-[#182230]">
                  {item.title}
                </h2>
                <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
                  {item.detail}
                </p>
              </div>
            );
          })}
        </div>

        <div className="pt-2 flex justify-center">
          <button
            type="button"
            onClick={onEnter}
            className="w-full sm:w-auto min-w-[240px] inline-flex items-center justify-center gap-2.5 px-10 py-4 rounded-2xl bg-[#EA580C] hover:bg-[#C2410C] text-white font-bold text-lg shadow-[0_6px_0_#9A3412] active:translate-y-1 active:shadow-[0_2px_0_#9A3412] transition-all cursor-pointer"
          >
            <span>دخول</span>
            <ArrowLeft className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
      </section>
    </div>
  );
}

interface ProfileSetupViewProps {
  initialChild: ChildProfile;
  onBack: () => void;
  onStartChildJourney: (name: string, age: number) => void;
}

/**
 * Step 2: Clean child name + age (8-12) setup leading into the Adventure Map via «انطلق».
 */
export function ProfileSetupView({
  initialChild,
  onBack,
  onStartChildJourney,
}: ProfileSetupViewProps) {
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
    <div className="max-w-xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
      <section className="bg-white/90 backdrop-blur-md border border-[#E7E2D8] rounded-3xl p-6 sm:p-8 shadow-[0_12px_36px_rgba(24,34,48,0.06)] space-y-6">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#475569] hover:text-[#182230] cursor-pointer"
          >
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
            <span>العودة للترحيب</span>
          </button>

          <button
            type="button"
            onClick={handleQuickFill}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#BAE6FD] bg-[#EFF8FF] hover:bg-sky-100 text-[#0369A1] text-xs font-bold transition-colors whitespace-nowrap cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>تعبئة سريعة</span>
          </button>
        </div>

        <div className="text-center space-y-2">
          <div className="flex justify-center">
            <HukaLogo size="md" />
          </div>
          <h1 className="font-secondary text-2xl sm:text-3xl font-bold text-[#182230] pt-2">
            عرّفنا على البطل أو البطلة
          </h1>
          <p className="text-sm text-[#475569]">
            أدخل الاسم واختر العمر (8–12 سنة) لتبدأ رحلتك في خارطة المغامرة.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label
              htmlFor="child-name-input"
              className="block text-sm font-bold text-[#182230] mb-2"
            >
              اسم الطفل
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
              autoFocus
              className="w-full rounded-2xl border border-slate-300 bg-[#FAF8F4] px-4 py-3.5 text-base text-[#182230] focus:outline-none focus:ring-2 focus:ring-[#0284C7] focus:border-[#0284C7]"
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
                    className={`py-3 rounded-2xl text-base font-bold tabular-nums border-2 transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-[#0284C7] text-white border-[#0284C7] shadow-sm scale-[1.03]'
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
            className="w-full inline-flex items-center justify-center gap-2 px-6 py-4 rounded-2xl bg-[#EA580C] hover:bg-[#C2410C] text-white font-bold text-lg shadow-[0_5px_0_#9A3412] active:translate-y-0.5 active:shadow-[0_2px_0_#9A3412] transition-all cursor-pointer"
          >
            <span>انطلق</span>
            <ArrowLeft className="w-5 h-5" aria-hidden="true" />
          </button>
        </form>
      </section>
    </div>
  );
}
