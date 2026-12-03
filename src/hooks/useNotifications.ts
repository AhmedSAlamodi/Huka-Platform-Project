import { useCallback, useEffect, useState } from 'react';

export type NotificationStatus = NotificationPermission | 'unsupported';

export function useNotifications() {
  const [status, setStatus] = useState<NotificationStatus>(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return 'unsupported';
    }
    return Notification.permission;
  });
  const [isRequesting, setIsRequesting] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setStatus('unsupported');
      return;
    }
    setStatus(Notification.permission);
  }, []);

  const requestPermission = useCallback(async (): Promise<NotificationStatus> => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setStatus('unsupported');
      return 'unsupported';
    }

    setIsRequesting(true);
    try {
      const permission = await Notification.requestPermission();
      setStatus(permission);

      if (permission === 'granted') {
        const title = 'أهلاً بك في حُكا!';
        const options: NotificationOptions = {
          body: 'تم تفعيل الإشعارات بنجاح لمتابعة رحلة السرد والإنجازات.',
          icon: '/pwa-192x192.png',
          badge: '/pwa-192x192.png',
          dir: 'rtl',
          lang: 'ar',
        };

        try {
          if ('serviceWorker' in navigator) {
            const registration = await Promise.race([
              navigator.serviceWorker.ready,
              new Promise<null>((resolve) => setTimeout(() => resolve(null), 1200)),
            ]);
            if (registration && 'showNotification' in registration) {
              await registration.showNotification(title, options);
              return permission;
            }
          }
          new Notification(title, options);
        } catch {
          // Some browsers (or iframe contexts) allow permission grant while restricting direct constructors
        }
      }

      return permission;
    } catch {
      return status;
    } finally {
      setIsRequesting(false);
    }
  }, [status]);

  return {
    status,
    isSupported: status !== 'unsupported',
    isRequesting,
    requestPermission,
  };
}
