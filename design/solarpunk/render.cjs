// Rasterise the painted SVGs to PNG with Chromium, for paint.py's WebP step.
// node design/solarpunk/render.cjs <outdir>
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const SRC = path.join(__dirname, 'svg');
const OUT = process.argv[2];
(async () => {
  const b = await chromium.launch();
  for (const f of fs.readdirSync(SRC).filter((n) => n.endsWith('.svg'))) {
    const hero = f === 'hero.svg';
    const p = await b.newPage({ viewport: hero ? { width: 1600, height: 720 } : { width: 120, height: 120 }, deviceScaleFactor: hero ? 1.5 : 1 });
    await p.goto('file://' + path.join(SRC, f));
    await p.waitForTimeout(150);
    await p.screenshot({ path: path.join(OUT, f.replace('.svg', '.png')), omitBackground: !hero });
    await p.close();
  }
  await b.close();
})();
