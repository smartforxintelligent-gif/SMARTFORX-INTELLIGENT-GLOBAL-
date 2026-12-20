import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.smartforx.intelligent',
  appName: 'SMARTFORX INTELLIGENT',
  webDir: 'dist',
  backgroundColor: '#09090B',
  server: {
    hostname: 'smartforxintelligent.com',
    androidScheme: 'https',
    iosScheme: 'https',
  },
  ios: {
    contentInset: 'automatic',
    backgroundColor: '#09090B',
  },
  android: {
    backgroundColor: '#09090B',
  },
};

export default config;
