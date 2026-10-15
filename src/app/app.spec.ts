import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';
import { ThemeService } from './shared/services/theme.service';
describe('App theme control', () => {
  beforeEach(() =>
    TestBed.configureTestingModule({ imports: [App], providers: [provideRouter([])] }),
  );
  afterEach(() => localStorage.removeItem('evot-theme'));
  it('uses the custom theme without nesting a body that overrides it', () => {
    const fixture = TestBed.createComponent(App);
    TestBed.inject(ThemeService).setPreference('dark');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('body')).toBeNull();
    expect(fixture.nativeElement.querySelector('select')).toBeNull();
    expect(document.documentElement.dataset['theme']).toBe('evot-gold-dark');
  });
});
