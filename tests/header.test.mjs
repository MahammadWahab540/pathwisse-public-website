import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {renderHome,renderPage} from '../src/render.mjs';
import {routes} from '../src/catalog.mjs';
test('shared header renders consistent menus and valid destinations',async()=>{
 const home=renderHome(await readFile(new URL('../src/home.html',import.meta.url),'utf8'));
 for(const html of [home,renderPage('/career-paths').html,renderPage('/pricing').html]){
  assert.equal((html.match(/<header class="header site-nav">/g)||[]).length,1);
  assert.ok(html.includes('/header.js')&&html.includes('/header.css'));
  const header=html.slice(html.indexOf('<header'),html.indexOf('</header>'));
  for(let i=0;i<4;i++){
   assert.equal((header.match(new RegExp('id="menu-'+i+'"','g'))||[]).length,1);
   assert.equal((header.match(new RegExp('aria-controls="menu-'+i+'"','g'))||[]).length,2);
  }
  for(const m of header.matchAll(/href="(\/[^"#?]*)"/g))assert.ok(routes.includes(m[1]),m[1]);
  assert.ok(header.includes('>Practice '));
  assert.ok(header.includes('/#program-fde')&&header.includes('/#program-system-design'));
 }
 assert.ok(home.includes('id="program-fde"')&&home.includes('id="program-system-design"'));
 assert.ok(home.includes('class="header-start" data-start'));
 assert.ok(renderPage('/pricing').html.includes('class="header-start" href="/signup"'));
});
