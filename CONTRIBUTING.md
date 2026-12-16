# Contributing

The most useful contribution is a real broken sample. If a PDF gave you text that Tarmim gets wrong, that is a bug report worth having.

## Reporting a broken sample

Open an issue with:

1. The text **before** the fix (paste it inside a fenced code block, or attach a `.txt` file if it is long; RTL text inside a code block is fine).
2. The text you expected instead.
3. Where it came from: which program made the PDF, and which reader you copied from. This is often the clue, because each extractor breaks text in its own way.

Please do not paste confidential documents. Two or three damaged lines are enough.

## Adding a test case

The fixtures in `tests/cases.json` are generated, so that anyone can see exactly how each sample was damaged. Add a case in `build/gen_assets.py` in the samples section:

```python
c10 = "النص السليم اللي متوقع ترجعه"
add("S10", "Short English title of the damage", c10, <damaged string>)
```

`shape()` turns a clean string into presentation forms, `rev()` flips it the way an extractor does, and `rev_words()` flips each word in place. Then run `python3 build/gen_assets.py` and `npm test`.

If the case genuinely cannot be repaired, give it `expect=<the input>` and a note, so it stays a documented limit instead of a silent failure.

## Rules the project holds itself to

- **No dependencies at runtime.** `index.html` stays one file that works from `file://` with no network. No CDN, no fonts, no framework.
- **Never break clean text.** `tests/clean-lines.json` must stay green. If a fix starts mangling good Arabic, that is a bug, not a tradeoff.
- **Say what you cannot do.** If a repair needs a guess, do not make the guess silently. Leave the text alone and add a warning.
- **`src/core.js` stays ES5** (`var`, no arrow functions, no `let`) so the page runs in older browsers. The page wiring in `src/app.tpl.html` may use modern syntax.
- **The built file is generated.** Change `src/` or `build/`, then run `npm run build`. A pull request that edits `index.html` by hand will be asked to regenerate it.

## Before opening a pull request

```sh
npm run build
npm test
```

Both have to pass. If your change affects behaviour, update the numbers in the README.
