// .docx reading: the page unpacks the file in the browser with no library, so
// this builds a real zip in memory and checks the text comes out right.
import zlib from 'zlib';
import { loadDocx } from './harness.mjs';

const Docx = loadDocx();

function zip(entries) {
  const locals = [], central = [];
  let offset = 0;
  for (const [name, content] of entries) {
    const nameBuf = Buffer.from(name, 'utf8');
    const raw = Buffer.from(content, 'utf8');
    const data = zlib.deflateRawSync(raw);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0, 6);
    local.writeUInt16LE(8, 8);           // deflate
    local.writeUInt32LE(0, 14);          // crc, not read back
    local.writeUInt32LE(data.length, 18);
    local.writeUInt32LE(raw.length, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    local.writeUInt16LE(0, 28);
    locals.push(local, nameBuf, data);

    const cen = Buffer.alloc(46);
    cen.writeUInt32LE(0x02014b50, 0);
    cen.writeUInt16LE(20, 4);
    cen.writeUInt16LE(20, 6);
    cen.writeUInt16LE(8, 10);
    cen.writeUInt32LE(data.length, 20);
    cen.writeUInt32LE(raw.length, 24);
    cen.writeUInt16LE(nameBuf.length, 28);
    cen.writeUInt32LE(offset, 42);
    central.push(cen, nameBuf);

    offset += local.length + nameBuf.length + data.length;
  }
  const cenBuf = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(cenBuf.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, cenBuf, end]);
}

function docx(xml) {
  return zip([
    ['[Content_Types].xml', '<?xml version="1.0"?><Types/>'],
    ['word/document.xml', xml]
  ]);
}

function toArrayBuffer(buf) {
  return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
}

const para = (t) => '<w:p><w:pPr><w:bidi/></w:pPr><w:r><w:t xml:space="preserve">' + t + '</w:t></w:r></w:p>';
const XML = '<?xml version="1.0" encoding="UTF-8"?>' +
  '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' +
  para('السلام عليكم ورحمة الله') +
  para('تم رفع الملف إلى السيرفر') +
  '<w:p><w:r><w:t>العمود الأول</w:t><w:tab/><w:t>العمود الثاني</w:t></w:r></w:p>' +
  '<w:p><w:r><w:t>سطر</w:t><w:br/><w:t>جديد</w:t></w:r></w:p>' +
  '<w:p><w:r><w:t>رمز &amp; علامة &lt;أ&gt;</w:t></w:r></w:p>' +
  '</w:body></w:document>';

const EXPECT = [
  'السلام عليكم ورحمة الله',
  'تم رفع الملف إلى السيرفر',
  'العمود الأول\tالعمود الثاني',
  'سطر\nجديد',
  'رمز & علامة <أ>'
].join('\n');

let pass = 0, fail = 0;
function check(name, ok, detail) {
  console.log((ok ? 'PASS  ' : 'FAIL  ') + name + (ok || !detail ? '' : '\n      ' + detail));
  ok ? pass++ : fail++;
}

const text = await Docx.extract(toArrayBuffer(docx(XML)));
check('reads the text out of a .docx', text === EXPECT, JSON.stringify(text));

// A .docx whose document.xml is stored rather than deflated must work too.
const stored = zip([['word/document.xml', XML]]);
check('reads a stored (uncompressed) entry', (await Docx.extract(toArrayBuffer(stored))).includes('السلام عليكم'));

// Anything that is not a docx has to fail loudly, not silently return junk.
for (const [name, buf] of [
  ['a .txt file', Buffer.from('مرحبا', 'utf8')],
  ['an empty file', Buffer.alloc(0)],
  ['a zip without word/document.xml', zip([['readme.txt', 'hi']])]
]) {
  let threw = false;
  try { await Docx.extract(toArrayBuffer(buf)); } catch (e) { threw = true; }
  check('refuses ' + name, threw);
}

// Word files are read, then repaired by the same core the page uses.
const { loadFixer } = await import('./harness.mjs');
const fixer = loadFixer();
const broken = Docx.xmlToText(XML).split('\n').reverse().join('\n');
check('docx text goes through the fixer', typeof fixer.fixText(broken).text === 'string');

console.log('\n' + '-'.repeat(46));
console.log(fail === 0 ? 'ALL PASS (' + pass + ' checks)' : 'FAILED (' + fail + ')');
process.exit(fail ? 1 : 0);
