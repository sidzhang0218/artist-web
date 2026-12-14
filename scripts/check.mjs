import {execFileSync} from 'node:child_process';
import {readFileSync, existsSync} from 'node:fs';
import assert from 'node:assert/strict';
const read = path => readFileSync(path, 'utf8');
const works = JSON.parse(read('src/works.json'));
const link = w => w.category + '/' + w.slug;
const links = new Set(works.map(link));
assert.equal(links.size,works.length);
// Works removed on purpose. Their old links fall back to the category; never reuse them for another work.
const retired = new Set(JSON.parse(read('src/retired-links.json')));
for(const old of retired){
  assert.match(old,/^(painting|sculpture|videophotography)\/[a-z0-9]+(-[a-z0-9]+)*$/,'Malformed retired link: '+old);
  assert.ok(!links.has(old),'Retired link is in use again: '+old+'. Choose a new slug, or remove it from src/retired-links.json if this is the same work coming back.');
}
for(const work of works){
  assert.ok(['painting','sculpture','videophotography'].includes(work.category));
  if(!work.youtubeId) assert.ok(/^\.\/assets\/artworks\//.test(work.image) && existsSync(work.image),link(work));
}
assert.ok(!works.find(w=>w.youtubeId==='t0OuWbJTce8')?.youtubeTimestamp);
const base=process.env.BASE_SHA;
if(process.env.GITHUB_ACTIONS==='true' || base!==undefined){
  assert.ok(base && !/^0+$/.test(base),'Missing last-published commit. Refusing to skip removal checks.');
  assert.match(base,/^[a-f0-9]{40}$/);
  const git=(...args)=>execFileSync('git',args,{encoding:'utf8'});
  const previous=JSON.parse(git('show',base+':src/works.json'));
  for(const old of previous) assert.ok(links.has(link(old)) || retired.has(link(old)), 'Removed public link: '+link(old)+'. To remove this work on purpose, add "'+link(old)+'" to src/retired-links.json.');
  const changed=git('diff','--name-only','--diff-filter=ACMRT','-z',base,'HEAD').split('\0').filter(Boolean);
  for(const path of changed){
    assert.ok(!/(^|\/)(?:\.env(?:\..*)?|\.dev\.vars.*|images|drizzle|data|private)(?:\/|$)|\.(?:sql|sqlite|db|pem|key|zip)$/i.test(path),'Review non-public file: '+path);
    if(/\.(?:jpe?g|webp|png|avif|heic|gif|tiff?)$/i.test(path)){
      assert.ok(path.startsWith('assets/') && existsSync('dist/'+path),'Unreferenced image: '+path);
    }
  }
}
console.log('Public links and image references passed:',links.size);
