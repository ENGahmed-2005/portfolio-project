from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,json,base64
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
def snap(cv):return cv.evaluate("(e)=>({x:Number(e.dataset.playerX),z:Number(e.dataset.playerZ),travel:Number(e.dataset.travelDistance),speed:Number(e.dataset.playerSpeed),blocked:e.dataset.pathBlocked,motion:e.dataset.playerMotion})")
def shot(page,name):
 cdp=page.context.new_cdp_session(page);(OUT/name).write_bytes(base64.b64decode(cdp.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));cdp.detach()
def wait(page,condition):page.wait_for_function("()=>{const d=document.querySelector('canvas[data-city-canvas]').dataset;return "+condition+"}",timeout=60000)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);report={}
 for tier in ['lite','hd']:
  page=b.new_page(viewport={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce');err=[];requests=[];page.on('pageerror',lambda e:err.append(str(e)));page.on('request',lambda r:requests.append(r.url))
  page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="'+tier+'"]').click();board=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(board).to_have_attribute('data-city-mode','world',timeout=90000)
  if tier=='hd':expect(cv).to_have_attribute('data-avatar-model','animated-human',timeout=120000);expect(cv).to_have_attribute('data-pbr-materials','4',timeout=120000)
  page.get_by_role('button',name='انتقال سريع إلى ورشة الخدمات').click();expect(cv).to_have_attribute('data-player-x','50.00',timeout=90000);expect(cv).to_have_attribute('data-player-z','-68.00',timeout=90000);expect(cv.locator('..')).to_have_attribute('data-city-relocating','false',timeout=90000);page.wait_for_timeout(450);board.focus()
  page.keyboard.down('Shift');page.keyboard.down('ArrowUp')
  try:
   expect(cv).to_have_attribute('data-path-blocked','true',timeout=60000);expect(cv).to_have_attribute('data-player-speed','0.000');expect(cv).to_have_attribute('data-player-motion','Idle');expect(page.locator('.city-blocked-hint')).to_be_visible()
   a=snap(cv);page.wait_for_timeout(900);blocked=snap(cv);assert abs(blocked['travel']-a['travel'])<.05
   blocked['hud']=page.locator('.city-location small').first.inner_text();assert blocked['hud'].startswith('0 ');shot(page,tier+'-blocked.png')
  finally:page.keyboard.up('ArrowUp');page.keyboard.up('Shift')
  expect(cv).to_have_attribute('data-path-blocked','false',timeout=15000);expect(page.locator('.city-blocked-hint')).to_have_count(0)
  board.focus();page.keyboard.down('Shift');page.keyboard.down('ArrowDown')
  try:
   wait(page,"Number(d.playerX)<48.2&&Number(d.playerSpeed)>4.1")
   freely=snap(cv);expect(cv).to_have_attribute('data-player-motion','Run');assert freely['speed']<=6.81 and freely['travel']>blocked['travel']+1.5;shot(page,tier+'-released.png')
  finally:page.keyboard.up('ArrowDown');page.keyboard.up('Shift')
  expect(cv).to_have_attribute('data-player-speed','0.000',timeout=15000)
  page.locator('[data-scenery="commons"]').click();expect(cv).to_have_attribute('data-player-x','53.00',timeout=90000);expect(cv.locator('..')).to_have_attribute('data-city-relocating','false',timeout=90000);expect(cv).to_have_attribute('data-path-blocked','false');board.focus();page.keyboard.press('f');expect(cv).to_have_attribute('data-player-mode','driving',timeout=15000)
  board.focus();page.keyboard.down('ArrowUp')
  try:
   wait(page,"Number(d.playerSpeed)>2");driving=snap(cv)
  finally:page.keyboard.up('ArrowUp')
  # Wait through deceleration, then move in reverse and check signed speed.
  wait(page,"Math.abs(Number(d.playerSpeed))<.05");board.focus();page.keyboard.down('ArrowDown')
  try:
   wait(page,"Number(d.playerSpeed)<-1.5");reverse=snap(cv)
  finally:page.keyboard.up('ArrowDown')
  report[tier]={'blocked':blocked,'freely':freely,'driving':driving,'reverse':reverse};print(tier,report[tier],flush=True)
  assert not err,err
  if tier=='lite':assert not any('/models/' in u for u in requests)
  page.close()
 mobile=b.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,reduced_motion='reduce',device_scale_factor=1);errors=[];mobile.on('pageerror',lambda e:errors.append(str(e)))
 mobile.goto(BASE+'/ar/',wait_until='domcontentloaded');mobile.locator('[data-city-start="lite"]').tap();board=mobile.locator('.city-stage');cv=mobile.locator('canvas[data-city-canvas]');expect(board).to_have_attribute('data-city-mode','world',timeout=90000)
 mobile.get_by_role('button',name='انتقال سريع إلى ورشة الخدمات').tap();expect(cv).to_have_attribute('data-player-x','50.00',timeout=90000);expect(cv).to_have_attribute('data-player-z','-68.00',timeout=90000);expect(cv.locator('..')).to_have_attribute('data-city-relocating','false',timeout=90000);j=mobile.locator('.city-joystick');expect(j).to_be_visible();mobile.wait_for_function("()=>{const e=document.querySelector('.city-joystick'),r=e?.getBoundingClientRect();return r&&e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height*.24))}",timeout=30000);r=j.bounding_box();cx=r['x']+r['width']/2;cy=r['y']+r['height']*.24;cdp=mobile.context.new_cdp_session(mobile)
 cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':cx,'y':cy,'id':1}]})
 try:
  expect(cv).to_have_attribute('data-path-blocked','true',timeout=60000);expect(cv).to_have_attribute('data-player-speed','0.000');expect(mobile.locator('.city-blocked-hint')).to_be_visible();assert mobile.evaluate('document.documentElement.scrollWidth<=innerWidth+2')
  hint=mobile.locator('.city-blocked-hint');story=mobile.locator('.city-next-story');r=hint.bounding_box();q=story.bounding_box();assert r['y']+r['height']+4<=q['y'],(r,q)
  report['portrait']=snap(cv);shot(mobile,'portrait-blocked.png')
 finally:cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
 expect(cv).to_have_attribute('data-path-blocked','false');assert not errors,errors;mobile.close()
 (OUT/'motion-tests.json').write_text(json.dumps(report,ensure_ascii=False,indent=2));b.close()
