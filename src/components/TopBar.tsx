import { Award, FlaskConical, ShieldCheck } from 'lucide-react';
import type { ChildProfile } from '../types/huka.ts';
import { HukaLogo } from './HukaLogo.tsx';
import { PWAInstallHeaderButton } from './PWAEngagementBanner.tsx';

export type HukaScreen =
  | 'welcome'
  | 'profile'
  | 'map'
  | 'practice'
  | 'feedback'
  | 'parent'
  | 'tester';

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
    <header className="sticky top-0 z-30 bg-[#FAF8F4]/80 backdrop-blur-md border-b border-[#E7E2D8]/85">
      <div className="max-w-6xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-8">
        {/* Zone 1: Typographic wordmark + quiet unboxed child progress */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => onNavigate('welcome')}
            className="flex items-center text-[#182230] hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
          >
            <HukaLogo size="md" />
          </button>

          {hasStarted && (
            <div className="hidden lg:flex items-center gap-2 text-xs sm:text-sm text-slate-600 tabular-nums whitespace-nowrap">
              <span className="text-[#D6CFC2]" aria-hidden="true">|</span>
              <span className="font-bold text-[#182230]">{child.name}</span>
              <span className="text-slate-400" aria-hidden="true">·</span>
              <span className="font-bold text-[#EA580C]">{totalPoints} نقطة</span>
              <span className="text-slate-400" aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 font-semibold text-[#059669]">
                <Award className="w-4 h-4" aria-hidden="true" />
                <span>{unlockedAchievementsCount} أوسمة</span>
              </span>
            </div>
          )}
        </div>

        {/* Zone 2: Clean single-line navigation links */}
        <nav className="flex items-center gap-2.5 sm:gap-7 text-xs sm:text-sm font-bold">
          <button
            type="button"
            onClick={() => onNavigate('welcome')}
            className={`py-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
              currentScreen === 'welcome' || currentScreen === 'profile'
                ? 'border-[#0284C7] text-[#0284C7]'
                : 'border-transparent text-slate-600 hover:text-[#182230]'
            }`}
          >
            البداية
          </button>
          <button
            type="button"
            onClick={() => onNavigate('map')}
            className={`py-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
              currentScreen === 'map' || currentScreen === 'practice' || currentScreen === 'feedback'
                ? 'border-[#0284C7] text-[#0284C7]'
                : 'border-transparent text-slate-600 hover:text-[#182230]'
            }`}
          >
            خارطة المغامرة
          </button>
          <button
            type="button"
            onClick={() => onNavigate('tester')}
            className={`py-1.5 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
              currentScreen === 'tester'
                ? 'border-[#EA580C] text-[#EA580C]'
                : 'border-transparent text-slate-600 hover:text-[#182230]'
            }`}
          >
            <FlaskConical className="w-3.5 h-3.5" aria-hidden="true" />
            <span>اختبار الخادم</span>
          </button>
        </nav>

        {/* Zone 3: Compact install CTA (when installable) + primary parent action */}
        <div className="flex items-center gap-2 shrink-0">
          <PWAInstallHeaderButton />
          <button
            type="button"
            onClick={() => onNavigate('parent')}
            className={`inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-bold rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              currentScreen === 'parent'
                ? 'bg-[#182230] text-white'
                : 'bg-[#0284C7] hover:bg-[#0369A1] text-white'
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
