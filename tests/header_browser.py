from playwright.sync_api import sync_playwright
from pathlib import Path
import os,subprocess,time,urllib.request
ROOT=Path(__file__).resolve().parents[1]
base='http://127.0.0.1:4175'
proc=subprocess.Popen(['node','src/server.mjs'],cwd=ROOT,env={**os.environ,'PORT':'4175'},stdout=subprocess.DEVNULL)
try:
 for _ in range(40):
  try: urllib.request.urlopen(base+'/health',timeout=1);break
  except Exception: time.sleep(.15)
 with sync_playwright() as p:
  browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'],headless=True)
  page=browser.new_page(viewport={'width':1440,'height':900},reduced_motion='reduce')
  errors=[];page.on('pageerror',lambda err:errors.append(str(err)))
  for width in [320,390,768,1000,1001,1100,1440]:
   page.set_viewport_size({'width':width,'height':844})
   for path in ['/','/career-paths']:
    page.goto(base+path)
    assert page.locator('.header.site-nav').count()==1
    assert page.locator('.navlinks [data-menu]').count()==4
    assert page.locator('.header-start').is_visible()
    assert page.locator('.header-start').bounding_box()['height']>=44
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),(width,path)
    if width<=1000:
     page.locator('.mobile-toggle').click()
     trigger=page.locator('#mobilepanel [data-menu="0"]')
     trigger.click()
     assert page.locator('#mobilepanel #menu-0').is_visible()
     assert page.locator('#menu-0').bounding_box()['y']>=trigger.bounding_box()['y']+trigger.bounding_box()['height']-1
     page.keyboard.press('Escape')
     assert not page.locator('#menu-0').is_visible()
     assert trigger.evaluate('(el)=>el===document.activeElement')
     page.keyboard.press('Escape')
     assert not page.locator('#mobilepanel').is_visible()
    else:
     for i in range(4):
      trigger=page.locator('.navlinks [data-menu="'+str(i)+'"]')
      trigger.click()
      assert page.locator('#menu-'+str(i)).is_visible()
      page.keyboard.press('Tab')
      assert page.evaluate('document.activeElement.closest(".mega")!==null')
      page.keyboard.press('Escape')
      assert trigger.evaluate('(el)=>el===document.activeElement')
     nav=page.locator('.navlinks').bounding_box();brand=page.locator('.nav .brand').bounding_box();actions=page.locator('.actions').bounding_box()
     assert nav['x']>=brand['x']+brand['width']-1
     assert actions['x']>=nav['x']+nav['width']-1
    page.evaluate('window.scrollTo(0,300)')
    page.wait_for_function('document.querySelector(".header").hasAttribute("data-scrolled")')
    assert abs(page.locator('.header').bounding_box()['y'])<1
  assert not errors,errors
  print('PASS shared header across seven widths and two routes')
  browser.close()
finally:
 proc.terminate();proc.wait(timeout=5)
