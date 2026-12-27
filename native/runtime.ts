import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { Capacitor } from '@capacitor/core';
import { HttpInterceptorFn } from '@angular/common/http';
import { AppRuntime } from '../src/app/shared/services/runtime';
import { nativeConfig } from './config';
function validUrl(raw: string): string {
  const url = new URL(raw.trim());
  const h = url.hostname;
  const privateHost =
    h === 'localhost' ||
    /^127\./.test(h) ||
    /^10\./.test(h) ||
    /^192\.168\./.test(h) ||
    /^172\.(1[6-9]|2[0-9]|3[01])\./.test(h);
  if (
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    (url.pathname !== '/' && url.pathname !== '')
  )
    throw new Error('Use only the server origin, without /api, a path, credentials or a query.');
  if (
    url.protocol !== 'https:' &&
    !(nativeConfig.allowLocalHttp && privateHost && url.protocol === 'http:')
  )
    throw new Error('Use HTTPS, or a private Wi-Fi address in this debug build.');
  return url.origin;
}
function initialUrl() {
  try {
    return validUrl(localStorage.getItem('evot-api-url') || nativeConfig.apiUrl);
  } catch {
    try {
      return validUrl(nativeConfig.apiUrl);
    } catch {
      return nativeConfig.apiUrl;
    }
  }
}
const TOKEN_KEY = 'evot-native-token';
function initialToken(): string | null {
  if (!Capacitor.isNativePlatform()) return null;
  try {
    return localStorage.getItem(TOKEN_KEY) || null;
  } catch {
    return null;
  }
}
export const nativeRuntime: AppRuntime = {
  saveReport: async (blob, name) => {
    const data = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result).split(',')[1]);
      reader.onerror = () => reject(new Error('Could not read report.'));
      reader.readAsDataURL(blob);
    });
    const file = await Filesystem.writeFile({
      path: 'reports/' + name,
      data,
      directory: Directory.Cache,
      recursive: true,
    });
    await Share.share({
      title: 'eVOT financial report',
      files: [file.uri],
      dialogTitle: 'Save or share report',
    });
  },
  native: Capacitor.isNativePlatform(),
  token: initialToken(),
  setToken: (token, persist = false) => {
    nativeRuntime.token = token;
    try {
      if (token && persist) localStorage.setItem(TOKEN_KEY, token);
      else localStorage.removeItem(TOKEN_KEY);
    } catch {
      // Storage may be unavailable in restricted contexts.
    }
  },
  apiUrl: initialUrl(),
  setApiUrl: (value) => {
    nativeRuntime.apiUrl = validUrl(value);
    localStorage.setItem('evot-api-url', nativeRuntime.apiUrl);
    nativeRuntime.setToken?.(null);
  },
};
export const nativeApiInterceptor: HttpInterceptorFn = (request, next) => {
  if (!nativeRuntime.native || !request.url.startsWith('/api/')) return next(request);
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (nativeRuntime.token) headers['Authorization'] = 'Bearer ' + nativeRuntime.token;
  return next(
    request.clone({
      url: nativeRuntime.apiUrl + request.url,
      setHeaders: headers,
      withCredentials: false,
    }),
  );
};
