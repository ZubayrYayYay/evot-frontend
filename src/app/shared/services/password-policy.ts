import { ValidatorFn } from '@angular/forms';
export const PASSWORD_HELP =
  'Use at least 8 characters, one uppercase letter (A-Z), and one special character. Spaces do not count as special characters.';
export const passwordPolicy: ValidatorFn = (control) => {
  const value = String(control.value || '');
  if (!value) return null;
  return value.length >= 8 &&
    value.length <= 255 &&
    /[A-Z]/.test(value) &&
    /[^A-Za-z0-9\s]/u.test(value)
    ? null
    : { passwordPolicy: true };
};
