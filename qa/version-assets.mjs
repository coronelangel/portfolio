// Content-addressed cache version for local stylesheets and scripts.
// Run after changing any CSS/JS; --check leaves files untouched and fails on stale references.
import {readFileSync, writeFileSync, readdirSync, statSync} from 'node:fs';
import {dirname, extname, relative, resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const check = process.argv.includes('--check');
const ignore = new Set(['.git', '.github', 'node_modules', 'qa', 'test-results']);
function* htmlFiles(folder) {
  for (const e of readdirSync(folder, {withFileTypes: true})) {
    if (ignore.has(e.name)) continue;
    const p = resolve(folder, e.name);
    if (e.isDirectory()) yield* htmlFiles(p);
    else if (e.isFile() && extname(p) === '.html') yield p;
  }
}
let changed = 0;
for (const file of htmlFiles(root)) {
  const source = readFileSync(file, 'utf8');
  const next = source.replace(/\b(?:href|src)=(["'])([^"']+)\1/g, (match, quote, ref) => {
    if (/^(?:[a-z][a-z0-9+.-]*:|\/|#)/i.test(ref)) return match;
    const base = ref.split(/[?#]/)[0];
    if (!/\.(?:css|js)$/i.test(base)) return match;
    const target = resolve(dirname(file), base);
    if (!target.startsWith(root + sep) || !statSync(target).isFile()) throw Error('Invalid asset: ' + ref);
    const hash = createHash('sha256').update(readFileSync(target)).digest('hex').slice(0, 12);
    const stamped = base + '?v=' + hash;
    if (stamped !== ref) console.log(relative(root, file) + ': ' + ref + ' → ' + stamped);
    return match.replace(ref, stamped);
  });
  if (source !== next) {
    changed++;
    if (!check) writeFileSync(file, next);
  }
}
if (check && changed) {
  console.error('Stale asset references. Run: node qa/version-assets.mjs');
  process.exitCode = 1;
} else console.log(check ? 'Asset hashes verified.' : 'Asset versioning complete.');
