from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def shot(page,name):
 c=page.context.new_cdp_session(page);cap=c.send('Page.captureScreenshot',{'format':'png','fromSurface':True});(OUT/name).write_bytes(base64.b64decode(cap['data']));c.detach()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS)
 for mobile in [False,True]:
  page=b.new_page(viewport={'width':390,'height':844} if mobile else {'width':1280,'height':900},is_mobile=mobile,has_touch=mobile,reduced_motion='no-preference');errors=[];req=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('request',lambda r:req.append(r.url))
  page.goto(BASE+'/ar/',wait_until='domcontentloaded')
  def act(loc):loc.tap() if mobile else loc.click()
  act(page.locator('[data-city-start="lite"]'));stage=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(stage).to_have_attribute('data-city-mode','world',timeout=150000)
  act(page.locator('[data-scenery="market"]'));expect(cv).to_have_attribute('data-player-x','-84.23')
  before=page.evaluate("localStorage.getItem('amk-city-progress-v2')")
  resident=page.locator('[data-resident-talk="yes"]');expect(resident).to_be_visible(timeout=150000)
  if mobile:resident.tap()
  else:stage.focus();page.keyboard.press('t')
  dialog=page.locator('.host-chat');expect(dialog).to_be_visible();expect(dialog.locator('h2')).to_contain_text('شخصية خيالية');expect(cv).to_have_attribute('data-simulation-paused','true')
  shot(page,('mobile' if mobile else 'desktop')+'-resident-dialog.png')
  act(dialog.locator('[data-topic="1"]'));expect(dialog.get_by_role('link',name='اقرأ دراسة الحالة')).to_be_visible()
  if mobile:dialog.locator('[data-host-close]').tap()
  else:page.keyboard.press('Escape')
  expect(dialog).not_to_be_visible();expect(cv).to_have_attribute('data-simulation-paused','false')
  assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==before;assert not errors,errors;assert not any('/models/' in u for u in req),req
  print('mobile' if mobile else 'desktop','actual moving resident proximity, fictional dialogue, project case study, pause/resume no XP or model',flush=True);page.close()
 b.close()
