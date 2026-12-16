/* Arabic Broken Text Fixer — core repair logic (no DOM). */
var ArabicFixer = (function () {
  'use strict';

  var ASSETS = __ASSETS__;

  var BIGRAM = Object.create(null), WORDS = Object.create(null);
  (function () {
    for (var i = 0; i < ASSETS.bigram.length; i++) BIGRAM[ASSETS.bigram[i][0]] = ASSETS.bigram[i][1];
    for (var j = 0; j < ASSETS.words.length; j++) WORDS[ASSETS.words[j]] = 1;
  })();

  var LETTER = '\\u0621-\\u063A\\u0641-\\u064A\\u066E\\u066F\\u0671-\\u06D3\\u06D5\\u06EE\\u06EF\\u06FA-\\u06FC'
             + '\\uFB50-\\uFDFF\\uFE70-\\uFEFF';   // presentation forms count as letters until they are decomposed
  var MARKS  = '\\u0610-\\u061A\\u064B-\\u065F\\u0670\\u06D6-\\u06ED';
  var PUNCT  = '\\u060C\\u061B\\u061F\\u066B\\u066C\\u066D';
  var TATWEEL = '\\u0640';

  var RE_LETTER   = new RegExp('[' + LETTER + ']');
  var RE_MARK     = new RegExp('[' + MARKS + ']');
  var RE_MARK_G   = new RegExp('[' + MARKS + ']', 'g');
  var RE_LETTER_G = new RegExp('[' + LETTER + ']', 'g');
  var RE_BIDI     = /[\u061C\u200E\u200F\u202A-\u202E\u2066-\u2069\u200B\uFEFF]/g;
  var RE_JOINER   = /[\u200C\u200D]/g;
  var RE_TATWEEL  = /\u0640/g;
  var RE_PRES     = /[\uFB50-\uFDFF\uFE70-\uFEFF]/g;
  var SHADDA = '\u0651';
  var VOWEL_RE = /[\u064B-\u0650\u0652\u0670]/;
  var LIG_ALEF = { '\u0622': 1, '\u0623': 1, '\u0625': 1, '\u0627': 1 };

  function runRe() { return new RegExp('[' + LETTER + MARKS + PUNCT + TATWEEL + ']+', 'g'); }
  function hasArabic(s) { return RE_LETTER.test(s); }

  function isMarkChar(ch) { return RE_MARK.test(ch); }

  /* A letter plus the marks that belong to it. Reversal works on these units so
     diacritics stay on their letter. Lam+alef is deliberately NOT grouped: a
     single ligature glyph arrives as one presentation-form codepoint and NFKC
     splits it back in the right order, while grouping the two letters here would
     wreck the very common "\u0627\u0644" article at the end of a reversed word. */
  function clusters(s) {
    var out = [], i = 0, n = s.length;
    while (i < n) {
      var j = i + 1;
      while (j < n && isMarkChar(s.charAt(j))) j++;
      out.push(s.slice(i, j));
      i = j;
    }
    return out;
  }

  function reverseClusters(s) { return clusters(s).reverse().join(''); }

  /* flip the letters of one word, but leave the punctuation sitting on its edges
     where it is (a reversed word keeps its full stop). */
  function reverseWordToken(tok) {
    var i = 0, j = tok.length;
    while (i < j && !RE_LETTER.test(tok.charAt(i))) i++;
    while (j > i && !RE_LETTER.test(tok.charAt(j - 1))) j--;
    return tok.slice(0, i) + reverseClusters(tok.slice(i, j)) + tok.slice(j);
  }

  function reverseWordsInRun(run) {
    var parts = run.split(/(\s+)/);
    for (var i = 0; i < parts.length; i++) if (i % 2 === 0) parts[i] = reverseWordToken(parts[i]);
    return parts.join('');
  }

  /* Consecutive Arabic words, with the spaces between them, form one block.
     A block is the unit that gets flipped: a PDF extractor reverses a whole
     text run, so word order has to come back with it. Latin words, numbers and
     punctuation break the block and are left exactly as they were. */
  function mapBlocks(line, fn) {
    var parts = line.split(/(\s+)/), res = '', block = '', space = '';
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      if (!p) continue;
      if (/^\s+$/.test(p)) { space = p; continue; }
      if (hasArabic(p)) {
        if (block) block += space; else res += space;
        block += p;
      } else {
        if (block) { res += fn(block); block = ''; }
        res += space + p;
      }
      space = '';
    }
    if (block) res += fn(block);
    return res + space;
  }

  function decomp(s) { return s.replace(RE_PRES, function (ch) { return ch.normalize('NFKC'); }); }

  function normWord(w) {
    return w.replace(RE_MARK_G, '')
      .replace(/[\u0622\u0623\u0625]/g, '\u0627')
      .replace(/\u0649/g, '\u064A');
  }

  /* How much this text reads like Arabic (higher = better). Arabic letter pairs
     that never show up in real words are the strongest signal: reversed text is
     full of them. */
  function score(text) {
    var words = decomp(text).split(new RegExp('[^' + LETTER + MARKS + ']+'));
    var total = 0, pairs = 0, unknown = 0, hits = 0;
    for (var i = 0; i < words.length; i++) {
      var w = normWord(words[i]);
      if (w.length < 2) continue;
      if (WORDS[w]) { total += 2.4; hits++; }
      if (w.length >= 4 && w.slice(0, 2) === '\u0627\u0644') total += 1.8;
      if (w.length >= 4 && w.slice(-2) === '\u0644\u0627') total -= 0.9;
      for (var k = 0; k < w.length - 1; k++) {
        var v = BIGRAM[w.substr(k, 2)];
        if (v === undefined) { total -= 3.0; unknown++; } else { total += 1.0; }
        pairs++;
      }
    }
    return { total: total, pairs: pairs, unknown: unknown, hits: hits };
  }

  /* One line: is it stored in visual order? Try identity, whole-run reversal,
     and word-by-word reversal, and keep the reading that looks like Arabic. */
  function repairLine(line) {
    var res = { line: line, changed: false, suspect: false, delta: -999 };
    if (!hasArabic(line)) return res;

    var cands = [
      { text: line, name: 'id' },
      { text: mapBlocks(line, reverseClusters), name: 'run' },
      { text: mapBlocks(line, reverseWordsInRun), name: 'word' }
    ];
    /* Both readings hold the same words, so they usually tie. Where the full
       stop sits breaks the tie: flipping a whole line carries the final
       punctuation to the front, while reversing word by word leaves it at the
       end. No punctuation means assume the whole line was flipped, which is
       what PDF extractors do. */
    var endsWithStop = /[.!?\u061F]\s*$/.test(line);
    var base = score(cands[0].text), best = cands[0], bestScore = base, bestEff = base.total;
    for (var i = 1; i < cands.length; i++) {
      if (cands[i].text === line) continue;
      var sc = score(cands[i].text);
      var bonus = (cands[i].name === 'word') === endsWithStop ? 0.01 : 0;
      if (sc.total + bonus > bestEff) { best = cands[i]; bestScore = sc; bestEff = sc.total + bonus; }
    }
    var delta = bestScore.total - base.total;
    /* if the flipped reading finds more real words than the original does, that
       is direct evidence; otherwise demand a much clearer win before touching it */
    var margin = bestScore.hits > base.hits ? 4 : 8;
    if (best.name === 'id' || best.text === line) return res;
    res.delta = delta;
    if (delta < margin) {
      res.suspect = delta > -4;
      return res;
    }
    res.line = best.text;
    res.changed = true;
    return res;
  }

  function cleanMarks(word) {
    var cl = clusters(word), out = '', dropped = 0;
    for (var i = 0; i < cl.length; i++) {
      var c = cl[i], base = c.charAt(0), marks = c.slice(1);
      if (isMarkChar(base)) { dropped += 1; continue; }
      var shadda = false, vowel = false, keep = '';
      for (var k = 0; k < marks.length; k++) {
        var m = marks.charAt(k);
        if (m === SHADDA) {
          if (shadda) { dropped++; continue; }
          shadda = true; keep += m;
        } else if (VOWEL_RE.test(m)) {
          if (vowel) { dropped++; continue; }
          vowel = true; keep += m;
        } else keep += m;
      }
      out += base + keep;
    }
    return { text: out, dropped: dropped };
  }

  function fixText(input) {
    var fixes = [], warnings = [], stats = {};
    var text = String(input == null ? '' : input).replace(/\r\n?/g, '\n');
    if (!text.trim()) return { text: text, fixes: fixes, warnings: warnings, stats: stats };

    var m;

    m = text.match(RE_BIDI);
    if (m) { text = text.replace(RE_BIDI, ''); fixes.push({ key: 'bidi', label: 'علامات اتجاه مخفية اتشالت', count: m.length }); }

    m = text.match(RE_JOINER);
    if (m) { text = text.replace(RE_JOINER, ''); fixes.push({ key: 'joiner', label: 'وصلات صفرية (ZWNJ / ZWJ) اتشالت', count: m.length }); }

    /* Presentation forms are counted now but decomposed after the reversal step:
       a lam-alef ligature arrives as ONE glyph, and splitting it into two letters
       before flipping a line would tear it apart. */
    var presCount = (text.match(RE_PRES) || []).length;

    m = text.match(RE_TATWEEL);
    if (m) { text = text.replace(RE_TATWEEL, ''); fixes.push({ key: 'tatweel', label: 'تطويل زايد (ـ) اتشال', count: m.length }); }

    var droppedMarks = 0;
    text = text.replace(runRe(), function (run) {
      var r = cleanMarks(run);
      droppedMarks += r.dropped;
      return r.text;
    });
    if (droppedMarks) fixes.push({ key: 'marks', label: 'تشكيل مكرر أو في غير موضعه اتظبط', count: droppedMarks });

    var lines = text.split('\n'), reversedCount = 0, suspectCount = 0, latinInReversed = 0;
    for (var i = 0; i < lines.length; i++) {
      var r = repairLine(lines[i]);
      if (r.changed) {
        reversedCount++;
        if (/[A-Za-z]/.test(lines[i])) latinInReversed++;
      } else if (r.suspect) suspectCount++;
      lines[i] = r.line.replace(/\s+$/, '');
    }
    text = lines.join('\n').replace(/\s+$/, '');
    if (reversedCount) fixes.push({ key: 'reversed', label: 'سطور كانت معكوسة رجعت لترتيبها', count: reversedCount });

    if (presCount) {
      text = decomp(text);
      fixes.push({ key: 'presentation', label: 'حروف بأشكال العرض اتحولت لحروف أصلية', count: presCount });
    }

    text = text.normalize('NFC');

    var ORDER = ['presentation', 'reversed', 'bidi', 'joiner', 'tatweel', 'marks'];
    fixes.sort(function (a, b) { return ORDER.indexOf(a.key) - ORDER.indexOf(b.key); });

    if (suspectCount) {
      warnings.push('فيه ' + suspectCount + ' سطر شكله معكوس بس مش متأكد منه، فسيبته زي ما هو. راجعه بعينك.');
    }
    if (latinInReversed) {
      warnings.push('فيه كلام إنجليزي جوه سطر عربي معكوس. الإنجليزي مش بيترجع لشكله لو كان هو نفسه معكوس، راجعه.');
    }
    if (new RegExp('(?:[' + LETTER + ']\\s){4,}[' + LETTER + ']').test(text)) {
      warnings.push('فيه حروف عربية مفصولة بمسافات. مش بلحمها لأن المسافة ممكن تكون أصلية، فلازم تتصلح بإيدك.');
    }
    if (/[\uFB50-\uFDFF\uFE70-\uFEFF]/.test(text)) {
      warnings.push('فضلت حروف بأشكال العرض ما قدرتش أحولها. غالبا رمز نادر أو تركيبة غريبة.');
    }

    return { text: text, fixes: fixes, warnings: warnings, stats: stats };
  }

  return { fixText: fixText, _score: score, _reverseClusters: reverseClusters, _repairLine: repairLine };
})();

if (typeof window !== 'undefined') window.ArabicFixer = ArabicFixer;
