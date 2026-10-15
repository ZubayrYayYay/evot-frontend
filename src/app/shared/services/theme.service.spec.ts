import { TestBed } from '@angular/core/testing';
import { ThemeService } from './theme.service';
describe('Theme preference', () => {
  afterEach(() => {
    localStorage.removeItem('evot-theme');
    vi.restoreAllMocks();
  });
  it('applies custom theme names and persists an explicit choice', () => {
    localStorage.setItem('evot-theme', 'dark');
    const theme = TestBed.inject(ThemeService);
    expect(document.documentElement.dataset['theme']).toBe('evot-gold-dark');
    theme.setPreference('light');
    expect(document.documentElement.dataset['theme']).toBe('evot-gold-theme');
    expect(localStorage.getItem('evot-theme')).toBe('light');
  });
  it('tracks the device in system mode without overriding an explicit choice', () => {
    let listener = () => {};
    const media = {
      matches: true,
      addEventListener: (_type: string, callback: () => void) => (listener = callback),
      removeEventListener: vi.fn(),
    };
    vi.stubGlobal('matchMedia', () => media);
    const theme = TestBed.inject(ThemeService);
    expect(theme.dark()).toBe(true);
    theme.setPreference('light');
    listener();
    expect(theme.dark()).toBe(false);
    theme.setPreference('system');
    expect(theme.dark()).toBe(true);
    media.matches = false;
    listener();
    expect(theme.dark()).toBe(false);
    vi.unstubAllGlobals();
  });
});
