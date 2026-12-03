import { useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Check, Compass, Mic, Pencil } from 'lucide-react';
import { validateChildAge, validateChildName } from '../logic/validation.ts';
import type { ChildProfile } from '../types/huka.ts';

const VALID_AGES = [8, 9, 10, 11, 12];

const WELCOME_HERO_ILLUSTRATION =
  '/src/assets/images/welcome_storybook_studio_1796296964457.jpg';

const STORYBOOK_STEPS = [
  {
    number: '٠١',
    title: 'تأمّل المشهد',
    detail: 'افتح صورةً جديدة واكتشف تفاصيلها وألوانها وشخصياتها بعين المستكشف.',
    icon: BookOpen,
    accentBg: 'bg-[#F4C95D]',
    accentTint: 'bg-[#F4C95D]/20',
    organicRadius: 'rounded-[46%_54%_58%_42%/44%_48%_52%_56%]',
  },
  {
    number: '٠٢',
    title: 'اكتب أو احكِ بصوتك',
    detail: 'عبّر عن أفكارك بحرية بالكتابة أو الإملاء الصوتي مع كلمات مفتاحية ملهمة.',
    icon: Mic,
    accentBg: 'bg-[#5799D0]',
    accentTint: 'bg-[#5799D0]/18',
    organicRadius: 'rounded-[54%_46%_44%_56%/52%_42%_58%_48%]',
  },
  {
    number: '٠٣',
    title: 'تقدّم في الخارطة',
    detail: 'احصل على تشجيع لطيف ونقاط إنجاز، وافتح محطات القصة مرحلة بعد أخرى.',
    icon: Compass,
    accentBg: 'bg-[#72C9A6]',
    accentTint: 'bg-[#72C9A6]/22',
    organicRadius: 'rounded-[48%_52%_42%_58%/56%_46%_54%_44%]',
  },
];

interface WelcomeViewProps {
  onEnter: () => void;
}

/**
 * Step 1: Creative Studio + Storybook Welcome Page establishing HUKA's visual identity
 * with a distinctive text-based brand title («منصة حُكا») and a clear primary «دخول» CTA.
 */
export function WelcomeView({ onEnter }: WelcomeViewProps) {
  const [heroImageFailed, setHeroImageFailed] = useState(false);

  return (
    <div className="relative overflow-x-clip">
      {/* Dedicated Warm Cream (#FFF9F0) Storybook Backdrop scoped strictly to WelcomeView */}
      <div
        aria-hidden="true"
        className="fixed inset-0 -z-10 pointer-events-none bg-[#FFF9F0] overflow-hidden"
      >
        <div
          className="absolute -top-28 -right-24 w-[24rem] h-[24rem] sm:w-[36rem] sm:h-[36rem] rounded-full opacity-50 blur-3xl"
          style={{
            background:
              'radial-gradient(circle, rgba(244, 201, 93, 0.34) 0%, rgba(242, 124, 104, 0.12) 55%, transparent 76%)',
          }}
        />
        <div
          className="absolute top-1/4 -left-24 w-[22rem] h-[22rem] sm:w-[34rem] sm:h-[34rem] rounded-full opacity-45 blur-3xl"
          style={{
            background:
              'radial-gradient(circle, rgba(87, 153, 208, 0.28) 0%, rgba(114, 201, 166, 0.14) 55%, transparent 78%)',
          }}
        />
        <div
          className="absolute -bottom-24 right-1/4 w-[22rem] h-[22rem] rounded-full opacity-40 blur-3xl"
          style={{
            background:
              'radial-gradient(circle, rgba(114, 201, 166, 0.26) 0%, rgba(244, 201, 93, 0.12) 55%, transparent 78%)',
          }}
        />
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 pb-20 sm:pt-10 sm:pb-14 animate-huka-enter">
        {/* Hero Split: Editorial Storybook Typography + Primary CTA (Right/Start) & Studio Illustration (Left/End) */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Narrative & Primary Action Column */}
          <div className="lg:col-span-6 space-y-6 text-center md:text-right">
            {/* Distinctive Arabic Text-Based Brand Title (No Traditional Boxed Logo) */}
            <div className="inline-flex flex-col items-center md:items-start gap-1.5">
              <div className="inline-flex items-baseline gap-2.5 select-none">
                <span className="font-tagline text-xl sm:text-2xl font-bold text-[#5799D0]">
                  منصة
                </span>
                <span className="relative inline-block font-brand-oi text-3xl sm:text-4xl text-[#26364A] leading-[1.45] px-0.5">
                  حُكا
                  {/* Playful hand-drawn storybook underline flourish */}
                  <svg
                    viewBox="0 0 120 14"
                    fill="none"
                    aria-hidden="true"
                    className="w-full h-3 -mt-1 text-[#F27C68]"
                  >
                    <path
                      d="M4 9.5C34 3.5 82 2.5 116 8.5"
                      stroke="currentColor"
                      strokeWidth="4.5"
                      strokeLinecap="round"
                    />
                    <path
                      d="M18 12C48 8.5 78 8.5 104 11"
                      stroke="#F4C95D"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
              </div>

              <p className="font-tagline text-xs sm:text-sm font-semibold text-[#5799D0]">
                استوديو الحكايات التفاعلي · للأعمار من 8 إلى 12 سنة
              </p>
            </div>

            {/* Playful Display Headline (Marhey) */}
            <h1 className="font-secondary text-3xl sm:text-4xl lg:text-[2.75rem] font-bold text-[#26364A] leading-[1.4] text-balance">
              من صورةٍ جميلةٍ… إلى{' '}
              <span className="relative inline-block text-[#F27C68]">
                حكايةٍ تحكيها
                <svg
                  viewBox="0 0 180 12"
                  fill="none"
                  aria-hidden="true"
                  className="w-full h-2.5 -mt-0.5 text-[#72C9A6]/80"
                >
                  <path
                    d="M3 8.5C58 2.5 124 3 177 8"
                    stroke="currentColor"
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                </svg>
              </span>{' '}
              بثقةٍ وإبداع!
            </h1>

            {/* Clear, Warm Interface Copy (Cairo) */}
            <p className="text-base sm:text-lg text-[#26364A]/85 leading-relaxed max-w-xl mx-auto md:mx-0">
              تأمّل المشهد بعين المستكشف، واكتب أفكارك أو سجّلها بصوتك، لتتقدّم في خارطة مغامرات ممتعة تنمّي خيالك وأسلوبك خطوة بخطوة.
            </p>

            {/* Primary Action Area — Immediately Recognizable */}
            <div className="pt-1 flex flex-col items-center md:items-start gap-3">
              <button
                type="button"
                onClick={onEnter}
                className="w-full sm:w-auto min-w-[230px] min-h-[56px] inline-flex items-center justify-center gap-3 px-10 py-3.5 rounded-2xl bg-[#F27C68] hover:bg-[#ea6953] text-[#26364A] border-2 border-[#26364A] font-extrabold text-lg sm:text-xl shadow-[0_6px_0_#26364A] hover:-translate-y-0.5 hover:shadow-[0_8px_0_#26364A] active:translate-y-1 active:shadow-[0_2px_0_#26364A] transition-all whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>دخول</span>
                <ArrowLeft className="w-5 h-5 stroke-[2.6]" aria-hidden="true" />
              </button>

              <p className="text-xs sm:text-sm text-[#26364A]/70 flex flex-wrap items-center justify-center md:justify-start gap-x-2.5 gap-y-1">
                <span>دخول فوري بالاسم والعمر فقط</span>
                <span aria-hidden="true" className="text-[#5799D0]">·</span>
                <span>كتابة أو تسجيل صوتي</span>
                <span aria-hidden="true" className="text-[#72C9A6]">·</span>
                <span>وحدتان و10 مغامرات</span>
              </p>
            </div>
          </div>

          {/* Storybook Studio Illustration Stage */}
          <div className="lg:col-span-6 relative">
            <div className="relative max-w-lg mx-auto lg:max-w-none pt-3 pb-4 px-2 sm:px-4">
              {/* Soft Organic Offset Studio Layer Behind Artwork */}
              <div
                aria-hidden="true"
                className="absolute inset-x-4 sm:inset-x-6 top-6 bottom-1 bg-[#F4C95D]/45 rounded-[2.75rem_1.5rem_3rem_1.75rem] -rotate-2"
              />
              <div
                aria-hidden="true"
                className="absolute inset-x-6 sm:inset-x-8 top-4 bottom-3 bg-[#72C9A6]/35 rounded-[2rem_3rem_1.75rem_2.75rem] rotate-2"
              />

              {/* Subtle Hand-Drawn Studio Flourishes (Purely Ambient, Non-Cluttered) */}
              <svg
                viewBox="0 0 64 64"
                fill="none"
                aria-hidden="true"
                className="hidden sm:block absolute -top-3 -right-1 w-12 h-12 text-[#F4C95D] z-20 animate-huka-float"
              >
                <path
                  d="M32 4L37.5 23.5L57 29L37.5 34.5L32 54L26.5 34.5L7 29L26.5 23.5L32 4Z"
                  fill="currentColor"
                  stroke="#26364A"
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                />
              </svg>

              <svg
                viewBox="0 0 88 48"
                fill="none"
                aria-hidden="true"
                className="hidden sm:block absolute -bottom-2 left-2 w-20 h-11 text-[#5799D0] z-20"
              >
                <path
                  d="M6 34C22 14 48 12 78 24"
                  stroke="currentColor"
                  strokeWidth="3"
                  strokeDasharray="6 6"
                  strokeLinecap="round"
                />
                <circle cx="80" cy="25" r="5" fill="#F27C68" stroke="#26364A" strokeWidth="2" />
              </svg>

              {/* Sculpted Storybook Picture Frame */}
              <div className="relative z-10 overflow-hidden rounded-[2.25rem_1.25rem_2.5rem_1.5rem] border-2 border-[#26364A] bg-[#FFF9F0] shadow-[0_14px_34px_rgba(38,54,74,0.12)]">
                <div className="aspect-[16/11] sm:aspect-[4/3] w-full">
                  {!heroImageFailed ? (
                    <img
                      src={WELCOME_HERO_ILLUSTRATION}
                      alt="كتاب قصص مفتوح على طاولة استوديو إبداعي تخرج منه طائرة ورقية ومنظار وأزهار ملونة وأقلام رسم"
                      referrerPolicy="no-referrer"
                      onError={() => setHeroImageFailed(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center gap-3 p-8 bg-gradient-to-br from-[#FFF9F0] via-[#F4C95D]/25 to-[#5799D0]/20 text-center">
                      <div className="w-16 h-16 rounded-2xl bg-[#F4C95D] border-2 border-[#26364A] flex items-center justify-center text-[#26364A]">
                        <BookOpen className="w-8 h-8" aria-hidden="true" />
                      </div>
                      <p className="font-secondary text-xl font-bold text-[#26364A]">
                        عالم حُكا المصوّر
                      </p>
                      <p className="font-tagline text-sm text-[#26364A]/75">
                        افتح المشهد وابدأ نسج حكايتك الأولى
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Open 3-Step Storybook Journey Strip (Airy Organic Flow — No Heavy Card Grid) */}
        <section
          aria-label="خطوات المغامرة في منصة حُكا"
          className="mt-12 sm:mt-16 pt-8 sm:pt-10 border-t border-[#26364A]/12"
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-8 text-center sm:text-right">
            <div>
              <p className="font-tagline text-sm font-bold text-[#5799D0]">
                رحلتك الإبداعية في استوديو حُكا
              </p>
              <h2 className="font-secondary text-xl sm:text-2xl font-bold text-[#26364A] mt-0.5">
                ثلاث خطوات بسيطة تصنع من المشهد قصةً رائعة
              </h2>
            </div>
          </div>

          <div className="relative">
            {/* Curved Dashed Storybook Path Connecting Steps on Desktop/Tablet */}
            <svg
              viewBox="0 0 960 64"
              fill="none"
              preserveAspectRatio="none"
              aria-hidden="true"
              className="hidden md:block absolute top-6 inset-x-12 w-[calc(100%-6rem)] h-14 pointer-events-none text-[#5799D0]/45"
            >
              <path
                d="M20 34 C 190 6, 310 58, 480 30 C 650 2, 770 54, 940 28"
                stroke="currentColor"
                strokeWidth="3"
                strokeDasharray="8 10"
                strokeLinecap="round"
              />
            </svg>

            <ol className="relative grid grid-cols-1 md:grid-cols-3 gap-7 sm:gap-8">
              {STORYBOOK_STEPS.map((step, index) => {
                const Icon = step.icon;
                return (
                  <li
                    key={step.number}
                    className="relative flex md:flex-col items-start gap-4 md:gap-3.5 text-right"
                  >
                    {/* Vertical Mobile Connector between steps */}
                    {index < STORYBOOK_STEPS.length - 1 && (
                      <span
                        aria-hidden="true"
                        className="md:hidden absolute right-7 top-16 bottom-[-1.75rem] w-0.5 border-r-2 border-dashed border-[#5799D0]/35"
                      />
                    )}

                    {/* Organic Hand-Crafted Studio Emblem */}
                    <div className="relative shrink-0">
                      <div
                        aria-hidden="true"
                        className={`absolute -inset-1.5 ${step.accentTint} ${step.organicRadius}`}
                      />
                      <div
                        className={`relative w-14 h-14 ${step.accentBg} ${step.organicRadius} border-2 border-[#26364A] shadow-[0_4px_0_#26364A] flex items-center justify-center text-[#26364A]`}
                      >
                        <Icon className="w-6 h-6 stroke-[2.2]" aria-hidden="true" />
                      </div>
                    </div>

                    {/* Open Editorial Copy (Unboxed, No Card Chrome) */}
                    <div className="space-y-1.5 pt-0.5">
                      <div className="flex items-baseline gap-2">
                        <span className="font-tagline text-sm font-bold text-[#F27C68] tabular-nums">
                          {step.number}
                        </span>
                        <h3 className="font-secondary text-lg sm:text-xl font-bold text-[#26364A]">
                          {step.title}
                        </h3>
                      </div>
                      <p className="text-sm text-[#26364A]/80 leading-relaxed max-w-sm">
                        {step.detail}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        </section>
      </div>
    </div>
  );
}

interface ProfileSetupViewProps {
  initialChild: ChildProfile;
  onBack: () => void;
  onStartChildJourney: (name: string, age: number) => void;
}

/**
 * Step 2: Storybook-inspired child onboarding (name + age 8-12) leading into the Adventure Map via «انطلق».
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

  const liveNameCheck = validateChildName(name);
  const hasTypedName = name.trim().length > 0;
  const isNameReady = liveNameCheck.isValid;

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
    <div className="relative overflow-x-clip">
      {/* Dedicated Warm Cream (#FFF9F0) Storybook Backdrop scoped to ProfileSetupView */}
      <div
        aria-hidden="true"
        className="fixed inset-0 -z-10 pointer-events-none bg-[#FFF9F0] overflow-hidden"
      >
        <div
          className="absolute -top-24 -left-20 w-[20rem] h-[20rem] sm:w-[32rem] sm:h-[32rem] rounded-full opacity-45 blur-3xl"
          style={{
            background:
              'radial-gradient(circle, rgba(87, 153, 208, 0.28) 0%, rgba(114, 201, 166, 0.14) 55%, transparent 78%)',
          }}
        />
        <div
          className="absolute top-1/3 -right-24 w-[22rem] h-[22rem] sm:w-[32rem] sm:h-[32rem] rounded-full opacity-50 blur-3xl"
          style={{
            background:
              'radial-gradient(circle, rgba(244, 201, 93, 0.34) 0%, rgba(242, 124, 104, 0.12) 55%, transparent 78%)',
          }}
        />
        <div
          className="absolute -bottom-24 left-1/4 w-[20rem] h-[20rem] rounded-full opacity-40 blur-3xl"
          style={{
            background:
              'radial-gradient(circle, rgba(114, 201, 166, 0.25) 0%, rgba(244, 201, 93, 0.12) 55%, transparent 78%)',
          }}
        />
      </div>

      <div className="max-w-2xl mx-auto px-4 sm:px-6 pt-5 pb-24 sm:pt-9 sm:pb-14 animate-huka-enter">
        {/* Top Row: Comfortable Back Navigation & Quiet Editorial Context */}
        <div className="flex items-center justify-between gap-3 mb-4 sm:mb-5">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[44px] inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-bold text-[#26364A]/80 hover:text-[#26364A] hover:bg-[#26364A]/6 transition-colors cursor-pointer"
          >
            <ArrowRight className="w-4 h-4 stroke-[2.4]" aria-hidden="true" />
            <span>العودة</span>
          </button>

          <span className="font-tagline text-xs sm:text-sm font-semibold text-[#5799D0]">
            بطاقة المؤلف الصغير · 8–12 سنة
          </span>
        </div>

        {/* Storybook Sheet Container with Subtle Pastel Offset Backdrop */}
        <div className="relative">
          <div
            aria-hidden="true"
            className="hidden sm:block absolute -inset-x-2 top-3 -bottom-2.5 bg-[#F4C95D]/40 rounded-[2.25rem_1.5rem_2.5rem_1.75rem] -rotate-1"
          />
          <div
            aria-hidden="true"
            className="hidden sm:block absolute -inset-x-1 top-2 -bottom-1.5 bg-[#72C9A6]/30 rounded-[1.75rem_2.5rem_1.5rem_2.25rem] rotate-1"
          />

          {/* Subtle Decorative Studio Star on Corner */}
          <svg
            viewBox="0 0 56 56"
            fill="none"
            aria-hidden="true"
            className="hidden sm:block absolute -top-5 -left-4 w-11 h-11 text-[#F4C95D] z-20 animate-huka-float pointer-events-none"
          >
            <path
              d="M28 4L33 20.5L49.5 25.5L33 30.5L28 47L23 30.5L6.5 25.5L23 20.5L28 4Z"
              fill="currentColor"
              stroke="#26364A"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
          </svg>

          <section className="relative z-10 bg-white/95 border-2 border-[#26364A] rounded-[1.75rem_1.25rem_2rem_1.35rem] sm:rounded-[2.25rem_1.35rem_2.5rem_1.5rem] p-5 sm:p-9 shadow-[0_14px_34px_rgba(38,54,74,0.10)] space-y-7">
            {/* Expressive Arabic Text Branding + Main Heading */}
            <header className="text-center space-y-2.5">
              <div className="inline-flex flex-col items-center">
                <div className="inline-flex items-baseline gap-2 select-none">
                  <span className="font-tagline text-base sm:text-lg font-bold text-[#5799D0]">
                    منصة
                  </span>
                  <span className="relative inline-block font-brand-oi text-2xl sm:text-3xl text-[#26364A] leading-[1.45] px-0.5">
                    حُكا
                    <svg
                      viewBox="0 0 120 12"
                      fill="none"
                      aria-hidden="true"
                      className="w-full h-2.5 -mt-1 text-[#F27C68]"
                    >
                      <path
                        d="M4 8.5C34 3 84 2.5 116 7.5"
                        stroke="currentColor"
                        strokeWidth="4"
                        strokeLinecap="round"
                      />
                    </svg>
                  </span>
                </div>
              </div>

              <h1 className="font-secondary text-2xl sm:text-3xl font-bold text-[#26364A] leading-[1.38] text-balance pt-1">
                أهلاً بك! ما اسمك وكم عمرك؟
              </h1>
              <p className="text-sm sm:text-base text-[#26364A]/75 leading-relaxed max-w-md mx-auto">
                اكتب اسمك واختر عمرك لنفتح لك أبواب{' '}
                <span className="font-bold text-[#5799D0]">خارطة المغامرة</span>.
              </p>
            </header>

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Friendly Name Input */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="child-name-input"
                    className="text-sm sm:text-base font-bold text-[#26364A]"
                  >
                    اسمك
                  </label>
                  <span className="text-xs text-[#26364A]/65">
                    الاسم أو اللقب المفضّل
                  </span>
                </div>

                <div
                  className={`flex items-center gap-3 rounded-2xl border-2 px-3.5 sm:px-4 min-h-[56px] transition-all ${
                    isNameReady
                      ? 'bg-[#FFF9F0] border-[#72C9A6] shadow-[0_3px_0_rgba(114,201,166,0.35)]'
                      : 'bg-[#FFF9F0] border-[#26364A]/25 focus-within:bg-white focus-within:border-[#5799D0] focus-within:shadow-[0_3px_0_rgba(87,153,208,0.28)]'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                      isNameReady
                        ? 'bg-[#72C9A6]/25 text-[#26364A]'
                        : 'bg-[#F4C95D]/35 text-[#26364A]'
                    }`}
                  >
                    <Pencil className="w-4 h-4 stroke-[2.2]" />
                  </span>

                  <input
                    id="child-name-input"
                    type="text"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      setErrorMessage('');
                    }}
                    placeholder="مثال: سارة أو عمر"
                    autoFocus
                    className="w-full bg-transparent py-3 text-base sm:text-lg font-bold text-[#26364A] placeholder:font-normal placeholder:text-[#26364A]/40 focus:outline-none"
                  />

                  {isNameReady && (
                    <span
                      aria-hidden="true"
                      className="w-7 h-7 rounded-full bg-[#72C9A6] border border-[#26364A] flex items-center justify-center text-[#26364A] shrink-0 animate-huka-pop"
                    >
                      <Check className="w-4 h-4 stroke-[2.8]" />
                    </span>
                  )}
                </div>

                {/* Subtle, Purposeful Live Feedback */}
                <div className="min-h-[22px]">
                  {isNameReady ? (
                    <p className="font-tagline text-xs sm:text-sm font-semibold text-[#5799D0] animate-huka-pop">
                      مرحباً يا {liveNameCheck.normalizedName}! اسمٌ جميل لبداية الحكاية.
                    </p>
                  ) : hasTypedName ? (
                    <p className="text-xs font-medium text-[#26364A]/65">
                      أضف حرفاً آخر على الأقل ليصبح اسمك جاهزاً.
                    </p>
                  ) : null}
                </div>
              </div>

              {/* Interactive Rounded Age Selection Buttons */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm sm:text-base font-bold text-[#26364A]">
                    كم عمرك؟
                  </span>
                  <span className="text-xs sm:text-sm font-bold text-[#5799D0] tabular-nums">
                    العمر المختار: {age} سنوات
                  </span>
                </div>

                <div
                  className="grid grid-cols-5 gap-2 sm:gap-3.5 place-items-center"
                  role="radiogroup"
                  aria-label="اختر عمرك"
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
                        className={`relative w-full max-w-[68px] aspect-square rounded-full flex flex-col items-center justify-center border-2 transition-all duration-150 cursor-pointer select-none ${
                          isSelected
                            ? 'bg-[#F4C95D] text-[#26364A] border-[#26364A] shadow-[0_5px_0_#26364A] -translate-y-0.5 scale-[1.04]'
                            : 'bg-[#FFF9F0] text-[#26364A]/85 border-[#26364A]/20 hover:border-[#5799D0] hover:bg-[#5799D0]/12 hover:-translate-y-0.5 active:translate-y-0'
                        }`}
                      >
                        <span className="text-lg sm:text-xl font-extrabold tabular-nums leading-none">
                          {ageOption}
                        </span>
                        <span
                          className={`text-[10px] sm:text-[11px] font-bold leading-none mt-1 ${
                            isSelected ? 'text-[#26364A]' : 'text-[#26364A]/55'
                          }`}
                        >
                          {ageOption <= 10 ? 'سنوات' : 'سنة'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {errorMessage && (
                <div
                  role="alert"
                  className="rounded-2xl bg-[#F27C68]/15 border-2 border-[#F27C68] px-4 py-3 text-sm font-bold text-[#26364A] animate-huka-pop"
                >
                  {errorMessage}
                </div>
              )}

              {/* Prominent Primary CTA («انطلق») */}
              <div className="pt-1 space-y-2.5">
                <button
                  type="submit"
                  className="w-full min-h-[56px] inline-flex items-center justify-center gap-3 px-6 py-3.5 rounded-2xl bg-[#F27C68] hover:bg-[#ea6953] text-[#26364A] border-2 border-[#26364A] font-extrabold text-lg sm:text-xl shadow-[0_6px_0_#26364A] hover:-translate-y-0.5 hover:shadow-[0_8px_0_#26364A] active:translate-y-1 active:shadow-[0_2px_0_#26364A] transition-all whitespace-nowrap cursor-pointer"
                >
                  <span>انطلق</span>
                  <ArrowLeft className="w-5 h-5 stroke-[2.6]" aria-hidden="true" />
                </button>

                <p className="text-center text-xs text-[#26364A]/65">
                  يمكنك تعديل الاسم أو العمر لاحقاً من داخل خارطة المغامرة.
                </p>
              </div>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
}
