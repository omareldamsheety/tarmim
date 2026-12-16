/* Tarmim — every word the tool says, in Arabic and English.
   The page and the CLI both read from here, so a label can never drift
   between them. No DOM, no dependencies. */
var TarmimMessages = (function () {
  'use strict';

  var DICT = {
    ar: {
      dir: 'rtl',
      htmlTitle: 'مصحّح النص العربي المكسور',
      appTitle: 'مصحّح النص العربي المكسور',
      subtitle: 'الصق نص خارج بايظ من PDF أو Word، أو اسحب ملف ⁦.txt⁩ أو ⁦.docx⁩، واضغط «صحّح النص».',
      badge: 'نسخة 0.2 · ملف واحد · شغال أوفلاين',
      brokenText: 'النص المكسور',
      fixedText: 'النص بعد التصحيح',
      charCount: '{n} حرف',
      placeholderIn: 'الصق هنا النص اللي طالع مقلوب أو بحروف متصلة غريبة…',
      placeholderOut: 'النتيجة هتظهر هنا…',
      fixBtn: 'صحّح النص',
      sampleBtn: 'جرّب مثال',
      clearBtn: 'امسح',
      openFile: 'افتح ملف',
      kbd: 'Ctrl + Enter',
      copyBtn: 'انسخ',
      copiedBtn: 'اتنسخ ✓',
      noChange: 'مفيش تغيير في النص',
      statusNoChange: 'النص زي ما هو — شوف الملاحظات اللي تحت.',
      statusDone: 'خلص. راجع النتيجة قبل ما تنسخ.',
      warnTitle: 'حاجات راجعها بنفسك',
      limitsTitle: 'اللي الأداة مش بتصلحه',
      limitsHint: 'الأداة بتصلح شكل الحروف وترتيبها، مش بتخمّن الكلام اللي ضاع.',
      limits_1_b: 'حروف ناقصة أو متبدلة من الأصل',
      limits_1_t: ' (غلط OCR): مش بيخترع حروف مكانها.',
      limits_2_b: 'حروف عربية مفصولة بمسافات',
      limits_2_t: ': بيحذّر بدل ما يلحم من نفسه. فيه خيار «لحم الحروف المفصولة» لو شغّلته بنفسك، وساعتها اللحم تخمين مسؤوليتك تراجعه.',
      limits_3_b: 'الأرقام',
      limits_3_t: ': مش بيلمسها خالص، فلو الأرقام نفسها كانت معكوسة هتفضل معكوسة.',
      limits_4_b: 'إنجليزي جوه سطر عربي معكوس',
      limits_4_t: ': الكلام العربي بيرجع، الإنجليزي لأ.',
      limits_5_b: 'كلمات اتلخبط ترتيبها مش بالعكس',
      limits_5_t: ' (زي نص متعدد الأعمدة): مش بيحاول يرتبها.',
      limits_6_b: 'التشكيل',
      limits_6_t: ': بيشيل المكرر والغلط، بس مش بيضيف تشكيل ناقص.',
      limits_7_b: 'ملفات الوورد',
      limits_7_t: ': بيقرا نص المستند الأساسي من ⁦.docx⁩، ومش بيقرا الصور ولا المستندات الممسوحة ولا الهوامش.',
      limits_8: 'لو النص سليم من الأول، بيطلعه زي ما هو من غير أي تغيير.',
      joinLabel: 'لحم الحروف المفصولة (تخمين)',
      joinTag: 'تخمين',
      joinHint: 'متطفي افتراضيًا. شغّله لما تلاقي كل حرف وراه مسافة (غلط OCR شائع). بيلحم الكلمات اللي يعرفها من قائمة كلمات صغيرة جوه الملف، واللي ميعرفهوش بيلحمه كتلة واحدة وبيقول لك عليها. اللحم تخمين، فراجع الكلمات.',
      dropTitle: 'سيب الملف هنا',
      dropHint: 'بيتقرا جوه المتصفح — مفيش أي حاجة بتترفع لأي مكان.',
      dropTypes: '⁦.txt⁩ أو ⁦.docx⁩',
      fileLoading: 'بيقرا الملف…',
      fileDone: 'تم قراءة الملف: {name}',
      fileBadType: 'الملف لازم يكون ⁦.txt⁩ أو ⁦.docx⁩.',
      fileBadDocx: 'مقدرتش أقرا ملف الوورد ده. اتأكد إنه .docx جديد مش .doc قديم، وإنه مش محمي بكلمة سر.',
      fileNoStream: 'المتصفح ده مش بيفك ضغط .docx. افتح الملف في متصفح حديث، أو انسخ النص والصقه.',
      fileEmpty: 'الملف مفيهوش نص.',
      footer1: 'ملف HTML واحد، من غير أي مكتبة أو اتصال بالنت. النص بيتم معالجته في المتصفح بس، ومش بيتبعت لأي مكان.',
      footer2: 'index.html — نسخة 0.2، مفتوحة المصدر بترخيص MIT.',
      fix_joined: 'كلمات مفصولة اتلحمت (تخمين)',
      fix_presentation: 'حروف بأشكال العرض اتحولت لحروف أصلية',
      fix_reversed: 'سطور كانت معكوسة رجعت لترتيبها',
      fix_bidi: 'علامات اتجاه مخفية اتشالت',
      fix_joiner: 'وصلات صفرية (ZWNJ / ZWJ) اتشالت',
      fix_tatweel: 'تطويل زايد (ـ) اتشال',
      fix_marks: 'تشكيل مكرر أو في غير موضعه اتظبط',
      warn_suspect: 'فيه {n} سطر شكله معكوس بس مش متأكد منه، فسيبته زي ما هو. راجعه بعينك.',
      warn_latinInReversed: 'فيه كلام إنجليزي جوه سطر عربي معكوس. الإنجليزي مش بيترجع لشكله لو كان هو نفسه معكوس، راجعه.',
      warn_separated: 'فيه حروف عربية مفصولة بمسافات. شغّل خيار «لحم الحروف المفصولة» لو عايز تخمين اللحم، وإلا صلّحها بإيدك.',
      warn_separatedLeft: 'فضلت حروف مفصولة بمسافات بعد اللحم، فسِبتها زي ما هي. راجعها بإيدك.',
      warn_presentationLeft: 'فضلت حروف بأشكال العرض ما قدرتش أحولها. غالبا رمز نادر أو تركيبة غريبة.',
      warn_joined_guess: 'لحمت {n} كلمة من حروف مفصولة بمسافات. اللحم تخمين: ممكن كلمتين يبقوا كلمة واحدة، أو كلمة تبقى كلمتين. راجع الكلمات بنفسك.',
      warn_join_left: '{n} مجموعة حروف مفصولة ما عرفهاش، فسيبتها زي ما هي. صلّحها بإيدك.',
      summaryFixes: 'التصحيح خلص: {fixes}.',
      summaryNoFixes: 'مفيش تغيير.',
      summaryWarnings: '{n} ملاحظة محتاجة مراجعة.'
    },
    en: {
      dir: 'ltr',
      htmlTitle: 'Tarmim — Arabic text repair',
      appTitle: 'Tarmim: repair broken Arabic text',
      subtitle: 'Paste text that came out broken from a PDF or Word, or drop a .txt or .docx file, then press Fix.',
      badge: 'v0.2 · one file · works offline',
      brokenText: 'Broken text',
      fixedText: 'Fixed text',
      charCount: '{n} characters',
      placeholderIn: 'Paste the text that came out reversed, or in odd connected glyphs…',
      placeholderOut: 'The result appears here…',
      fixBtn: 'Fix the text',
      sampleBtn: 'Try an example',
      clearBtn: 'Clear',
      openFile: 'Open a file',
      kbd: 'Ctrl + Enter',
      copyBtn: 'Copy',
      copiedBtn: 'Copied ✓',
      noChange: 'nothing changed',
      statusNoChange: 'Text left as it is. See the notes below.',
      statusDone: 'Done. Check the result before you copy it.',
      warnTitle: 'Things to check yourself',
      limitsTitle: 'What Tarmim does not fix',
      limitsHint: 'It repairs the shape and the order of the glyphs. It does not guess the words that were lost.',
      limits_1_b: 'Missing or wrong letters',
      limits_1_t: ' (OCR damage): it does not invent letters.',
      limits_2_b: 'Arabic letters split by spaces',
      limits_2_t: ': it warns instead of joining them on its own. There is a "join separated letters" option if you turn it on yourself, and then the joining is a guess you have to check.',
      limits_3_b: 'Numbers',
      limits_3_t: ': never touched, so numbers that were themselves reversed stay reversed.',
      limits_4_b: 'English inside a reversed Arabic line',
      limits_4_t: ': the Arabic comes back, the English does not.',
      limits_5_b: 'Scrambled word order that is not a plain reversal',
      limits_5_t: ', such as text from a multi-column layout: not attempted.',
      limits_6_b: 'Diacritics',
      limits_6_t: ': wrong and doubled ones are removed, missing ones are not added.',
      limits_7_b: 'Word files',
      limits_7_t: ': it reads the text of the main document from .docx, but not images, not scanned documents and not footnotes.',
      limits_8: 'Text that was already fine comes back exactly as it was.',
      joinLabel: 'Join separated letters (a guess)',
      joinTag: 'guess',
      joinHint: 'Off by default. Turn it on when every letter is followed by a space (a common OCR failure). It joins the words it recognises from a small word list built into the file, joins what it does not recognise as one lump, and tells you. Joining is a guess, so check the words.',
      dropTitle: 'Drop the file here',
      dropHint: 'Read inside the browser. Nothing is uploaded anywhere.',
      dropTypes: '.txt or .docx',
      fileLoading: 'Reading the file…',
      fileDone: 'Read {name}',
      fileBadType: 'The file has to be .txt or .docx.',
      fileBadDocx: 'Could not read that Word file. Make sure it is a modern .docx, not an old .doc, and that it is not password protected.',
      fileNoStream: 'This browser cannot unpack .docx. Use a modern browser, or paste the text instead.',
      fileEmpty: 'That file has no text in it.',
      footer1: 'One HTML file, no libraries, no network. The text is processed in the browser only and is never sent anywhere.',
      footer2: 'index.html — v0.2, open source under the MIT license.',
      fix_joined: 'separated words joined (a guess)',
      fix_presentation: 'presentation forms turned back into letters',
      fix_reversed: 'reversed lines put back in order',
      fix_bidi: 'hidden direction marks removed',
      fix_joiner: 'zero-width joiners removed',
      fix_tatweel: 'stray tatweel (ـ) removed',
      fix_marks: 'duplicated or misplaced diacritics cleaned up',
      warn_suspect: '{n} line(s) look reversed but I am not sure, so I left them alone. Check them yourself.',
      warn_latinInReversed: 'English inside a reversed Arabic line. English is not restored if it was itself reversed, so check it.',
      warn_separated: 'Arabic letters are separated by spaces. Turn on "join separated letters" if you want a guess, otherwise fix them by hand.',
      warn_separatedLeft: 'Some letters are still separated by spaces after joining, so they were left alone. Check them by hand.',
      warn_presentationLeft: 'Some presentation forms could not be converted. Probably a rare symbol or an odd combination.',
      warn_joined_guess: 'Joined {n} word(s) out of space-separated letters. Joining is a guess: two words may have become one, or one may have become two. Check the words yourself.',
      warn_join_left: '{n} stretch(es) of separated letters were not recognised, so they were left as they were. Fix them by hand.',
      summaryFixes: 'Done: {fixes}.',
      summaryNoFixes: 'Nothing changed.',
      summaryWarnings: '{n} note(s) to review.'
    }
  };

  var FIX_KEYS = ['joined', 'presentation', 'reversed', 'bidi', 'joiner', 'tatweel', 'marks'];
  var WARN_KEYS = ['suspect', 'latinInReversed', 'separated', 'separatedLeft', 'presentationLeft', 'joined_guess', 'join_left'];

  function fill(s, params) {
    if (!params) return s;
    return s.replace(/\{(\w+)\}/g, function (all, k) {
      return (params[k] === undefined || params[k] === null) ? all : String(params[k]);
    });
  }

  function t(lang, key, params) {
    var d = DICT[lang] || DICT.ar;
    var s = d[key];
    if (s === undefined) s = DICT.ar[key];
    if (s === undefined) return key;
    return fill(s, params);
  }

  function dir(lang) { return (DICT[lang] || DICT.ar).dir; }

  function fixLabel(lang, key) { return t(lang, 'fix_' + key); }

  function warnText(lang, w) { return t(lang, 'warn_' + w.key, { n: w.n }); }

  /* One line for a terminal: what was fixed and what still needs a look. */
  function summary(lang, result) {
    var fixes = [], warnings = result.warnings || [], i;
    for (i = 0; i < result.fixes.length; i++) {
      var f = result.fixes[i];
      fixes.push(fixLabel(lang, f.key) + ' \u00d7' + f.count);
    }
    var sep = lang === 'ar' ? '\u060c ' : ', ';
    var head = fixes.length
      ? t(lang, 'summaryFixes', { fixes: fixes.join(sep) })
      : t(lang, 'summaryNoFixes');
    if (!warnings.length) return head;
    return head + ' ' + t(lang, 'summaryWarnings', { n: warnings.length });
  }

  return {
    langs: ['ar', 'en'],
    dir: dir,
    t: t,
    fixLabel: fixLabel,
    warnText: warnText,
    summary: summary,
    fixKeys: FIX_KEYS,
    warnKeys: WARN_KEYS,
    _dict: DICT
  };
})();

if (typeof window !== 'undefined') window.TarmimMessages = TarmimMessages;
if (typeof module !== 'undefined' && module.exports) module.exports = TarmimMessages;
