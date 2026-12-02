import { useState } from 'react';
import { ArrowLeft, Sparkles } from 'lucide-react';
import { validateChildAge, validateChildName } from '../logic/validation.ts';
import type { ChildProfile } from '../types/huka.ts';
import { HukaLogoMark } from './HukaLogo.tsx';

interface OnboardingViewProps {
  initialChild: ChildProfile;
  onStartChildJourney: (name: string, age: number) => void;
}

const VALID_AGES = [8, 9, 10, 11, 12];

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
    <div className="max-w-xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
      <section className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <HukaLogoMark size={44} />
            <div>
              <h1 className="font-brand text-3xl text-slate-900">حُكا</h1>
              <p className="font-tagline text-xs sm:text-sm text-slate-600">
                منصة التعبير والسرد الإبداعي (8–12 سنة)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleQuickFill}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-900 text-xs sm:text-sm font-bold transition-colors cursor-pointer shrink-0"
          >
            <Sparkles className="w-4 h-4 text-[#0EA5E9]" aria-hidden="true" />
            <span>تجربة سريعة</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label
              htmlFor="child-name-input"
              className="block text-sm font-bold text-slate-800 mb-2"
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
              className="w-full rounded-xl border border-slate-300 bg-[#FFFDF9] px-4 py-3 text-base text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0EA5E9] focus:border-[#0EA5E9]"
            />
          </div>

          <div className="space-y-2">
            <span className="block text-sm font-bold text-slate-800">
              العمر (8 إلى 12)
            </span>
            <div className="grid grid-cols-5 gap-2" role="radiogroup" aria-label="اختر عمر الطفل">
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
                        ? 'bg-[#0EA5E9] text-white border-[#0EA5E9]'
                        : 'bg-[#FFFDF9] text-slate-700 border-slate-200 hover:border-[#0EA5E9]'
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
              className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-sm font-medium text-amber-900"
            >
              {errorMessage}
            </div>
          )}

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#F97316] hover:bg-orange-600 text-white font-bold text-base transition-colors cursor-pointer"
          >
            <span>ابدأ</span>
            <ArrowLeft className="w-5 h-5" aria-hidden="true" />
          </button>
        </form>
      </section>
    </div>
  );
}
