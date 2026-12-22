#!/usr/bin/env python3
"""Fabrique le site dans _site : numéro de version + liste des fichiers à garder hors ligne."""
import json, os, shutil, sys
ver = sys.argv[1] if len(sys.argv) > 1 else 'dev'
out = '_site'
shutil.rmtree(out, ignore_errors=True)
os.makedirs(out)
skip = {'.git', '.github', out, 'build.py', 'tests', 'scripts', 'node_modules', 'README.md'}
for name in os.listdir('.'):
    if name in skip or name.startswith('.'):
        continue
    (shutil.copytree if os.path.isdir(name) else shutil.copy2)(name, os.path.join(out, name))
pre = ['./', 'index.html', 'manifest.webmanifest', 'voices/index.json']
for d in ['css', 'js', 'data', 'icons']:
    for f in sorted(os.listdir(os.path.join(out, d))):
        pre.append(f'{d}/{f}')
for f in ['index.html', 'sw.js']:
    p = os.path.join(out, f)
    s = open(p, encoding='utf-8').read().replace('__V__', ver)
    if f == 'sw.js':
        s = s.replace('__PRECACHE__', json.dumps([x if not x.startswith(('css/', 'js/')) else f'{x}?v={ver}' for x in pre]))
        s = s.replace('__VOICES__', json.dumps(['voices/' + v for v in sorted(os.listdir(os.path.join(out, 'voices'))) if v.endswith('.mp3')]))
    open(p, 'w', encoding='utf-8').write(s)
open(os.path.join(out, '.nojekyll'), 'w').close()
print(f'{len(pre)} fichiers en cache, version {ver}')
