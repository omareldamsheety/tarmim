#!/usr/bin/env python3
"""Assemble the self-contained index.html from src/ plus the generated assets."""
import json, os

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)

assets = json.load(open(os.path.join(HERE, 'assets.json'), encoding='utf-8'))
core = open(os.path.join(ROOT, 'src', 'core.js'), encoding='utf-8').read()
tpl = open(os.path.join(ROOT, 'src', 'app.tpl.html'), encoding='utf-8').read()

cases = json.load(open(os.path.join(ROOT, 'tests', 'cases.json'), encoding='utf-8'))
by_id = {c['id']: c for c in cases}
# the four examples behind the "try an example" button
pick = [by_id[i] for i in ('S2', 'S6', 'S4', 'S8') if i in by_id]
tpl = tpl.replace('__SAMPLES__', json.dumps([c['damaged'] for c in pick], ensure_ascii=False, indent=4))

core = core.replace('__ASSETS__', json.dumps(assets, ensure_ascii=False, separators=(',', ':')))
out = tpl.replace('/*__CORE__*/', core)

path = os.path.join(ROOT, 'index.html')
open(path, 'w', encoding='utf-8').write(out)
print('wrote %s (%d bytes)' % (path, len(out)))
