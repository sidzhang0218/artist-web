const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const works=require('../src/works.json');
const origin='https://portfolio.test/';
const hash=w=>'#'+w.category+'/'+w.slug;
const paintings=works.filter(w=>w.category==='painting');

(async()=>{
 const browser=await chromium.launch(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{channel:'chrome'});
 try{
  for(const mobile of [false,true]){
   const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1360,height:790},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'});
   const errors=[];
   page.on('pageerror',err=>errors.push(err.message));
   page.setDefaultTimeout(6000);
   await page.route('**/*',route=>{
     const url=new URL(route.request().url());
     if(url.origin+'/'!==origin)return route.abort();
     return route.fulfill({path:'dist'+(url.pathname==='/'?'/index.html':url.pathname)});
   });
   const click=s=>mobile?page.tap(s):page.click(s);
   const visible=async w=>{
     await page.waitForURL(origin+hash(w));
     await page.waitForSelector('.slide[data-category="'+w.category+'"][data-slug="'+w.slug+'"]:not([hidden]):visible');
   };
   const scroll=()=>page.evaluate(()=>scrollY);
   const last=paintings.at(-1),item='a.grid-item[href="'+hash(last)+'"]';
   await page.goto(origin+'#painting/grid');
   await page.evaluate(()=>document.fonts.ready);
   await page.locator(item).scrollIntoViewIfNeeded();
   await page.waitForFunction(s=>document.querySelector(s+' img').naturalWidth>0,item);
   // Lazy images can change the scroll range before the tap lands.
   await page.evaluate(()=>document.addEventListener('click',()=>window.tapY=scrollY,{once:true,capture:true}));
   await click(item);
   const y=await page.evaluate(()=>window.tapY);
   assert(y>0);
   await visible(last);
   if(mobile){
     const session=await page.context().newCDPSession(page);
     const touch=(type,x)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y:350}]:[]});
     await touch('touchStart',310);
     await touch('touchMove',220);
     await touch('touchMove',90);
     await touch('touchEnd');
   }else await page.keyboard.press('ArrowRight');
   await visible(paintings[0]);
   await page.goBack();
   await page.waitForSelector('.grid-mode .grid-view');
   assert(Math.abs(await scroll()-y)<3);
   await page.goForward();
   await visible(paintings[0]);
   await click('.view-toggle');
   await page.waitForSelector('.grid-mode .grid-view');
   assert(Math.abs(await scroll()-y)<3);
   for(const work of works){
     await page.goto(origin+hash(work));
     await visible(work);
     if(work.youtubeId==='t0OuWbJTce8')assert.equal(await page.locator('.slide:not([hidden]) a.video-link').getAttribute('href'),'https://www.youtube.com/watch?v=t0OuWbJTce8');
   }
   assert.deepEqual(errors,[]);
   console.log(mobile?'Phone':'Desktop',works.length,'direct links, navigation and grid return passed');
   await page.close();
  }
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
