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

interface NavDestination {
  id: Extract<HukaScreen, 'welcome' | 'map' | 'parent'>;
  label: string;
  mobileLabel: string;
  icon: typeof Home;
  isActive: (screen: HukaScreen) => boolean;
}

const NAV_DESTINATIONS: NavDestination[] = [
  {
    id: 'welcome',
    label: 'البداية',
    mobileLabel: 'البداية',
    icon: Home,
    isActive: (screen) => screen === 'welcome' || screen === 'profile',
  },
  {
    id: 'map',
    label: 'خارطة المغامرة',
    mobileLabel: 'خارطة المغامرة',
    icon: MapIcon,
    isActive: (screen) =>
      screen === 'map' || screen === 'practice' || screen === 'feedback',
  },
  {
    id: 'parent',
    label: 'لوحة ولي الأمر',
    mobileLabel: 'لوحة ولي الأمر',
    icon: ShieldCheck,
    isActive: (screen) => screen === 'parent',
  },
];

export function TopBar({
  currentScreen,
  child,
  totalPoints,
  unlockedAchievementsCount,
  hasStarted,
  onNavigate,
}: TopBarProps) {
  const desktopNavItems = NAV_DESTINATIONS.filter((item) => item.id !== 'parent');
  const parentItem = NAV_DESTINATIONS.find((item) => item.id === 'parent')!;
  const isParentActive = parentItem.isActive(currentScreen);

  return (
    <>
      {/* Mobile Compact Header (< md): brand wordmark + compact child progress readout */}
      <header className="md:hidden sticky top-0 z-30 bg-[#FFF9F0]/95 backdrop-blur-md border-b-2 border-[#26364A]/15">
        <div className="px-4 h-[52px] flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onNavigate('welcome')}
            className="min-h-[44px] flex items-center hover:opacity-90 active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            <HukaLogo size="sm" />
          </button>

          {hasStarted && (
            <div className="flex items-center gap-2 text-xs text-[#26364A]/80 tabular-nums whitespace-nowrap min-w-0">
              <span className="font-extrabold text-[#26364A] truncate max-w-[96px]">
                {child.name}
              </span>
              <span className="text-[#26364A]/25" aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 font-extrabold text-[#26364A]">
                <Star
                  className="w-3.5 h-3.5 text-[#26364A] fill-[#F4C95D] shrink-0"
                  aria-hidden="true"
                />
                <span>{totalPoints}</span>
              </span>
              <span className="text-[#26364A]/25" aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 font-extrabold text-[#1D7A59]">
                <Award className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{unlockedAchievementsCount}</span>
              </span>
            </div>
          )}
        </div>
      </header>

      {/* Desktop & Tablet Floating Storybook Header (>= md) */}
      <div className="hidden md:block sticky top-3 z-30 px-4 sm:px-6 pointer-events-none">
        <header className="pointer-events-auto max-w-6xl mx-auto h-[68px] px-4 lg:px-6 rounded-2xl bg-[#FFF9F0]/94 backdrop-blur-xl border-2 border-[#26364A] shadow-[0_6px_0_rgba(38,54,74,0.08)] flex items-center justify-between gap-4 lg:gap-8">
          {/* Zone 1: Brand Wordmark + Unboxed Child Progress Indicator */}
          <div className="flex items-center gap-3.5 min-w-0">
            <button
              type="button"
              onClick={() => onNavigate('welcome')}
              className="min-h-[44px] flex items-center hover:opacity-90 active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <HukaLogo size="sm" />
            </button>

            {hasStarted && (
              <div className="flex items-center gap-2.5 text-xs lg:text-sm text-[#26364A]/80 tabular-nums whitespace-nowrap min-w-0">
                <span className="h-5 w-0.5 rounded-full bg-[#26364A]/15 shrink-0" aria-hidden="true" />
                <span className="font-extrabold text-[#26364A] truncate max-w-[96px] lg:max-w-[145px]">
                  {child.name}
                </span>
                <span className="text-[#26364A]/25" aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 font-extrabold text-[#26364A]">
                  <Star
                    className="w-4 h-4 text-[#26364A] fill-[#F4C95D] shrink-0"
                    aria-hidden="true"
                  />
                  <span>{totalPoints} نقطة</span>
                </span>
                <span className="hidden lg:inline text-[#26364A]/25" aria-hidden="true">·</span>
                <span className="hidden lg:inline-flex items-center gap-1 font-extrabold text-[#1D7A59]">
                  <Award className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{unlockedAchievementsCount} أوسمة</span>
                </span>
              </div>
            )}
          </div>

          {/* Zone 2: Segmented Storybook Navigation */}
          <nav
            aria-label="التنقل الرئيسي"
            className="flex items-center gap-1.5 p-1 rounded-xl bg-white/95 border-2 border-[#26364A]/20 shrink-0"
          >
            {desktopNavItems.map((item) => {
              const Icon = item.icon;
              const active = item.isActive(currentScreen);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs lg:text-sm font-extrabold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#F4C95D] text-[#26364A] border border-[#26364A] shadow-[0_2px_0_#26364A]'
                      : 'text-[#26364A]/75 hover:text-[#26364A] hover:bg-[#FFF9F0] border border-transparent active:scale-[0.98]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0 stroke-[2.2]" aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Optional PWA Install + Parent Dashboard Action */}
          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallHeaderButton />
            <button
              type="button"
              onClick={() => onNavigate('parent')}
              aria-current={isParentActive ? 'page' : undefined}
              className={`min-h-[40px] inline-flex items-center gap-1.5 px-3.5 lg:px-4 py-1.5 text-xs lg:text-sm font-extrabold rounded-xl border-2 border-[#26364A] transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                isParentActive
                  ? 'bg-[#26364A] text-[#FFF9F0] shadow-[0_2px_0_rgba(38,54,74,0.35)]'
                  : 'bg-[#72C9A6] hover:bg-[#5eb995] text-[#26364A] shadow-[0_3px_0_#26364A] hover:-translate-y-0.5 active:translate-y-0.5 active:shadow-[0_1px_0_#26364A]'
              }`}
            >
              <ShieldCheck className="w-4 h-4 shrink-0 stroke-[2.2]" aria-hidden="true" />
              <span>{parentItem.label}</span>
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
  return (
    <nav
      aria-label="شريط التنقل السفلي"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[#FFF9F0]/96 backdrop-blur-xl border-t-2 border-[#26364A] shadow-[0_-6px_22px_rgba(38,54,74,0.10)] pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-3 h-16 max-w-md mx-auto px-2 py-1.5 gap-1.5">
        {NAV_DESTINATIONS.map((item) => {
          const Icon = item.icon;
          const active = item.isActive(currentScreen);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center gap-0.5 min-h-[44px] px-1 rounded-xl transition-all active:scale-95 cursor-pointer ${
                active
                  ? 'bg-[#F4C95D] text-[#26364A] border border-[#26364A] shadow-[0_2px_0_#26364A]'
                  : 'text-[#26364A]/70 hover:text-[#26364A] hover:bg-white/70 border border-transparent'
              }`}
            >
              <Icon
                className={`w-[19px] h-[19px] shrink-0 ${active ? 'stroke-[2.5]' : 'stroke-[2]'}`}
                aria-hidden="true"
              />
              <span className="text-[11px] font-extrabold leading-none whitespace-nowrap">
                {item.mobileLabel}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
