#!/usr/bin/env python3
"""Build a case study's public trailer from its full study.

Usage: python3 scripts/build-teaser.py fowa

The trailer keeps the sections, headings and side-nav titles of the full case
study on the hiring link (hiring.html), and shows only chosen passages of each,
word for word. It reads api/_lib/deep/<slug>.json (run extract-case.py first)
and writes src/content/teasers/<slug>.json, which ships with the page.

Images: the full study's images stay on the server. A trailer passage that
shows one names a public crop in src/assets/cases/<slug>/ instead ("asset").
Quotes that name a client firm are credited to a role only.
"""
import json
import sys
from pathlib import Path

BETA = Path(__file__).resolve().parents[1]
slug = sys.argv[1]
doc = json.loads((BETA / 'api' / '_lib' / 'deep' / f'{slug}.json').read_text())
B = doc['blocks']

# Each section: side-nav label, icon and title as on the hiring link, then the
# passages to keep (block numbers in the full study), then one line saying
# what else that section holds behind the password.
# A tuple ('asset', name, n) shows public image `name` with block n's caption.
# ('titles', [n, ...]) lists the headings of those blocks.
# ('quote', n) keeps a quote and credits it to a role.
SPEC = {
    'fowa': [
        dict(id='overview', nav='Overview', icon='🔄', title=doc['title'], lead=doc['subtitle'], facts=True,
             take=[0, 1, 2, 3]),
        dict(id='nao-discovery', nav='NAO Discovery', icon='🔍', part=('Part One', 'New Account Opening'), title=B[10]['text'],
             take=[13, 14, 19, 20, 21, 22, ('asset', 'legacy-form', 26)],
             more='the six-phase journey map, the cognitive load research, advisors in their own words, and the finding that shaped everything.'),
        dict(id='nao-exploration', nav='NAO Exploration', icon='🔭', title=B[50]['text'],
             take=[51, 57, 58, ('titles', [59, 62, 65]), 77, 78, 79, 80],
             more='the pre-flow, wireframes for each approach, the open design questions and the collaborative flow.'),
        dict(id='nao-design', nav='NAO Design', icon='✨', title=B[82]['text'],
             take=[83, 84, 86, ('asset', 'todo-list', 87), 91, 92, ('quote', 96)],
             more='what validation changed: account types grouped by tax treatment, KYC moved up, checks for auto-filled data, and the most important language fix.'),
        dict(id='am-discovery', nav='AM Discovery', icon='💡', part=('Part Two', 'Asset Movement'), title=B[124]['text'],
             take=[125, 127, 128, 130, ('quote', 131), 133],
             more='two personas with opposite needs, the power-user exploration, and what an 11-advisor study of the first design found.'),
        dict(id='am-design', nav='AM Design', icon='🔧', title=B[161]['text'],
             take=[162, 163, 164, ('asset', 'collapsing-stepper', 165), 167, 168, 169],
             more='saved instructions at the point of need, a method that follows the asset type, and editing without losing context.'),
        dict(id='common-thread', nav='Common Thread', icon='🔗', title=B[181]['text'],
             take=[182, 183, ('titles', [184, 188, 191, 194, 197])],
             more='how each principle played out in both workflows.'),
        dict(id='outcomes', nav='Outcomes', icon='🎯', title=B[200]['text'],
             take=[201, 202, 203, 204, 206],
             more='what remained open, and what validation pointed to next.'),
        dict(id='reflection', nav='Reflection', icon='🔮', title=B[209]['text'],
             take=[210, 211],
             more='the rest of the reflection.'),
    ],
}

ASSETS = {  # public crops in src/assets/cases/<slug>/, with their pixel sizes
    'legacy-form': (1430, 700),
    'todo-list': (1440, 980),
    'collapsing-stepper': (1368, 912),
}


def caption(fig):
    """The hiring link's captions repeat the alt text first; keep the sentence after it."""
    cap = fig.get('caption', '')
    alt = fig.get('alt', '')
    return cap[len(alt):].lstrip('. ').strip() if alt and cap.startswith(alt) else cap


sections = []
for s in SPEC[slug]:
    blocks = []
    for t in s['take']:
        if isinstance(t, int):
            blocks.append(B[t])
        elif t[0] == 'asset':
            fig = B[t[2]]
            w, h = ASSETS[t[1]]
            blocks.append({'type': 'figure', 'asset': t[1], 'alt': fig['alt'], 'caption': caption(fig), 'w': w, 'h': h})
        elif t[0] == 'titles':
            blocks.append({'type': 'list', 'ordered': False, 'items': [[{'t': B[n]['text'], 'b': True}] for n in t[1]]})
        elif t[0] == 'quote':
            q = dict(B[t[1]])
            q['by'] = 'Advisor, validation study' if q['by'] else ''
            blocks.append(q)
    out = {k: s[k] for k in ('id', 'nav', 'icon', 'title') if k in s}
    if 'part' in s:
        out['part'] = {'label': s['part'][0], 'title': s['part'][1]}
    if 'lead' in s:
        out['lead'] = s['lead']
    if s.get('facts'):
        out['facts'] = True
    out['blocks'] = blocks
    if 'more' in s:
        out['more'] = s['more']
    sections.append(out)

dest = BETA / 'src' / 'content' / 'teasers'
dest.mkdir(exist_ok=True)
(dest / f'{slug}.json').write_text(json.dumps({'slug': slug, 'sections': sections}, ensure_ascii=False, indent=1) + '\n')
kept = sum(len(s['blocks']) for s in sections)
print(f'{slug}: {len(sections)} sections, {kept} of {len(B)} passages shown')
