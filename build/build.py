#!/usr/bin/env python3
"""Assemble the self-contained index.html from src/ plus the generated assets."""
import json, os

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)

assets = json.load(open(os.path.join(HERE, 'assets.json'), encoding='utf-8'))
pkg = json.load(open(os.path.join(ROOT, 'package.json'), encoding='utf-8'))
version = pkg['version']

def read(rel):
    return open(os.path.join(ROOT, rel), encoding='utf-8').read()

core = read('src/core.js')
tpl = read('src/app.tpl.html')
messages = read('src/messages.js')
docx = read('src/docx.js')

cases = json.load(open(os.path.join(ROOT, 'tests', 'cases.json'), encoding='utf-8'))
by_id = {c['id']: c for c in cases}
# the four examples behind the "try an example" button
pick = [by_id[i] for i in ('S2', 'S6', 'S4', 'S8') if i in by_id]
tpl = tpl.replace('__SAMPLES__', json.dumps([c['damaged'] for c in pick], ensure_ascii=False, indent=4))

core = core.replace('__ASSETS__', json.dumps(assets, ensure_ascii=False, separators=(',', ':')))
core = core.replace('__VERSION__', version)

out = tpl.replace('/*__CORE__*/', core)
out = out.replace('/*__MESSAGES__*/', messages)
out = out.replace('/*__DOCX__*/', docx)

for marker in ('/*__CORE__*/', '/*__MESSAGES__*/', '/*__DOCX__*/', '__SAMPLES__', '__ASSETS__', '__VERSION__'):
    if marker in out:
        raise SystemExit('placeholder left in the build: ' + marker)

path = os.path.join(ROOT, 'index.html')
open(path, 'w', encoding='utf-8').write(out)
print('wrote %s (%d bytes, v%s)' % (path, len(out), version))
