from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64,math,json
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def shot(page,name):
 c=page.context.new_cdp_session(page);cap=c.send('Page.captureScreenshot',{'format':'png','fromSurface':True});(OUT/name).write_bytes(base64.b64decode(cap['data']));c.detach()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS)
 page=b.new_page(viewport={'width':1280,'height':900},reduced_motion='no-preference');errs=[];req=[];page.on('pageerror',lambda e:errs.append(str(e)));page.on('request',lambda r:req.append(r.url))
 page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="lite"]').click();stage=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(stage).to_have_attribute('data-city-mode','world',timeout=150000)
 def data():return cv.evaluate('(c)=>({...c.dataset})')
 def walk_to(tx,tz,dist=.66):
  for i in range(75):
   d=data();x,z,a=float(d['playerX']),float(d['playerZ']),float(d['playerHeading']);dx,dz=tx-x,tz-z
   if math.hypot(dx,dz)<dist:return
   f=dx*(-math.sin(a))+dz*(-math.cos(a));r=dx*math.cos(a)-dz*math.sin(a)
   # Input orientation set by scenic camera; use measured position to correct.
   keys=[]
   if abs(f)>.18:keys.append('w' if f>0 else 's')
   if abs(r)>.18:keys.append('d' if r>0 else 'a')
   for k in keys:page.keyboard.down(k)
   page.wait_for_timeout(300)
   for k in keys:page.keyboard.up(k)
  raise AssertionError(('walk failed',tx,tz,data()['playerX'],data()['playerZ']))
 page.locator('[data-scenery="garage"]').click();expect(stage).to_be_focused();expect(page.locator('[data-city-physics-zone]')).to_be_visible()
 before=page.evaluate("localStorage.getItem('amk-city-progress-v2')");start=json.loads(data()['physicsBodies']);shot(page,'yard-start.png')
 walk_to(9.35,85.0,.7); moved=json.loads(data()['physicsBodies']);print('cube',start,moved,flush=True);assert math.hypot(moved[0]['x']-start[0]['x'],moved[0]['z']-start[0]['z'])>.35
 page.wait_for_timeout(1800);shot(page,'cube-moved.png')
 # Reset must refuse while the player occupies an original cube location.
 walk_to(10,85,.37);page.wait_for_function("()=>JSON.parse(document.querySelector('canvas[data-city-canvas]').dataset.physicsBodies).every(p=>p.v===0)",timeout=15000);blocked=json.loads(data()['physicsBodies']);p0=(data()['playerX'],data()['playerZ']);page.locator('[data-city-physics-reset]').click();expect(page.locator('.city-toast')).to_contain_text('ابتعد');assert blocked==json.loads(data()['physicsBodies']);assert p0==(data()['playerX'],data()['playerZ']);shot(page,'reset-blocked.png')
 hud=page.locator('[data-city-physics-zone]').bounding_box();host=page.locator('.host-talk');
 if host.is_visible():
  other=host.bounding_box();assert not(hud['x']<other['x']+other['width'] and hud['x']+hud['width']>other['x'] and hud['y']<other['y']+other['height'] and hud['y']+hud['height']>other['y']),(hud,other)
 page.locator('[data-scenery="garage"]').click();p0=(data()['playerX'],data()['playerZ'],data()['travelEpoch']);page.locator('[data-city-physics-reset]').click();expect(page.locator('.city-toast')).to_contain_text('تقدّمك محفوظ');assert start==json.loads(data()['physicsBodies']);assert p0==(data()['playerX'],data()['playerZ'],data()['travelEpoch']);shot(page,'cube-restored.png')

 page.locator('[data-scenery="garage"]').click();walk_to(8,81,.85);page.wait_for_function("()=>JSON.parse(document.querySelector('canvas[data-city-canvas]').dataset.practiceProps).find(p=>p.id==='tip-tree').active",timeout=10000);page.wait_for_timeout(1000);shot(page,'tree-tipped.png')
 walk_to(10.8,81.0,.65);walk_to(14,81,.86);page.wait_for_function("()=>JSON.parse(document.querySelector('canvas[data-city-canvas]').dataset.practiceProps).find(p=>p.id==='code-glitch').active",timeout=10000);shot(page,'glitch-code.png');page.locator('[data-scenery="garage"]').click();page.locator('[data-city-physics-reset]').click();expect(page.locator('.city-toast')).to_contain_text('تقدّمك محفوظ');assert json.loads(data()['physicsBodies'])==start;assert all(not p['active'] for p in json.loads(data()['practiceProps']));page.locator('[data-scenery="coast"]').click();page.wait_for_function("()=>JSON.parse(document.querySelector('canvas[data-city-canvas]').dataset.practiceProps).every(p=>!p.active)",timeout=20000)
 assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==before;assert not errs,errs;assert not any('/models/' in u for u in req)
 print('Actual Lite keyboard: cube displaced, practice tree tipped, abstract glitch activated, no XP or model requests',flush=True)
 b.close()
