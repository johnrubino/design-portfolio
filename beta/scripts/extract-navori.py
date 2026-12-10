"""Extract the Navori story from the live labs.html into src/content/pages/navori.json.

Usage (from beta/):
    git show origin/main:labs.html > /tmp/live/labs.html
    python3 scripts/extract-navori.py /tmp/live/labs.html src/content/pages/navori.json
"""
import re, json, sys, html
s = open(sys.argv[1]).read()
a = s.find('<main class="main-content" id="navoriModalTitle">'); b = s.find('</main>', a)
m = re.sub(r'<!--.*?-->', '', s[a:b], flags=re.S)
def clean(t):
    t = re.sub(r'<[^>]+>', '', t)
    return re.sub(r'\s+', ' ', html.unescape(t)).strip()
sections = []
for sec in re.finditer(r'<section id="([^"]+)" class="content-section">(.*?)</section>', m, flags=re.S):
    sid, body = sec.groups()
    out = {'id': sid.replace('navori-', ''), 'blocks': []}
    out['icon'] = clean(re.search(r'<div class="section-icon">(.*?)</div>', body, re.S).group(1))
    out['title'] = clean(re.search(r'<h1 class="section-title">(.*?)</h1>', body, re.S).group(1))
    for tok in re.finditer(r'<p class="section-subtitle">(.*?)</p>|<table>(.*?)</table>|<p class="content-text">(.*?)</p>|<div class="highlight-box">\s*<div class="highlight-title">(.*?)</div>\s*<div class="highlight-text">(.*?)</div>\s*</div>|<p class="quote-text">(.*?)</p>', body, flags=re.S):
        sub, table, p, ht, hx, q = tok.groups()
        if sub: out['subtitle'] = clean(sub)
        elif table:
            rows = re.findall(r'<tr>\s*<td>(.*?)</td>\s*<td>(.*?)</td>\s*</tr>', table, flags=re.S)
            out['blocks'].append({'facts': [[clean(k), clean(v)] for k, v in rows]})
        elif p is not None:
            if re.fullmatch(r'\s*<strong>.*?</strong>\s*', p, flags=re.S): out['blocks'].append({'lead': clean(p)})
            else: out['blocks'].append({'p': clean(p)})
        elif ht: out['blocks'].append({'box': {'title': clean(ht), 'text': clean(hx)}})
        elif q: out['blocks'].append({'quote': clean(q)})
    sections.append(out)
json.dump({'sections': sections}, open(sys.argv[2], 'w'), ensure_ascii=False, indent=2)
print(len(sections), [ (x['title'], len(x['blocks'])) for x in sections])
