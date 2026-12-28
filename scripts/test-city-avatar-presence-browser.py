"""Real browser upper-bone response, position-preserving glance and calm mode."""
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,json,base64
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def pose(cv):return [float(n) for n in cv.get_attribute('data-avatar-presence').split(',')]
def loc(cv):return cv.evaluate("e=>[e.dataset.playerX,e.dataset.playerZ,e.dataset.travelEpoch,e.dataset.travelDistance]")
def shot(page,name):
 c=page.context.new_cdp_session(page);cap=c.send('Page.captureScreenshot',{'format':'png','fromSurface':True});(OUT/(name+'.png')).write_bytes(base64.b64decode(cap['data']));c.detach()
def portrait(page,cv,name,yaw):
 before=int(cv.get_attribute('data-render-count') or 0)
 page.locator('[data-city-photo-toggle]').click(timeout=90000)
 expect(cv).to_have_attribute('data-photo-mode','yes',timeout=90000)
 for axis,v in [('yaw',yaw),('distance',4),('height',2),('fov',19)]:page.locator('[data-photo-axis="'+axis+'"]').fill(str(v),timeout=90000)
 expect(cv).to_have_attribute('data-photo-yaw',str(yaw),timeout=60000)
 expect(cv).to_have_attribute('data-photo-fov','19',timeout=60000)
 expect(cv).to_have_attribute('data-photo-confirmed','true',timeout=60000)
 page.wait_for_function("(n)=>+document.querySelector('canvas[data-city-canvas]').dataset.renderCount>n",arg=before,timeout=90000)
 page.wait_for_timeout(500);shot(page,name)
 page.locator('[data-photo-close]').click(timeout=90000);expect(cv).to_have_attribute('data-photo-mode','no',timeout=90000)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS)
 page=b.new_page(viewport={'width':1000,'height':900},device_scale_factor=1,reduced_motion='no-preference')
 errs=[];page.on('pageerror',lambda e:errs.append(str(e)))
 page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="hd"]').click(timeout=90000)
 board=page.locator('.city-stage');expect(board).to_have_attribute('data-city-mode','world',timeout=120000);cv=page.locator('canvas[data-city-canvas]')
 expect(cv).to_have_attribute('data-real-avatar-model','ready',timeout=120000);expect(cv).to_have_attribute('data-avatar-presence-active','true',timeout=120000)
 page.locator('[data-scenery="plaza"]').click(timeout=90000);expect(cv).to_have_attribute('data-player-x','-94.10',timeout=90000);expect(cv.locator('..')).to_have_attribute('data-city-relocating','false',timeout=90000)
 page.wait_for_function("()=>Math.abs(Number(document.querySelector('canvas[data-city-canvas]').dataset.avatarPresence.split(',')[2]))<.5",timeout=60000)
 pos=loc(cv);progress=page.evaluate("localStorage.getItem('amk-city-progress-v2')");neutral=pose(cv)
 portrait(page,cv,'portrait-neutral',180)
 board.focus()
 for _ in range(3):page.keyboard.press('r')
 page.wait_for_function("()=>Number(document.querySelector('canvas[data-city-canvas]').dataset.avatarPresence.split(',')[2])>9",timeout=90000)
 glance=pose(cv);assert loc(cv)==pos and page.evaluate("localStorage.getItem('amk-city-progress-v2')")==progress
 assert abs(glance[0])<.5 and abs(glance[1])<.5 and 9<glance[2]<14,glance
 portrait(page,cv,'portrait-glance',129)
 assert loc(cv)==pos
 print('PASS real stationary head response, no position/progress change',neutral,glance,flush=True)
 # Actual direction change while moving drives an upper-body lean.
 board.focus();page.keyboard.down('Shift');page.keyboard.down('w')
 try:
  expect(cv).to_have_attribute('data-player-motion','Run',timeout=60000)
  page.wait_for_function("()=>Number(document.querySelector('canvas[data-city-canvas]').dataset.avatarPresence.split(',')[0])<-1.5",timeout=60000)
  run=pose(cv);shot(page,'running-lean')
 finally:page.keyboard.up('w');page.keyboard.up('Shift')
 expect(cv).to_have_attribute('data-player-motion','Idle',timeout=60000)
 assert float(cv.get_attribute('data-travel-distance'))>float(pos[3])+1
 # Actual user-facing calm motion control restores neutral pose.
 board.focus();page.keyboard.press('h');expect(page.locator('[data-city-pause-open]')).to_be_visible(timeout=90000)
 page.locator('[data-city-calm-motion]').check(timeout=90000);expect(cv).to_have_attribute('data-avatar-presence-active','false',timeout=90000)
 expect(cv).to_have_attribute('data-avatar-presence','0.00,0.00,0.00',timeout=60000)
 page.locator('[data-city-pause-resume]').click(timeout=90000)
 assert not errs,errs;(OUT/'presence.json').write_text(json.dumps({'neutral':neutral,'glance':glance,'run':run,'calm':pose(cv),'stationaryPosition':pos},indent=2))
 print('PASS actual run response and calm motion restores neutral pose',run,flush=True);page.close()
 page=b.new_page(viewport={'width':390,'height':844},device_scale_factor=1,reduced_motion='reduce',has_touch=True,is_mobile=True)
 requests=[];page.on('request',lambda q:requests.append(q.url))
 page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="lite"]').tap(timeout=90000)
 cv=page.locator('canvas[data-city-canvas]');expect(page.locator('.city-stage')).to_have_attribute('data-city-mode','world',timeout=120000);expect(cv).to_have_attribute('data-avatar-presence-active','false',timeout=60000)
 assert not any('/models/' in u for u in requests);print('PASS fresh reduced-motion Lite zero model downloads',flush=True);b.close()
