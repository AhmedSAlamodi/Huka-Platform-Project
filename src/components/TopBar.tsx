import { Award, FlaskConical, ShieldCheck } from 'lucide-react';
import type { ChildProfile } from '../types/huka.ts';
import { HukaLogoMark } from './HukaLogo.tsx';

export type HukaScreen = 'onboarding' | 'library' | 'practice' | 'feedback' | 'parent' | 'tester';

interface TopBarProps {
  currentScreen: HukaScreen;
  child: ChildProfile;
  totalPoints: number;
  unlockedAchievementsCount: number;
  hasStarted: boolean;
  onNavigate: (screen: HukaScreen) => void;
}

export function TopBar({
  currentScreen,
  child,
  totalPoints,
  unlockedAchievementsCount,
  hasStarted,
  onNavigate,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 bg-[#FFFDF9] border-b border-slate-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3 sm:gap-6">
        {/* Brand + child summary */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => onNavigate('onboarding')}
            className="flex items-center gap-2 text-slate-900 hover:text-[#0EA5E9] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <HukaLogoMark size={30} />
            <span className="font-brand text-2xl">حُكا</span>
          </button>

          {hasStarted && (
            <div className="hidden md:flex items-center gap-2 text-xs sm:text-sm text-slate-600 tabular-nums whitespace-nowrap">
              <span className="text-slate-300" aria-hidden="true">|</span>
              <span className="font-semibold text-slate-800">{child.name}</span>
              <span className="text-slate-400" aria-hidden="true">·</span>
              <span className="font-semibold text-[#F97316]">{totalPoints} نقطة</span>
              <span className="text-slate-400" aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 font-medium text-[#10B981]">
                <Award className="w-4 h-4" aria-hidden="true" />
                {unlockedAchievementsCount}
              </span>
            </div>
          )}
        </div>

        {/* Linear Core Navigation */}
        <nav className="flex items-center gap-4 sm:gap-6 text-xs sm:text-sm font-semibold">
          <button
            type="button"
            onClick={() => onNavigate('onboarding')}
            className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
              currentScreen === 'onboarding'
                ? 'border-[#0EA5E9] text-[#0EA5E9]'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            الإعداد
          </button>
          <button
            type="button"
            onClick={() => onNavigate('library')}
            className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
              currentScreen === 'library' || currentScreen === 'practice' || currentScreen === 'feedback'
                ? 'border-[#0EA5E9] text-[#0EA5E9]'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            المشاهد
          </button>
          <button
            type="button"
            onClick={() => onNavigate('tester')}
            className={`py-1 inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
              currentScreen === 'tester'
                ? 'border-[#F97316] text-[#F97316]'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <FlaskConical className="w-3.5 h-3.5" aria-hidden="true" />
            <span>اختبار الخادم</span>
          </button>
        </nav>

        {/* Parent Dashboard tab/button */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('parent')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-bold rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              currentScreen === 'parent'
                ? 'bg-slate-900 text-white'
                : 'bg-[#0EA5E9] hover:bg-sky-600 text-white'
            }`}
          >
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            <span>لوحة ولي الأمر</span>
          </button>
        </div>
      </div>
    </header>
  );
}
