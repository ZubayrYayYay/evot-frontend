import { FormControl } from '@angular/forms';
import { passwordPolicy } from './password-policy';
describe('Password policy', () => {
  it.each([
    ['Abcdefg!', true],
    ['ABCDEFG!', true],
    ['abcdefg!', false],
    ['Abcdefgh', false],
    ['Abcdefg ', false],
    ['Abcde!7', false],
  ])('validates %s', (value, valid) => {
    expect(passwordPolicy(new FormControl(value)) === null).toBe(valid);
  });
});
