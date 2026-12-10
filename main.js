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
const previous = document.querySelector('#previous');
const next = document.querySelector('#next');
let category = 'painting';
let activeSlide = null;
let transition = null;
const slideTrack = viewer.querySelector('.slides');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
function stopTransition() {
  if (!transition) return;
  const {outgoing, animations} = transition;
  transition = null;
  for (const animation of animations) animation.cancel();
  outgoing.hidden = true;
  outgoing.inert = false;
  outgoing.removeAttribute('aria-hidden');
  outgoing.classList.remove('is-leaving');
  slideTrack.classList.remove('is-sliding');
}
function slideBetween(outgoing, incoming, direction) {
  if (!outgoing || outgoing === incoming || reducedMotion.matches || !incoming.animate) return;
  outgoing.hidden = false;
  outgoing.inert = true;
  outgoing.setAttribute('aria-hidden', 'true');
  outgoing.classList.add('is-leaving');
  slideTrack.classList.add('is-sliding');
  const distance = direction > 0 ? 100 : -100;
  const options = {duration: 540, easing: 'cubic-bezier(.4,0,.2,1)'};
  const animations = [
    outgoing.animate([{transform:'translateX(0)'},{transform:'translateX('+(-distance)+'%)'}], options),
    incoming.animate([{transform:'translateX('+distance+'%)'},{transform:'translateX(0)'}], options)
  ];
  const current = {outgoing, animations};
  transition = current;
  Promise.allSettled(animations.map(animation => animation.finished)).then(() => {
    if (transition === current) stopTransition();
  });
}
const categorySlides = () => slides.filter(slide => slide.dataset.category === category);
function render(announce = true, direction = 0) {
  stopTransition();
  const outgoing = activeSlide;
  const list = categorySlides();
  const index = positions[category];
  activeSlide = list[index];
  slides.forEach(slide => { slide.hidden = slide !== activeSlide; });
  const image = list[index].querySelector('img');
  if (image) image.loading = 'eager';
  // Preload just the next work rather than downloading the entire collection.
  const nextImage = list[index + 1]?.querySelector('img');
  if (nextImage) nextImage.loading = 'eager';
  document.querySelector('#counter').textContent = `${String(index + 1).padStart(2, '0')} / ${String(list.length).padStart(2, '0')}`;
  previous.disabled = index === 0;
  next.disabled = index === list.length - 1;
  viewer.setAttribute('aria-label', names[category]);
  document.querySelectorAll('[data-category]').forEach(link => {
    if (link.tagName !== 'A') return;
    if (link.dataset.category === category) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  if (announce) document.querySelector('#announcement').textContent = `${names[category]}, ${index + 1} of ${list.length}: ${list[index].getAttribute('aria-label')}`;
  if (direction) slideBetween(outgoing, activeSlide, direction);
}
function changeCategory() {
  const hash = location.hash.slice(1);
  category = categories.includes(hash) ? hash : 'painting';
  render();
}
function move(direction) {
  const proposed = positions[category] + direction;
  if (proposed < 0 || proposed >= categorySlides().length) return;
  positions[category] = proposed;
  render(true, direction);
}
previous.addEventListener('click', () => move(-1));
next.addEventListener('click', () => move(1));
window.addEventListener('hashchange', changeCategory);
document.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey || /INPUT|TEXTAREA|SELECT/.test(event.target.tagName)) return;
  if (event.key === 'ArrowLeft') { event.preventDefault(); move(-1); }
  if (event.key === 'ArrowRight') { event.preventDefault(); move(1); }
});
let touchStart = null;
viewer.addEventListener('touchstart', event => {
  if (event.touches.length !== 1) { touchStart = null; return; }
  touchStart = {x: event.touches[0].clientX, y: event.touches[0].clientY};
}, {passive: true});
viewer.addEventListener('touchend', event => {
  if (!touchStart) return;
  const dx = event.changedTouches[0].clientX - touchStart.x;
  const dy = event.changedTouches[0].clientY - touchStart.y;
  if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.4) move(dx < 0 ? 1 : -1);
  touchStart = null;
}, {passive: true});
viewer.addEventListener('touchcancel', () => { touchStart = null; }, {passive: true});
changeCategory();
document.querySelector('#year').textContent = new Date().getFullYear();
