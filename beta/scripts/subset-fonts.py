"""Rebuild the web fonts in src/assets/fonts/ from the @fontsource packages.

The page ships one typeface (Google Sans, OFL-1.1) with its weight axis kept
from 400 to 600, used for headings, text and labels, cut down to Basic Latin,
Latin-1 and typographic punctuation.

Run after upgrading a @fontsource package, or if you need a character that
isn't in GLYPHS below (missing characters fall back to the system font):
    pip install fonttools brotli
    python3 scripts/subset-fonts.py
"""
import os
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools.subset import Subsetter, Options

here = os.path.dirname(os.path.abspath(__file__))
modules = os.path.join(here, '..', 'node_modules')
out_dir = os.path.join(here, '..', 'src', 'assets', 'fonts')

# Basic Latin, Latin-1, and – — ‘ ’ “ ” • … →
GLYPHS = list(range(0x20, 0x7F)) + list(range(0xA0, 0x100)) + [0x2013, 0x2014, 0x2018, 0x2019, 0x201C, 0x201D, 0x2022, 0x2026, 0x2192]

FONTS = [
    ('@fontsource-variable/google-sans/files/google-sans-latin-wght-normal.woff2', 'google-sans-400-600.woff2', {'wght': (400, 600)}),
]

os.makedirs(out_dir, exist_ok=True)
for name in os.listdir(out_dir):
    if name.endswith('.woff2'):
        os.remove(os.path.join(out_dir, name))
for src, name, axes in FONTS:
    # Trim characters first, then limit the weight range (the other order
    # trips over Google Sans's alternate logo glyphs).
    font = TTFont(os.path.join(modules, src), lazy=False)
    opts = Options()
    opts.layout_features = ['kern', 'liga', 'calt', 'ccmp', 'locl', 'mark', 'mkmk']
    sub = Subsetter(opts)
    sub.populate(unicodes=GLYPHS)
    sub.subset(font)
    font = instancer.instantiateVariableFont(font, axes)
    font.flavor = 'woff2'
    out = os.path.join(out_dir, name)
    font.save(out)
    print(f'{name}: {os.path.getsize(out) / 1024:.1f} kB')
