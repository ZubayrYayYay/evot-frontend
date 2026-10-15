import { InjectionToken } from '@angular/core';

/** Native integration is supplied by the native entry point; browser sessions remain cookie-based. */
export interface AppRuntime {
  saveReport?: (blob: Blob, name: string) => Promise<void>;
  native: boolean;
  token: string | null;
  apiUrl?: string;
  setApiUrl?: (url: string) => void;
  enablePush?: () => Promise<void>;
  disablePush?: () => Promise<void>;
}
export const APP_RUNTIME = new InjectionToken<AppRuntime>('App runtime', {
  providedIn: 'root',
  factory: () => ({ native: false, token: null }),
});
