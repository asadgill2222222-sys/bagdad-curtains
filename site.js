'use strict';
const one = (selector, parent=document) => parent.querySelector(selector);
const all = (selector, parent=document) => [...parent.querySelectorAll(selector)];
const cover = one('.hero');
const chat = one('.float');
const header = one('header');
const wide = matchMedia('(min-width:768px)');
const quiet = matchMedia('(prefers-reduced-motion:reduce)');

const coverObserver = new IntersectionObserver(([entry]) => {
  const out = entry.boundingClientRect.bottom <= 0;
  header.classList.toggle('past-hero',out);
  if (chat) chat.hidden = chat.inert = !out;
},{threshold:[0,.001]});
coverObserver.observe(cover);
const alternative = one('[data-wide-alt]',cover);
if (alternative) {
  const swapAlt = () => one('img',cover).alt = wide.matches ? alternative.dataset.wideAlt : alternative.parentElement.dataset.alt;
  wide.addEventListener('change',swapAlt);
  swapAlt();
}

function setupDialog(element,cleanup) {
  const close = one('.dismiss',element);
  let trigger;
  close.addEventListener('click',()=>element.close());
  element.addEventListener('close',()=>{
    cleanup?.();
    trigger.setAttribute('aria-expanded','false');
    trigger.focus({preventScroll:true});
  });
  element.addEventListener('keydown',event=>{
    if (event.key !== 'Tab') return;
    const targets = all('a,button:not(:disabled)',element);
    const [first,last] = [targets[0],targets.at(-1)];
    if (event.target !== (event.shiftKey ? first : last)) return;
    event.preventDefault();
    (event.shiftKey ? last : first).focus();
  });
  return button=>{
    trigger = button;
    trigger.setAttribute('aria-expanded','true');
    element.showModal();
    element.scrollTop = 0;
    close.focus({preventScroll:true});
  };
}

const openMenu = setupDialog(one('#menu'));
one('.toggle').addEventListener('click',event=>openMenu(event.currentTarget));

const reel = one('.reel');
if (reel) {
  const controls = one('.paging');
  const prev = one('.prev',controls);
  const next = one('.next',controls);
  const measure = () => {
    const {scrollLeft,scrollWidth,clientWidth} = reel;
    controls.hidden = scrollWidth <= clientWidth + 1;
    prev.disabled = scrollLeft < 2;
    next.disabled = scrollLeft + clientWidth >= scrollWidth - 2;
    reel.tabIndex = controls.hidden ? -1 : 0;
  };
  const advance = direction => {
    const [a,b] = reel.children;
    reel.scrollBy({left:direction*(b.offsetLeft-a.offsetLeft),behavior:quiet.matches?'instant':'smooth'});
  };
  prev.addEventListener('click',()=>advance(-1));
  next.addEventListener('click',()=>advance(1));
  reel.addEventListener('scroll',measure,{passive:true});
  new ResizeObserver(measure).observe(reel);
}

// The enlarged view borrows the original picture and returns it to its caption.
const album = one('#album');
if (album) {
  const figures = all('.gallery figure');
  const view = one('.view',album);
  const caption = one('p',album);
  let current = 0;
  function returnPhoto() {
    const img = one('img',view);
    if (!img) return;
    img.sizes = img.dataset.sizes;
    one('.mount',figures[current]).prepend(img.parentNode);
  }
  const openAlbum = setupDialog(album,returnPhoto);
  function display(index) {
    returnPhoto();
    current = (index+figures.length)%figures.length;
    const figure = figures[current];
    const img = one('img',figure);
    img.dataset.sizes = img.sizes;
    img.sizes = '100vw';
    view.append(img.parentNode);
    caption.textContent = one('figcaption',figure).textContent;
  }
  figures.forEach((figure,i)=>{
    const zoom = one('button',figure);
    zoom.hidden = false;
    zoom.addEventListener('click',()=>{ display(i); openAlbum(zoom); });
  });
  for (const [direction,cls,key] of [[-1,'.prev','ArrowLeft'],[1,'.next','ArrowRight']]) {
    const move = () => display(current+direction);
    one(cls,album).addEventListener('click',move);
    album.addEventListener('keydown',event=>{ if (event.key===key) move(); });
  }
}

all('.choices details').forEach(option=>{
  option.addEventListener('toggle',()=>{
    if (!option.open || wide.matches) return;
    if (option.getBoundingClientRect().top < header.offsetHeight) option.scrollIntoView({block:'start'});
  });
});
