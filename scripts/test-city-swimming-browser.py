from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64,math
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def shot(page,name):
 c=page.context.new_cdp_session(page);cap=c.send('Page.captureScreenshot',{'format':'png','fromSurface':True});(OUT/name).write_bytes(base64.b64decode(cap['data']));c.detach()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS)
 for tier in ['lite','hd']:
  page=b.new_page(viewport={'width':1280,'height':900},reduced_motion='no-preference');errs=[];req=[];page.on('pageerror',lambda e:errs.append(str(e)));page.on('request',lambda r:req.append(r.url))
  page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="'+tier+'"]').click();stage=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(stage).to_have_attribute('data-city-mode','world',timeout=150000)
  if tier=='hd':expect(cv).to_have_attribute('data-avatar-portrait','amk-anatomical-hd',timeout=150000)
  page.locator('[data-scenery="coast"]').click();expect(cv).to_have_attribute('data-player-x','-122.00',timeout=90000);expect(cv).to_have_attribute('data-player-z','44.00',timeout=90000);expect(cv.locator('..')).to_have_attribute('data-city-relocating','false',timeout=90000);expect(stage).to_be_focused()
  page.keyboard.down('w')
  try:expect(cv).to_have_attribute('data-boat-board','true',timeout=120000)
  finally:page.keyboard.up('w')
  expect(cv).to_have_attribute('data-player-speed','0.000',timeout=30000);page.wait_for_timeout(350)
  x,z=cv.get_attribute('data-player-x'),cv.get_attribute('data-player-z');before=page.evaluate("localStorage.getItem('amk-city-progress-v2')")
  page.locator('[data-city-swim]').click();expect(cv).to_have_attribute('data-swimming','true');expect(cv).to_have_attribute('data-boating','false');expect(cv).to_have_attribute('data-camera-mode','swim',timeout=30000);expect(cv).to_have_attribute('data-player-motion','Swimming')
  expect(cv).to_have_attribute('data-swim-float-blend','0.000');assert float(cv.get_attribute('data-swim-float-y'))< -1;shot(page,tier+'-swim-start.png');stage.focus();page.keyboard.press('v');expect(cv).to_have_attribute('data-camera-mode','swim');page.keyboard.press('v')
  stage.focus();page.keyboard.down('w')
  try:page.wait_for_function("()=>+document.querySelector('canvas[data-city-canvas]').dataset.playerZ>54",timeout=120000);page.wait_for_function("()=>+document.querySelector('canvas[data-city-canvas]').dataset.swimWakeStrength>.2",timeout=30000);page.wait_for_function("()=>+document.querySelector('canvas[data-city-canvas]').dataset.swimFloatBlend>.8",timeout=20000);shot(page,tier+'-swim-moving.png')
  finally:page.keyboard.up('w')
  expect(cv).to_have_attribute('data-swim-float-blend','0.000',timeout=30000);shot(page,tier+'-swim-settled.png')
  old=float(cv.get_attribute('data-player-heading'));stage.focus();page.keyboard.down('d')
  try:page.wait_for_function("(a)=>Math.abs(+document.querySelector('canvas[data-city-canvas]').dataset.playerHeading-a)>.5",arg=old,timeout=60000)
  finally:page.keyboard.up('d')
  stage.focus();page.keyboard.press('e');expect(cv).to_have_attribute('data-swimming','true');page.locator('[data-city-return-pier]').click();expect(cv).to_have_attribute('data-swimming','false');expect(cv).to_have_attribute('data-swim-wake-strength','0.000',timeout=30000);expect(cv).to_have_attribute('data-swim-float-blend','0.000');expect(cv).to_have_attribute('data-player-x',x);expect(cv).to_have_attribute('data-player-z',z);expect(cv).to_have_attribute('data-player-motion','Idle',timeout=30000);shot(page,tier+'-return.png')
  stage.focus();page.keyboard.press('e');expect(cv).to_have_attribute('data-boating','true');expect(cv).to_have_attribute('data-swimming','false');stage.focus();page.keyboard.press('e');expect(cv).to_have_attribute('data-boating','false')
  assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==before;assert not errs,errs
  if tier=='lite':assert not any('/models/' in u for u in req),req
  print(tier,'actual swim entry, move, steer, far exit refused, explicit return, previous boat boarding/dock unaffected, no XP',flush=True);page.close()
 b.close()
