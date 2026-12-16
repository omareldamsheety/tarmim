// The gate: every damaged case must come back exactly as the clean original,
// clean text must survive untouched, and fixing twice must change nothing.
import { loadFixer, readFixture, show } from './harness.mjs';

const fixer = loadFixer();
const cases = readFixture('cases.json');
const cleanLines = readFixture('clean-lines.json');

let pass = 0, fail = 0;
const failed = [];

for (const c of cases) {
  const once = fixer.fixText(c.damaged);
  const twice = fixer.fixText(once.text);
  const repaired = once.text === c.expect;
  const stable = twice.text === once.text;
  const ok = repaired && stable;
  console.log('\n' + (ok ? 'PASS' : 'FAIL') + '  ' + c.id + '  ' + c.title);
  console.log('  before : ' + show(c.damaged));
  console.log('  after  : ' + show(once.text));
  if (!repaired) console.log('  expect : ' + show(c.expect));
  if (!stable) console.log('  again  : ' + show(twice.text));
  console.log('  steps  : ' + (once.fixes.map((f) => f.key + ' x' + f.count).join(', ') || 'nothing changed'));
  if (once.warnings.length) console.log('  warns  : ' + once.warnings.length);
  ok ? pass++ : (fail++, failed.push(c.id));
}

let cleanBad = 0;
for (const line of cleanLines) {
  const out = fixer.fixText(line).text;
  if (out !== line) {
    cleanBad++;
    console.log('\nFALSE POSITIVE  ' + JSON.stringify(line) + '\n           got  ' + JSON.stringify(out));
  }
}
console.log('\nclean Arabic left untouched : ' + (cleanLines.length - cleanBad) + '/' + cleanLines.length);
cleanBad === 0 ? pass++ : (fail++, failed.push('clean-passthrough'));

const edges = ['', '   ', '\n\n', 'Hello world', '123 456', '؟،؛', 'لا', 'ا', 'ال', '\u0640'];
let edgeBad = 0;
for (const e of edges) {
  const out = fixer.fixText(e).text;
  const want = e === '\u0640' ? '' : e;
  if (out !== want) { edgeBad++; console.log('EDGE ' + JSON.stringify(e) + ' -> ' + JSON.stringify(out)); }
}
console.log('edge inputs                 : ' + (edges.length - edgeBad) + '/' + edges.length);
edgeBad === 0 ? pass++ : (fail++, failed.push('edge-cases'));

const big = 'تم رفع الملف إلى السيرفر في الوقت المحدد. '.repeat(200).trim();
const t0 = Date.now();
fixer.fixText(big);
console.log('speed                       : ' + big.length + ' chars in ' + (Date.now() - t0) + 'ms');

console.log('\n' + '-'.repeat(46));
console.log(fail === 0 ? 'ALL PASS (' + pass + ' groups)' : 'FAILED: ' + failed.join(', '));
process.exit(fail ? 1 : 0);
