from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64,math
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def shot(page,name):
 c=page.context.new_cdp_session(page);cap=c.send('Page.captureScreenshot',{'format':'png','fromSurface':True});(OUT/name).write_bytes(base64.b64decode(cap['data']));c.detach()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);page=b.new_page(viewport={'width':1280,'height':900},reduced_motion='reduce');errors=[];req=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('request',lambda r:req.append(r.url))
 page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="lite"]').click();stage=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(stage).to_have_attribute('data-city-mode','world',timeout=90000)
 # Use actual quick navigation controls and physical B entry/exit.
 for name,kind in [('khotwa','school'),('menupilot','cafe'),('rukza','library'),('skills','workshop')]:
  page.locator('.city-destination:has([data-city-guide="'+name+'"]) > button:first-child').click()
  # Confirm the exact rendered relocation before capturing the outside pose.
  ex,ez={"khotwa":("7.00","29.00"),"menupilot":("8.00","0.00"),"rukza":("-8.00","-5.00"),"skills":("49.00","67.00")}[name]
  expect(cv).to_have_attribute('data-player-x',ex,timeout=90000);expect(cv).to_have_attribute('data-player-z',ez,timeout=90000);expect(cv.locator('..')).to_have_attribute('data-city-relocating','false',timeout=90000)
  x,z=cv.get_attribute('data-player-x'),cv.get_attribute('data-player-z');before=page.evaluate("localStorage.getItem('amk-city-progress-v2')")
  page.locator('[data-city-enter-interior]').click();expect(cv).to_have_attribute('data-interior-id',name);expect(cv).to_have_attribute('data-interior-layout',kind);shot(page,name+'-room.png')
  page.keyboard.down('w')
  try:expect(cv).to_have_attribute('data-interior-near','exhibit',timeout=30000)
  finally:page.keyboard.up('w')
  stage.focus();page.keyboard.press('b');expect(cv).to_have_attribute('data-interior-id','');expect(cv).to_have_attribute('data-player-x',x);expect(cv).to_have_attribute('data-player-z',z)
  assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==before
 # Navigate to the ordinary storefront using actual keyboard movement.
 page.locator('[data-scenery="coast"]').click();expect(cv).to_have_attribute('data-player-x','-122.00',timeout=90000);expect(cv).to_have_attribute('data-player-z','44.00',timeout=90000);expect(cv.locator('..')).to_have_attribute('data-city-relocating','false',timeout=90000);expect(stage).to_be_focused()
 def walk_to(tx,tz):
  for _ in range(120):
   d=cv.evaluate('(c)=>({...c.dataset})');x,z,a=float(d['playerX']),float(d['playerZ']),float(d['playerHeading']);dx,dz=tx-x,tz-z
   if math.hypot(dx,dz)<.75:return
   f=dx*(-math.sin(a))+dz*(-math.cos(a));r=dx*math.cos(a)-dz*math.sin(a);keys=[]
   if abs(f)>.2:keys.append('w' if f>0 else 's')
   if abs(r)>.2:keys.append('d' if r>0 else 'a')
   for k in keys:page.keyboard.down(k)
   page.wait_for_timeout(300)
   for k in keys:page.keyboard.up(k)
  raise AssertionError(('shop path blocked',tx,tz,x,z))
 walk_to(-109.5,38.5);walk_to(-109,34)
 expect(cv).to_have_attribute('data-near-building-door','building-88',timeout=15000);expect(cv).to_have_attribute('data-player-speed','0.000');page.wait_for_timeout(350);x,z=cv.get_attribute('data-player-x'),cv.get_attribute('data-player-z')
 before=page.evaluate("localStorage.getItem('amk-city-progress-v2')")
 page.locator('[data-city-ordinary-door="building-88"]').click();expect(cv).to_have_attribute('data-interior-layout','shop');expect(cv).to_have_attribute('data-interior-decor','shop-stock-v1');expect(cv).to_have_attribute('data-camera-mode','interior');page.wait_for_timeout(400);shot(page,'ordinary-shop.png')
 # Approach the shelf from the aisle and change the camera using the actual keys.
 stage.focus();page.keyboard.down('w')
 try:expect(cv).to_have_attribute('data-interior-near','exhibit',timeout=30000)
 finally:page.keyboard.up('w')
 page.keyboard.press('r');page.keyboard.press('r');page.wait_for_timeout(400);shot(page,'ordinary-shop-shelf.png')
 for _ in range(4):page.keyboard.press('r')
 page.wait_for_timeout(400);shot(page,'ordinary-shop-shelf-opposite.png')
 assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==before
 stage.focus();page.keyboard.press('b');expect(cv).to_have_attribute('data-interior-id','');expect(cv).to_have_attribute('data-player-x',x);expect(cv).to_have_attribute('data-player-z',z)
 assert not any('/models/' in u for u in req),req;assert not errors,errors;print('Distinct school, cafe, library, workshop indoor geometry and actual entry/walk/exit restore, no XP or models',flush=True);b.close()
