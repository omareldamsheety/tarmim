#!/usr/bin/env python3
# Builds the scoring model (build/assets.json) and the test fixtures
# (tests/cases.json, tests/bench.json) from the corpora written below.
# Run: python3 build/gen_assets.py
import json, math, unicodedata, os, re

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
TESTS = os.path.join(ROOT, "tests")

CORPUS = """
النص العربي عندما ينسخ من ملفات بي دي إف يخرج مشوها في كثير من الأحيان، لأن الملف يحفظ الحروف
في صورتها المرسومة لا في صورتها الأصلية. فتظهر الحروف بأشكالها المتصلة، وتختلط الأرقام بالحروف،
وتنعكس الكلمات من آخرها إلى أولها. ويعاني من ذلك كل من يعمل في الترجمة أو البحث أو النشر
الإلكتروني، لأنه يضطر إلى إعادة كتابة الصفحات بيده.
والحل العملي أن تمرر النص على مصحح يعرف قواعد الكتابة العربية، فيرد الحروف إلى أصلها، ويعيد
ترتيب الكلمات، ويحذف ما زاد من علامات التشكيل والتطويل. لكن الإصلاح ليس سحرا، فبعض الأخطاء
لا يمكن ردها بثقة، مثل الكلمات التي فقدت حروفها أو التي فصلت حروفها بمسافات. وفي هذه الحالات
يجب أن يقول البرنامج إنه لا يستطيع، بدلا من أن يخمن ويكتب كلاما لم يقله صاحبه.
وقد كتب العرب قديما في النحو والصرف والبلاغة، ووضعوا قواعد دقيقة لضبط الحروف والحركات، وما
زالت هذه القواعد أساس كل عمل جدي على اللغة. واللغة العربية لغة حية تتسع للتجديد، وفيها من
المرونة ما يجعلها تقبل المصطلحات الجديدة دون أن تفقد شخصيتها. ومن أراد أن يكتب بها كتابة
سليمة فعليه أن يقرأ كثيرا، وأن يراجع ما يكتب، وأن يسأل أهل العلم فيما يشكل عليه.
والعمل الجماعي في المشاريع المفتوحة المصدر يسرع التطوير، لأن كل واحد يضيف ما يحسنه، ويصحح ما
يخطئ فيه غيره، فتخرج الأداة أقوى مما لو بناها واحد. والأدوات الجيدة هي التي تشرح ما تفعله،
وتظهر للمستخدم ما صححت وما تركت، حتى يكون على بينة من أمره.
وقرأ الطالب صفحة من الكتاب ثم كتب ملخصها في دفتره، وسأل معلمه عن معنى كلمة صعبة فهمها من
السياق. وأجاب المعلم أن المعنى يتغير بتغير الجملة، وأن الكلمة الواحدة قد تحمل معاني كثيرة،
وأن الحرف الواحد قد يغير المعنى كله. فالعربية لغة دقيقة، تحتمل الوجهين ولا تخلط بينهما إذا
ضبطت الحركات، ولهذا اعتنى العلماء بالتشكيل عناية كبيرة، ووضعوا له قواعد تحفظ النص من اللبس.
واليوم صار أكثر ما يكتب على الشاشات بغير تشكيل، فضعف الضبط، واختلط المعنى، وصار القارئ
يحتاج إلى السياق ليقرر. وهذا كله يجعل الأداة التي تصحح النص وتعيده إلى أصله نافعة جدا لكل
من يعمل على أرشيف عربي قديم أو على كتاب رقمي أو على بحث علمي يحتاج إلى نصوص نظيفة.
وكان من عادة النساخ أن يقارنوا نسخهم بأصل صحيح، فما وجدوه مخالفا ردوه، وما شكوا فيه عرضوه على
عالم. وهكذا حفظت الكتب من التحريف على مر القرون، لأن الأمانة في النقل كانت أصلا من أصول الصنعة.
وفي المكاتب والمصانع صار الحاسوب هو الدفتر الأول، تكتب فيه التقارير والخطابات والأوامر، ثم
تخرج منه إلى الورق أو إلى الشاشة. ومن تمام العمل أن يراجع المرء ما كتبه قبل أن يرسله، وأن
يتأكد من الأسماء والتواريخ والأرقام، فإن الخطأ الصغير يفسد المعنى الكبير.
وإذا نظرت في الناس وجدت لكل واحد طريقته في الفهم والتحصيل، فمنهم من يحفظ بالسماع، ومنهم من
يحفظ بالكتابة، ومنهم من يحتاج أن يشرح ما فهمه لغيره حتى يثبت في ذهنه. وليس في ذلك أفضلية
لأحد على أحد، إنما هي طبائع مختلفة، والخير أن يعرف المرء طبيعته فيسير معها.
وقال أهل الحكمة إن الوقت هو رأس المال الذي لا يعود، فمن ضيعه ضاع عليه عمله، ومن حفظه بلغ ما
يريد. والمرء لا يحتاج إلى وقت أكثر، بل إلى ترتيب أفضل، وإلى أن يبدأ بالأهم قبل المهم.
والسلام عليكم ورحمة الله وبركاته، والحمد لله رب العالمين، ولا حول ولا قوة إلا بالله العلي العظيم.
"""

MANUAL_WORDS = """
من في على إلى عن مع أن إن لا ما هذا هذه ذلك التي الذي كان كانت يكون هو هي هم قد لم لن ثم
أو كل بعض بعد قبل بين حتى لكن كما عند منذ خلال دون غير نحو حول ضد أيضا أكثر أقل كبير كبيرة
صغير صغيرة جديد جديدة جيد أفضل ممكن يمكن يجب ينبغي نحن أنت أنا له لها لهم به بها منه منها
عليه عليها إليه فيه فيها ولا وما ومن وفي وأن وإن إلا أما إذا إذ عندما حين حيث كيف لماذا متى
أين هل نعم بل سوف ليس ليست شيء أشياء نص نصوص عربي عربية اللغة العربية كلمة كلمات حرف حروف
ملف ملفات صفحة صفحات كتاب كتب عمل يعمل مستخدم برنامج برامج أداة أدوات مصحح تصحيح إصلاح خطأ
أخطاء صحيح صحيحة سليم سليمة بحث ترجمة نشر نسخ لصق اختبار نتيجة نتائج مشروع مشاريع مفتوح
المصدر مهم مهمة طريقة طرق حالة حالات مرة مرات يوم أيام سنة سنوات وقت أول آخر أخرى جميع عدد
جزء نوع أنواع مثال أمثلة قواعد قاعدة لغة لغات معنى معاني سياق سطر أسطر فقرة فقرات رقم أرقام
شكرا تعاون تعاونكم أهلا سهلا صباح مساء خير بخير الحمد لله رب العالمين القاهرة مصر الإسكندرية الرياض جدة دبي بيروت بغداد دمشق عمان الخرطوم تونس الجزائر الرباط السودان سوريا العراق لبنان الأردن فلسطين اليمن ليبيا المغرب الكويت قطر البحرين السعودية الإمارات قال يقول صار أصبح ذهب جاء عاد أخذ أعطى كتب قرأ سمع رأى علم درس فهم سأل أجاب أرسل وصل رجع بدأ انتهى استمر توقف نجح فشل حاول أراد احتاج وجد فقد حفظ ضاع نفع ساعد شارك ناقش وافق رفض قرر اختار قدم عرض نشر طبع راجع صحح عدل غير أضاف حذف نقل قسم جمع رتب نظم خطط نفذ حسب قدر ظن اعتقد عرف تعلم الوقت اليوم الأمس الغد الصباح المساء الليل النهار الأسبوع الشهر العام السنة الساعة الدقيقة الطريق البيت الباب الغرفة المكتب المدرسة الجامعة الطالب المعلم الأستاذ الطبيب المهندس العامل الشركة المكتبة السيارة القطار الطائرة المطار المحطة الفندق المطعم السوق المال السعر الرسالة الخطاب التقرير الخبر المقال البحث الدراسة الفكرة الرأي السؤال الجواب المشكلة الحل السبب النتيجة الهدف الخطة الطريقة القاعدة المثال الحالة القضية الحق الواجب المسؤولية البيانات النظام الشبكة الجهاز الهاتف الحاسوب الشاشة اللوحة الملف الصفحة السطر الفقرة العنوان النص النصوص الكلمة الجملة اللغة القارئ الكاتب القلم الورق الدفتر الملاحظة الاختبار النتيجة الخطأ التصحيح البرنامج الأداة
علامة علامات تشكيل تطويل مسافة مسافات ترتيب شكل أشكال صورة صور أصل أصلية متصلة منفصلة معكوس
معكوسة مقلوب مشوه مشوهة النص الكلام الحروف الكلمات الجملة المعنى ملفات الناس العمل اللغة
الله السلام عليكم ورحمة بركاته الرحمن الرحيم الحمد الشكر صباح مساء أهلا سهلا مرحبا شكرا عفوا
الناس الشخص الرجل المرأة الولد البنت الطفل الشيخ الإمام المسجد الصلاة الصوم الزكاة الحج العيد
رمضان القرآن الحديث العلم المعرفة العقل القلب النفس الروح الجسم الصحة المرض الدواء المستشفى
الحياة الموت الدنيا الوقت الساعة الدقيقة الثانية اليوم الأمس الغد الصباح المساء الليل النهار
الحاسوب الشاشة الملفات المستخدم البرنامج الأداة الخدمة الشركة المكتب العمل الفريق المدير
""".split()

LETTER_RANGES = [(0x0621, 0x063A), (0x0641, 0x064A), (0x066E, 0x066F),
                 (0x0671, 0x06D3), (0x06D5, 0x06D5), (0x06EE, 0x06EF), (0x06FA, 0x06FC)]
MARK_RANGES = [(0x0610, 0x061A), (0x064B, 0x065F), (0x0670, 0x0670), (0x06D6, 0x06ED)]

def in_ranges(cp, rs):
    return any(a <= cp <= b for a, b in rs)

def is_letter(cp): return in_ranges(cp, LETTER_RANGES)
def is_mark(cp): return in_ranges(cp, MARK_RANGES)

def strip_marks(s):
    return ''.join(c for c in s if not is_mark(ord(c)))

def norm_word(w):
    w = strip_marks(w)
    w = w.replace('\u0622', '\u0627').replace('\u0623', '\u0627').replace('\u0625', '\u0627')
    w = w.replace('\u0649', '\u064A')
    return w

def words_of(text):
    out, cur = [], []
    for ch in text:
        cp = ord(ch)
        if is_letter(cp) or is_mark(cp):
            cur.append(ch)
        else:
            if cur: out.append(''.join(cur)); cur = []
    if cur: out.append(''.join(cur))
    return out

# ---------- bigram model ----------
counts, tot = {}, 0
corpus_words = [norm_word(w) for w in words_of(CORPUS)]
for w in corpus_words:
    for i in range(len(w) - 1):
        p = w[i:i+2]
        counts[p] = counts.get(p, 0) + 1
        tot += 1
# the common-word list is by definition frequent Arabic, so its bigrams count too
for w in MANUAL_WORDS:
    w = norm_word(w)
    for i in range(len(w) - 1):
        p = w[i:i+2]
        counts[p] = counts.get(p, 0) + 1
        tot += 1
V = 40 * 40
bigrams = []
for p, c in counts.items():
    if c < 1: continue
    lp = math.log((c + 0.4) / (tot + 0.4 * V))
    bigrams.append([p, round(lp, 3)])
bigrams.sort(key=lambda x: -x[1])

wc = {}
for w in words_of(CORPUS):
    n = norm_word(w)
    if len(n) >= 2: wc[n] = wc.get(n, 0) + 1
words = set(MANUAL_WORDS)
for w, c in wc.items():
    if c >= 2 and len(w) >= 3: words.add(w)
words = sorted(w for w in words if len(w) >= 2)

# ---------- presentation-form shaper ----------
FORMS = {}
for cp in list(range(0xFB50, 0xFDFF + 1)) + list(range(0xFE70, 0xFEFF + 1)):
    d = unicodedata.decomposition(chr(cp))
    if not d: continue
    parts = d.split()
    tag = 'iso'
    if parts[0].startswith('<'):
        tag = parts[0][1:-1]
        parts = parts[1:]
    if len(parts) != 1: continue
    b = int(parts[0], 16)
    if not is_letter(b): continue
    FORMS.setdefault(b, {})[tag] = cp

NONJOIN_NEXT = {0x0622, 0x0623, 0x0624, 0x0625, 0x0627, 0x062F, 0x0630, 0x0631, 0x0632, 0x0648, 0x0629, 0x0649}
LIG = {0x0622: (0xFEF5, 0xFEF6), 0x0623: (0xFEF7, 0xFEF8), 0x0625: (0xFEF9, 0xFEFA), 0x0627: (0xFEFB, 0xFEFC)}

def shape(text, use_ligature=True):
    cps = [ord(c) for c in text]
    out, i, n = [], 0, len(cps)
    while i < n:
        cp = cps[i]
        if not is_letter(cp):
            out.append(chr(cp)); i += 1; continue
        k = i - 1
        while k >= 0 and is_mark(cps[k]): k -= 1
        prev_joins = k >= 0 and is_letter(cps[k]) and cps[k] not in NONJOIN_NEXT and cps[k] != 0x0621
        j = i + 1
        while j < n and is_mark(cps[j]): j += 1
        nxt = cps[j] if (j < n and is_letter(cps[j])) else None
        if cp == 0x0644 and nxt in LIG and use_ligature:
            out.append(chr(LIG[nxt][1] if prev_joins else LIG[nxt][0]))
            i = j + 1
            continue
        f = FORMS.get(cp, {})
        if prev_joins and nxt: form = f.get('medial') or f.get('final') or f.get('isolated')
        elif prev_joins: form = f.get('final') or f.get('isolated')
        elif nxt: form = f.get('initial') or f.get('isolated')
        else: form = f.get('isolated')
        out.append(chr(form) if form else chr(cp))
        i += 1
    return ''.join(out)

# ---------- cluster helpers ----------
def clusters(s, group_lig=False):
    out, i, n = [], 0, len(s)
    while i < n:
        j = i + 1
        while j < n and is_mark(ord(s[j])): j += 1
        if group_lig and ord(s[i]) == 0x0644 and j < n and ord(s[j]) in LIG:
            j += 1
            while j < n and is_mark(ord(s[j])): j += 1
        out.append(s[i:j]); i = j
    return out

def rev(s):
    return ''.join(reversed(clusters(s, False)))

def arabic_runs(s):
    out, cur = [], []
    for ch in s:
        cp = ord(ch)
        if is_letter(cp) or is_mark(cp) or cp in (0x0640, 0x060C, 0x061B, 0x061F, 0x066B, 0x066C, 0x066D):
            cur.append(ch)
        else:
            if cur: out.append(''.join(cur)); cur = []
    if cur: out.append(''.join(cur))
    return out

def reverse_runs(s):
    res, last = [], 0
    for r in arabic_runs(s):
        k = s.index(r, last)
        res.append(s[last:k]); res.append(rev(r)); last = k + len(r)
    res.append(s[last:])
    return ''.join(res)

# ---------- samples ----------
S = []
def add(sid, title, clean, damaged, expect=None, note=""):
    S.append({"id": sid, "title": title, "clean": clean, "damaged": damaged,
              "expect": clean if expect is None else expect, "note": note})

c1 = "هذا نص عربي استُخرج من ملف PDF بصيغة مشوهة."
add("S1", "Presentation forms, order intact", c1, shape(c1))

c2 = "السلام عليكم ورحمة الله وبركاته"
add("S2", "Fully reversed line plus presentation forms (the classic PDF case)", c2, rev(shape(c2)))

c3 = "يجب أن يقرأ المستخدم النص بشكل صحيح قبل النسخ"
add("S3", "Fully reversed line, base letters only", c3, rev(c3))

c4 = "لا يمكن أن يكون الكلام واضحا بدون حروف متصلة"
d4 = shape(c4, use_ligature=True)
d4 = d4[:5] + '\u0640' + d4[5:9] + '\u0640' + d4[9:]
add("S4", "Lam-alef ligature and planted tatweel", c4, d4)

c5 = "كتابٌ مُفيدٌ عن النحوِ العربيِّ"
d5 = ("\u200F\u202B" + "كتابٌٌ مُفيدٌ" + "\u200D" + " عن" + "\u200C" + " النحوِِ"
      + " العربيِّ" + "\u064B" + "\u202C" + "\u200E")
add("S5", "Doubled marks, bidi controls, zero-width joiners", c5, d5, expect=c5)

c6 = "تم رفع الملف report_v2.pdf إلى السيرفر في 2026-12-16 الساعة 9:30"
d6 = "تم رفع الملف".replace("تم رفع الملف", rev(shape("تم رفع الملف"))) + " report_v2.pdf " \
     + rev(shape("إلى السيرفر في")) + " 2026-12-16 " + rev(shape("الساعة")) + " 9:30"
add("S6", "Arabic reversed while English and numbers stay intact", c6, d6)

c7a, c7b, c7c = ("التقرير السنوي جاهز للمراجعة", "أرسل الملف على البريد قبل يوم الخميس", "الاجتماع الساعة العاشرة صباحا")
d7 = rev(shape(c7a)) + "\n" + c7b + "\n" + rev(c7c)
add("S7", "Three lines: first and last reversed, middle one fine", c7a + "\n" + c7b + "\n" + c7c, d7)

def rev_words(s):
    out = []
    for tok in re.split(r'(\s+)', s):
        if not tok.strip():
            out.append(tok); continue
        i, j = 0, len(tok)
        while i < j and not is_letter(ord(tok[i])): i += 1
        while j > i and not is_letter(ord(tok[j-1])): j -= 1
        out.append(tok[:i] + ''.join(reversed(clusters(tok[i:j], False))) + tok[j:])
    return ''.join(out)

c9 = "الكتاب على الطاولة والقلم بجانبه."
add("S9", "Every word reversed, word order intact", c9, rev_words(c9))

c8 = "السلام عليكم ورحمة الله"
d8 = "ا ل س ل ا م ع ل ي ك م و ر ح م ة ا ل ل ه"
add("S8", "Letters split by spaces (not fixable, must be left alone)", c8, d8, expect=d8,
    note="unfixable")

# The segmentation lexicon: the corpus words plus a hand-written list of common
# Arabic words (build/lexicon.txt). Kept apart from `words` so the reversal
# scorer behaves exactly as it always has.
LEX = []
seen = set(words)
for w in open(os.path.join(HERE, "lexicon.txt"), encoding="utf-8").read().split():
    w = norm_word(w)
    if len(w) >= 2 and w not in seen:
        seen.add(w)
        LEX.append(w)
LEX.sort()

assets = {"bigram": bigrams[:700], "words": words, "lex": LEX}
with open(os.path.join(HERE, "assets.json"), "w", encoding="utf-8") as f:
    json.dump(assets, f, ensure_ascii=False)
with open(os.path.join(TESTS, "cases.json"), "w", encoding="utf-8") as f:
    json.dump(S, f, ensure_ascii=False, indent=1)

print("bigrams", len(assets["bigram"]), "words", len(assets["words"]), "lex", len(assets["lex"]))
for s in S:
    print(s["id"], "|", s["title"])
    print("   damaged:", s["damaged"][:90].replace("\n", "\\n"))

# ---------- the opt-in "join separated letters" mode ----------
# Every letter gets a space after it, the way an OCR pass leaves it.
def sep_letters(s):
    return ' '.join(ch for ch in s if ch != ' ')

JOIN = []
def add_join(sid, clean, strict=True, note=""):
    JOIN.append({"id": sid, "clean": clean, "separated": sep_letters(clean),
                 "strict": strict, "note": note})

add_join("J1", "السلام عليكم ورحمة الله")
add_join("J2", "تم رفع الملف إلى السيرفر في الوقت المحدد")
add_join("J3", "شكرا جزيلا على المجهود")
add_join("J4", "يجب أن يقرأ المستخدم النص بشكل صحيح قبل النسخ")
add_join("J5", "هذا نص عربي استخرج من ملف بصيغة مشوهة", strict=False,
         note="names and rare words are where the guess shows")

with open(os.path.join(TESTS, "join-cases.json"), "w", encoding="utf-8") as f:
    json.dump(JOIN, f, ensure_ascii=False, indent=1)

# ---------- held-out benchmark: fresh sentences, never used to build the model ----------
BENCH = [
 "أعلن البنك المركزي عن تثبيت أسعار الفائدة دون تغيير.",
 "وصل عدد المسجلين في الدورة إلى مائتين وثلاثين مشاركا.",
 "ستبدأ أعمال الصيانة يوم الأحد وتستمر ثلاثة أيام.",
 "يرجى إرفاق صورة من بطاقة الهوية مع الطلب.",
 "تناول التقرير أثر التغيرات المناخية على الزراعة في الدلتا.",
 "حصل الفريق على المركز الثاني في البطولة الإقليمية.",
 "لم تسجل أي حالات إصابة جديدة خلال الأسبوع الماضي.",
 "يمكن تحميل النسخة الجديدة من الموقع الرسمي للمشروع.",
 "قال الشاعر إن القصيدة كتبت في ليلة واحدة.",
 "افتتح المعرض أبوابه للزوار من العاشرة صباحا حتى الثامنة مساء.",
 "طلبت الشركة من الموظفين تحديث بياناتهم قبل نهاية الشهر.",
 "انتهى الاجتماع باتفاق على تشكيل لجنة لمتابعة التنفيذ.",
]
bench = [{"clean": b, "damaged": rev(shape(b))} for b in BENCH]
with open(os.path.join(TESTS, "bench.json"), "w", encoding="utf-8") as f:
    json.dump(bench, f, ensure_ascii=False, indent=1)
print("bench", len(bench))
