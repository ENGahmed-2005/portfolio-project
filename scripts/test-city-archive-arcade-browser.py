from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
def shot(page,name):
 c=page.context.new_cdp_session(page);cap=c.send('Page.captureScreenshot',{'format':'png','fromSurface':True});(OUT/name).write_bytes(base64.b64decode(cap['data']));c.detach()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS)
 for width,mode in [(1280,'lite'),(390,'map')]:
  mobile=width<500
  page=b.new_page(viewport={'width':width,'height':900 if not mobile else 844},is_mobile=mobile,has_touch=mobile,reduced_motion='reduce');r=[];e=[];page.on('request',lambda q:r.append(q.url));page.on('pageerror',lambda q:e.append(str(q)))
  page.goto(BASE+'/ar/',wait_until='domcontentloaded')
  if mode=='lite':
   page.locator('[data-city-start="lite"]').click();expect(page.locator('.city-stage')).to_have_attribute('data-city-mode','world',timeout=90000);cv=page.locator('canvas[data-city-canvas]')
   page.get_by_role('button',name='انتقال سريع إلى معرض المشاريع').click();expect(cv).to_have_attribute('data-player-x','-51.00');expect(cv).to_have_attribute('data-player-z','-71.00')
   shot(page,'physical-archive.png');page.locator('.city-stage').focus();page.keyboard.press('e')
  else:
   page.locator('[data-city-start="map"]').click();page.locator('.city-directory button').filter(has_text='معرض المشاريع').first.tap()
  lab=page.locator('.archive-lab');expect(lab).to_be_visible(timeout=30000);lab.locator('[data-archive-tab="khotwa"]').click();expect(lab.locator('.ca-question')).to_have_attribute('data-archive-seen','1',timeout=30000);lab.locator('[data-archive-view="1"]').click()
  expect(lab.locator('.ca-question')).to_have_attribute('data-archive-seen','3',timeout=30000)
  lab.locator('[data-archive-choice="0"]').click();expect(lab.locator('[data-archive-choice="0"]')).to_be_checked()
  btn=lab.locator('[data-archive-try-haa]');btn.scroll_into_view_if_needed();shot(page,mode+'-archive-arcade.png')
  before=page.evaluate("localStorage.getItem('amk-city-progress-v2')")
  btn.click();dialog=page.locator('[data-prof-lab-dialog]');expect(dialog).to_be_visible();expect(dialog.locator('[data-haa-phase]')).to_have_attribute('data-haa-phase','setup',timeout=30000)
  if mode=='lite':expect(cv).to_have_attribute('data-simulation-paused','true')
  dialog.locator('[data-haa-start]').click();dialog.locator('[data-haa-choice]').first.click();expect(dialog.locator('[data-haa-phase]')).to_have_attribute('data-haa-phase','feedback');shot(page,mode+'-haa-from-archive.png')
  page.keyboard.press('Escape') if not mobile else dialog.get_by_role('button',name='أغلق التجربة').tap()
  expect(dialog).not_to_be_visible();expect(btn).to_be_focused();expect(lab).to_have_attribute('data-archive-project','khotwa');expect(lab.locator('.ca-question')).to_have_attribute('data-archive-seen','3');expect(lab.locator('[data-archive-choice="0"]')).to_be_checked()
  assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==before
  if mode=='lite':
   expect(cv).to_have_attribute('data-simulation-paused','true')
   page.keyboard.press('Escape');expect(lab).to_have_count(0);expect(cv).to_have_attribute('data-simulation-paused','false')
  else: assert lab.evaluate('(el)=>el.scrollWidth<=el.clientWidth+2')
  assert not e,e;assert not any('/models/' in u or '/api/' in u for u in r),r
  print(mode,width,'archive state/choice preserved; Haa modal, close/focus, no XP/network; world pause maintained when applicable',flush=True);page.close()
 b.close()
