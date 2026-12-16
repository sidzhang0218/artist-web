import { readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
const root = new URL('../', import.meta.url);
const works = JSON.parse(await readFile(new URL('src/works.json', root), 'utf8'));
// Work links must survive renaming, image replacements and reordering.
const links = new Set();
for (const {category, slug} of works) {
  const link = category + '/' + slug;
  if (!slug || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || slug === 'grid' || links.has(link)) {
    throw new Error('Invalid or duplicate work link: ' + link);
  }
  links.add(link);
}
const template = await readFile(new URL('src/index.template.html', root), 'utf8');
// Responsive WebP copies come from scripts/make-webp.py; the original stays as fallback.
const variants = existsSync(new URL('assets/artworks/web/manifest.json', root)) ? JSON.parse(await readFile(new URL('assets/artworks/web/manifest.json', root), 'utf8')) : {};
const srcset = image => variants[image]?.length ? ` srcset="${variants[image].map(([file,w])=>file+' '+w+'w').join(', ')}" sizes="(max-width: 650px) 88vw, min(900px, calc(100vw - 180px))"` : '';
const esc = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const slides = works.map((work,i) => {
  const title = esc(work.title), category=esc(work.category);
  if(work.youtubeId){
    const id=esc(work.youtubeId), watchUrl="https://www.youtube.com/watch?v="+work.youtubeId+(work.youtubeTimestamp?"&"+work.youtubeTimestamp:"");
    return `<article class="slide video-slide" data-category="${category}" data-slug="${work.slug}" aria-roledescription="slide" aria-label="${title}" hidden><div class="image-stage video-stage"><a class="video-link" href="${esc(watchUrl)}" target="_blank" rel="noopener noreferrer"><img class="video-thumbnail" src="https://i.ytimg.com/vi/${id}/maxresdefault.jpg" data-fallback="https://i.ytimg.com/vi/${id}/hqdefault.jpg" alt="YouTube thumbnail for ${title}" loading="lazy" decoding="async" width="1280" height="720"><span class="thumbnail-fallback" aria-hidden="true">${title}</span><span class="play-button" aria-hidden="true"><span class="play-icon"></span></span><span class="sr-only">Watch ${title} on YouTube (opens in a new tab)</span></a></div><div class="caption"><div><h2>${title}</h2>${work.details?'<p class="video-source">'+esc(work.details)+'</p>':''}</div>${work.year?'<span class="art-year">'+esc(work.year)+'</span>':''}</div></article>`;
  }
  const year=esc(work.year), image=esc(work.image), label=title+', '+year;
  // Several photos of one work ("more"): a row of small photos under the image picks the one shown (main.js).
  const all=[work.image,...(work.more??[])];
  const small=file=>esc(variants[file]?.[0]?.[0]??file);
  const photos=all.length>1?`<div class="photos">${all.map((file,n)=>`<button type="button" data-src="${esc(file)}" data-srcset="${esc(srcset(file).match(/srcset="([^"]*)"/)?.[1]??'')}" aria-label="Photo ${n+1} of ${all.length}"${n?'':' aria-current="true"'}><img src="${small(file)}" alt="" loading="lazy" decoding="async"></button>`).join('')}</div>`:'';
  return `<article class="slide${photos?' has-photos':''}" data-category="${category}" data-slug="${work.slug}" data-year="${year}" aria-roledescription="slide" aria-label="${label}" hidden><div class="image-stage"><img src="${image}"${srcset(work.image)} alt="${label}" loading="lazy" decoding="async"></div>${photos}<div class="caption"><div><h2>${title}</h2>${work.details?'<p>'+esc(work.details)+'</p>':''}</div><span class="art-year">${year}</span></div></article>`;
}).join('');
// Box navigation under each artwork (one small grey box per work) and the grid view.
// main.js shows only the current category's items.
const counts = {};
const indexed = works.map(work => ({work, index: counts[work.category] = (counts[work.category] ?? -1) + 1}));
// Each work is a small grey box with the artwork's own proportions (videos 16:9).
const sizes = existsSync(new URL('assets/artworks/web/sizes.json', root)) ? JSON.parse(await readFile(new URL('assets/artworks/web/sizes.json', root), 'utf8')) : {};
const ratio = work => { const [w, h] = work.youtubeId ? [16, 9] : sizes[work.image] ?? [4, 3]; return Math.min(2.4, Math.max(.45, w / h)).toFixed(3); };
const thumbs = indexed.map(({work, index}) => `<button class="thumb" type="button" style="--r:${ratio(work)}" data-thumb="${esc(work.category)}" data-index="${index}" aria-label="${esc(work.title)}, ${esc(work.year)}" hidden></button>`).join('');
// Grid images are at most about 360px wide on desktop (height clamp(150px,19.74vw,320px)), so 800w copies suffice there.
const gridSizes = '(max-width: 650px) 88vw, min(25vw, 360px)';
const grid = indexed.map(({work, index}) => {
  const dimensions = sizes[work.image];
  const aspect = dimensions ? ` style="aspect-ratio:auto ${dimensions.join('/')}"` : '';
  const image = work.youtubeId
    ? `<img src="https://i.ytimg.com/vi/${esc(work.youtubeId)}/hqdefault.jpg" alt="" loading="lazy" decoding="async"><span class="grid-play" aria-hidden="true"></span>`
    : `<img${aspect} src="${esc(work.image)}"${srcset(work.image).replace(/sizes="[^"]*"/, 'sizes="'+gridSizes+'"')} alt="" loading="lazy" decoding="async">`;
  return `<a href="#${esc(work.category)}/${work.slug}" class="grid-item${work.youtubeId ? ' grid-video' : ''}" data-grid="${esc(work.category)}" data-index="${index}" hidden><span class="grid-image">${image}</span><span class="grid-caption"><span><strong>${esc(work.title)}</strong>${work.year?', '+esc(work.year):''}${work.details?'<br>'+esc(work.details):''}</span></span></a>`;
}).join('');
const home = JSON.parse(await readFile(new URL('src/home.json', root), 'utf8'));
const homeFigure = `<figure class="home-figure"><img src="${esc(home.image)}"${srcset(home.image)} alt="${esc(home.alt)}" fetchpriority="high" decoding="async"><figcaption><cite>${esc(home.title)}</cite>, ${esc(home.year)} ${esc(home.note)}</figcaption></figure>`;
await writeFile(new URL('index.html',root),template.replace('<!-- HOME -->',()=>homeFigure).replace('<!-- WORKS -->',()=>slides).replace('<!-- THUMBS -->',()=>thumbs).replace('<!-- GRID -->',()=>grid));
console.log('Generated public index:',works.length,'works');
