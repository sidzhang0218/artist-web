// Automatic check before publishing (run after `npm run build`).
import {execFileSync} from 'node:child_process';
import {readFileSync, existsSync} from 'node:fs';
import assert from 'node:assert/strict';
const works = JSON.parse(readFileSync('src/works.json', 'utf8'));
const links = new Set();
for (const work of works) {
  const link = work.category + '/' + work.slug;
  assert.ok(['painting', 'sculpture', 'videophotography'].includes(work.category), 'Unknown category: ' + link);
  assert.ok(!links.has(link), 'Duplicate link: ' + link);
  links.add(link);
  if (!work.youtubeId) for (const image of [work.image, ...(work.more ?? [])]) assert.ok(/^\.\/assets\/artworks\//.test(image) && existsSync('dist/' + image.slice(2)), 'Missing image: ' + link);
}
// Everything in this repository is public, linked or not: keep private Archive material, exports and secrets out.
const files = execFileSync('git', ['ls-files', '-z'], {encoding: 'utf8'}).split('\0').filter(Boolean);
for (const path of files) {
  assert.ok(!/(^|\/)(?:\.env(?:\..*)?|\.dev\.vars.*|images|drizzle|data|private)(?:\/|$)|\.(?:sql|sqlite|db|pem|key|zip)$/i.test(path), 'Private-looking file in the public repository: ' + path);
}
console.log('Checked', works.length, 'works and', files.length, 'public files');
