import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  if (import.meta.env.DEV) {
    // Clean up any previously installed dev service worker so it cannot force-reload the dev page
    navigator.serviceWorker
      .getRegistrations()
      .then((registrations) => {
        for (const registration of registrations) {
          void registration.unregister();
        }
      })
      .catch(() => {
        // Ignore service worker cleanup errors
      });
  } else {
    registerSW({
      immediate: true,
      onRegisterError(error) {
        console.warn('[huka-pwa] Service worker registration skipped:', error);
      },
    });
  }
}

createRoot(document.getElementById('root')!).render(<App />);
