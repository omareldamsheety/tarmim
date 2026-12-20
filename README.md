**[جرّبها الآن](https://omareldamsheety.github.io/tarmim/) · [Try it in the browser](https://omareldamsheety.github.io/tarmim/)**

# Tarmim · ترميم

Tarmim repairs Arabic text that comes out broken when you copy it out of a PDF, or out of any program that saves drawn glyphs instead of letters.

One self-contained HTML file. No dependencies, no network, no account. Paste the broken text, press **Fix**, copy the result. There is a command line version too, for developers.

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

## New in 0.2

**Join separated letters, if you ask for it.** Some OCR passes and PDF text layers put a space after every single letter, so `السلام` arrives as `ا ل س ل ا م`. The option rejoins those letters into words. It is off by default and marked as a guess, because it is one: the page only joins the words it recognises from a small word list built into the file, and it tells you how many stretches it had to guess. Normal text is never touched by it, and turning it on for text that was already fine changes nothing.

**Drop a file on the page.** Drag a `.txt` or `.docx` onto the page, or press *Open a file*. The Word file is unpacked in the browser: Tarmim reads `word/document.xml` out of the zip itself, so there is no library and no upload. Nothing leaves your machine.

**A command line version.** `npx tarmim file.txt` fixes a file without a browser. It runs the same core as the page, loaded out of the built `index.html`, so the two can never disagree.

**Arabic and English interface.** Arabic by default, one button to switch. The page direction, every label and every warning follow the choice, and the choice is remembered.

## What it does not fix

This is a small tool and it says so in the page itself. It will not:

- **Invent missing letters.** OCR damage, dropped characters, `ه` for `ة`: out of scope.
- **Join letters that were split by spaces, on its own.** It warns instead. The opt-in mode above will try, but it only joins words in its list, so a name or a rare word comes out as one guessed lump, and you have to check it.
- **Touch numbers.** They are left exactly as they are, so numbers that were themselves reversed stay reversed.
- **Restore Latin text inside a reversed line.** The Arabic comes back; English caught in the same reversed run does not.
- **Untangle scrambled word order** that is not a plain reversal, such as text pulled from a multi-column layout.
- **Add missing diacritics.** It removes wrong ones, it does not restore a vocalised text.
- **Fix a single short reversed word.** One word on its own gives no evidence either way, so it is left alone.
- **Read a scanned document.** A `.docx` is read for the text of its main document; images, footnotes and scanned pages are not OCR'd.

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

The case it refuses to touch, with the option off:

```text
before: ا ل س ل ا م ع ل ي ك م و ر ح م ة ا ل ل ه
after:  ا ل س ل ا م ع ل ي ك م و ر ح م ة ا ل ل ه   (unchanged, with a warning)
```

The same text with *Join separated letters* turned on:

```text
before: ا ل س ل ا م ع ل ي ك م و ر ح م ة ا ل ل ه
after:  السلام عليكم ورحمة الله
```

A line where the word list runs out, also with the option on. Every letter is joined, and the page tells you two stretches were guessed:

```text
before: ه ذ ا ن ص ع ر ب ي ا س ت خ ر ج م ن م ل ف ب ص ي غ ة م ش و ه ة
after:  هذا نص عربي است خرج من ملف بصيغة مشوهة   (2 stretches guessed, see the notes)
```

## Using it

Open `index.html` in any modern browser. Double clicking the file is enough; it works from `file://` with no server and no internet connection. `Ctrl+Enter` (or `Cmd+Enter`) runs the fix. Drag a `.txt` or `.docx` anywhere on the page to load it.

Nothing is uploaded anywhere. All the work happens in the page.

### From the command line

```sh
npx tarmim report.txt              # fix a file, print the result
npx tarmim report.docx             # Word files too
cat broken.txt | npx tarmim        # or read stdin
npx tarmim --join-letters in.txt   # the opt-in guess
npx tarmim -i notes.txt            # rewrite the file in place
npx tarmim --json in.txt           # fixes, warnings and counts as JSON
```

The text goes to stdout and the report goes to stderr, so `tarmim in.txt > out.txt` does what you expect. `--lang en` switches the report to English. Exit code is 0 on success, 1 if a file could not be read or written, 2 on a bad argument.

## How it works

1. Invisible bidi controls and zero-width joiners are stripped first, so the text stops flipping around.
2. If you turned it on, separated letters are rejoined here: a small dynamic program cuts the run of single letters into words, preferring the split that covers the most letters with words it knows.
3. Presentation forms are **not** decomposed yet. Reversal happens while the lam-alef ligature is still one glyph; splitting it into two letters first tears it apart.
4. Each line is scored in three readings: as it is, with the whole Arabic block flipped, and with each word flipped in place. A small language model built into the file (454 letter pairs and 470 common words) picks the reading that looks most like Arabic. If no reading wins clearly, the line is left alone and reported.
5. Only then are presentation forms decomposed, and the diacritics cleaned up.
6. Latin words, numbers and punctuation are outside every block, so they are never reversed.

The whole model lives in `build/assets.json` and is inlined into `index.html` at build time. That is why the page works offline. The word list the join mode uses is `build/lexicon.txt`, written for this project, plus the words from the corpus in `build/gen_assets.py`.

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

`index.html` is generated. Edit `src/core.js`, `src/messages.js`, `src/docx.js` or `src/app.tpl.html`, never the built file.

## Tests

```sh
npm test
```

Five groups, all of which must pass:

- `tests/run-tests.mjs` runs the nine damage cases in `tests/cases.json` (presentation forms, reversed lines, ligatures, tatweel, diacritics, bidi controls, mixed content, per-word reversal, and one case that must be left alone). Each case has to come back exactly as the clean original, and fixing twice must change nothing.
- The same run sweeps 34 clean Arabic lines and fails on any change at all. A fixer that mangles good text is worse than no fixer.
- It then checks the join mode: off, it must leave the letters exactly as they were; on, it must rejoin them, warn, and leave clean text and ordinary single-letter words like `و` alone.
- `tests/bench.mjs` replays twelve held-out sentences written after the model was built, damaged the way a PDF extractor damages them.
- `tests/docx.mjs` builds a real `.docx` in memory and reads it back, including tabs, line breaks, XML entities and the error cases.
- `tests/cli.mjs` runs the command line version: files, stdin, `--join-letters`, `--json`, `--in-place`, `--output` and the exit codes.

Current state: 9/9 cases, 34/34 clean lines untouched, 12/12 held-out, all join, docx and CLI checks green. Roughly 8,400 characters in about 20 ms.

## Project layout

```text
index.html              built, self-contained, the thing you ship
bin/tarmim.mjs          the CLI; loads the core out of index.html
src/core.js             all the repair logic, no DOM
src/messages.js         every label and warning, Arabic and English
src/docx.js             reads the text out of a .docx, in the browser
src/app.tpl.html        the page: markup, styles, wiring
build/gen_assets.py     builds the language model and the test fixtures
build/lexicon.txt       word list for the opt-in join mode
build/build.py          inlines everything into index.html
build/assets.json       generated model (letter pairs, common words, lexicon)
tests/cases.json        the damage cases
tests/clean-lines.json  text that must not change
tests/join-cases.json   separated-letter samples for the opt-in mode
tests/bench.json        held-out sentences
tests/*.mjs             the runners
```

## Contributing

Bug reports with a real broken sample are the most useful thing you can send. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

MIT, see [LICENSE](LICENSE).

اقرأ النسخة العربية المختصرة: [README.ar.md](README.ar.md).
