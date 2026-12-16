// Shared helpers: load the repair logic out of the built index.html, so the
// tests always exercise the file people actually download.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export function loadScript(id, name) {
  const target = path.join(ROOT, 'index.html');
  const html = fs.readFileSync(target, 'utf8');
  const m = html.match(new RegExp('<script id="' + id + '">([\\s\\S]*?)</script>'));
  if (!m) throw new Error(id + ' script not found in ' + target);
  const win = {};
  new Function('window', m[1])(win);
  if (!win[name]) throw new Error(name + ' not exported');
  return win[name];
}

export function loadFixer() { return loadScript('fixer-core', 'ArabicFixer'); }
export function loadMessages() { return loadScript('tarmim-messages', 'TarmimMessages'); }
export function loadDocx() { return loadScript('tarmim-docx', 'TarmimDocx'); }

export function readFixture(name) {
  return JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', name), 'utf8'));
}

// Invisible characters are the whole point of some cases, so never print raw.
export function show(s) {
  return s
    .replace(/[\u061C\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g,
      (c) => '[U+' + c.codePointAt(0).toString(16).toUpperCase().padStart(4, '0') + ']')
    .replace(/\n/g, '\\n');
}
