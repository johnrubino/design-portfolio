#!/usr/bin/env python3
"""Turn one case study in the old hiring.html into the beta's locked deep dive.

Usage: python3 scripts/extract-case.py <slug> "<first section title>" "<next case title>"
       python3 scripts/extract-case.py fowa "Designing for a System in Transition" "Turning Overlooked Revenue into Action"

Writes api/_lib/deep/<slug>.json (the text, as blocks) and api/_lib/deep/<slug>/*.webp
(its images, at most 1600 px wide). Both stay on the server: /api/case serves them only
after the case-study password (api/case.js). The words are John's, copied as written.
"""
import html
import json
import re
import sys
from html.parser import HTMLParser
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
BETA = ROOT / 'beta'
slug, first, stop = sys.argv[1:4]
src = (ROOT / 'hiring.html').read_text()
start = src.index(f'<h1 class="section-title">{first}</h1>')
end = src.index(f'<h1 class="section-title">{stop}</h1>')
end = src.rfind('<div class="case-next-section">', start, end) if '<div class="case-next-section">' in src[start:end] else end
chunk = re.sub(r'<!--.*?-->', '', src[start:end], flags=re.S)


class Parser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.blocks, self.stack, self.segs, self.bold = [], [], None, False
        self.list = self.table = self.row = self.quote = self.part = None
        self.figure = None

    def text_start(self):
        self.segs = []

    def text_end(self):
        segs, self.segs = self.segs or [], None
        out = []
        for s in segs:
            if out and out[-1].get('b') == s.get('b'):
                out[-1]['t'] += s['t']
            else:
                out.append(dict(s))
        for s in out:
            s['t'] = re.sub(r'\s+', ' ', s['t'])
        if out:
            out[0]['t'] = out[0]['t'].lstrip()
            out[-1]['t'] = out[-1]['t'].rstrip()
        return [s for s in out if s['t']]

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        cls = a.get('class', '')
        self.stack.append((tag, cls))
        if tag in ('h1', 'h2', 'h3', 'h4', 'p', 'li', 'td', 'th', 'figcaption') or cls in ('part-label', 'part-title'):
            self.text_start()
        elif tag in ('strong', 'b'):
            self.bold = True
        elif tag in ('ol', 'ul'):
            self.list = {'type': 'list', 'ordered': tag == 'ol', 'items': []}
        elif tag == 'table':
            self.table = {'type': 'table', 'rows': []}
        elif tag == 'tr':
            self.row = []
        elif cls == 'quote-block':
            self.quote = {'type': 'quote', 'text': '', 'by': ''}
        elif cls == 'part-divider':
            self.part = {'type': 'part', 'label': '', 'title': ''}
        elif tag == 'figure':
            self.figure = {'type': 'figure'}
        elif tag == 'img' and self.figure is not None:
            self.figure['file'] = a['src']
            self.figure['alt'] = a.get('alt', '')

    def handle_endtag(self, tag):
        t, cls = self.stack.pop() if self.stack else (tag, '')
        if tag in ('strong', 'b'):
            self.bold = False
            return
        if self.segs is not None and (tag in ('h1', 'h2', 'h3', 'h4', 'p', 'li', 'td', 'th', 'figcaption') or cls in ('part-label', 'part-title')):
            segs = self.text_end()
            plain = ''.join(s['t'] for s in segs)
            if cls in ('part-label', 'part-title'):
                self.part['label' if cls == 'part-label' else 'title'] = plain
            elif tag == 'li':
                self.list['items'].append(segs)
            elif tag in ('td', 'th'):
                self.row.append(plain)
            elif tag == 'figcaption':
                self.figure['caption'] = plain
            elif cls == 'quote-text':
                self.quote['text'] = plain.strip('“”"')
            elif cls == 'quote-author':
                self.quote['by'] = plain.lstrip('—– ').strip()
            elif tag == 'h1':
                self.blocks.append({'type': 'h2', 'text': plain})
            elif tag == 'h2':
                self.blocks.append({'type': 'h3', 'text': plain})
            elif tag in ('h3', 'h4'):
                self.blocks.append({'type': 'h4', 'text': plain})
            elif tag == 'p' and segs:
                self.blocks.append({'type': 'p', 'segs': segs})
            return
        if tag in ('ol', 'ul') and self.list:
            self.blocks.append(self.list)
            self.list = None
        elif tag == 'tr' and self.row is not None:
            self.table['rows'].append(self.row)
            self.row = None
        elif tag == 'table' and self.table:
            self.blocks.append(self.table)
            self.table = None
        elif cls == 'quote-block' and self.quote:
            self.blocks.append(self.quote)
            self.quote = None
        elif cls == 'part-divider' and self.part:
            self.blocks.append(self.part)
            self.part = None
        elif tag == 'figure' and self.figure:
            self.blocks.append(self.figure)
            self.figure = None

    def handle_data(self, data):
        if self.segs is not None:
            self.segs.append({'t': data, **({'b': True} if self.bold else {})})


p = Parser()
p.feed(chunk)
blocks = p.blocks
# The first heading and its subtitle are the page's own title; the trailer shows them.
title = blocks.pop(0)['text']
subtitle = ''.join(s['t'] for s in blocks.pop(0)['segs'])
# The role, team, timeline and outcome table is on the public trailer already.
if blocks and blocks[0]['type'] == 'table' and blocks[0]['rows'][0][0] == 'Dimension':
    blocks.pop(0)

out_dir = BETA / 'api' / '_lib' / 'deep' / slug
out_dir.mkdir(parents=True, exist_ok=True)
for old in out_dir.glob('*.webp'):
    old.unlink()
for b in blocks:
    if b['type'] != 'figure':
        continue
    source = ROOT / b.pop('file')
    name = re.sub(r'[^a-z0-9]+', '-', source.stem.lower()).strip('-') + '.webp'
    im = Image.open(source)
    if im.mode not in ('RGB', 'RGBA'):
        im = im.convert('RGBA')
    if im.width > 1600:
        im = im.resize((1600, round(im.height * 1600 / im.width)), Image.LANCZOS)
    im.save(out_dir / name, 'WEBP', quality=82, method=6)
    b.update(src=name, w=im.width, h=im.height)

doc = {'slug': slug, 'title': title, 'subtitle': html.unescape(subtitle), 'blocks': blocks}
(BETA / 'api' / '_lib' / 'deep' / f'{slug}.json').write_text(json.dumps(doc, ensure_ascii=False, indent=1) + '\n')
size = sum(f.stat().st_size for f in out_dir.glob('*.webp'))
print(f'{slug}: {len(blocks)} blocks, {sum(b["type"] == "figure" for b in blocks)} images, {size // 1024} kB')
