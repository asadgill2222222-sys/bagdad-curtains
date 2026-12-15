import { dependency } from './dependencies.mjs';
const { chromium } = (await dependency('playwright-core')).default;
import {spawnSync} from 'node:child_process';
import {rm, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {serve, pages, executablePath, root, captureDir, decodeHero} from './server.mjs';

const temp = await captureDir('brightness');
const {server, origin} = await serve();
const rows = [];
let browser;
try {
  browser = await chromium.launch({timeout:1800000,executablePath, args:['--no-sandbox']});
  for (const route of pages) for (const width of [360,390,430,768,1280,1440,1920]) {
    const page = await browser.newPage({viewport:{width,height:({768:1024,1280:800,1440:900,1920:1080})[width] || 844}, reducedMotion:'reduce'});
    page.setDefaultTimeout(1800000);
    await page.goto(origin+'/'+route);
    await page.evaluate(decodeHero);
    const clip = await page.evaluate(() => {
      for (const el of document.querySelectorAll('.hero,.hero picture,.hero img')) {
        const s=getComputedStyle(el);
        if (s.filter!=='none'||s.opacity!=='1'||s.mixBlendMode!=='normal') throw Error('Image compositing on '+el.tagName);
      }
      const y=Math.ceil(document.querySelector('header').getBoundingClientRect().bottom);
      return {x:0,y,width:innerWidth,height:Math.floor(document.querySelector('.hero-copy').getBoundingClientRect().top)-y};
    });
    if (clip.height < 200 || clip.y>80) throw Error('Insufficient clear area');
    await page.screenshot({clip,path:path.join(temp,'render.png')});
    // Use the decoded file alone at the same size and crop, without any page overlays.
    await page.evaluate(async () => {
      const hero = document.querySelector('.hero img');
      const photo = new Image();
      photo.src = hero.currentSrc;
      await photo.decode();
      const style = getComputedStyle(hero);
      const {width, height} = hero.getBoundingClientRect();
      Object.assign(photo.style, {
        width: width+'px', height: height+'px', objectFit: style.objectFit,
        objectPosition: style.objectPosition, webkitBoxReflect: style.webkitBoxReflect
      });
      document.body.replaceChildren(photo);
    });
    await page.screenshot({clip,path:path.join(temp,'original.png')});
    const sample=spawnSync('python3',['-c',`
from PIL import Image
import numpy as np,sys
def mean(name):
    rgb=np.asarray(Image.open(sys.argv[1]+'/'+name+'.png').convert('RGB'))/255
    return (np.where(rgb<=.04045,rgb/12.92,((rgb+.055)/1.055)**2.4) @ [.2126,.7152,.0722]).mean()
assert np.array_equal(np.asarray(Image.open(sys.argv[1]+'/render.png')),np.asarray(Image.open(sys.argv[1]+'/original.png')))
a,b=mean('render'),mean('original')
print(a,b,abs(a-b)/b*100)
`,temp],{encoding:'utf8',env:{...process.env,OPENBLAS_NUM_THREADS:'1'}});
    if(sample.status!==0) throw Error(route+' at '+width+'px: '+sample.stderr);
    rows.push([route,width,clip.y,clip.y+clip.height,...sample.stdout.trim().split(' ').map(Number)]);
    await page.close();
  }
} finally {await browser?.close();server.close();await rm(temp,{recursive:true,force:true});}
const worst=rows.reduce((a,b)=>a[6]>b[6]?a:b);
const summary='Maximum mean luminance difference '+worst[6].toFixed(3)+'% ('+worst[0]+', '+worst[1]+'px).';
await writeFile(path.join(root, 'hero-brightness.md'),['# Hero brightness','',summary,'','Each decoded image was checked against the active WebP preload. Full-width band from header bottom to copy top, excluding the navbar and lower copy gradient. Linear sRGB relative luminance. Reference shows the same decoded photo and crop in isolation. Hero, picture and image computed styles verified at opacity 1, filter none and normal blending.','','| Page | Width | Start y | End y (exclusive) | Render | Reference | Difference % |','|---|---:|---:|---:|---:|---:|---:|',...rows.map(r=>'| '+r.map((v,i)=>i>=4?v.toFixed(5):v).join(' | ')+' |'),''].join('\n'));
console.log(summary);
if(worst[6]!==0) process.exitCode=1;
