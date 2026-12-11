from playwright.sync_api import sync_playwright
from pathlib import Path
import subprocess, time, urllib.request
ROOT=Path(__file__).resolve().parents[1]
proc=subprocess.Popen(['node','src/server.mjs'],cwd=ROOT,env={**__import__('os').environ,'PORT':'4174'},stdout=subprocess.DEVNULL)
try:
 for _ in range(30):
  try: urllib.request.urlopen('http://127.0.0.1:4174/health',timeout=1); break
  except Exception: time.sleep(.15)
 with sync_playwright() as p:
  browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'],headless=True)
  page=browser.new_page(viewport={'width':1440,'height':1000}); errors=[]
  page.on('pageerror',lambda err: errors.append(str(err)))
  base='http://127.0.0.1:4174'
  page.goto(base); assert page.locator('#potentialArch').is_visible(); page.locator('.rpill[data-role="ai"]').click(); assert 'AI' in page.locator('#learnHeading').inner_text();page.locator('#tab-sim').click(); assert page.locator('#panel-sim').is_visible();page.locator('#tab-learn').click(); assert page.locator('#panel-learn').is_visible();page.locator('#paceFader').focus();page.keyboard.press('ArrowRight');assert page.locator('#faderHrs').inner_text()!='10 hrs/wk';print('PASS homepage arch, role, tabs, keyboard pace')
  page.screenshot(path=str(ROOT/'docs/home-preview.png'),full_page=True)
  page.goto(base+'/career-paths');page.locator('input[name=q]').fill('Product Manager');page.get_by_role('button',name='Apply filters').click();assert page.locator('.catalog-card').count()==1;page.locator('.catalog-card a').click();assert page.locator('h1').inner_text()=='Product Manager';print('PASS catalogue search and details')
  page.locator('[data-checklist] input').first.check();page.reload();assert page.locator('[data-checklist] input').first.is_checked();page.locator('[data-answer="0"]').click();assert 'Spot on' in page.locator('[data-feedback-output]').inner_text(); print('PASS checklist persistence and quiz')
  page.goto(base+'/job-simulations/product-manager');page.locator('[data-choice="0"]').click();assert '44.1%' in page.locator('[data-kpi]').inner_text(); print('PASS simulation feedback')
  page.goto(base+'/projects/product-manager');page.locator('[data-notes]').fill('Evidence draft');page.reload();assert page.locator('[data-notes]').input_value()=='Evidence draft';print('PASS project draft persistence')
  page.goto(base+'/career-discovery');page.locator('[data-interest="ai"]').fill('5');assert 'AI Engineer' in page.locator('[data-recommendations] a').first.inner_text();print('PASS career discovery')
  page.goto(base+'/labs/vector-search');assert 'Systems' in page.locator('[data-vector-output]').inner_text();page.goto(base+'/labs/experiment-lab');assert '50 → 60' in page.locator('[data-experiment-output]').inner_text();print('PASS both labs')
  page.goto(base+'/contact');page.locator('input[name=email]').fill('test@example.com');page.locator('textarea').fill('Example inquiry for testing.');page.locator('input[name=consent]').check();page.get_by_role('button',name='Send inquiry').click();page.get_by_text('Contact service is not enabled. Save a draft instead.').wait_for();print('PASS contact fail-closed')
  page.set_viewport_size({'width':390,'height':844});page.goto(base+'/career-paths');page.locator('.mobile-toggle').click();assert page.locator('#mobilepanel').is_visible();page.locator('#mobilepanel [data-menu="0"]').click();assert page.locator('#menu-0').is_visible();assert page.evaluate('document.documentElement.scrollWidth<=innerWidth');print('PASS mobile navigation and overflow')
  page.goto(base+'/');assert page.evaluate('document.documentElement.scrollWidth<=innerWidth');page.screenshot(path=str(ROOT/'docs/mobile-preview.png'),full_page=True);print('PASS homepage mobile overflow')
  assert not errors,errors
  browser.close()
finally:
 proc.terminate();proc.wait(timeout=5)
