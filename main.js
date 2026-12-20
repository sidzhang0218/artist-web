// YouTube may not publish a maximum-resolution thumbnail for every video.
document.querySelectorAll('.video-thumbnail').forEach(image => {
  const fallback = () => {
    if (!image.dataset.fallbackUsed) {
      image.dataset.fallbackUsed = 'true';
      image.src = image.dataset.fallback;
    } else {
      image.hidden = true;
      image.closest('.video-link').classList.add('thumbnail-unavailable');
    }
  };
  image.addEventListener('error', fallback);
  image.addEventListener('load', () => {
    if (image.naturalWidth <= 120 && !image.dataset.fallbackUsed) fallback();
  });
  if (image.complete) {
    if (!image.naturalWidth) fallback();
    else if (image.naturalWidth <= 120 && !image.dataset.fallbackUsed) fallback();
  }
});
const slides = [...document.querySelectorAll('.slide')];
const categories = ['painting', 'sculpture', 'videophotography'];
const names = {painting: 'Painting', sculpture: 'Sculpture', videophotography: 'Video/Photography'};
const positions = {painting: 0, sculpture: 0, videophotography: 0};
const viewer = document.querySelector('#viewer');
let category = null; // null = home page with no artwork shown
let activeSlide = null;
let transition = null;
const slideTrack = viewer.querySelector('.slides');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const sideButtons = [-1,1].map(direction => {
  const button = document.createElement('button');
  button.className = 'side-nav '+(direction < 0 ? 'side-prev' : 'side-next');
  button.type = 'button';
  button.tabIndex = -1;
  button.setAttribute('aria-label', direction < 0 ? 'Previous work' : 'Next work');
  button.innerHTML = '<span aria-hidden="true"></span>';
  button.addEventListener('click', () => { if (!swipeClickSuppressed) move(direction); });
  viewer.append(button);
  return button;
});
let swipeClickSuppressed = false;
let swipeTimer;
function stopTransition() {
  if (!transition) return;
  const {outgoing, animations} = transition;
  transition = null;
  for (const animation of animations) animation.cancel();
  if (outgoing) {
    outgoing.hidden = true;
    outgoing.inert = false;
    outgoing.removeAttribute('aria-hidden');
    outgoing.classList.remove('is-leaving');
  }
  activeSlide?.style.removeProperty('transform');
  slideTrack.classList.remove('is-sliding');
}
function slideBetween(outgoing, incoming, direction, offset = 0) {
  if (!outgoing || outgoing === incoming || reducedMotion.matches || !incoming.animate) return;
  outgoing.hidden = false;
  outgoing.inert = true;
  outgoing.setAttribute('aria-hidden', 'true');
  outgoing.classList.add('is-leaving');
  slideTrack.classList.add('is-sliding');
  const distance = direction > 0 ? 100 : -100;
  const options = {duration: 540, easing: 'cubic-bezier(.4,0,.2,1)'};
  const animations = [
    outgoing.animate([{transform:'translateX('+offset+'%)'},{transform:'translateX('+(-distance)+'%)'}], options),
    incoming.animate([{transform:'translateX('+(distance+offset)+'%)'},{transform:'translateX(0)'}], options)
  ];
  const current = {outgoing, animations};
  transition = current;
  Promise.allSettled(animations.map(animation => animation.finished)).then(() => {
    if (transition === current) stopTransition();
  });
}
const categorySlides = () => slides.filter(slide => slide.dataset.category === category);
// Match the visible artwork (object-fit: contain), not the surrounding caption
// or empty vertical letterbox. Both click zones span one half of the viewport.
function updateSideZones() {
  const stage = activeSlide?.querySelector('.image-stage');
  if (!stage) return;
  const image = stage.querySelector('img');
  const height = stage.clientHeight;
  const visibleHeight = image?.naturalWidth && image.naturalHeight && !image.hidden
    ? Math.min(height, stage.clientWidth * image.naturalHeight / image.naturalWidth)
    : height;
  viewer.style.setProperty('--side-half-width', document.documentElement.clientWidth / 2 + 'px');
  viewer.style.setProperty('--side-top', (height - visibleHeight) / 2 + 'px');
  viewer.style.setProperty('--side-height', visibleHeight + 'px');
  viewer.classList.toggle('has-video', category === 'videophotography');
  fitCaptions(stage.clientWidth, height);
}
// Align each artwork caption with the visible image width (all stages share one size).
// Keep at least 280px so text never gets cramped beside narrow portrait works.
function fitCaptions(stageWidth, stageHeight) {
  for (const slide of slides) {
    const image = slide.querySelector('.image-stage:not(.video-stage) img');
    const caption = slide.querySelector('.caption');
    if (!image || !caption || !stageWidth) continue;
    const width = image.naturalWidth && image.naturalHeight
      ? Math.min(stageWidth, stageHeight * image.naturalWidth / image.naturalHeight)
      : stageWidth;
    caption.style.maxWidth = Math.round(Math.max(width, Math.min(stageWidth, 280))) + 'px';
    // The view toggle sits at the top-right corner of the visible artwork.
    if (slide === activeSlide) viewer.style.setProperty('--art-inset', Math.max(0, (stageWidth - width) / 2) + 'px');
  }
}
window.addEventListener('resize', updateSideZones);
viewer.addEventListener('load', updateSideZones, true);
viewer.addEventListener('error', event => {
  if (activeSlide?.contains(event.target)) updateSideZones();
}, true);

function render(announce = true, direction = 0, offset = 0) {
  if (drag) clearDrag();
  stopTransition();
  const outgoing = activeSlide;
  const list = categorySlides();
  const index = positions[category];
  activeSlide = list[index];
  // Keep the address shareable without adding a history entry for each swipe.
  const hash = '#' + category + '/' + (gridMode ? 'grid' : activeSlide.dataset.slug);
  if (location.hash !== hash) history.replaceState(history.state, '', hash);
  slides.forEach(slide => { slide.hidden = slide !== activeSlide; });
  // In the grid nothing of the single view shows, so its images stay lazy until a work is opened.
  if (!gridMode) {
    const image = list[index].querySelector('img');
    if (image) { image.loading = 'eager'; image.fetchPriority = 'high'; }
    // Keep adjacent works ready for browsing in either direction.
    for (const neighbor of list.length > 1 ? [list[(index - 1 + list.length) % list.length], list[(index + 1) % list.length]] : []) {
      const neighborImage = neighbor?.querySelector('img');
      if (neighborImage) neighborImage.loading = 'eager';
    }
  }
  updateThumbs(!!direction);
  // Browsing loops: past the last work comes the first again, and before the first the last.
  sideButtons[0].disabled = sideButtons[1].disabled = list.length < 2;
  updateSideZones();
  viewer.setAttribute('aria-label', names[category]);
  document.querySelectorAll('[data-category]').forEach(link => {
    if (link.tagName !== 'A') return;
    if (link.dataset.category === category) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  if (announce) document.querySelector('#announcement').textContent = `${names[category]}, ${index + 1} of ${list.length}: ${list[index].getAttribute('aria-label')}`;
  if (direction) slideBetween(outgoing, activeSlide, direction, offset);
}
// Thumbnail strip: jump straight to a work. The current one is marked aria-current
// and scrolled into the middle of the strip (horizontal only, never the page).
const thumbButtons = [...document.querySelectorAll('.thumb')];
const thumbStrip = document.querySelector('.thumbs');
function updateThumbs(animate = false) {
  for (const item of gridItems) item.hidden = item.dataset.grid !== category;
  let current = null;
  for (const button of thumbButtons) {
    button.hidden = button.dataset.thumb !== category;
    const on = !button.hidden && Number(button.dataset.index) === positions[category];
    if (on) { button.setAttribute('aria-current', 'true'); current = button; }
    else button.removeAttribute('aria-current');
  }
  // The current thumbnail always sits centred under the artwork; the strip slides with it.
  if (current) thumbStrip.scrollTo({
    left: current.offsetLeft + current.offsetWidth / 2 - thumbStrip.clientWidth / 2,
    behavior: animate && !reducedMotion.matches ? 'smooth' : 'auto'
  });
}
// View toggle (one icon): one work at a time <-> a grid of the whole category.
// Choosing a work in the grid opens it in the single view.
const gridItems = [...document.querySelectorAll('.grid-item')];
const viewToggle = document.querySelector('.view-toggle');
// Menu: the three lines show the category links. Choosing one, Escape or a click elsewhere closes it.
const siteHeader = document.querySelector('.site-header'), menuToggle = document.querySelector('.menu-toggle');
function setMenu(open) {
  siteHeader.classList.toggle('menu-open', open);
  menuToggle.setAttribute('aria-expanded', String(open));
  menuToggle.setAttribute('aria-label', open ? 'Close menu' : 'Menu');
}
menuToggle.addEventListener('click', () => setMenu(!siteHeader.classList.contains('menu-open')));
siteHeader.querySelectorAll('nav a').forEach(link => link.addEventListener('click', () => setMenu(false)));
document.addEventListener('click', event => { if (siteHeader.classList.contains('menu-open') && !event.target.closest('.header-menu')) setMenu(false); });
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && siteHeader.classList.contains('menu-open')) { setMenu(false); menuToggle.focus(); }
});
let gridMode = false;
history.scrollRestoration = 'manual';
function setView(grid) {
  gridMode = grid;
  document.body.classList.toggle('grid-mode', grid);
  viewToggle.setAttribute('aria-label', grid ? 'Show one work at a time' : 'Show all works as a grid');
}

function openFromGrid(item) {
  // Save the grid before hiding it, while its scroll range still exists.
  history.replaceState({gridY: scrollY, selected: item.hash, width: innerWidth}, '');
  history.pushState({fromGrid: true}, '', item.hash);
  positions[category] = Number(item.dataset.index);
  setView(false);
  render();
  scrollTo({top: 0});
}
viewToggle.addEventListener('click', () => {
  if (gridMode) return openFromGrid(gridItems.find(item =>
    item.dataset.grid === category && Number(item.dataset.index) === positions[category]));
  if (history.state?.fromGrid) return history.back();
  history.pushState(null, '', '#' + category + '/grid');
  setView(true);
  render(false);
  scrollTo({top: 0});
});
for (const item of gridItems) item.addEventListener('click', event => {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  openFromGrid(item);
});
// Desktop: the mouse wheel and a click-drag scroll the strip sideways (trackpads do natively).
thumbStrip.addEventListener('wheel', event => {
  if (event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return; // ctrlKey: trackpad pinch or Ctrl+wheel zooms the page
  event.preventDefault();
  thumbStrip.scrollLeft += event.deltaY;
}, {passive: false});
let stripDrag = null, stripDragged = false;
thumbStrip.addEventListener('pointerdown', event => {
  if (event.pointerType !== 'mouse' || event.button !== 0) return;
  stripDrag = {x: event.clientX, left: thumbStrip.scrollLeft};
  stripDragged = false;
});
window.addEventListener('pointermove', event => {
  if (!stripDrag) return;
  const dx = event.clientX - stripDrag.x;
  if (Math.abs(dx) > 5) { stripDragged = true; thumbStrip.classList.add('is-dragging'); }
  if (stripDragged) thumbStrip.scrollLeft = stripDrag.left - dx;
});
window.addEventListener('pointerup', () => { stripDrag = null; thumbStrip.classList.remove('is-dragging'); });
thumbStrip.addEventListener('dragstart', event => event.preventDefault());
thumbStrip.addEventListener('click', event => {
  if (stripDragged) { event.stopPropagation(); event.preventDefault(); stripDragged = false; }
}, true);
for (const button of thumbButtons) button.addEventListener('click', () => {
  const target = Number(button.dataset.index), from = positions[category];
  if (target === from) return;
  positions[category] = target;
  render(true, target > from ? 1 : -1);
});
function changeCategory() {
  const [hash, slug] = location.hash.slice(1).split('/');
  category = categories.includes(hash) ? hash : null;
  document.body.classList.toggle('is-home', !category);
  if (category) {
    // Legacy category links keep the current view. A work link always opens that work.
    if (slug) {
      setView(slug === 'grid');
      if (!gridMode) positions[category] = Math.max(0, categorySlides().findIndex(s => s.dataset.slug === slug));
    }
    render();
    const saved = gridMode && history.state;
    scrollTo({top: saved?.gridY ?? 0});
    if (saved?.selected) {
      const item = gridItems.find(item => item.hash === saved.selected);
      if (saved.width !== innerWidth) item?.scrollIntoView({block: 'center'});
      item?.focus({preventScroll: true});
    }
    return;
  }
  // Home: no artwork is shown or downloaded until a category is chosen.
  if (drag) clearDrag();
  stopTransition();
  activeSlide = null;
  slides.forEach(slide => { slide.hidden = true; });
  document.querySelectorAll('nav [data-category]').forEach(link => link.removeAttribute('aria-current'));
}
function move(direction, offset = 0) {
  if (!category || gridMode) return;
  const count = categorySlides().length;
  if (count < 2) return;
  positions[category] = (positions[category] + direction + count) % count;
  render(true, direction, offset);
}
window.addEventListener('hashchange', changeCategory);
document.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey || /INPUT|TEXTAREA|SELECT/.test(event.target.tagName)) return;
  if (event.key === 'ArrowLeft') { event.preventDefault(); move(-1); }
  if (event.key === 'ArrowRight') { event.preventDefault(); move(1); }
});
let drag = null;
function clearNeighbor() {
  if (!drag?.neighbor) return;
  const neighbor = drag.neighbor;
  neighbor.hidden = true;
  neighbor.inert = false;
  neighbor.removeAttribute('aria-hidden');
  neighbor.style.removeProperty('transform');
  neighbor.classList.remove('is-leaving');
  drag.neighbor = null;
}
function loopNeighbor(direction) {
  const list = categorySlides();
  return list.length > 1 ? list[(positions[category] + direction + list.length) % list.length] : null;
}
function clearDrag() {
  clearNeighbor();
  activeSlide?.style.removeProperty('transform');
  slideTrack.classList.remove('is-sliding');
  drag = null;
}
function dragArtwork(dx) {
  const direction = dx < 0 ? 1 : -1;
  const neighbor = loopNeighbor(direction);
  if (reducedMotion.matches) return;
  if (drag.neighbor !== neighbor) {
    clearNeighbor();
    if (neighbor) {
      neighbor.hidden = false;
      neighbor.inert = true;
      neighbor.setAttribute('aria-hidden','true');
      neighbor.classList.add('is-leaving');
      drag.neighbor = neighbor;
    }
  }
  const width = slideTrack.clientWidth;
  drag.offset = Math.max(-100, Math.min(100, dx / width * 100)) * (neighbor ? 1 : .22);
  slideTrack.classList.add('is-sliding');
  activeSlide.style.transform = 'translateX('+drag.offset+'%)';
  if (neighbor) neighbor.style.transform = 'translateX('+(drag.offset+direction*100)+'%)';
}
function suppressSwipeClick() {
  swipeClickSuppressed = true;
  clearTimeout(swipeTimer);
  swipeTimer = setTimeout(() => { swipeClickSuppressed = false; }, 300);
}
// When the page is pinch-zoomed, one finger pans the page instead of swiping to the next work.
const pageZoomed = () => (window.visualViewport?.scale ?? 1) > 1.01;
window.visualViewport?.addEventListener('resize', () => document.documentElement.classList.toggle('page-zoomed', pageZoomed()));
viewer.addEventListener('touchstart', event => {
  if (event.touches.length !== 1 || gridMode || pageZoomed() || event.target.closest('.gallery-controls, .view-toggle')) {
    if (drag) clearDrag();
    return;
  }
  stopTransition();
  drag = {x:event.touches[0].clientX,y:event.touches[0].clientY,offset:0,axis:null,neighbor:null};
},{passive:true});
viewer.addEventListener('touchmove', event => {
  if (!drag || event.touches.length !== 1) return;
  const dx=event.touches[0].clientX-drag.x, dy=event.touches[0].clientY-drag.y;
  if (!drag.axis && Math.max(Math.abs(dx),Math.abs(dy))>10) drag.axis=Math.abs(dx)>Math.abs(dy)*1.25?'x':'y';
  if (drag.axis!=='x') return;
  dragArtwork(dx);
},{passive:true});
function finishDrag(event, cancelled=false) {
  if (!drag) return;
  const dx=event.changedTouches[0]?.clientX-drag.x;
  const offset=drag.offset, direction=dx<0?1:-1;
  const moved=drag.axis==='x';
  const canMove=moved && !cancelled && Math.abs(dx)>Math.min(65,slideTrack.clientWidth*.18) && !!loopNeighbor(direction);
  if(moved) suppressSwipeClick();
  if(canMove) {
    clearDrag();
    move(direction,reducedMotion.matches?0:offset);
    return;
  }
  if(moved && !reducedMotion.matches && activeSlide.animate && offset) {
    const outgoing=drag.neighbor;
    const options={duration:220,easing:'cubic-bezier(.2,.7,.25,1)'};
    const animations=[activeSlide.animate([{transform:'translateX('+offset+'%)'},{transform:'translateX(0)'}],options)];
    activeSlide.style.removeProperty('transform');
    if(outgoing){
      const distance=offset<0?100:-100;
      animations.push(outgoing.animate([{transform:'translateX('+(offset+distance)+'%)'},{transform:'translateX('+distance+'%)'}],options));
      outgoing.style.removeProperty('transform');
    }
    drag=null;
    const current={outgoing,animations};
    transition=current;
    Promise.allSettled(animations.map(animation=>animation.finished)).then(()=>{if(transition===current)stopTransition()});
    return;
  }
  clearDrag();
}
viewer.addEventListener('touchend',event=>finishDrag(event),{passive:true});
viewer.addEventListener('touchcancel',event=>finishDrag(event,true),{passive:true});
viewer.addEventListener('click', event => {
  if (swipeClickSuppressed && event.target.closest('.video-link, .side-nav')) {
    event.preventDefault();
    event.stopImmediatePropagation();
  }
},true);
// A work with several photos: the small photos under the image pick the one shown; the arrows still go to the next work.
for (const row of document.querySelectorAll('.photos')) row.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button || button.hasAttribute('aria-current')) return;
  for (const other of row.children) other.removeAttribute('aria-current');
  button.setAttribute('aria-current', 'true');
  const image = row.closest('.slide').querySelector('.image-stage img');
  if (button.dataset.srcset) image.srcset = button.dataset.srcset; else image.removeAttribute('srcset');
  image.src = button.dataset.src;
});
changeCategory();
document.querySelector('#year').textContent = new Date().getFullYear();

// Grid captions (as in the Archive): shown on hover, or on touch screens while a finger rests on the artwork.
const gridView = document.querySelector('.grid-view');
let pressedItem = null, finger = null, revealFrame = 0;
function clearReveal() { pressedItem?.classList.remove('is-revealed'); pressedItem = null; }
function updateReveal() {
  if (!finger || !gridMode) { clearReveal(); return; }
  const item = document.elementFromPoint(finger.x, finger.y)?.closest('.grid-item');
  let target = null;
  if (item && gridView.contains(item)) {
    const r = item.querySelector('img').getBoundingClientRect();
    if (finger.x >= r.left + r.width * .12 && finger.x <= r.right - r.width * .12 && finger.y >= r.top + r.height * .12 && finger.y <= r.bottom - r.height * .12) target = item;
  }
  if (target === pressedItem) return;
  clearReveal();
  pressedItem = target;
  pressedItem?.classList.add('is-revealed');
}
function trackFinger(event) {
  if (event.touches.length !== 1) { finger = null; clearReveal(); return; }
  finger = {x: event.touches[0].clientX, y: event.touches[0].clientY};
  updateReveal();
}
function endReveal() { finger = null; clearReveal(); }
gridView.addEventListener('touchstart', trackFinger, {passive: true});
document.addEventListener('touchmove', event => { if (finger) trackFinger(event); }, {passive: true});
document.addEventListener('touchend', endReveal, {passive: true});
document.addEventListener('touchcancel', endReveal, {passive: true});
document.addEventListener('scroll', () => {
  if (!finger || revealFrame) return;
  revealFrame = requestAnimationFrame(() => { revealFrame = 0; updateReveal(); });
}, {passive: true});

// Phones: the menu scrolls sideways; keep the current category in view.
function showCurrentMenuItem() {
  const nav = document.querySelector('.site-header nav'), current = nav?.querySelector('a[aria-current]');
  if (!current || nav.scrollWidth <= nav.clientWidth) return;
  const left = current.offsetLeft - nav.offsetLeft, right = left + current.offsetWidth;
  if (left < nav.scrollLeft || right > nav.scrollLeft + nav.clientWidth - 44) nav.scrollTo({left: Math.max(0, right - nav.clientWidth + 60), behavior: 'smooth'});
}
window.addEventListener('hashchange', showCurrentMenuItem);
showCurrentMenuItem();
