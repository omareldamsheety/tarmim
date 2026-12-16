#!/usr/bin/env node
/* Tarmim on the command line.

   The repair logic is not copied here: this reads the very same core the page
   ships, out of index.html, so the browser tool and the CLI can never drift
   apart. Run it with no arguments for help. */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function loadScript(id, name) {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const m = html.match(new RegExp('<script id="' + id + '">([\\s\\S]*?)</script>'));
  if (!m) throw new Error('index.html is missing the ' + id + ' script; run npm run build');
  const win = {};
  new Function('window', m[1])(win);
  if (!win[name]) throw new Error(name + ' did not load');
  return win[name];
}

const USAGE = `tarmim — repair Arabic text broken by a PDF copy

Usage
  tarmim [file]              fix a .txt or .docx file (or read stdin)
  tarmim - < broken.txt      fix what comes in on stdin

Options
  -o, --output FILE          write the result to FILE instead of stdout
  -i, --in-place             overwrite the input file
      --join-letters         opt in to rejoining letters split by spaces
                             (a guess: it warns, and it can get words wrong)
      --lang ar|en           language of the report on stderr (default ar)
  -q, --quiet                no report, just the text
      --json                 print the whole result as JSON
  -v, --version              print the version
  -h, --help                 this text

The text goes to stdout, everything else to stderr, so \`tarmim in.txt > out.txt\`
works. Exit code is 0 on success, 1 if a file could not be read or written, 2 on
a bad argument.`;

function parseArgs(argv) {
  const opts = { lang: 'ar', join: false, quiet: false, json: false, inPlace: false, output: null, file: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '-h' || a === '--help') opts.help = true;
    else if (a === '-v' || a === '--version') opts.version = true;
    else if (a === '-i' || a === '--in-place') opts.inPlace = true;
    else if (a === '-q' || a === '--quiet') opts.quiet = true;
    else if (a === '--json') opts.json = true;
    else if (a === '--join-letters') opts.join = true;
    else if (a === '-o' || a === '--output') { opts.output = argv[++i]; if (!opts.output) throw new Error('--output needs a file'); }
    else if (a === '--lang') { opts.lang = argv[++i]; if (opts.lang !== 'ar' && opts.lang !== 'en') throw new Error('--lang takes ar or en'); }
    else if (a.startsWith('-') && a !== '-') throw new Error('unknown option ' + a);
    else if (opts.file === null) opts.file = a;
    else throw new Error('only one input file at a time');
  }
  return opts;
}

async function readInput(file, Docx) {
  if (file === null || file === '-') {
    const chunks = [];
    for await (const c of process.stdin) chunks.push(c);
    return Buffer.concat(chunks).toString('utf8');
  }
  const buf = fs.readFileSync(file);
  if (/\.docx$/i.test(file)) return await Docx.extract(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
  return buf.toString('utf8');
}

async function main() {
  let opts;
  try {
    opts = parseArgs(process.argv.slice(2));
  } catch (e) {
    process.stderr.write('tarmim: ' + e.message + '\n\n' + USAGE + '\n');
    process.exitCode = 2;
    return;
  }
  if (opts.help) { process.stdout.write(USAGE + '\n'); return; }

  const Fixer = loadScript('fixer-core', 'ArabicFixer');
  const Messages = loadScript('tarmim-messages', 'TarmimMessages');
  const Docx = loadScript('tarmim-docx', 'TarmimDocx');

  if (opts.version) { process.stdout.write(Fixer.version + '\n'); return; }

  let input;
  try {
    input = await readInput(opts.file, Docx);
  } catch (e) {
    process.stderr.write('tarmim: cannot read ' + (opts.file || 'stdin') + ': ' + e.message + '\n');
    process.exitCode = 1;
    return;
  }

  const result = Fixer.fixText(input, { joinSeparated: opts.join });

  if (opts.json) {
    process.stdout.write(JSON.stringify({
      text: result.text, fixes: result.fixes, warnings: result.warnings, stats: result.stats
    }, null, 2) + '\n');
  } else if (opts.inPlace) {
    if (!opts.file || opts.file === '-') throw new Error('--in-place needs a file');
    fs.writeFileSync(opts.file, result.text, 'utf8');
  } else if (opts.output) {
    fs.writeFileSync(opts.output, result.text, 'utf8');
  } else {
    process.stdout.write(result.text + '\n');
  }

  if (!opts.quiet && !opts.json) {
    const lines = [Messages.summary(opts.lang, result)];
    for (const w of result.warnings) lines.push('! ' + Messages.warnText(opts.lang, w));
    process.stderr.write(lines.join('\n') + '\n');
  }
}

main().catch((e) => {
  process.stderr.write('tarmim: ' + e.message + '\n');
  process.exitCode = 1;
});
