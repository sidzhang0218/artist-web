import {execFileSync} from 'node:child_process';
import {readFileSync, existsSync} from 'node:fs';
import assert from 'node:assert/strict';
const read = path => readFileSync(path, 'utf8');
const works = JSON.parse(read('src/works.json'));
const link = w => w.category + '/' + w.slug;
const links = new Set(works.map(link));
assert.equal(links.size,works.length);
for(const work of works){
  assert.ok(['painting','sculpture','videophotography'].includes(work.category));
  if(!work.youtubeId) assert.ok(/^\.\/assets\/artworks\//.test(work.image) && existsSync(work.image),link(work));
}
assert.ok(!works.find(w=>w.youtubeId==='t0OuWbJTce8')?.youtubeTimestamp);
const base=process.env.BASE_SHA;
if(base && !/^0+$/.test(base)){
  assert.match(base,/^[a-f0-9]{40}$/);
  const git=(...args)=>execFileSync('git',args,{encoding:'utf8'});
  const previous=JSON.parse(git('show',base+':src/works.json'));
  for(const old of previous) assert.ok(links.has(link(old)), 'Removed public link: '+link(old));
  const changed=git('diff','--name-only','--diff-filter=ACMRT','-z',base,'HEAD').split('\0').filter(Boolean);
  for(const path of changed){
    assert.ok(!/(^|\/)(?:\.env(?:\..*)?|\.dev\.vars.*|images|drizzle|data|private)(?:\/|$)|\.(?:sql|sqlite|db|pem|key|zip)$/i.test(path),'Review non-public file: '+path);
    if(/\.(?:jpe?g|webp|png|avif|heic|gif|tiff?)$/i.test(path)){
      assert.ok(path.startsWith('assets/') && existsSync('dist/'+path),'Unreferenced image: '+path);
    }
  }
}
console.log('Public links and image references passed:',links.size);
