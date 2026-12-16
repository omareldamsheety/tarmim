# Tarmim · ترميم

Tarmim repairs Arabic text that comes out broken when you copy it out of a PDF, or out of any program that saves drawn glyphs instead of letters.

One self-contained HTML file. No dependencies, no network, no account. Paste the broken text, press **Fix**, copy the result.

![Tarmim fixing a line of mixed Arabic, English and numbers](docs/screenshot.png)

## The problem

Arabic copied from a PDF often looks fine in one place and turns to mush everywhere else. The damage usually comes in a few recognisable shapes:

- **Presentation forms.** The file stores the drawn glyphs (`U+FB50`–`U+FEFF`) instead of the letters, so you get `ﻛﺘﺎﺏ` where you wanted `كتاب`.
- **Visual order.** Characters are stored left to right as they appear on the page, so the line reads backwards.
- **Broken ligatures.** The lam-alef ligature `ﻻ` no longer matches the letters around it.
- **Stray tatweel.** The `ـ` stretch mark ends up inside words that never had it.
- **Diacritics** doubled, or sitting on the wrong letter.
- **Invisible direction marks.** Bidi controls that flip the text again the moment you paste it somewhere else.

## What it fixes

| Damage | What Tarmim does |
| --- | --- |
| Presentation forms | Maps every `U+FB50`–`U+FEFF` character back to its base letters |
| Lam-alef ligature `ﻻ` | Back to lam + alef, in that order |
| Visual order | Works line by line: tries the line as-is, flipped whole, and word by word, then keeps the reading that looks like Arabic |
| Stray tatweel `ـ` | Removed |
| Diacritics | One shadda, one vowel per letter, nothing left stranded at the start of a word |
| Bidi controls, zero-width joiners | Removed |
| Mixed content | Latin words, numbers and punctuation are never touched |

Every run tells you what it did and how many times, and flags anything it could not settle.

## What it does not fix

This is a first version, and it says so in the page itself. It will not:

- **Invent missing letters.** OCR damage, dropped characters, `ه` for `ة`: out of scope.
- **Join letters that were split by spaces.** `ا ل س ل ا م` could be a broken word or a deliberate list, so it warns instead of guessing.
- **Touch numbers.** They are left exactly as they are, so numbers that were themselves reversed stay reversed.
- **Restore Latin text inside a reversed line.** The Arabic comes back; English caught in the same reversed run does not.
- **Untangle scrambled word order** that is not a plain reversal, such as text pulled from a multi-column layout.
- **Add missing diacritics.** It removes wrong ones, it does not restore a vocalised text.
- **Fix a single short reversed word.** One word on its own gives no evidence either way, so it is left alone.

One assumption worth knowing: when a line has no full stop at the end, Tarmim assumes the whole line was flipped, which is what PDF extractors do. If a tool reversed each word on its own without a final full stop, the words can come back in the wrong order.

## Before and after

A line stored in visual order, with presentation forms:

```text
before: ﻪﺗﺎﻛﺮﺑﻭ ﻪﻠﻟﺍ ﺔﻤﺣﺭﻭ ﻢﻜﻴﻠﻋ ﻡﻼﺴﻟﺍ
after:  السلام عليكم ورحمة الله وبركاته
```

Arabic reversed while English and numbers stay put:

```text
before: ﻒﻠﻤﻟﺍ ﻊﻓﺭ ﻢﺗ report_v2.pdf ﻲﻓ ﺮﻓﺮﻴﺴﻟﺍ ﻰﻟﺇ 2026-12-16 ﺔﻋﺎﺴﻟﺍ 9:30
after:  تم رفع الملف report_v2.pdf إلى السيرفر في 2026-12-16 الساعة 9:30
```

Doubled marks, bidi controls and zero-width joiners:

```text
before: ‏‫كتابٌٌ مُفيدٌ‍ عن‌ النحوِِ العربيًِّ‬‎
after:  كتابٌ مُفيدٌ عن النحوِ العربيِّ
```

And the case it refuses to touch:

```text
before: ا ل س ل ا م ع ل ي ك م و ر ح م ة ا ل ل ه
after:  ا ل س ل ا م ع ل ي ك م و ر ح م ة ا ل ل ه   (unchanged, with a warning)
```

## Using it

Open `index.html` in any modern browser. Double clicking the file is enough; it works from `file://` with no server and no internet connection. `Ctrl+Enter` (or `Cmd+Enter`) runs the fix.

Nothing is uploaded anywhere. All the work happens in the page.

## How it works

1. Invisible bidi controls and zero-width joiners are stripped first, so the text stops flipping around.
2. Presentation forms are **not** decomposed yet. Reversal happens while the lam-alef ligature is still one glyph; splitting it into two letters first tears it apart.
3. Each line is scored in three readings: as it is, with the whole Arabic block flipped, and with each word flipped in place. A small language model built into the file (415 letter pairs and 414 common words) picks the reading that looks most like Arabic. If no reading wins clearly, the line is left alone and reported.
4. Only then are presentation forms decomposed, and the diacritics cleaned up.
5. Latin words, numbers and punctuation are outside every block, so they are never reversed.

The whole model lives in `build/assets.json` and is inlined into `index.html` at build time. That is why the page works offline.

## Building from source

Requires Python 3 and Node 18 or newer. Neither is needed to *use* the tool.

```sh
python3 build/gen_assets.py   # rebuilds build/assets.json and the test fixtures
python3 build/build.py        # writes index.html
```

or:

```sh
npm run build
```

`index.html` is generated. Edit `src/core.js` or `src/app.tpl.html`, never the built file.

## Tests

```sh
npm test
```

Three groups, all of which must pass:

- `tests/run-tests.mjs` runs the nine damage cases in `tests/cases.json` (presentation forms, reversed lines, ligatures, tatweel, diacritics, bidi controls, mixed content, per-word reversal, and one case that must be left alone). Each case has to come back exactly as the clean original, and fixing twice must change nothing.
- The same run sweeps 34 clean Arabic lines and fails on any change at all. A fixer that mangles good text is worse than no fixer.
- `tests/bench.mjs` replays twelve held-out sentences written after the model was built, damaged the way a PDF extractor damages them.

Current state: 9/9 cases, 34/34 clean lines untouched, 12/12 held-out. Roughly 8,400 characters in about 20 ms.

## Project layout

```text
index.html              built, self-contained, the thing you ship
src/core.js             all the repair logic, no DOM
src/app.tpl.html        the page: markup, styles, wiring
build/gen_assets.py     builds the language model and the test fixtures
build/build.py          inlines everything into index.html
build/assets.json       generated model (letter pairs, common words)
tests/cases.json        the damage cases
tests/clean-lines.json  text that must not change
tests/bench.json        held-out sentences
tests/*.mjs             the runners
```

## Contributing

Bug reports with a real broken sample are the most useful thing you can send. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

MIT, see [LICENSE](LICENSE).

اقرأ النسخة العربية المختصرة: [README.ar.md](README.ar.md).
