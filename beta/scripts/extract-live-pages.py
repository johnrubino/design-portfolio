"""Extract page copy verbatim from the live site's HTML into src/content/pages/*.json.

The About, Labs, Writing and Resume pages reuse John's own copy from the live
johnrubino.design pages, so nothing is rewritten. To refresh after editing the
live pages (run from beta/):
    mkdir -p /tmp/live && for f in about labs writing resume; do git show origin/main:$f.html > /tmp/live/$f.html; done
    python3 scripts/extract-live-pages.py /tmp/live src/content/pages
"""
import re, json, sys, html
S, OUT = sys.argv[1:3]
def clean(t):
    t = re.sub(r'<br\s*/?>', ' ', t)
    t = re.sub(r'<[^>]+>', '', t)
    return re.sub(r'\s+', ' ', html.unescape(t)).strip()
def segs(t):
    """Text with <strong> runs kept as [{t, b}] segments."""
    out = []
    for part in re.split(r'(<strong>.*?</strong>)', t, flags=re.S):
        if not part: continue
        b = part.startswith('<strong>')
        txt = re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', '', part)))
        if txt: out.append({'t': txt, 'b': b})
    if out: out[0]['t'] = out[0]['t'].lstrip(); out[-1]['t'] = out[-1]['t'].rstrip()
    return out
def body(f):
    s = open(f'{S}/{f}.html').read()
    s = re.sub(r'<script.*?</script>', '', s, flags=re.S); s = re.sub(r'<!--.*?-->', '', s, flags=re.S)
    return s

# ---------- About ----------
s = body('about')
about = {
  'title': clean(re.search(r'<h1 class="about-page-name">(.*?)</h1>', s, re.S).group(1)),
  'bio': segs(re.search(r'<p class="about-page-bio">(.*?)</p>', s, re.S).group(1)),
  'links': [{'href': h, 'text': clean(t)} for h, t in re.findall(r'<div class="about-page-links">.*?</div>', s, re.S) and re.findall(r'<a href="([^"]+)"[^>]*>(.*?)</a>', re.search(r'<div class="about-page-links">(.*?)</div>', s, re.S).group(1), re.S)],
  'stats': [{'value': clean(v), 'label': clean(l)} for v, l in re.findall(r'<div class="stat-value">(.*?)</div>\s*<div class="stat-label">(.*?)</div>', s, re.S)],
  'sections': [],
}
for sec in re.findall(r'<section class="about-content-section reveal">(.*?)</section>', s, re.S):
    item = {
      'label': clean(re.search(r'<div class="(?:about-section-label|section-label)">(.*?)</div>', sec, re.S).group(1)),
      'heading': clean(re.search(r'<h2 class="about-section-heading">(.*?)</h2>', sec, re.S).group(1)),
      'blocks': [],
    }
    for tok in re.finditer(r'<p class="about-section-text">(.*?)</p>|<div class="about-highlight[^"]*">\s*<div class="about-highlight-label">(.*?)</div>\s*<p class="about-highlight-text">(.*?)</p>|<a href="([^"]+)"[^>]*class="writing-link"[^>]*>(.*?)</a>|<a [^>]*class="writing-link"[^>]*href="([^"]+)"[^>]*>(.*?)</a>|<div class="about-skills-grid">(.*?)</div>', sec, re.S):
        p, hl, ht, wh, wt, wh2, wt2, skills = tok.groups()
        if p is not None: item['blocks'].append({'p': segs(p)})
        elif hl: item['blocks'].append({'box': {'title': clean(hl), 'text': clean(ht)}})
        elif wh or wh2: item['blocks'].append({'link': {'href': wh or wh2, 'text': clean(wt or wt2)}})
        elif skills: item['blocks'].append({'tags': [clean(x) for x in re.findall(r'<span class="tag[^"]*">(.*?)</span>', skills, re.S)]})
    about['sections'].append(item)
cta = re.search(r'<section class="cta-section">(.*?)</section>', s, re.S).group(1)
about['cta'] = {
  'heading': clean(re.search(r'<h2 class="cta-heading">(.*?)</h2>', cta, re.S).group(1)),
  'sub': clean(re.search(r'<p class="cta-sub">(.*?)</p>', cta, re.S).group(1)),
  'links': [{'href': h, 'text': clean(t)} for h, t in re.findall(r'<a href="([^"]+)"[^>]*>(.*?)</a>', re.search(r'<div class="cta-actions">(.*?)</div>', cta, re.S).group(1), re.S)],
}

# ---------- Labs ----------
s = body('labs'); s = s[:s.find('navoriModal')] if 'navoriModal' in s else s
labs = {
  'title': clean(re.search(r'<h1 class="labs-hero-title">(.*?)</h1>', s, re.S).group(1)),
  'intro': clean(re.search(r'<p class="labs-hero-subtitle">(.*?)</p>', s, re.S).group(1)),
  'projects': [],
}
for card in re.split(r'<div class="labs-card[ "]', s)[1:]:
    t = re.search(r'<h2 class="labs-card-title">(.*?)</h2>', card, re.S)
    if not t: continue
    labs['projects'].append({
      'name': clean(t.group(1)),
      'status': clean(re.search(r'<span class="labs-card-status[^"]*">(.*?)</span>', card, re.S).group(1)),
      'text': clean(re.search(r'<p class="labs-card-desc">(.*?)</p>', card, re.S).group(1)),
      'stackLabel': clean(re.search(r'<span class="labs-footer-label">(.*?)</span>', card, re.S).group(1)),
      'stack': [clean(x) for x in re.findall(r'<span class="labs-stack-tag">(.*?)</span>', card, re.S)],
      'story': clean(re.search(r'<span class="labs-card-action">(.*?)</span>', card, re.S).group(1)) if 'labs-card-action' in card else None,
    })

# ---------- Writing ----------
s = body('writing')
h1 = re.search(r'<h1[^>]*>(.*?)</h1>', s, re.S)
after = s[h1.end():]
writing = {'title': clean(h1.group(1)), 'intro': clean(re.search(r'<p[^>]*>(.*?)</p>', after, re.S).group(1))}

# ---------- Resume ----------
s = body('resume')
a = s.find('<h1'); m = s[a:s.find('<footer', a)]
resume = {
  'name': clean(re.search(r'<h1[^>]*>(.*?)</h1>', m, re.S).group(1)),
  'pdf': re.search(r'href="([^"]+\.pdf)"', m).group(1),
  'pdfLabel': clean(re.search(r'href="[^"]+\.pdf"[^>]*>(.*?)</a>', m, re.S).group(1)),
}
h1e = re.search(r'</h1>', m).end()
pdf_end = re.search(r'href="[^"]+\.pdf"[^>]*>.*?</a>', m, re.S).end()
resume['lede'] = clean(re.search(r'<p[^>]*>(.*?)</p>', m[pdf_end:], re.S).group(1))
contact_sec = re.search(r'<h2[^>]*>\s*Contact\s*</h2>(.*?)(?=<h2|</section>)', m, re.S)
resume['contact'] = [{'href': h, 'text': clean(t)} for h, t in re.findall(r'<a href="([^"]+)"[^>]*>(.*?)</a>', contact_sec.group(1), re.S)] if contact_sec else []
summ = re.search(r'<section class="resume-section resume-summary">(.*?)</section>', m, re.S).group(1)
resume['summaryLabel'] = clean(re.search(r'<h2[^>]*>(.*?)</h2>', summ, re.S).group(1))
resume['summary'] = segs(re.search(r'<p[^>]*>(.*?)</p>', summ, re.S).group(1))
exp = m[m.find('resume-role'):]
resume['experienceLabel'] = 'Experience'
resume['roles'] = []
for role in re.split(r'<div class="resume-role">', m)[1:]:
    r = {
      'company': clean(re.search(r'<span class="resume-company">(.*?)</span>', role, re.S).group(1)),
      'title': clean(re.search(r'<span class="resume-role-title">(.*?)</span>', role, re.S).group(1)),
      'dates': clean(re.search(r'<span class="resume-dates">(.*?)</span>', role, re.S).group(1)),
    }
    ul = re.search(r'<ul class="resume-bullets">(.*?)</ul>', role, re.S)
    if ul: r['bullets'] = [segs(li) for li in re.findall(r'<li>(.*?)</li>', ul.group(1), re.S)]
    d = re.search(r'<p class="resume-role-desc">(.*?)</p>', role, re.S)
    if d: r['text'] = segs(d.group(1))
    resume['roles'].append(r)

for name, data in [('about', about), ('labs', labs), ('writing', writing), ('resume', resume)]:
    json.dump(data, open(f'{OUT}/{name}.json', 'w'), ensure_ascii=False, indent=2)
print('about sections', [x['heading'] for x in about['sections']], 'stats', len(about['stats']))
print('labs', [p['name'] for p in labs['projects']])
print('writing', writing)
print('resume roles', [(r['company'], len(r.get('bullets', [])), 'text' in r) for r in resume['roles']], 'contact', len(resume['contact']), resume['pdf'])
