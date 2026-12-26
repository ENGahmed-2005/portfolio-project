from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64,json,math
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def shot(page,name):
 c=page.context.new_cdp_session(page);(OUT/name).write_bytes(base64.b64decode(c.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));c.detach()
def pose(cv,m):
 d=cv.evaluate("(c)=>({x:+c.dataset.playerX,z:+c.dataset.playerZ})");p=m.locator('[data-room-player]');local=(float(p.get_attribute('data-room-player-x')),float(p.get_attribute('data-room-player-z')))
 assert math.hypot(local[0]-(d['x']-900),local[1]-(d['z']-900))<.8,(local,d)
 return {'local':local,'desk':int(m.get_attribute('data-room-desk-distance')),'exit':int(m.get_attribute('data-room-exit-distance'))}
def wait_move(page,cv,previous):
 page.wait_for_function("n=>+document.querySelector('canvas[data-city-canvas]').dataset.renderCount>n",arg=previous,timeout=60000);page.wait_for_timeout(350)
def overlap(a,b):
 return a['x']<b['x']+b['width'] and b['x']<a['x']+a['width'] and a['y']<b['y']+b['height'] and b['y']<a['y']+a['height']
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);report={}
 page=browser.new_page(viewport={'width':1280,'height':900},reduced_motion='reduce');errs=[];req=[];page.on('pageerror',lambda e:errs.append(str(e)));page.on('request',lambda r:req.append(r.url));page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="lite"]').click();stage=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');m=page.locator('[data-room-map]');expect(stage).to_have_attribute('data-city-mode','world',timeout=90000);expect(m).to_have_count(0)
 page.locator('[data-scenery="harborwalk"]').click();stage.focus();page.keyboard.down('d')
 try:expect(cv).to_have_attribute('data-near-building-door','building-89',timeout=60000)
 finally:page.keyboard.up('d')
 expect(cv).to_have_attribute('data-player-speed','0.000');before=(cv.get_attribute('data-player-x'),cv.get_attribute('data-player-z'),page.evaluate("localStorage.getItem('amk-city-progress-v2')"))
 frame=int(cv.get_attribute('data-render-count'));stage.focus();page.keyboard.press('b');expect(cv).to_have_attribute('data-interior-id','building-89');expect(m).to_be_visible();expect(page.locator('.city-mini')).to_be_hidden();expect(cv).to_have_attribute('data-camera-mode','interior');start=pose(cv,m);assert start['desk']>=8 and start['exit']<=3,start
 wait_move(page,cv,frame);shot(page,'room-map-entry.png')
 frame=int(cv.get_attribute('data-render-count'));stage.focus();page.keyboard.down('w')
 try:expect(cv).to_have_attribute('data-interior-near','exhibit',timeout=30000)
 finally:page.keyboard.up('w')
 expect(cv).to_have_attribute('data-player-speed','0.000');end=pose(cv,m);assert end['desk']<start['desk']-4 and end['exit']>start['exit']+4,(start,end)
 wait_move(page,cv,frame);shot(page,'room-map-desk.png')
 stage.focus();page.keyboard.press('b');expect(cv).to_have_attribute('data-interior-id','');expect(m).to_have_count(0);expect(page.locator('.city-mini')).to_be_visible();assert before==(cv.get_attribute('data-player-x'),cv.get_attribute('data-player-z'),page.evaluate("localStorage.getItem('amk-city-progress-v2')"));assert not errs,errs;assert not any('/models/' in u for u in req),req
 report['desktop']={'entry':start,'desk':end};page.close()
 # Mobile landmark room, actual tap and joystick, not an injected pose.
 for width in [390,320]:
  mpage=browser.new_page(viewport={'width':width,'height':844},is_mobile=True,has_touch=True,reduced_motion='reduce',device_scale_factor=1);errors=[];mpage.on('pageerror',lambda e:errors.append(str(e)))
  mpage.goto(BASE+'/',wait_until='domcontentloaded');mpage.locator('[data-city-start="lite"]').tap(timeout=90000);stage=mpage.locator('.city-stage');cv=mpage.locator('canvas[data-city-canvas]');room=mpage.locator('[data-room-map]');expect(stage).to_have_attribute('data-city-mode','world',timeout=90000)
  mpage.locator('.city-destination:has([data-city-guide="khotwa"]) > button:first-child').tap();frame=int(cv.get_attribute('data-render-count'));mpage.locator('[data-city-enter-interior]').tap();expect(cv).to_have_attribute('data-interior-id','khotwa');expect(room).to_be_visible();expect(cv).to_have_attribute('data-camera-mode','interior')
  wait_move(mpage,cv,frame);r=room.bounding_box();h=mpage.locator('.city-interior-hud').bounding_box();l=mpage.locator('.city-location').bounding_box();assert not overlap(r,h) and not overlap(r,l),(width,r,h,l);assert mpage.evaluate('document.documentElement.scrollWidth<=innerWidth+2')
  origin=pose(cv,room);shot(mpage,f'room-map-mobile-{width}.png')
  if width==390:
   j=mpage.locator('.city-joystick');box=j.bounding_box();cx,cy=box['x']+box['width']/2,box['y']+box['height']/2;cdp=mpage.context.new_cdp_session(mpage)
   cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':cx,'y':cy-35,'id':1}]})
   try:expect(cv).to_have_attribute('data-interior-near','exhibit',timeout=45000)
   finally:cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
   expect(cv).to_have_attribute('data-player-speed','0.000');current=pose(cv,room);assert current['desk']<origin['desk']-4,(origin,current);report['mobile390']={'entry':origin,'desk':current}
  mpage.locator('[data-city-interior-exit]').tap();expect(cv).to_have_attribute('data-interior-id','');expect(room).to_have_count(0);assert not errors,errors;mpage.close()
 (OUT/'room-map.json').write_text(json.dumps(report));print(report,flush=True);browser.close()
