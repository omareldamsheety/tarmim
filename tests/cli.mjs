// The CLI is the same core as the page, so this checks the plumbing: files,
// stdin, --join-letters, --json, --in-place and the exit codes.
import fs from 'fs';
import os from 'os';
import path from 'path';
import { spawnSync } from 'child_process';
import { ROOT, loadFixer } from './harness.mjs';

const fixer = loadFixer();
const CLI = path.join(ROOT, 'bin', 'tarmim.mjs');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tarmim-'));

let pass = 0, fail = 0;
function check(name, ok, detail) {
  console.log((ok ? 'PASS  ' : 'FAIL  ') + name + (ok || !detail ? '' : '\n      ' + detail));
  ok ? pass++ : fail++;
}
function run(args, input) {
  const r = spawnSync(process.execPath, [CLI, ...args], {
    input: input === undefined ? '' : input, encoding: 'utf8'
  });
  return { out: r.stdout, err: r.stderr, code: r.status };
}

const broken = 'ﻪﺗﺎﻛﺮﺑﻭ ﻪﻠﻟﺍ ﺔﻤﺣﺭﻭ ﻢﻜﻴﻠﻋ ﻡﻼﺴﻟﺍ';
const fixed = fixer.fixText(broken).text;
const file = path.join(tmp, 'in.txt');
fs.writeFileSync(file, broken + '\n', 'utf8');

let r = run([file]);
check('fixes a file to stdout', r.out.trim() === fixed.trim(), JSON.stringify(r.out));
check('reports on stderr, not stdout', r.err.length > 0 && !r.out.includes(r.err.trim()));

r = run([], broken + '\n');
check('fixes stdin', r.out.trim() === fixed.trim(), JSON.stringify(r.out));

r = run(['--version']);
check('prints the version', /^\d+\.\d+\.\d+\s*$/.test(r.out), JSON.stringify(r.out));
check('version matches package.json', r.out.trim() === JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).version);

r = run(['--help']);
check('prints usage', r.out.includes('--join-letters') && r.out.includes('Usage'), r.out.slice(0, 80));

const separated = 'ا ل س ل ا م ع ل ي ك م و ر ح م ة ا ل ل ه';
r = run(['--join-letters', '-q'], separated + '\n');
check('--join-letters rejoins the letters', r.out.trim() === 'السلام عليكم ورحمة الله', JSON.stringify(r.out));

r = run(['-q'], separated + '\n');
check('without the flag the letters stay split', r.out.trim() === separated, JSON.stringify(r.out));

const outFile = path.join(tmp, 'out.txt');
r = run(['-o', outFile, file]);
check('--output writes a file', fs.readFileSync(outFile, 'utf8').trim() === fixed.trim());

const inPlace = path.join(tmp, 'in-place.txt');
fs.writeFileSync(inPlace, broken + '\n', 'utf8');
r = run(['-i', '-q', inPlace]);
check('--in-place rewrites the file', fs.readFileSync(inPlace, 'utf8').trim() === fixed.trim(), fs.readFileSync(inPlace, 'utf8'));

r = run(['--json', file]);
let parsed = null;
try { parsed = JSON.parse(r.out); } catch (e) {}
check('--json prints the whole result', !!parsed && parsed.text === fixed && Array.isArray(parsed.fixes), r.out.slice(0, 120));

r = run([path.join(tmp, 'missing.txt')]);
check('missing file exits 1', r.code === 1 && r.err.includes('cannot read'), 'code ' + r.code);

r = run(['--nope']);
check('bad option exits 2', r.code === 2 && r.err.includes('Usage'), 'code ' + r.code);

// A .docx goes through the same door as the page's drag and drop.
const { loadDocx } = await import('./harness.mjs');
const Docx = loadDocx();
const docxXml = '<?xml version="1.0"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' +
  '<w:p><w:r><w:t>السلام عليكم ورحمة الله</w:t></w:r></w:p></w:body></w:document>';
check('docx text is readable by the CLI core', Docx.xmlToText(docxXml) === 'السلام عليكم ورحمة الله');

fs.rmSync(tmp, { recursive: true, force: true });

console.log('\n' + '-'.repeat(46));
console.log(fail === 0 ? 'ALL PASS (' + pass + ' checks)' : 'FAILED (' + fail + ')');
process.exit(fail ? 1 : 0);
