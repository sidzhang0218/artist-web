import { readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
const root = new URL('../', import.meta.url);
const works = JSON.parse(await readFile(new URL('src/works.json', root), 'utf8'));
const template = await readFile(new URL('src/index.template.html', root), 'utf8');
// Responsive WebP copies come from scripts/make-webp.py; the original stays as fallback.
const variants = existsSync(new URL('assets/artworks/web/manifest.json', root)) ? JSON.parse(await readFile(new URL('assets/artworks/web/manifest.json', root), 'utf8')) : {};
const srcset = image => variants[image]?.length ? ` srcset="${variants[image].map(([file,w])=>file+' '+w+'w').join(', ')}" sizes="(max-width: 650px) 88vw, min(900px, calc(100vw - 180px))"` : '';
const esc = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const slides = works.map((work,i) => {
  const title = esc(work.title), category=esc(work.category);
  if(work.youtubeId){
    const id=esc(work.youtubeId), watchUrl="https://www.youtube.com/watch?v="+work.youtubeId+(work.youtubeTimestamp?"&"+work.youtubeTimestamp:"");
    return `<article class="slide video-slide" data-category="${category}" aria-roledescription="slide" aria-label="${title}" hidden><div class="image-stage video-stage"><a class="video-link" href="${esc(watchUrl)}" target="_blank" rel="noopener noreferrer"><img class="video-thumbnail" src="https://i.ytimg.com/vi/${id}/maxresdefault.jpg" data-fallback="https://i.ytimg.com/vi/${id}/hqdefault.jpg" alt="YouTube thumbnail for ${title}" loading="lazy" decoding="async" width="1280" height="720"><span class="thumbnail-fallback" aria-hidden="true">${title}</span><span class="play-button" aria-hidden="true"><span class="play-icon"></span></span><span class="sr-only">Watch ${title} on YouTube (opens in a new tab)</span></a></div><div class="caption"><div><h2>${title}</h2>${work.details?'<p class="video-source">'+esc(work.details)+'</p>':''}</div>${work.year?'<span class="art-year">'+esc(work.year)+'</span>':''}</div></article>`;
  }
  const year=esc(work.year), image=esc(work.image), label=title+', '+year;
  return `<article class="slide" data-category="${category}" data-year="${year}" aria-roledescription="slide" aria-label="${label}" hidden><div class="image-stage"><img src="${image}"${srcset(work.image)} alt="${label}" loading="lazy" decoding="async"></div><div class="caption"><div><h2>${title}</h2>${work.details?'<p>'+esc(work.details)+'</p>':''}</div><span class="art-year">${year}</span></div></article>`;
}).join('');
// Thumbnail strip: one button per work; main.js shows the current category's buttons.
const thumbFiles = existsSync(new URL('assets/artworks/web/thumbs.json', root)) ? JSON.parse(await readFile(new URL('assets/artworks/web/thumbs.json', root), 'utf8')) : {};
const counts = {};
const thumbs = works.map(work => {
  const index = counts[work.category] = (counts[work.category] ?? -1) + 1;
  const [src, w, h] = work.youtubeId ? ['https://i.ytimg.com/vi/'+work.youtubeId+'/mqdefault.jpg', 320, 180] : thumbFiles[work.image] ?? [work.image, 4, 3];
  return `<button class="thumb" type="button" data-thumb="${esc(work.category)}" data-index="${index}" aria-label="${esc(work.title)}, ${esc(work.year)}" hidden><img src="${esc(src)}" alt="" width="${w}" height="${h}" loading="lazy" decoding="async"></button>`;
}).join('');
const home = JSON.parse(await readFile(new URL('src/home.json', root), 'utf8'));
const homeFigure = `<figure class="home-figure"><img src="${esc(home.image)}"${srcset(home.image)} alt="${esc(home.alt)}" fetchpriority="high" decoding="async"><figcaption><cite>${esc(home.title)}</cite>, ${esc(home.year)} ${esc(home.note)}</figcaption></figure>`;
await writeFile(new URL('index.html',root),template.replace('<!-- HOME -->',()=>homeFigure).replace('<!-- WORKS -->',()=>slides).replace('<!-- THUMBS -->',()=>thumbs));
console.log('Generated public index:',works.length,'works');
