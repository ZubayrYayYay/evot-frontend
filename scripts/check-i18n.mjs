import fs from 'node:fs';
import { parseTemplate } from '@angular/compiler';
const catalog = JSON.parse(fs.readFileSync('src/app/shared/i18n/ms.json', 'utf8'));
const files = (p) =>
  fs
    .readdirSync(p, { withFileTypes: true })
    .flatMap((e) => (e.isDirectory() ? files(p + '/' + e.name) : [p + '/' + e.name]));
const missing = new Set();
let templates = 0;
for (const file of files('src/app').filter((f) => f.endsWith('.html'))) {
  const source = fs.readFileSync(file, 'utf8');
  if (!source.includes('| t')) continue;
  templates++;
  const parsed = parseTemplate(source, file, { preserveWhitespaces: true });
  if (parsed.errors?.length) throw new Error(parsed.errors.join('\n'));
  const seen = new Set();
  function visit(n) {
    if (!n || typeof n !== 'object' || seen.has(n)) return;
    seen.add(n);
    if (
      n.constructor.name === 'BindingPipe' &&
      n.name === 't' &&
      typeof n.exp?.value === 'string'
    ) {
      const key = n.exp.value.replace(/\s+/g, ' ').trim();
      if (/[a-zA-Z]/.test(key) && !Object.hasOwn(catalog, key)) missing.add(key);
    }
    if (n.constructor.name === 'Text' && /[a-zA-Z]/.test(n.value))
      missing.add('Untranslated text in ' + file + ': ' + n.value.trim());
    for (const [key, v] of Object.entries(n)) {
      if (
        [
          'sourceSpan',
          'keySpan',
          'valueSpan',
          'handlerSpan',
          'startSourceSpan',
          'endSourceSpan',
          'source',
          'tokens',
          'errors',
        ].includes(key)
      )
        continue;
      if (Array.isArray(v)) v.forEach(visit);
      else visit(v);
    }
  }
  visit(parsed.nodes);
}
for (const [key, value] of Object.entries(catalog)) {
  const placeholders = (s) =>
    [...s.matchAll(/\{\d+\}/g)]
      .map((m) => m[0])
      .sort()
      .join(',');
  if (!value.trim() || placeholders(key) !== placeholders(value))
    missing.add('Invalid translation parameters: ' + key);
}
if (missing.size) {
  console.error([...missing].sort().join('\n'));
  process.exitCode = 1;
} else
  console.log(`${templates} templates and ${Object.keys(catalog).length} translations checked.`);
