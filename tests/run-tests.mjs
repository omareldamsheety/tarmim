// The gate: every damaged case must come back exactly as the clean original,
// clean text must survive untouched, fixing twice must change nothing, and the
// opt-in join mode must never touch text that was already fine.
import { loadFixer, loadMessages, readFixture, show } from './harness.mjs';

const fixer = loadFixer();
const messages = loadMessages();
const cases = readFixture('cases.json');
const cleanLines = readFixture('clean-lines.json');
const joinCases = readFixture('join-cases.json');

let pass = 0, fail = 0;
const failed = [];
const note = (ok, id) => { ok ? pass++ : (fail++, failed.push(id)); };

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
  if (once.warnings.length) console.log('  warns  : ' + once.warnings.map((w) => w.key).join(', '));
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

/* ---------- the opt-in join mode ---------- */

// A run of five or more single letters separated by spaces is the pattern the
// mode exists to remove. Nothing may still look like that afterwards.
const L = '\\u0621-\\u063A\\u0641-\\u064A\\u066E\\u066F\\u0671-\\u06D3\\u06D5\\u06EE\\u06EF\\u06FA-\\u06FC\\uFB50-\\uFDFF\\uFE70-\\uFEFF';
const STILL_SPLIT = new RegExp('(?:[' + L + ']\\s){4,}[' + L + ']');

console.log('\n-- join mode (opt-in) --');
let joinBad = 0;
for (const j of joinCases) {
  const off = fixer.fixText(j.separated);
  const on = fixer.fixText(j.separated, { joinSeparated: true });
  const again = fixer.fixText(on.text, { joinSeparated: true });
  const untouchedWhenOff = off.text === j.separated;
  const rejoined = !STILL_SPLIT.test(on.text);
  const exact = on.text === j.clean;
  const stable = again.text === on.text;
  const warned = on.warnings.some((w) => w.key === 'joined_guess' || w.key === 'join_left');
  const ok = untouchedWhenOff && rejoined && stable && warned && (!j.strict || exact);
  if (!ok) joinBad++;
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + j.id + '  ' + (j.note || ''));
  console.log('  off    : ' + show(off.text === j.separated ? '(left alone)' : off.text));
  console.log('  on     : ' + show(on.text));
  if (!exact) console.log('  clean  : ' + show(j.clean));
  console.log('  stats  : joined ' + on.stats.joined + ', guessed ' + on.stats.left +
    ', warnings ' + on.warnings.map((w) => w.key).join(','));
}
console.log('join cases                  : ' + (joinCases.length - joinBad) + '/' + joinCases.length);
joinBad === 0 ? pass++ : (fail++, failed.push('join-mode'));

// The mode must be inert on text that never had the OCR problem.
let joinTouch = 0;
for (const line of cleanLines.concat(joinCases.map((j) => j.clean))) {
  const out = fixer.fixText(line, { joinSeparated: true }).text;
  if (out !== line) { joinTouch++; console.log('JOIN TOUCHED CLEAN TEXT  ' + JSON.stringify(line) + ' -> ' + JSON.stringify(out)); }
}
const singleLetterWords = 'و لكن لا شيء', letters = 'أ ب ج د', shortRun = 'ا ب ج د';
for (const s of [singleLetterWords, letters, shortRun]) {
  const out = fixer.fixText(s, { joinSeparated: true }).text;
  if (out !== s) { joinTouch++; console.log('JOIN TOUCHED ' + JSON.stringify(s) + ' -> ' + JSON.stringify(out)); }
}
console.log('join mode leaves normal text: ' + (joinTouch === 0 ? 'yes' : 'NO (' + joinTouch + ')'));
joinTouch === 0 ? pass++ : (fail++, failed.push('join-normal-text'));

/* ---------- both languages say everything ---------- */
const ar = messages._dict.ar, en = messages._dict.en;
const missing = [];
for (const k of Object.keys(ar)) if (en[k] === undefined) missing.push('en:' + k);
for (const k of Object.keys(en)) if (ar[k] === undefined) missing.push('ar:' + k);
for (const k of messages.fixKeys) for (const lang of ['ar', 'en']) if (!messages.fixLabel(lang, k)) missing.push(lang + ':fix_' + k);
for (const k of messages.warnKeys) for (const lang of ['ar', 'en']) if (!messages.warnText(lang, { key: k, n: 1 })) missing.push(lang + ':warn_' + k);
console.log('messages in ar and en       : ' + (missing.length ? 'missing ' + missing.join(', ') : 'complete'));
missing.length === 0 ? pass++ : (fail++, failed.push('messages'));

const big = 'تم رفع الملف إلى السيرفر في الوقت المحدد. '.repeat(200).trim();
const t0 = Date.now();
fixer.fixText(big);
console.log('speed                       : ' + big.length + ' chars in ' + (Date.now() - t0) + 'ms');

console.log('\n' + '-'.repeat(46));
console.log(fail === 0 ? 'ALL PASS (' + pass + ' groups)' : 'FAILED: ' + failed.join(', '));
process.exit(fail ? 1 : 0);
