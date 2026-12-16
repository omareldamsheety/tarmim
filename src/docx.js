/* Tarmim — read the text out of a .docx file in the browser, with no library
   and no network. A .docx is a zip holding word/document.xml; this unpacks that
   one entry and turns the WordprocessingML into plain text.
   Everything here is local: the file never leaves the page. */
var TarmimDocx = (function () {
  'use strict';

  var EOCD = 0x06054b50, CEN = 0x02014b50, LOC = 0x04034b50;

  function utf8(bytes) { return new TextDecoder('utf-8').decode(bytes); }

  function isZip(buffer) {
    var b = new Uint8Array(buffer, 0, Math.min(4, buffer.byteLength));
    return b[0] === 0x50 && b[1] === 0x4b;
  }

  /* The zip index sits at the end of the file, just before the comment. Walk
     back from the end to find it; the comment is at most 64 KiB. */
  function entries(buffer) {
    var dv = new DataView(buffer), len = buffer.byteLength, eocd = -1, i;
    for (i = len - 22; i >= 0 && i >= len - 65558; i--) {
      if (dv.getUint32(i, true) === EOCD) { eocd = i; break; }
    }
    if (eocd < 0) throw new Error('not a zip file');
    var count = dv.getUint16(eocd + 10, true);
    var p = dv.getUint32(eocd + 16, true);
    var list = [];
    for (i = 0; i < count; i++) {
      if (p + 46 > len || dv.getUint32(p, true) !== CEN) break;
      var nlen = dv.getUint16(p + 28, true), elen = dv.getUint16(p + 30, true), clen = dv.getUint16(p + 32, true);
      list.push({
        name: utf8(new Uint8Array(buffer, p + 46, nlen)),
        method: dv.getUint16(p + 10, true),
        size: dv.getUint32(p + 20, true),
        local: dv.getUint32(p + 42, true)
      });
      p += 46 + nlen + elen + clen;
    }
    return list;
  }

  function rawData(buffer, entry) {
    var dv = new DataView(buffer);
    if (dv.getUint32(entry.local, true) !== LOC) throw new Error('bad zip entry');
    var start = entry.local + 30 + dv.getUint16(entry.local + 26, true) + dv.getUint16(entry.local + 28, true);
    return new Uint8Array(buffer, start, entry.size);
  }

  /* Stored entries are ready to read; deflated ones go through the browser's own
     DecompressionStream, which is why this needs no library at all. */
  async function inflate(bytes, method) {
    if (method === 0) return bytes;
    if (method !== 8) throw new Error('unsupported compression method ' + method);
    if (typeof DecompressionStream === 'undefined') {
      var e = new Error('DecompressionStream is not available');
      e.code = 'no-stream';
      throw e;
    }
    var stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  }

  function unescapeXml(s) {
    return s.replace(/&(#x?[0-9a-fA-F]+|amp|lt|gt|quot|apos);/g, function (all, e) {
      if (e === 'amp') return '&';
      if (e === 'lt') return '<';
      if (e === 'gt') return '>';
      if (e === 'quot') return '"';
      if (e === 'apos') return "'";
      var code = e.charAt(1) === 'x' || e.charAt(1) === 'X'
        ? parseInt(e.slice(2), 16)
        : parseInt(e.slice(1), 10);
      return isNaN(code) ? all : String.fromCodePoint(code);
    });
  }

  /* WordprocessingML to text: one line per paragraph, a tab for <w:tab/>.
     Only the text runs survive; formatting, images and fields are dropped. */
  function xmlToText(xml) {
    var s = xml
      .replace(/<w:tab\b[^>]*\/?>/g, '\t')
      .replace(/<w:(br|cr)\b[^>]*\/?>/g, '\n')
      .replace(/<\/w:p>/g, '\n')
      .replace(/<[^>]*>/g, '');
    s = unescapeXml(s);
    s = s.replace(/\u00a0/g, ' ')
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .replace(/^\n+/, '')
      .replace(/\s+$/, '');
    return s;
  }

  async function extract(buffer) {
    if (!buffer || !buffer.byteLength) throw new Error('empty file');
    if (!isZip(buffer)) throw new Error('not a .docx file');
    var list = entries(buffer), target = null, i;
    for (i = 0; i < list.length; i++) {
      if (list[i].name === 'word/document.xml') { target = list[i]; break; }
    }
    if (!target) throw new Error('word/document.xml not found');
    var xml = utf8(await inflate(rawData(buffer, target), target.method));
    return xmlToText(xml);
  }

  return { extract: extract, xmlToText: xmlToText, entries: entries, isZip: isZip };
})();

if (typeof window !== 'undefined') window.TarmimDocx = TarmimDocx;
if (typeof module !== 'undefined' && module.exports) module.exports = TarmimDocx;
