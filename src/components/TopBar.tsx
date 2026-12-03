import { Award, Home, Map as MapIcon, ShieldCheck, Star } from 'lucide-react';
import type { ChildProfile } from '../types/huka.ts';
import { HukaLogo } from './HukaLogo.tsx';
import { PWAInstallHeaderButton } from './PWAEngagementBanner.tsx';

export type HukaScreen =
  | 'welcome'
  | 'profile'
  | 'map'
  | 'practice'
  | 'feedback'
  | 'parent';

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
  const isWelcomeActive = currentScreen === 'welcome' || currentScreen === 'profile';
  const isMapActive =
    currentScreen === 'map' || currentScreen === 'practice' || currentScreen === 'feedback';
  const isParentActive = currentScreen === 'parent';

  return (
    <>
      {/* Mobile Compact Header (< md): brand + child points readout only; main nav lives in MobileBottomBar */}
      <header className="md:hidden sticky top-0 z-30 bg-[#FAF8F4]/85 backdrop-blur-md border-b border-[#E7E2D8]/80">
        <div className="px-4 h-[52px] flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onNavigate('welcome')}
            className="flex items-center hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
          >
            <HukaLogo size="sm" />
          </button>

          {hasStarted && (
            <div className="flex items-center gap-2 text-xs text-slate-600 tabular-nums whitespace-nowrap min-w-0">
              <span className="font-bold text-[#182230] truncate max-w-[110px]">
                {child.name}
              </span>
              <span className="text-slate-300" aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 font-extrabold text-[#EA580C]">
                <Star className="w-3.5 h-3.5 fill-current shrink-0" aria-hidden="true" />
                <span>{totalPoints}</span>
              </span>
              <span className="text-slate-300" aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 font-bold text-[#059669]">
                <Award className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{unlockedAchievementsCount}</span>
              </span>
            </div>
          )}
        </div>
      </header>

      {/* Desktop Floating Glass Header (>= md): light, modern 3-zone architectural layout */}
      <div className="hidden md:block sticky top-3 z-30 px-4 sm:px-6 pointer-events-none">
        <header className="pointer-events-auto max-w-6xl mx-auto h-[66px] px-4 lg:px-6 rounded-2xl bg-white/72 backdrop-blur-xl border border-white/90 shadow-[0_10px_32px_rgba(24,34,48,0.06)] flex items-center justify-between gap-4 lg:gap-8">
          {/* Zone 1: Brand + Unboxed Child Identity, Points & Badges */}
          <div className="flex items-center gap-3.5 min-w-0">
            <button
              type="button"
              onClick={() => onNavigate('welcome')}
              className="flex items-center hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
            >
              <HukaLogo size="sm" />
            </button>

            {hasStarted && (
              <div className="flex items-center gap-2.5 text-xs lg:text-sm text-slate-600 tabular-nums whitespace-nowrap min-w-0">
                <span className="h-5 w-px bg-[#E7E2D8] shrink-0" aria-hidden="true" />
                <span className="font-extrabold text-[#182230] truncate max-w-[96px] lg:max-w-[150px]">
                  {child.name}
                </span>
                <span className="text-slate-300" aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 font-extrabold text-[#EA580C]">
                  <Star className="w-3.5 h-3.5 fill-current shrink-0" aria-hidden="true" />
                  <span>{totalPoints} نقطة</span>
                </span>
                <span className="hidden lg:inline text-slate-300" aria-hidden="true">·</span>
                <span className="hidden lg:inline-flex items-center gap-1 font-bold text-[#059669]">
                  <Award className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{unlockedAchievementsCount} أوسمة</span>
                </span>
              </div>
            )}
          </div>

          {/* Zone 2: Floating Frosted Segmented Navigation */}
          <nav
            aria-label="التنقل الرئيسي"
            className="flex items-center gap-1 p-1 rounded-xl bg-[#FAF8F4]/90 border border-[#E7E2D8]/90 shrink-0"
          >
            <button
              type="button"
              onClick={() => onNavigate('welcome')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs lg:text-sm font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                isWelcomeActive
                  ? 'bg-white text-[#0284C7] shadow-[0_2px_8px_rgba(2,132,199,0.12)]'
                  : 'text-slate-600 hover:text-[#182230]'
              }`}
            >
              <Home className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>البداية</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('map')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs lg:text-sm font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                isMapActive
                  ? 'bg-white text-[#0284C7] shadow-[0_2px_8px_rgba(2,132,199,0.12)]'
                  : 'text-slate-600 hover:text-[#182230]'
              }`}
            >
              <MapIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>خارطة المغامرة</span>
            </button>
          </nav>

          {/* Zone 3: Optional Install CTA + Parent Dashboard Action */}
          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallHeaderButton />
            <button
              type="button"
              onClick={() => onNavigate('parent')}
              className={`inline-flex items-center gap-1.5 px-3.5 lg:px-4 py-2 text-xs lg:text-sm font-bold rounded-xl transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                isParentActive
                  ? 'bg-[#182230] text-white shadow-sm'
                  : 'bg-[#0284C7] hover:bg-[#0369A1] text-white shadow-[0_3px_10px_rgba(2,132,199,0.22)]'
              }`}
            >
              <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>لوحة ولي الأمر</span>
            </button>
          </div>
        </header>
      </div>
    </>
  );
}

interface MobileBottomBarProps {
  currentScreen: HukaScreen;
  onNavigate: (screen: HukaScreen) => void;
}

/**
 * Fixed thumb-zone bottom navigation bar displayed on mobile viewports (< md).
 */
export function MobileBottomBar({ currentScreen, onNavigate }: MobileBottomBarProps) {
  const isWelcomeActive = currentScreen === 'welcome' || currentScreen === 'profile';
  const isMapActive =
    currentScreen === 'map' || currentScreen === 'practice' || currentScreen === 'feedback';
  const isParentActive = currentScreen === 'parent';

  const items: Array<{
    id: HukaScreen;
    label: string;
    icon: typeof Home;
    active: boolean;
  }> = [
    { id: 'welcome', label: 'البداية', icon: Home, active: isWelcomeActive },
    { id: 'map', label: 'خارطة الطريق', icon: MapIcon, active: isMapActive },
    { id: 'parent', label: 'ولي الأمر', icon: ShieldCheck, active: isParentActive },
  ];

  return (
    <nav
      aria-label="شريط التنقل السفلي"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/92 backdrop-blur-xl border-t border-[#E7E2D8] shadow-[0_-8px_28px_rgba(24,34,48,0.08)] pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-3 h-16 max-w-md mx-auto px-2">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              aria-current={item.active ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center gap-1 min-h-[44px] px-1 transition-colors active:scale-95 cursor-pointer ${
                item.active
                  ? 'text-[#0284C7]'
                  : 'text-slate-500 hover:text-[#182230]'
              }`}
            >
              {item.active && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 w-9 h-[3px] rounded-b-full bg-[#0284C7]"
                />
              )}
              <Icon
                className={`w-5 h-5 shrink-0 ${item.active ? 'stroke-[2.4]' : 'stroke-[2]'}`}
                aria-hidden="true"
              />
              <span className="text-[11px] font-bold leading-none whitespace-nowrap">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
