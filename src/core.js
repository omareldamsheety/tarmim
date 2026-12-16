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

  /* The opt-in "join separated letters" guess works on runs of at least this
     many single letters. Four would catch "و ا ل" style fragments that can be
     real text; five in a row never is. */
  var MIN_JOIN_RUN = 5;
  var MAX_WORD = 12;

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

  /* ---------- opt-in: join letters an OCR pass split with spaces ----------
     "ا ل س ل ا م" is what some OCR engines and PDF text layers give you: one
     space after every letter. Rejoining it means deciding where the words end,
     which is a guess. So this mode only joins a stretch of letters when the
     built-in word list recognises every word in it; anything it does not know
     keeps its spacing and is reported. It is off by default. */

  var LEX = Object.create(null);
  (function () {
    var lx = ASSETS.lex || [], i;
    for (i = 0; i < ASSETS.words.length; i++) LEX[ASSETS.words[i]] = 1;
    for (i = 0; i < lx.length; i++) LEX[lx[i]] = 1;
  })();

  var CLITIC_PRE = ['وال', 'بال', 'كال', 'فال', 'ال', 'لل', 'و', 'ف', 'ب', 'ك', 'ل'];
  /* No bare "ا" or "ت" here: they are the letters most words start with, and
     stripping them glues the next word on ("إلى" + "ا" for "إلى السيرفر"). */
  var CLITIC_SUF = ['ها', 'هم', 'هن', 'كم', 'كن', 'نا', 'ه', 'ي', 'ين', 'ون', 'ات', 'ان', 'ة'];
  var MIN_JOIN_RUN = 5;
  var MAX_WORD = 10;

  /* 2 = a word we know, 1 = a word we know once its و/ب/ال/ها… are taken off,
     0 = we do not know it. Only 1 and 2 are ever joined. */
  function wordKind(n) {
    if (!n.length) return 0;
    /* A lone letter is not a word on its own here: letting it count as known
       is what splits "ا ل س ي ر ف ر" into a joined "ا" and "ل" and a lump. */
    if (n.length === 1) return 0;
    if (LEX[n]) return 2;
    var i, j, p, s;
    for (i = 0; i < CLITIC_PRE.length; i++) {
      p = CLITIC_PRE[i];
      if (n.length - p.length >= 3 && n.slice(0, p.length) === p && LEX[n.slice(p.length)]) return 1;
    }
    for (j = 0; j < CLITIC_SUF.length; j++) {
      s = CLITIC_SUF[j];
      if (n.length - s.length >= 3 && n.slice(n.length - s.length) === s && LEX[n.slice(0, n.length - s.length)]) return 1;
    }
    for (i = 0; i < CLITIC_PRE.length; i++) {
      for (j = 0; j < CLITIC_SUF.length; j++) {
        p = CLITIC_PRE[i]; s = CLITIC_SUF[j];
        if (n.length - p.length - s.length < 3) continue;
        if (n.slice(0, p.length) === p && n.slice(n.length - s.length) === s &&
            LEX[n.slice(p.length, n.length - s.length)]) return 1;
      }
    }
    return 0;
  }

  function isSingleLetter(tok) {
    if (!tok) return false;
    if (!RE_LETTER.test(tok.charAt(0))) return false;
    for (var i = 1; i < tok.length; i++) if (!isMarkChar(tok.charAt(i))) return false;
    return true;
  }

  /* Cut one run of letters into words, preferring the split that covers the
     most letters with words we know. Plain dynamic programming: deterministic,
     and cheap even for a long line. */
  function segmentRun(toks) {
    var n = toks.length, best = [], prev = [], i, j;
    best[0] = 0; prev[0] = -1;
    for (i = 1; i <= n; i++) {
      best[i] = -1e9; prev[i] = -1;
      for (j = Math.max(0, i - MAX_WORD); j < i; j++) {
        if (best[j] === -1e9) continue;
        var k = wordKind(normWord(toks.slice(j, i).join('')));
        /* Words we know earn their keep per letter; a stretch we do not know is
           charged once, so the split keeps it in one piece instead of carving
           short known words out of the middle of it. */
        var sc = best[j] + (k === 2 ? 1.0 : k === 1 ? 0.7 : -0.35) * (i - j) - (k ? 0 : 6);
        if (sc > best[i]) { best[i] = sc; prev[i] = j; }
      }
    }
    var out = [], at = n;
    while (at > 0 && prev[at] >= 0) {
      var w = toks.slice(prev[at], at).join('');
      out.unshift({ text: w, known: wordKind(normWord(w)) > 0 });
      at = prev[at];
    }
    return out;
  }

  function joinSeparated(line) {
    var parts = line.split(/(\s+)/), out = [], joined = 0, left = 0, i = 0;
    while (i < parts.length) {
      var p = parts[i];
      if (isSingleLetter(p)) {
        var j = i, toks = [p];
        while (j + 2 < parts.length && parts[j + 1] === ' ' && isSingleLetter(parts[j + 2])) {
          toks.push(parts[j + 2]);
          j += 2;
        }
        if (toks.length >= MIN_JOIN_RUN) {
          var segs = segmentRun(toks), res = [], s;
          for (s = 0; s < segs.length; s++) {
            res.push(segs[s].text);
            if (segs[s].known) joined++; else left++;
          }
          out.push(res.join(' '));
          i = j + 1;
          continue;
        }
      }
      out.push(p);
      i++;
    }
    return { text: out.join(''), joined: joined, left: left };
  }

  function fixText(input, opts) {
    opts = opts || {};
    var joinSeparatedLetters = !!opts.joinSeparated;
    var fixes = [], warnings = [], stats = { joined: 0, left: 0 };
    var text = String(input == null ? '' : input).replace(/\r\n?/g, '\n');
    if (!text.trim()) return { text: text, fixes: fixes, warnings: warnings, stats: stats };

    var m;

    m = text.match(RE_BIDI);
    if (m) { text = text.replace(RE_BIDI, ''); fixes.push({ key: 'bidi', count: m.length }); }

    m = text.match(RE_JOINER);
    if (m) { text = text.replace(RE_JOINER, ''); fixes.push({ key: 'joiner', count: m.length }); }

    /* The opt-in guess runs before everything else, so the text that follows is
       scored as words again. It only ever touches runs of single letters, and
       only joins the words it recognises. */
    if (joinSeparatedLetters) {
      var jl = text.split('\n'), jjoined = 0, jleft = 0;
      for (var q = 0; q < jl.length; q++) {
        var jr = joinSeparated(jl[q]);
        if (jr.joined || jr.left) { jl[q] = jr.text; jjoined += jr.joined; jleft += jr.left; }
      }
      text = jl.join('\n');
      stats.joined = jjoined;
      stats.left = jleft;
      if (jjoined) {
        fixes.push({ key: 'joined', count: jjoined });
        warnings.push({ key: 'joined_guess', n: jjoined });
      }
      if (jleft) warnings.push({ key: 'join_left', n: jleft });
    }

    /* Presentation forms are counted now but decomposed after the reversal step:
       a lam-alef ligature arrives as ONE glyph, and splitting it into two letters
       before flipping a line would tear it apart. */
    var presCount = (text.match(RE_PRES) || []).length;

    m = text.match(RE_TATWEEL);
    if (m) { text = text.replace(RE_TATWEEL, ''); fixes.push({ key: 'tatweel', count: m.length }); }

    var droppedMarks = 0;
    text = text.replace(runRe(), function (run) {
      var r = cleanMarks(run);
      droppedMarks += r.dropped;
      return r.text;
    });
    if (droppedMarks) fixes.push({ key: 'marks', count: droppedMarks });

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
    if (reversedCount) fixes.push({ key: 'reversed', count: reversedCount });

    if (presCount) {
      text = decomp(text);
      fixes.push({ key: 'presentation', count: presCount });
    }

    text = text.normalize('NFC');

    var ORDER = ['joined', 'presentation', 'reversed', 'bidi', 'joiner', 'tatweel', 'marks'];
    fixes.sort(function (a, b) { return ORDER.indexOf(a.key) - ORDER.indexOf(b.key); });

    if (suspectCount) warnings.push({ key: 'suspect', n: suspectCount });
    if (latinInReversed) warnings.push({ key: 'latinInReversed' });
    var sepRe = new RegExp('(?:[' + LETTER + ']\\s){4,}[' + LETTER + ']');
    if (sepRe.test(text)) {
      warnings.push({ key: joinSeparatedLetters ? 'separatedLeft' : 'separated' });
    }
    if (/[\uFB50-\uFDFF\uFE70-\uFEFF]/.test(text)) warnings.push({ key: 'presentationLeft' });

    return { text: text, fixes: fixes, warnings: warnings, stats: stats };
  }

  return {
    fixText: fixText,
    version: '__VERSION__',
    _score: score,
    _reverseClusters: reverseClusters,
    _repairLine: repairLine,
    _joinSeparated: joinSeparated,
    _segmentRun: segmentRun,
    _wordKind: wordKind
  };
})();

if (typeof window !== 'undefined') window.ArabicFixer = ArabicFixer;
if (typeof module !== 'undefined' && module.exports) module.exports = ArabicFixer;
