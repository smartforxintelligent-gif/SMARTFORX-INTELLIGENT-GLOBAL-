import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';
import { ensureSameOriginApiAuthBridge } from './utils/autoFixEngine';
import { initOfflineSyncListener, warmCriticalApis } from './utils/offlineEngine';

ensureSameOriginApiAuthBridge();

if (import.meta.env.PROD) {
  registerSW({
    immediate: true,
    onRegisterError() {
      // Non-fatal in restricted/embedded browsers
    },
  });
}
initOfflineSyncListener();
warmCriticalApis();

createRoot(document.getElementById('root')!).render(<App />);
