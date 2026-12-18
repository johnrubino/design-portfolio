// Run from beta with the local Vite server on 5173. Only the still artwork is rasterized.
import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const file = name => fileURLToPath(new URL(name, import.meta.url));
const browser = await chromium.launch({channel:'chrome'});
try {
  const art = await browser.newPage({viewport:{width:502,height:178},deviceScaleFactor:3,reducedMotion:'reduce'});
  await art.goto('http://127.0.0.1:5173/sandbox');
  const zee = await art.locator('svg.creature').first().evaluate(el=>el.outerHTML);
  await art.setContent(`<style>
  body{margin:0;background:radial-gradient(ellipse at 53% 119%,#fff7bc 0%,#ffd5b2 35%,transparent 72%),linear-gradient(#8379c7,#c3b5ef 56%,#ffc8cf);overflow:hidden}
  .zee{position:absolute;width:178px;left:162px;top:-4px;filter:drop-shadow(1px 7px 6px #4c397546);transform:rotate(-7deg)}
  .zee svg{overflow:visible}
  </style>
  <svg viewBox="0 0 502 178" width="502" height="178">
    <defs>
      <linearGradient id="ground" x2="0.1" y2="1"><stop stop-color="#9481c2"/><stop offset="1" stop-color="#493773"/></linearGradient>
      <linearGradient id="planet" x2=".3" y2="1"><stop stop-color="#fff8e7"/><stop offset="1" stop-color="#edacb0"/></linearGradient>
      <path id="star" d="M0 -6Q.6 -.6 4 0Q.6 .6 0 6Q-.6 .6 -4 0Q-.6 -.6 0 -6" fill="#fff"/>
    </defs>
    <g transform="translate(403 53) rotate(-23)">
      <ellipse rx="41" ry="7" stroke="#fff5dd" fill="none" stroke-width="2"/>
      <circle r="21" fill="url(#planet)"/>
      <path d="M-41 0A41 7 0 0 0 41 0" stroke="#fff5dd" fill="none" stroke-width="2"/>
    </g>
    <circle cx="95" cy="86" r="7" fill="url(#planet)"/>
    ${Array.from({length:75},(_,i)=>'<circle cx="'+(i*113%502)+'" cy="'+(i*i*13%121)+'" r="'+(.35+i%5*.14)+'" fill="white" opacity=".7"/>').join('')}
    ${[[45,49],[139,33],[181,78],[312,36],[346,102],[458,83]].map(([x,y])=>'<use href="#star" x="'+x+'" y="'+y+'"/>').join('')}
    <path d="M0 86 Q42 98 80 123 T160 139 Q220 123 266 144 Q377 120 502 91V178H0Z" fill="#c698be" opacity=".6"/>
    <path d="M0 133 Q105 97 184 146 Q265 177 337 145 T502 118V178H0Z" fill="#b19ad4"/>
    <path d="M0 117 C65 104 120 163 262 163 S403 105 502 133V178H0Z" fill="url(#ground)"/>
    <path d="M0 144Q62 135 180 178H0 M322 178Q445 143 502 151V178Z" fill="#4d417d"/>
  </svg><div class="zee">${zee}</div>`);
  await art.screenshot({path:file('zee-zetara.jpg'),quality:93});
  const html = readFileSync(file('verification.html'),'utf8');
  for (const [width,code] of [[620,'482916'],[360,'39582714'],[320,'1234567890']]) {
    const page = await browser.newPage({viewport:{width,height:540}});
    await page.goto('file:///'+file('verification.html').replaceAll('\\','/'));
    await page.setContent(html.replace(/https:\/\/raw\.githubusercontent\.com\/[^"]+\.jpg/,'zee-zetara.jpg').replace('{{ .Token }}',code));
    if (await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth||!document.images[0].naturalWidth)) throw Error('Layout or image error at '+width);
    if(width!==320) await page.screenshot({path:file(width===620?'desktop.png':'mobile.png'),fullPage:true});
  }
} finally { await browser.close(); }
