import {test} from 'node:test';import assert from 'node:assert/strict';
import {handle} from '../src/service.mjs';import {sitemap} from '../src/render.mjs';
const asset=async()=>new Response('asset');
const get=(path,init)=>handle(new Request('http://localhost'+path,init),{},asset);
test('experience, pricing and resources pages render',async()=>{
 for(const p of ['/experience','/job-simulations','/challenges?id=returns','/projects?id=bakery','/experience/companies','/pricing','/pricing/checkout?plan=yearly','/contact','/resources','/resources/search?q=ai','/resources/saved','/resources/sign-in']){const r=await get(p);assert.equal(r.status,200,p);assert.match(await r.text(),/<title>/,p);}
 assert.equal((await get('/job-simulations/growth-marketing')).status,200,'detail pages fall through');
 assert.equal((await get('/resources/nope')).status,404);
});
test('preview-only states are not public',async()=>{assert.equal((await get('/pricing/status?state=success')).status,404);});
test('studio is gated and writes are refused until storage exists',async()=>{
 const s=await get('/resources/studio');assert.equal(s.status,302);assert.match(s.headers.get('location'),/sign-in/);
 assert.equal((await get('/api/resources/studio/pieces')).status,401);
 const w=await get('/api/resources/newsletter',{method:'POST',headers:{'content-type':'application/json',origin:'http://localhost'},body:JSON.stringify({email:'a@b.co',consent:true})});
 assert.ok([401,403,503].includes(w.status),String(w.status));
});
test('sitemap lists public resources and omits private pages',()=>{const x=sitemap();assert.match(x,/https:\/\/pathwisse.com\/experience</);assert.match(x,/https:\/\/pathwisse.com\/resources</);assert.doesNotMatch(x,/resources\/studio|resources\/saved|resources\/sign-in|pricing\/checkout/);});
test('company page states who it is for and collects what is needed to qualify a brief',async()=>{
 const x=await(await get('/experience/companies?ref=email-1')).text();
 assert.match(x,/10 to 100 people/);assert.match(x,/id="brief"/);
 for(const n of ['kind','size','format','title','problem','done','name','email','company','time','consent'])assert.ok(x.includes(`name="${n}"`),n);
 assert.match(await(await get('/companies')).text(),/href="\/experience\/companies"/);
});
