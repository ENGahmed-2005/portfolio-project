from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64,json,math
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def shot(page,name):
 c=page.context.new_cdp_session(page);cap=c.send('Page.captureScreenshot',{'format':'png','fromSurface':True});(OUT/name).write_bytes(base64.b64decode(cap['data']));c.detach()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS)
 for mobile,tier in [(False,"lite"),(True,"lite"),(False,"hd")]:
  page=b.new_page(viewport={'width':390,'height':844} if mobile else {'width':1280,'height':900},is_mobile=mobile,has_touch=mobile,reduced_motion='no-preference');errors=[];req=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('request',lambda r:req.append(r.url))
  page.goto(BASE+'/ar/',wait_until='domcontentloaded')
  def act(loc):loc.tap() if mobile else loc.click()
  act(page.locator(f'[data-city-start="{tier}"]'));stage=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(stage).to_have_attribute('data-city-mode','world',timeout=150000)
  if tier=="hd":expect(cv).to_have_attribute("data-resident-model","ready",timeout=150000)
  act(page.locator('[data-scenery="market"]'));expect(cv).to_have_attribute('data-player-x','-84.23',timeout=90000);expect(cv).to_have_attribute('data-player-z','38.85',timeout=90000);expect(cv.locator('..')).to_have_attribute('data-city-relocating','false',timeout=90000)
  before=page.evaluate("localStorage.getItem('amk-city-progress-v2')")
  resident=page.locator('[data-resident-talk="yes"]');expect(resident).to_be_visible(timeout=150000)
  if tier=='hd':page.wait_for_function("()=>JSON.parse(document.querySelector('canvas[data-city-canvas]').dataset.pedestrians||'[]').some(x=>x.representation==='hd')",timeout=90000)
  if mobile:resident.tap()
  else:stage.focus();page.keyboard.press('t')
  dialog=page.locator('.host-chat');expect(dialog).to_be_visible();expect(dialog.locator('h2')).to_contain_text('شخصية خيالية');expect(cv).to_have_attribute('data-simulation-paused','true')
  page.wait_for_function("()=>{const x=JSON.parse(document.querySelector('canvas[data-city-canvas]').dataset.residentTalkFacing||'null');return !!x?.id}",timeout=30000);facing=json.loads(cv.get_attribute('data-resident-talk-facing'));expected=math.atan2(-(facing['playerX']-facing['x']),-(facing['playerZ']-facing['z']));assert abs(math.atan2(math.sin(facing['yaw']-expected),math.cos(facing['yaw']-expected)))<.07,facing
  shot(page,('mobile' if mobile else 'desktop')+'-'+tier+'-resident-dialog.png')
  act(dialog.locator('[data-topic="1"]'));expect(dialog.get_by_role('link',name='اقرأ دراسة الحالة')).to_be_visible()
  if mobile:dialog.locator('[data-host-close]').tap()
  else:page.keyboard.press('Escape')
  expect(dialog).not_to_be_visible();expect(cv).to_have_attribute('data-simulation-paused','false');expect(cv).to_have_attribute('data-resident-talk-facing','null',timeout=30000)
  assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==before;assert not errors,errors;
  if tier=='lite':assert not any('/models/' in u for u in req),req
  print('mobile' if mobile else 'desktop',tier,'actual moving resident facing, fictional dialogue, project case study, pause/resume, no extra XP; '+('no model requests' if tier=='lite' else 'existing HD generic model'),flush=True);page.close()
 b.close()
