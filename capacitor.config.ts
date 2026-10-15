import type { CapacitorConfig } from '@capacitor/cli';
const config: CapacitorConfig = {
  appId: 'com.evot.mobile', appName: 'eVOT', webDir: 'dist/evot-frontend-android/browser',
  plugins: { CapacitorHttp: { enabled: true }, PushNotifications: { presentationOptions: ['badge','sound','alert'] } },
};
export default config;
