// Held-out sentences: written after the model was built, damaged the way a PDF
// extractor damages them (presentation forms, whole line reversed). Kept out of
// build/gen_assets.py's corpus so this measures generalisation, not memory.
import { loadFixer, readFixture, show } from './harness.mjs';

const fixer = loadFixer();
const bench = readFixture('bench.json');
let ok = 0;

for (const b of bench) {
  const out = fixer.fixText(b.damaged).text;
  const good = out === b.clean;
  if (good) ok++;
  console.log((good ? 'PASS  ' : 'FAIL  ') + show(b.clean));
  if (!good) console.log('      got ' + show(out));
}
console.log('\nheld-out: ' + ok + '/' + bench.length);
process.exit(ok === bench.length ? 0 : 1);
