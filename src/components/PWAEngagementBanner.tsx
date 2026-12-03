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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#182230]/45 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="huka-install-guide-title"
    >
      <div className="w-full max-w-md rounded-3xl bg-white border border-[#E7E2D8] p-6 shadow-2xl space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-col gap-1.5">
            <HukaLogo size="sm" />
            <div>
              <h3
                id="huka-install-guide-title"
                className="font-secondary text-lg font-bold text-[#182230]"
              >
                {isIOS ? 'تثبيت «حُكا» على آيفون وآيباد' : 'تثبيت تطبيق «حُكا» على جهازك'}
              </h3>
              <p className="text-xs text-slate-600">
                وصول سريع وآمن لطفلك من الشاشة الرئيسية وتجربة شبيهة بالتطبيق
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق دليل التثبيت"
            className="p-1.5 rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {isIOS ? (
          <ol className="space-y-3 text-sm text-[#182230] bg-[#FAF8F4] border border-[#E7E2D8] rounded-2xl p-4">
            <li className="flex items-start gap-2.5">
              <span className="w-6 h-6 rounded-full bg-[#0284C7] text-white text-xs font-bold flex items-center justify-center shrink-0">
                1
              </span>
              <span>
                اضغط على زر <strong className="inline-flex items-center gap-1 text-[#0284C7]">المشاركة <Share className="w-3.5 h-3.5 inline" aria-hidden="true" /></strong> في شريط متصفح Safari.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="w-6 h-6 rounded-full bg-[#EA580C] text-white text-xs font-bold flex items-center justify-center shrink-0">
                2
              </span>
              <span>
                مرّر للأسفل واختر <strong>«إضافة إلى الشاشة الرئيسية» (Add to Home Screen)</strong> ثم اضغط <strong>إضافة</strong>.
              </span>
            </li>
          </ol>
        ) : (
          <ol className="space-y-3 text-sm text-[#182230] bg-[#FAF8F4] border border-[#E7E2D8] rounded-2xl p-4">
            <li className="flex items-start gap-2.5">
              <span className="w-6 h-6 rounded-full bg-[#0284C7] text-white text-xs font-bold flex items-center justify-center shrink-0">
                1
              </span>
              <span>
                افتح الصفحة مباشرة في المتصفح (Chrome / Edge) واضغط على أيقونة <strong>التثبيت</strong> في شريط العنوان أو قائمة المتصفح (⋮).
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="w-6 h-6 rounded-full bg-[#EA580C] text-white text-xs font-bold flex items-center justify-center shrink-0">
                2
              </span>
              <span>
                اختر <strong>«تثبيت التطبيق» / Install App</strong> ليظهر شعار «حُكا» مباشرة على سطح المكتب أو الشاشة الرئيسية.
              </span>
            </li>
          </ol>
        )}

        <button
          type="button"
          onClick={onClose}
          className="w-full py-2.5 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white font-bold text-sm transition-colors cursor-pointer"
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
          className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-white/88 backdrop-blur-md border border-[#E7E2D8] shadow-[0_8px_28px_rgba(24,34,48,0.06)] px-4 py-3.5 sm:px-6 sm:py-4"
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3.5">
            {/* Brand wordmark + concise invitation */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 min-w-0 pl-7 md:pl-0">
              <HukaLogo size="sm" className="shrink-0" />
              <div className="min-w-0">
                <h2 className="text-sm sm:text-base font-bold text-[#182230] leading-snug">
                  للوالدين: ثبّت «حُكا» كتطبيق على جهازك
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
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
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs sm:text-sm font-bold shadow-xs transition-colors whitespace-nowrap cursor-pointer"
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
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] disabled:opacity-60 text-white text-xs sm:text-sm font-bold shadow-xs transition-colors whitespace-nowrap cursor-pointer"
                >
                  <BellRing className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{isRequesting ? 'جارٍ الطلب...' : 'تفعيل الإشعارات'}</span>
                </button>
              )}

              {notifStatus === 'granted' && (
                <span
                  role="status"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm font-bold whitespace-nowrap"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#059669]" aria-hidden="true" />
                  <span>الإشعارات مفعّلة</span>
                </span>
              )}

              {notifStatus === 'denied' && (
                <span
                  role="status"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-semibold"
                >
                  <Bell className="w-3.5 h-3.5 text-[#D97706] shrink-0" aria-hidden="true" />
                  <span>الإشعارات محظورة من المتصفح</span>
                </span>
              )}

              {notifStatus === 'unsupported' && (
                <span
                  role="status"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 border border-slate-200 text-slate-700 text-xs font-semibold"
                >
                  <Bell className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>الإشعارات غير متاحة في هذا المتصفح</span>
                </span>
              )}

              <button
                type="button"
                onClick={handleDismiss}
                aria-label="إخفاء بطاقة التثبيت والإشعارات"
                className="hidden md:inline-flex items-center justify-center p-2 rounded-xl text-slate-500 hover:bg-[#F3EFE6] hover:text-[#182230] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={handleDismiss}
            aria-label="إخفاء بطاقة التثبيت والإشعارات"
            className="md:hidden absolute top-3 left-3 p-1.5 rounded-lg text-slate-500 hover:bg-[#F3EFE6] hover:text-[#182230] transition-colors cursor-pointer"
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
        className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#BAE6FD] bg-[#EFF8FF] hover:bg-sky-100 text-[#0369A1] text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Download className="w-3.5 h-3.5" aria-hidden="true" />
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
      className="fixed bottom-20 md:bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-bold text-white shadow-lg"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>وضع عدم الاتصال — يتم استخدام النسخة المحفوظة.</span>
    </div>
  );
}
