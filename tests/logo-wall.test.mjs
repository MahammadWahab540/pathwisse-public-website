import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';

test('logo wall uses checked-in SVG assets and no fabricated inline marks', async () => {
  const source = await readFile(new URL('../public/global-logo-wall.js', import.meta.url), 'utf8');
  const context = {window: {}};
  vm.runInNewContext(source, context);
  const items = context.window.LOGO_WALL_DATA.rows.flatMap(row => row.items);
  assert.equal(items.length, 21);
  assert.equal(items.filter(item => item.logo).length, 14);
  assert.ok(items.every(item => !item.icon));
  const render = context.window.GlobalLogoWall.prototype;
  for (const item of items) {
    const html = render.renderItem.call(render, item);
    assert.ok(html.includes('aria-label='));
    if (item.logo) {
      assert.ok(html.includes(item.logo));
      const svg = await readFile(new URL('../public' + item.logo, import.meta.url), 'utf8');
      assert.match(svg, /<svg\\b/);
      assert.doesNotMatch(svg, /<script\\b|<foreignObject\\b|\\son\\w+\\s*=/i);
    } else {
      assert.ok(!html.includes('<img'));
      assert.ok(html.includes('glw-name'));
    }
  }
});
