import { useEffect, useState } from 'react';
import {
  Bell,
  BellRing,
  CheckCircle2,
  Download,
  Share,
  Smartphone,
  WifiOff,
  X,
} from 'lucide-react';
import { useNotifications } from '../hooks/useNotifications.ts';
import { usePWAInstall } from '../hooks/usePWAInstall.ts';
import { HukaLogo } from './HukaLogo.tsx';

const BANNER_DISMISSED_KEY = 'huka_first_open_pwa_dismissed_v1';

function readBannerDismissed(): boolean {
  try {
    return window.localStorage.getItem(BANNER_DISMISSED_KEY) === 'true';
  } catch {
    return false;
  }
}

function saveBannerDismissed() {
  try {
    window.localStorage.setItem(BANNER_DISMISSED_KEY, 'true');
  } catch {
    // Ignore storage restriction
  }
}

interface InstallGuideModalProps {
  isIOS: boolean;
  onClose: () => void;
}

function InstallGuideModal({ isIOS, onClose }: InstallGuideModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#26364A]/50 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="huka-install-guide-title"
    >
      <div className="w-full max-w-md rounded-[2rem_1.35rem_2.25rem_1.5rem] bg-[#FFF9F0] border-2 border-[#26364A] p-6 shadow-[0_14px_0_rgba(38,54,74,0.16)] space-y-4 animate-huka-pop">
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-col gap-2">
            <HukaLogo size="sm" />
            <div>
              <h3
                id="huka-install-guide-title"
                className="font-secondary text-xl font-bold text-[#26364A]"
              >
                {isIOS ? 'تثبيت «حُكا» على آيفون وآيباد' : 'تثبيت تطبيق «حُكا» على جهازك'}
              </h3>
              <p className="text-xs sm:text-sm font-medium text-[#26364A]/75 mt-0.5">
                وصول سريع وآمن لطفلك من الشاشة الرئيسية وتجربة شبيهة بالتطبيق
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق دليل التثبيت"
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl border border-[#26364A]/20 bg-white text-[#26364A] hover:bg-[#F4C95D]/35 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {isIOS ? (
          <ol className="space-y-3 text-sm text-[#26364A] bg-white border-2 border-[#26364A]/20 rounded-2xl p-4">
            <li className="flex items-start gap-2.5">
              <span className="w-6 h-6 rounded-lg bg-[#5799D0] border border-[#26364A] text-[#FFF9F0] text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                1
              </span>
              <span className="leading-relaxed">
                اضغط على زر{' '}
                <strong className="inline-flex items-center gap-1 text-[#2B6EA8]">
                  المشاركة <Share className="w-3.5 h-3.5 inline" aria-hidden="true" />
                </strong>{' '}
                في شريط متصفح Safari.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="w-6 h-6 rounded-lg bg-[#F27C68] border border-[#26364A] text-[#26364A] text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                2
              </span>
              <span className="leading-relaxed">
                مرّر للأسفل واختر <strong>«إضافة إلى الشاشة الرئيسية» (Add to Home Screen)</strong> ثم اضغط <strong>إضافة</strong>.
              </span>
            </li>
          </ol>
        ) : (
          <ol className="space-y-3 text-sm text-[#26364A] bg-white border-2 border-[#26364A]/20 rounded-2xl p-4">
            <li className="flex items-start gap-2.5">
              <span className="w-6 h-6 rounded-lg bg-[#5799D0] border border-[#26364A] text-[#FFF9F0] text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                1
              </span>
              <span className="leading-relaxed">
                افتح الصفحة مباشرة في المتصفح (Chrome / Edge) واضغط على أيقونة <strong>التثبيت</strong> في شريط العنوان أو قائمة المتصفح (⋮).
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="w-6 h-6 rounded-lg bg-[#F27C68] border border-[#26364A] text-[#26364A] text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                2
              </span>
              <span className="leading-relaxed">
                اختر <strong>«تثبيت التطبيق» / Install App</strong> ليظهر شعار «حُكا» مباشرة على سطح المكتب أو الشاشة الرئيسية.
              </span>
            </li>
          </ol>
        )}

        <button
          type="button"
          onClick={onClose}
          className="w-full min-h-[48px] py-2.5 rounded-2xl bg-[#72C9A6] hover:bg-[#5eb995] text-[#26364A] border-2 border-[#26364A] font-extrabold text-sm shadow-[0_4px_0_#26364A] hover:-translate-y-0.5 active:translate-y-0.5 active:shadow-[0_1px_0_#26364A] transition-all cursor-pointer"
        >
          حسناً، فهمت
        </button>
      </div>
    </div>
  );
}

/**
 * First-open interactive banner allowing instant PWA app installation
 * and notification permission opt-in on desktop and mobile.
 */
export function PWAEngagementBanner() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const { status: notifStatus, isRequesting, requestPermission } = useNotifications();
  const [dismissed, setDismissed] = useState<boolean>(() => readBannerDismissed());
  const [showInstallGuide, setShowInstallGuide] = useState<boolean>(false);

  if (dismissed) {
    return null;
  }

  // If already installed as standalone AND notifications are already decided, hide banner automatically
  if (isInstalled && notifStatus !== 'default') {
    return null;
  }

  async function handleInstallClick() {
    if (isInstallable) {
      const outcome = await install();
      if (outcome === 'unavailable') {
        setShowInstallGuide(true);
      }
      return;
    }
    setShowInstallGuide(true);
  }

  function handleDismiss() {
    saveBannerDismissed();
    setDismissed(true);
  }

  return (
    <>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-4 sm:pt-5">
        <section
          aria-label="تثبيت التطبيق وتفعيل الإشعارات"
          className="relative overflow-hidden rounded-[1.75rem_1.25rem_2rem_1.35rem] bg-white/95 border-2 border-[#26364A] shadow-[0_6px_0_rgba(38,54,74,0.08)] px-4 py-3.5 sm:px-6 sm:py-4"
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3.5">
            {/* Brand wordmark + concise invitation */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-4 min-w-0 pl-10 md:pl-0">
              <HukaLogo size="sm" className="shrink-0" />
              <div className="min-w-0">
                <h2 className="text-sm sm:text-base font-extrabold text-[#26364A] leading-snug">
                  للوالدين: ثبّت «حُكا» كتطبيق على جهازك
                </h2>
                <p className="text-xs sm:text-sm font-medium text-[#26364A]/75 leading-relaxed">
                  أضف المنصة إلى الشاشة الرئيسية لسهولة وصول طفلك، وفعّل الإشعارات لمتابعة رحلته الإبداعية.
                </p>
              </div>
            </div>

            {/* Interactive actions: (a) Install App + (b) Enable Notifications */}
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {!isInstalled && (
                <button
                  type="button"
                  onClick={handleInstallClick}
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-2xl bg-[#F4C95D] hover:bg-[#ecc04e] text-[#26364A] border-2 border-[#26364A] text-xs sm:text-sm font-extrabold shadow-[0_3px_0_#26364A] hover:-translate-y-0.5 active:translate-y-0.5 active:shadow-[0_1px_0_#26364A] transition-all whitespace-nowrap cursor-pointer"
                >
                  {isIOS ? (
                    <Smartphone className="w-4 h-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
                  )}
                  <span>تثبيت التطبيق</span>
                </button>
              )}

              {notifStatus === 'default' && (
                <button
                  type="button"
                  onClick={() => void requestPermission()}
                  disabled={isRequesting}
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-2xl bg-[#F27C68] hover:bg-[#ea6953] disabled:opacity-60 text-[#26364A] border-2 border-[#26364A] text-xs sm:text-sm font-extrabold shadow-[0_3px_0_#26364A] hover:-translate-y-0.5 active:translate-y-0.5 active:shadow-[0_1px_0_#26364A] transition-all whitespace-nowrap cursor-pointer"
                >
                  <BellRing className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{isRequesting ? 'جارٍ الطلب...' : 'تفعيل الإشعارات'}</span>
                </button>
              )}

              {notifStatus === 'granted' && (
                <span
                  role="status"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#72C9A6]/22 border border-[#72C9A6] text-[#26364A] text-xs sm:text-sm font-bold whitespace-nowrap"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#1D7A59]" aria-hidden="true" />
                  <span>الإشعارات مفعّلة</span>
                </span>
              )}

              {notifStatus === 'denied' && (
                <span
                  role="status"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#F4C95D]/30 border border-[#26364A]/25 text-[#26364A] text-xs font-bold"
                >
                  <Bell className="w-3.5 h-3.5 text-[#8A5A00] shrink-0" aria-hidden="true" />
                  <span>الإشعارات محظورة من المتصفح</span>
                </span>
              )}

              {notifStatus === 'unsupported' && (
                <span
                  role="status"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#FFF9F0] border border-[#26364A]/20 text-[#26364A]/75 text-xs font-semibold"
                >
                  <Bell className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>الإشعارات غير متاحة في هذا المتصفح</span>
                </span>
              )}

              <button
                type="button"
                onClick={handleDismiss}
                aria-label="إخفاء بطاقة التثبيت والإشعارات"
                className="hidden md:inline-flex items-center justify-center min-h-[40px] min-w-[40px] rounded-xl text-[#26364A]/70 hover:bg-[#FFF9F0] hover:text-[#26364A] border border-transparent hover:border-[#26364A]/20 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={handleDismiss}
            aria-label="إخفاء بطاقة التثبيت والإشعارات"
            className="md:hidden absolute top-3 left-3 min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl text-[#26364A]/75 hover:bg-[#FFF9F0] hover:text-[#26364A] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </section>
      </div>

      {showInstallGuide && (
        <InstallGuideModal
          isIOS={isIOS}
          onClose={() => setShowInstallGuide(false)}
        />
      )}
    </>
  );
}

/**
 * Compact header button shown when the app is installable or on iOS Safari
 * (and automatically hidden once running in standalone installed mode).
 */
export function PWAInstallHeaderButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled || (!isInstallable && !isIOS)) {
    return null;
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          if (isInstallable) {
            void install();
          } else {
            setShowIOSGuide(true);
          }
        }}
        className="hidden sm:inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-xl border-2 border-[#26364A] bg-[#FFF9F0] hover:bg-[#5799D0]/20 text-[#26364A] text-xs font-extrabold shadow-[0_3px_0_#26364A] hover:-translate-y-0.5 active:translate-y-0.5 active:shadow-[0_1px_0_#26364A] transition-all whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Download className="w-3.5 h-3.5 text-[#2B6EA8]" aria-hidden="true" />
        <span>تثبيت</span>
      </button>

      {showIOSGuide && (
        <InstallGuideModal isIOS={isIOS} onClose={() => setShowIOSGuide(false)} />
      )}
    </>
  );
}

export function OfflineIndicator() {
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );

  useEffect(() => {
    const goOnline = () => setIsOnline(true);
    const goOffline = () => setIsOnline(false);

    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  if (isOnline) {
    return null;
  }

  return (
    <div
      role="status"
      className="fixed bottom-20 md:bottom-4 left-4 z-50 flex items-center gap-2 rounded-2xl bg-[#F4C95D] border-2 border-[#26364A] px-3.5 py-2 text-xs font-extrabold text-[#26364A] shadow-[0_4px_0_#26364A]"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>وضع عدم الاتصال — يتم استخدام النسخة المحفوظة.</span>
    </div>
  );
}
