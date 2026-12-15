import path from 'node:path';
import { readFile, readdir } from 'node:fs/promises';
import { dependency } from './dependencies.mjs';
import { inspectContrast } from './contrast-render.mjs';
const { chromium } = (await dependency('playwright-core')).default;
import { pages, serve, mobile, executablePath, root, decodeHero } from './server.mjs';

const widths = [360,390,430];
const files = [...pages, '404.html'];
const read = file => readFile(path.join(root, file), 'utf8');
const home = await read('index.html');
const site = new URL(home.match(/<link rel="canonical" href="([^"]+)"/)[1]).origin;
const robots = await read('robots.txt');
const locations = [...(await read('sitemap.xml')).matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
if (!/^https?:/.test(site) || !/^User-agent: \*$/m.test(robots) || !/^Allow: \/$/m.test(robots) ||
    robots.match(/^Sitemap: (\S+)$/m)?.[1] !== site + '/sitemap.xml' || locations.length !== pages.length ||
    pages.some(file => !locations.includes(site + '/' + (file === 'index.html' ? '' : file)))) {
  throw Error('Inconsistent site origin or sitemap routes');
}
const descriptions = new Set();
const issues = [];
const imageFiles = new Set(await readdir(path.join(root, 'images')));
const referenced = new Set();
const banned = [
  /aed|per day|daily rate|monthly rate|same[ -]day|24\/7|licen[cs]e|permit|certified|accredited|guarantee|warranty|award|no\. 1|best in|leading|our work|ves\u0061ge/i,
  /flooring|tint|motori[sz]ed|wallpaper|blackout|curtain rail|1989|bespoke|bagdad\u0064ecor|decor services|dhs|discount|offer/i,
  /\d[\d,.]*\s*(?:google\s+)?reviews?\b|\breviews?\s*[:(–-]?\s*\d|reviewCount|ratingCount/i,
  /openingHours|\b(?:[01]?\d|2[0-3]):[0-5]\d\b|\b(?:1[0-2]|0?[1-9])\s*[ap]\.?m\.?\b|\b(?:open|closed)\s+(?:daily|every day|from \d)/i,
];
function scanCopy(file, content) {
  const text = content.replace(/\s+/g,' ');
  for (const pattern of banned) {
    const hit = text.match(pattern);
    if (hit) issues.push(file + ' disallowed content "' + hit[0] + '"');
  }
  if (/[\p{Script=Arabic}\u0600-\u06ff]/u.test(content)) issues.push(file + ' must be English only');
}
for (const file of [...files,'site.js','site.css']) {
  const source = await read(file);
  const html = file.endsWith('.html');
  const copy = html ? source.replace(/\s(?:href|src|(?:image)?srcset)\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi,'') : source;
  scanCopy(file, copy);
  if (!html && /(?:\b4\.9\b|ratingValue|aggregateRating|[★☆])/i.test(copy)) {
    issues.push(file + ' rating outside the closing section');
  }
  if (/instagram\.com|facebook\.com|tiktok|bagdad\u0064ecor|[\p{Script=Arabic}\u0600-\u06ff]/iu.test(source)) {
    issues.push(file + ' forbidden link or character');
  }
  if (/tel:(?!\+971529495448(?![\d-]))|wa\.me\/(?!971529495448\?text=)/i.test(source)) {
    issues.push(file + ' unverified contact');
  }
  for (const [,name] of source.matchAll(/images\/([\w.-]+\.[a-z\d]+)/gi)) {
    if (!imageFiles.has(name)) issues.push(file + ' missing image ' + name);
    referenced.add(name);
  }
}
for (const image of imageFiles) if (!referenced.has(image)) issues.push('Unused image ' + image);
if (issues.length) throw new Error(issues.join('\n'));
const {server, origin} = await serve();
let browser;

function inspectContents() {
  const errors = [];
  const links=[...document.querySelectorAll('#menu nav a')];
  const bound=document.querySelector('#menu picture').getBoundingClientRect().left;
  const current = links.filter(a=>a.getAttribute('aria-current')==='page');
  if (links.length !== 11 || current.length !== (document.body.classList.contains('missing') ? 0 : 1) ||
      current.some(a => a.pathname !== location.pathname)) errors.push('Menu routes or current page');
  for(const a of links){
    const range = document.createRange();
    range.selectNodeContents(a);
    const lines = [...range.getClientRects()].filter(r=>r.width>0);
    if(lines.length!==1 || lines[0].right>bound-3 || lines[0].left<0 || a.offsetHeight<44 || a.scrollWidth>a.offsetWidth+1)
      errors.push('Menu link fit '+a.textContent);
  }
  return errors;
}

function inspectLayout() {
  const errors = [];
  if (document.documentElement.scrollWidth > document.documentElement.clientWidth) errors.push('Horizontal overflow');
  const scope = document.querySelector('dialog[open]') || document.body;
  const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT);
  for (let node; (node = walker.nextNode());) {
    if (!node.textContent.trim() || node.parentElement.closest('script,style,svg')) continue;
    const range = document.createRange();
    range.selectNodeContents(node);
    if (range.getBoundingClientRect().height && node.parentElement.checkVisibility() &&
        parseFloat(getComputedStyle(node.parentElement).fontSize) < 16) {
      errors.push('Small text: ' + node.textContent.trim());
    }
  }
  for (const el of scope.querySelectorAll('a,button,summary,input,select,textarea')) {
    if (!el.checkVisibility({visibilityProperty:true})) continue;
    const rect = el.getBoundingClientRect();
    if (rect.width < 44 || rect.height < 44) errors.push('Small target: ' + el.outerHTML.slice(0,120));
  }
  const footer = document.querySelector('footer');
  for (const summary of footer.querySelectorAll('summary')) {
    if (summary.getBoundingClientRect().height < 56) errors.push('Small footer summary');
  }
  for (const link of footer.querySelectorAll('a')) {
    if (link.checkVisibility() && (link.scrollWidth>link.offsetWidth+1 || link.getBoundingClientRect().right>innerWidth || link.offsetHeight>55)) errors.push('Wrapped or clipped footer link');
    if (getComputedStyle(link).textDecorationLine.includes('underline')) errors.push('Footer underline at rest');
  }
  if (footer.querySelector('.big').scrollWidth > footer.querySelector('.big').clientWidth + 1) errors.push('Wordmark overflow');
  return errors;
}

async function inspectReferences({servicePage, site, pages}) {
  const errors = [];
  const urls = new Set();
  const missing = location.pathname === '/404.html';
  const canonical = site + (location.pathname === '/index.html' ? '/' : location.pathname);
  const links = document.querySelectorAll('link[rel=canonical]');
  if (links.length !== 1 || links[0]?.getAttribute('href') !== canonical) errors.push('Invalid canonical URL');
  if (missing !== !!document.querySelector('meta[name=robots][content*=noindex]')) errors.push('Indexing directive');
  if (missing && !document.querySelector('.hero a[href="/"]')) errors.push('Missing return link');
  function meta(key, expected) {
    const attr = key.startsWith('og:') ? 'property' : 'name';
    const tags = document.querySelectorAll('meta[' + attr + '="' + key + '"]');
    const value = tags[0]?.content;
    if (tags.length !== 1 || !value?.trim() || (expected !== undefined && value !== expected)) errors.push('Invalid ' + key);
    return value;
  }
  const description = meta('description');
  meta('theme-color', getComputedStyle(document.documentElement).getPropertyValue('--bottle').trim());
  meta('og:type', 'website');
  meta('og:site_name', 'Bagdad Curtains & Decorations');
  meta('og:url', canonical);
  meta('og:image:width', '1200');
  meta('og:image:height', '630');
  meta('og:image:alt');
  meta('twitter:card', 'summary_large_image');
  for (const name of ['og:', 'twitter:']) {
    meta(name + 'title', document.title);
    meta(name + 'description', description);
    meta(name + 'image', site + '/images/whatsapp-preview.jpg');
  }
  const tel = 'tel:+971529495448';
  const pin = 'https://www.google.com/maps/search/?api=1&query=Bagdad%20Curtains%20%26%20Decorations&query_place_id=ChIJXdwvalFx9j4RdXionMtNsI8';
  const route = location.pathname.slice(1).replace(/\.html$/, '') || 'index';
  const topics = {
    '404':'the interiors',
    index:'the interiors on your Home page',services:'the options on your Services page',
    'how-it-works':'the steps on your How it works page',
    'style-inspiration':'a room on your Style inspiration page',about:'the shop on your About page',
    faq:'something on your FAQ & enquiries page', contact:'visiting the shop on your Contact page'
  };
  const topic=servicePage?document.querySelector('h1').textContent.trim():topics[route];
  const message = "Hello Bagdad Curtains & Decorations, I'd like to ask about " + topic + '.';
  const address = "https://wa.me/971529495448?text=" + encodeURIComponent(message).replaceAll("'",'%27');
  const calls=[...document.querySelectorAll('a[href^="tel:"]')];
  if(calls.length<2 || calls.some(call=>call.href!==tel || !call.textContent.includes('052 949 5448'))) errors.push('Wrong phone number');
  for(const a of document.querySelectorAll('a[href*="wa.me"]')) {
    if(a.href!==address || new URL(a.href).searchParams.get('text')!==message) errors.push('WhatsApp number or message on '+route);
  }
  if(document.querySelector('[lang="ar"],[dir="rtl"]') || /[\u0600-\u06ff]/.test(document.documentElement.outerHTML)) errors.push('Expected English only');
  function checkReference(value, base, isLink = false) {
    let url;
    try {
      url = new URL(value, base);
    } catch {
      errors.push('Invalid URL ' + value);
      return;
    }
    if (missing && base === document.baseURI && !/^(?:\/|#|https?:\/\/|tel:)/.test(value)) errors.push('Relative 404 URL ' + value);
    if (url.protocol === 'tel:' && value !== tel) errors.push('Wrong phone link');
    if (/wa\.me/i.test(value) && value !== address) errors.push('Wrong chat link');
    if (/instagram\.com|facebook\.com|tiktok|bagdad\u0064ecor/i.test(url.hostname)) errors.push('Unapproved domain');
    if (url.origin === site) url = new URL(url.pathname + url.search + url.hash, location.origin);
    if (isLink && url.origin !== location.origin && ![tel,pin,address].includes(url.href)) errors.push('Unverified link '+value);
    if (url.origin === location.origin) urls.add(url.href);
    else if (!isLink && !['data:', 'blob:'].includes(url.protocol)) errors.push('Remote asset ' + value);
  }
  for (const el of document.querySelectorAll('[src],[href],[srcset],[imagesrcset],meta[property="og:image"],meta[property="og:url"],meta[name="twitter:image"]')) {
    for (const key of ['src','href','srcset','imagesrcset','content']) {
      const value = el.getAttribute(key);
      if (!value) continue;
      const items = key.endsWith('srcset') ? value.split(',').map(item => item.trim().split(/\s+/)[0]) : [value];
      for (const item of items) checkReference(item, document.baseURI, el.tagName === 'A');
    }
  }
  const visitedSheets = new Set();
  function inspectSheet(sheet) {
    if (visitedSheets.has(sheet)) return;
    visitedSheets.add(sheet);
    const base = sheet.href || document.baseURI;
    for (const rule of sheet.cssRules) {
      for (const match of rule.cssText.matchAll(/url\(\s*["']?([^"')]+?)["']?\s*\)/gi)) checkReference(match[1], base);
      if (rule.styleSheet) inspectSheet(rule.styleSheet);
    }
  }
  for (const sheet of document.styleSheets) inspectSheet(sheet);
  if (!missing) for(const el of document.querySelectorAll('.hero-copy,.hero-copy *:not(svg,path),header,header a,header button.toggle')){
    const style=getComputedStyle(el);
    if(style.backgroundColor!=='rgba(0, 0, 0, 0)' || style.backgroundImage!=='none' || style.boxShadow!=='none' || style.borderStyle!=='none') errors.push('Box behind '+el.tagName);
  }
  const floating = document.querySelector('a.float[hidden][inert]');
  if (!floating || floating.tagName!=='A' || document.querySelectorAll('.float').length!==1 || floating.getAttribute('href')!==address ||
      floating.getAttribute('aria-label')!=='Chat with Bagdad Curtains & Decorations on WhatsApp' ||
      !floating.querySelector('svg path') || floating.querySelector('button') ||
      floating.href !== document.querySelector('.closing .primary')?.href) errors.push('Floating WhatsApp anchor');
  if(!document.querySelector('.closing .call') || document.querySelector('.closing .call').href!==tel ||
      !document.querySelector('.closing').innerText.includes('Opening times are confirmed on WhatsApp.')) errors.push('Missing contact information');
  if(!document.querySelector('footer .footbar a[href="tel:+971529495448"]') || document.querySelector('form')) errors.push('Footer number or form');
  const preloads = [...document.querySelectorAll('link[rel=preload][as=image]')];
  const sources = [...document.querySelectorAll('.hero source, .hero img')];
  if (preloads.length !== sources.length || preloads.filter(link => matchMedia(link.media || 'all').matches).length !== (missing ? 0 : 1)) {
    errors.push('Incorrect number of hero preloads');
  }
  for (const source of sources) {
    if (!preloads.some(link => link.fetchPriority === 'high' && link.type === 'image/webp' &&
        link.imageSrcset === source.srcset && link.imageSizes === source.sizes &&
        (!source.media || link.media === source.media))) errors.push('Mismatched hero preload');
  }
  const fonts = [...document.querySelectorAll('link[rel=preload][as=font][type="font/woff2"][crossorigin]')];
  if (fonts.length !== 2 || !['body','display'].every(face =>
    fonts.some(link => link.href === location.origin + '/fonts/' + face + '.woff2')) ||
    [...document.fonts].some(font => font.display !== 'swap' || font.status !== 'loaded')) errors.push('Font loading');
  if (document.styleSheets.length !== 1 || !document.querySelector('link[rel=stylesheet][href$="site.css"]') ||
      !document.querySelector('script[defer][src$="site.js"]') || document.querySelector('script[src]:not([defer])')) errors.push('CSS or script loading');
  if (document.querySelector('.hero :is(button,.primary,a[href^="tel:"],a[href^="https:"])')) errors.push('Unexpected hero action');
  if (document.querySelectorAll('.hero h1').length!==1 || document.querySelectorAll('.hero p').length!==1) errors.push('Hero structure');
  if (!document.querySelector('button.toggle[aria-controls="menu"][aria-expanded="false"][aria-label="Open menu"]') || !document.querySelector('dialog#menu')) errors.push('Menu contract');
  if (route==='how-it-works' && document.querySelectorAll('.step').length!==8) errors.push('Project sequence');
  if (route==='faq' && document.querySelectorAll('main details').length!==9) errors.push('Missing questions');
  const mark = '4.9 on Google';
  const rating = [...document.querySelectorAll('.closing p')].filter(el => el.textContent === mark);
  const attributes = [...document.querySelectorAll('*')].flatMap(el => [...el.attributes]
    .filter(a => /^(?:alt|aria-.+|title|content|data-.*alt)$/i.test(a.name)).map(a => a.value));
  const body = document.body.cloneNode(true);
  body.querySelectorAll('script,style,svg').forEach(el => el.remove());
  const text = body.textContent;
  const copy = [text, document.title, ...attributes, ...[...document.querySelectorAll('script[type="application/ld+json"]')].map(s=>s.textContent)].join('\n');
  if (rating.length !== 1 || rating[0].childElementCount || !rating[0].checkVisibility() ||
      copy.split(mark).length !== 2 || /\d+\.\d+|[★☆]|ratingValue|aggregateRating|\d\s*(?:stars?|\/\s*5)/i.test(copy.replace(mark,''))) {
    errors.push('Rating must appear once, as plain closing text');
  }
  const withoutPhone = (text + '\n' + document.body.innerText).replaceAll('052 949 5448', '');
  if (/(?:^|\D)\d{4}(?!\d)/.test(withoutPhone)) errors.push('Year in page text');
  if (/(?:\d[ \t().+-]*){7,}/.test(copy.replaceAll('052 949 5448','').replaceAll('+971529495448',''))) errors.push('Unverified phone number');
  const primary = document.querySelector('.closing a.primary');
  if(!primary || primary.href!==address || !primary.textContent.includes('WhatsApp')) errors.push('Missing primary chat');
  const mapLinks = [...document.querySelectorAll('.closing a')].filter(link => link.hostname === 'www.google.com');
  if (!primary || !['Open in Google Maps','Read our reviews on Google'].every(label => mapLinks.some(link => link.textContent === label))) errors.push('Missing contact details');

  for(const el of document.querySelectorAll('footer summary')) if(el.getBoundingClientRect().height<44) errors.push('Small footer summary');
  for(const el of document.querySelectorAll('footer a')) if(getComputedStyle(el).textDecorationLine.includes('underline')) errors.push('Footer underline at rest');
  if(!document.querySelector('footer .big[aria-hidden="true"]')) errors.push('Missing decorative wordmark');
  const heroHeight = document.querySelector('.hero').getBoundingClientRect().height;
  if(!missing && (route==='index' ? Math.abs(heroHeight-innerHeight)>1 : Math.abs(heroHeight-Math.max(520,.78*innerHeight))>1)) errors.push('Hero height');
  if(route==='services' && document.querySelectorAll('.catalogue .entry img').length!==4) errors.push('Service images');
  const menuRoutes = [...document.querySelectorAll('#menu nav a')].map(a=>a.pathname.slice(1) || 'index.html');
  if(menuRoutes.join()!==pages.join()) errors.push('Menu routes');
  for (const el of document.querySelectorAll('picture source,img')) {
    if (!el.sizes || /\bauto\b/i.test(el.sizes) || !el.srcset.split(',').every(src=>/\.webp\s+\d+w$/i.test(src.trim()))) {
      errors.push('Image sizes or candidates');
    }
  }
  for(const image of document.images){
    const hero=!!image.closest('.hero');
    if(!image.closest('picture') || !image.src.endsWith('.webp') || !image.alt.trim() ||
        !(+image.getAttribute('width') > 0) || !(+image.getAttribute('height') > 0)) errors.push('Incomplete image metadata');
    if(hero ? image.loading==='lazy'||image.fetchPriority!=='high' : image.loading!=='lazy'||image.decoding!=='async') errors.push('Image loading');
  }
  for(const el of document.querySelectorAll('.step picture')) {
    const r=el.getBoundingClientRect();
    if(el.closest('.step').querySelector('.caption').getBoundingClientRect().top < r.bottom-1) errors.push('Portrait must precede step copy');
    if(Math.abs(r.width/r.height-.8)>.015) errors.push('Step image aspect ratio');
  }
  if (servicePage) {
    for (const selector of ['.story','.included','.journey','.finishing','.audience','.faq-section','.enquiry','.closing']) {
      if (!document.querySelector(selector)) errors.push('Missing ' + selector);
    }
    if (document.querySelectorAll('.step').length !== (route==='services/custom-curtains'?4:3) || document.querySelectorAll('.faq-section details').length !== 5 || document.querySelectorAll('.included li').length !== 3 || document.querySelectorAll('.reel li').length!==3) errors.push('Incomplete service sections');
    if (![...document.querySelectorAll('h2')].some(h => h.textContent === 'Who it’s for')) errors.push('Missing audience');
    const action = document.querySelector('.enquiry a');
    if (action?.href!==address || !action.textContent.includes('WhatsApp')) errors.push('Service booking action');
  }
  await Promise.all([...urls].map(async href => {
    const url = new URL(href);
    try {
      const response = await fetch(url, {method:url.hash ? 'GET' : 'HEAD'});
      if (!response.ok) {
        errors.push('Missing ' + href);
      } else if (url.hash) {
        const html = new DOMParser().parseFromString(await response.text(), 'text/html');
        if (!html.getElementById(decodeURIComponent(url.hash.slice(1)))) errors.push('Missing fragment ' + href);
      }
    } catch (error) {
      errors.push('Cannot check ' + href + ' (' + error.message + ')');
    }
  }));
  return {errors, copy, description};
}

async function inspectDetails(page, report, servicePage) {
  const details = await page.locator('details').all();
  if (servicePage && !details.length) report('Missing service FAQs');
  for (const item of details) {
    const summary = item.locator(':scope > summary');
    const name = await summary.textContent();
    const wasOpen = await item.evaluate(el => el.open);
    await summary.focus();
    await page.keyboard.press('Enter');
    if (await item.evaluate(el => el.open) === wasOpen) report('Enter failed on ' + name);
    await page.keyboard.press('Space');
    if (await item.evaluate(el => el.open) !== wasOpen) report('Space failed on ' + name);
  }
}

try {
  for (const [route,file,code] of [['/', 'index.html', 200], ['/missing/nested/page/', '404.html', 404]]) {
    const response = await fetch(origin + route);
    if (response.status !== code || await response.text() !== await read(file)) {
      issues.push('Wrong response for ' + route);
    }
  }
  browser = await chromium.launch({executablePath,args:['--no-sandbox']});
  const nested = await browser.newPage({...mobile(390), reducedMotion:'reduce'});
  nested.on('pageerror', error => issues.push('Nested 404: ' + error.message));
  nested.on('response', response => {
    if (response.request().resourceType() !== 'document' && !response.ok()) {
      issues.push('Missing 404 asset ' + response.url());
    }
  });
  const notFound = await nested.goto(origin + '/missing/nested/page/');
  if (notFound.status() !== 404 || !await nested.locator('body.missing .hero h1').isVisible()) {
    issues.push('Nested 404 page did not render');
  }
  await nested.locator('.toggle').click();
  await nested.locator('#menu img').evaluate(img => img.decode());
  await nested.keyboard.press('Escape');
  await nested.locator('.hero a[href="/"]').click();
  await nested.waitForURL(origin + '/');
  await nested.evaluate(decodeHero);
  await nested.close();
  // Decode the entire candidate set, including sizes outside the phone viewports.
  const assets = await browser.newPage();
  await assets.goto(origin + '/');
  const failures = await assets.evaluate(async names => {
    const failed = [];
    for (const name of names) {
      const img = new Image();
      img.src = '/images/' + name;
      try {
        await img.decode();
        if (name === 'whatsapp-preview.jpg') {
          const response = await fetch(img.src);
          if (response.headers.get('content-type') !== 'image/jpeg' || (await response.blob()).size >= 300000 ||
              img.naturalWidth !== 1200 || img.naturalHeight !== 630) failed.push('Incorrect sharing preview');
        } else if (img.naturalWidth !== Number(name.match(/-(\d+)\.webp$/)?.[1])) failed.push('Image width ' + name);
      } catch { failed.push('Cannot decode ' + name); }
    }
    return failed;
  }, [...imageFiles]);
  issues.push(...failures);
  await assets.close();
  for (const file of files) {
    const route = '/' + file;
    const servicePage = file.startsWith('services/');
    for (const width of widths) {
      const page = await browser.newPage(mobile(width));
      const report = message => issues.push(route + ' ' + width + ': ' + message);
      page.on('pageerror', error => report(error.message));
      page.on('console', msg => { if (msg.type() === 'error') report(msg.text()); });
      page.on('requestfailed', request => report('Failed request ' + request.url() + ' ' + request.failure()?.errorText));
      page.on('response', response => { if (response.status() >= 400) report(response.status() + ' ' + response.url()); });
      page.on('request', request => { if (new URL(request.url()).origin !== origin) report('Remote request ' + request.url()); });
      await page.goto(origin + route);
      await page.evaluate(() => document.fonts.ready);
      if (file !== '404.html') await page.evaluate(decodeHero);
      (await page.evaluate(inspectLayout)).forEach(report);
      const {errors, copy, description} = await page.evaluate(inspectReferences, {servicePage,site,pages});
      errors.forEach(report);
      scanCopy(file, copy);
      if (width === widths[0]) {
        if (descriptions.has(description)) report('Duplicate page description');
        descriptions.add(description);
      }
      (await page.evaluate(inspectContrast)).forEach(report);
      {
        for(const disclosure of await page.locator('details').all()) {
          const original = await disclosure.evaluate(el=>{const open=el.open;el.open=true;return open;});
          (await page.evaluate(inspectLayout)).forEach(report);
          (await page.evaluate(inspectContrast)).forEach(report);
          await disclosure.evaluate((el,open)=>el.open=open, original);
        }
      }
      const floating = page.locator('.float');
      if (await floating.isVisible() || !await floating.evaluate(el => el.inert)) report('Floating link active at the hero');
      if (file==='index.html') {
        await page.locator('.hero a[href="#story"]').click();
        await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
        if (!(await floating.isVisible()) || !await page.locator('header.past-hero').count()) report('Story link left hero in view');
      }
      await page.evaluate(() => scrollTo(0, document.querySelector('.hero').offsetHeight - 18));
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
      if (await floating.isVisible() || !await floating.evaluate(el => el.inert)) report('Link active before hero fully out');
      await page.evaluate(() => scrollTo(0, document.querySelector('.hero').offsetHeight + 10));
      await floating.waitFor({state:'visible'});
      if (await floating.evaluate(el => el.inert || el.tagName!=='A' || el.offsetWidth < 44 || el.offsetHeight < 44 || !document.querySelector('header.past-hero') || !el.href.startsWith('https://wa.me/971529495448?text=') || el.href!==document.querySelector('.closing .primary').href || el.getBoundingClientRect().bottom>innerHeight-12 || el.getBoundingClientRect().right>innerWidth-12)) report('Invalid floating link or header after hero');
      if (width===390) {
        await page.emulateMedia({reducedMotion:'reduce'});
        if (file==='index.html') {
          const choices=await page.locator('.choices details').all();
          if(choices.length!==4)report('Missing services');
          for(const option of choices) {
            if(!await option.evaluate(el=>el.open)) await option.locator('summary').click();
            const link=option.locator('a');
            if(!await option.locator('img').isVisible() || !await link.isVisible()) report('Service photo or action hidden');
            await link.focus();
            if(!await link.evaluate(el=>el.matches(':focus') && el.pathname.startsWith('/services/'))) report('Service link');
          }
        }
        if (file==='style-inspiration.html') {
          const zoom=page.getByRole('button',{name:'Enlarge image 1'});
          await zoom.click();
          (await page.evaluate(inspectLayout)).forEach(report);
          (await page.evaluate(inspectContrast)).forEach(report);
          await page.keyboard.press('ArrowRight');
          if (await page.locator('#album picture').getAttribute('data-image')!=='svc-interior') report('Album arrow');
          await page.getByRole('button',{name:'Previous image'}).click();
          if (await page.locator('#album picture').getAttribute('data-image')!=='gallery-2') report('Album button');
          await page.keyboard.press('Escape');
          await page.waitForFunction(()=>document.querySelectorAll('.gallery picture').length===5 && document.activeElement===document.querySelector('.zoom'));
        }
      }
      if (servicePage && width===390) {
        await page.getByRole('button',{name:'Next detail'}).click();
        await page.waitForFunction(()=>document.querySelector('.reel').scrollLeft>100);
        await page.getByRole('button',{name:'Previous detail'}).click();
        await page.waitForFunction(()=>document.querySelector('.reel').scrollLeft<2);
      }
      await page.evaluate(()=>scrollTo(0,0));
      await floating.waitFor({state:'hidden'});
      if (!await floating.evaluate(el=>el.inert)) report('Floating link not inert on return');
      await page.locator('.closing .primary').evaluate(el => el.scrollIntoView({
        block:document.body.classList.contains('missing') ? 'start' : 'center', behavior:'instant'
      }));
      await floating.waitFor({state:'visible'});
      await inspectDetails(page, report, servicePage);
      await page.evaluate(()=>scrollTo(0,0));
      await floating.waitFor({state:'hidden'});
      const toggle = page.getByRole('button',{name:'Open menu'});
      await toggle.click();
      if (!await page.getByRole('dialog').isVisible() || await toggle.getAttribute('aria-expanded') !== 'true') report('Menu failed to open');
      (await page.evaluate(inspectContents)).forEach(report);
      (await page.evaluate(inspectLayout)).forEach(report);
      (await page.evaluate(inspectContrast)).forEach(report);
      const menuItems=page.locator('#menu a,#menu button');
      await menuItems.last().focus();
      await page.keyboard.press('Tab');
      if(!await menuItems.first().evaluate(el=>el===document.activeElement)) report('Tab escaped menu');
      await page.keyboard.press('Shift+Tab');
      if(!await menuItems.last().evaluate(el=>el===document.activeElement)) report('Shift+Tab escaped menu');
      await page.keyboard.press('Escape');
      await page.waitForFunction(() => !document.querySelector('dialog[open]') && document.activeElement === document.querySelector('.toggle'));
      await page.close();
    }
    for(const width of [768,1280]) {
      const page = await browser.newPage({viewport:{width,height:900}});
      await page.goto(origin + route);
      await page.evaluate(()=>document.fonts.ready);
      if (file !== '404.html') await page.evaluate(decodeHero);
      const errors = await page.evaluate(()=>{
        const failures=[];
        if (document.documentElement.scrollWidth>innerWidth) failures.push('Overflow');
        const visible = document.querySelector('footer .columns');
        if (document.querySelector('footer .big').scrollWidth>document.querySelector('footer .big').clientWidth+1) failures.push('Desktop wordmark width');
        if (visible.querySelectorAll(':scope > div').length!==3 || !visible.offsetHeight || document.querySelector('footer .compact').offsetHeight) failures.push('Desktop footer');
        for(const p of visible.querySelectorAll('p')) {
          const style=getComputedStyle(p);
          if(style.textTransform!=='uppercase' || style.letterSpacing!=='normal' || parseFloat(style.fontSize)<16) failures.push('Footer column headings');
        }
        for(const a of visible.querySelectorAll('a')) if(a.offsetHeight<44 || a.offsetWidth<44 || a.getBoundingClientRect().right>innerWidth+1 || getComputedStyle(a).textDecorationLine!=='none' || a.scrollWidth>a.offsetWidth+1) failures.push('Footer links');
        for(const [i,step] of [...document.querySelectorAll('.step')].entries()) {
          const img = step.querySelector('picture').getBoundingClientRect();
          const label = step.querySelector('.caption').getBoundingClientRect();
          if (Math.abs(img.width/img.height-.8)>.015 || (img.left<label.left)!==(i%2===0)) failures.push('Step layout');
        }
        return failures;
      });
      (await page.evaluate(inspectContrast)).forEach(reportError=>errors.push(reportError));
      if(width===1280 && file==='index.html') {
        if(await page.locator('.service-view a').count()!==4) errors.push('Home service count');
        if(await page.locator('.preview img').count()!==4) errors.push('Home service images');
      }
      issues.push(...errors.map(e=>route+' '+width+': '+e));
      await page.close();
    }
    if (servicePage) {
      const page = await browser.newPage({...mobile(390), javaScriptEnabled:false});
      await page.goto(origin + route);
      await inspectDetails(page, message => issues.push(route + ' without JavaScript: ' + message), true);
      await page.close();
    }
    console.log(route, widths.join('/'));
  }
  const contents = await browser.newPage({reducedMotion:'reduce'});
  await contents.goto(origin+'/index.html');
  await contents.evaluate(()=>document.fonts.ready);
  await contents.locator('button.toggle').click();
  for (const [width,height] of [[320,844],[360,920],[390,1080],[430,1120],[768,1024],[820,1180],[1280,800]]) {
    await contents.setViewportSize({width,height});
    for (const err of await contents.evaluate(inspectContents)) issues.push(width+'×'+height+' '+err);
  }
  await contents.close();
} finally {
  await browser?.close();
  server.close();
}
console.log(issues.length ? issues.join('\n') : 'ALL OK at 360/390/430 on all ' + files.length + ' pages including 404. Verified metadata, copy, contacts, links, images, layout, contrast, menus, focus, footer and chat visibility.');
process.exitCode = issues.length ? 1 : 0;
