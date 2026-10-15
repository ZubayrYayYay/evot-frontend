import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { I18n, I18N_IMPORTS } from './i18n';
@Component({
  imports: I18N_IMPORTS,
  template: `<h1>{{ 'Settings' | t }}</h1>
    <p>{{ 'Your application {0} was approved.' | t: [reference] }}</p>
    <time>{{ date | localDate: 'MMMM' }}</time>`,
})
class Sample {
  reference = '<b>APP-01</b>';
  date = '2026-08-01T12:00:00Z';
}
describe('English and Malay interface', () => {
  beforeEach(() => {
    localStorage.removeItem('evot-language');
    TestBed.configureTestingModule({ imports: [Sample] });
  });
  afterEach(() => {
    localStorage.removeItem('evot-language');
    document.documentElement.lang = 'en';
  });
  it('updates an open view, parameterized messages and dates without altering user data', () => {
    const f = TestBed.createComponent(Sample);
    f.detectChanges();
    expect(f.nativeElement.textContent).toContain('Settings');
    TestBed.inject(I18n).use('ms');
    f.detectChanges();
    expect(f.nativeElement.textContent).toContain('Tetapan');
    expect(f.nativeElement.textContent).toContain('Ogos');
    expect(f.nativeElement.textContent).toContain('<b>APP-01</b>');
    expect(f.nativeElement.querySelector('b')).toBeNull();
    expect(document.documentElement.lang).toBe('ms');
    expect(localStorage.getItem('evot-language')).toBe('ms');
    TestBed.inject(I18n).use('en');
    f.detectChanges();
    expect(f.nativeElement.textContent).toContain('August');
  });
  it('restores a supported device language and falls back safely for unsupported input', () => {
    localStorage.setItem('evot-language', 'ms');
    const i = TestBed.inject(I18n);
    expect(i.language()).toBe('ms');
    expect(i.t('Custom institution title')).toBe('Custom institution title');
    i.use('fr');
    expect(i.language()).toBe('en');
  });
});
