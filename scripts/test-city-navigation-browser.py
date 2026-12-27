from playwright.sync_api import sync_playwright, expect
from pathlib import Path
import os,base64,re,math,time,json
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
def shot(page,name,el=None):
 if el:el.scroll_into_view_if_needed()
 page.wait_for_timeout(180)
 cdp=page.context.new_cdp_session(page);cap=cdp.send('Page.captureScreenshot',{'format':'png','fromSurface':True,'captureBeyondViewport':False});(OUT/name).write_bytes(base64.b64decode(cap['data']));cdp.detach()
def location(cv):return (float(cv.get_attribute('data-player-x')),float(cv.get_attribute('data-player-z')))
def points(page):
 d=page.locator('.city-mini [data-local-route-line]').get_attribute('d')
 n=list(map(float,re.findall(r'-?\d+(?:\.\d+)?',d)))
 # Read the actual local map route path in world metres.
 return [(n[i],n[i+1]) for i in range(0,len(n),2)]
def distance(a,b):return math.hypot(a[0]-b[0],a[1]-b[1])
def phase(hud,value,timeout=40000):expect(hud).to_have_attribute('data-route-status',value,timeout=timeout)
def follow(page,cv,hud,board,limit=110):
 # Steer with only real keyboard input based on the visible rendered path
 # and position telemetry; no waypoint/teleport or engine state writes.
 deadline=time.monotonic()+limit;i=1;last_line=None;held=set();steps=0;prior_pos=None;stalled=0
 board.focus();page.keyboard.down('Shift')
 try:
  while time.monotonic()<deadline:
   if hud.get_attribute('data-route-status')=='arrived':return location(cv),steps
   if hud.get_attribute('data-route-status')=='planning':
    for k in held:page.keyboard.up(k)
    held=set();page.wait_for_timeout(150);continue
   phase(hud,'active',timeout=15000)
   data=page.evaluate("()=>{const c=document.querySelector('canvas[data-city-canvas]'),p=document.querySelector('.city-mini [data-local-route-line]');return {x:+c.dataset.playerX,z:+c.dataset.playerZ,heading:+c.dataset.playerHeading,d:p?.getAttribute('d')}}")
   if not data['d']:page.wait_for_timeout(100);continue
   nn=list(map(float,re.findall(r'-?\d+(?:\.\d+)?',data['d'])))
   pp=[(nn[i],nn[i+1]) for i in range(0,len(nn),2)];signature=data['d']
   pos=(data['x'],data['z']);heading=data['heading']
   stalled=stalled+1 if prior_pos is not None and distance(pos,prior_pos)<.045 else 0;prior_pos=pos
   if signature!=last_line:i=1;last_line=signature
   while i<len(pp)-1 and distance(pos,pp[i])<1.5:i+=1
   if i>=len(pp):i=len(pp)-1
   dx,dz=pp[i][0]-pos[0],pp[i][1]-pos[1]
   right=dx*math.cos(heading)-dz*math.sin(heading);front=-dx*math.sin(heading)-dz*math.cos(heading)
   desired=set()
   if abs(front)>0.25 and abs(front)>abs(right)*.42:desired.add('w' if front>0 else 's')
   if abs(right)>0.25 and abs(right)>abs(front)*.42:desired.add('d' if right>0 else 'a')
   # If a canal edge blocks forward motion, align laterally to the actual path.
   if stalled>=3 and abs(right)>.22:desired={'d' if right>0 else 'a'}
   if not desired:
    for k in held:page.keyboard.up(k)
    held=set();page.wait_for_timeout(180);continue
   for k in held-desired:page.keyboard.up(k)
   for k in desired-held:page.keyboard.down(k)
   held=desired;steps+=1
   if steps%40==0:print('Walking checkpoint',pos,'toward',pp[i],flush=True)
   page.wait_for_timeout(180)
  raise AssertionError("Unable to reach route destination, position="+str(location(cv))+" route="+str(points(page)))
 finally:
  for k in held:page.keyboard.up(k)
  page.keyboard.up('Shift')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS)
 page=b.new_page(viewport={'width':1280,'height':900},screen={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce')
 req=[];errors=[];page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(BASE+'/ar/',wait_until='domcontentloaded');expect(page.locator('[data-city-start="lite"]')).to_be_enabled(timeout=90000)
 page.locator('[data-city-start="lite"]').click();board=page.locator('.city-stage');expect(board).to_have_attribute('data-city-mode','world',timeout=90000)
 cv=page.locator('canvas[data-city-canvas]');expect(cv).to_have_attribute('data-player-z','89.00')
 assert int(cv.get_attribute('data-residential-triangles'))>=14000
 start=location(cv);page.locator('[data-city-next-guide="experience"]').click();hud=page.locator('.city-route-hud');phase(hud,'active')
 assert distance(location(cv),start)<.2,"route creation teleported player"
 assert int(cv.get_attribute('data-guide-markers'))>0
 expect(page.locator('.city-local-map')).to_have_attribute('data-local-map-span','30');expect(page.locator('[data-local-map-edge]')).to_have_count(1);route=points(page);assert distance(route[0],start)<.3 and distance(route[-1],(-7,34))<2,route
 expect(hud.locator('.crh-distance')).to_be_visible()
 shot(page,'guided-start.png',board)
 page.locator('.city-mini').click();expect(page.locator('.city-map-panel [data-city-route-line]')).to_be_visible();shot(page,'guided-map.png',board)
 page.locator('.city-map-panel button[aria-label=\"Close map\"],.city-map-panel button[aria-label=\"أغلق الخريطة\"]').click()
 end,steps=follow(page,cv,hud,board,limit=130);assert distance(end,(-7,34))<3,(end,steps)
 phase(hud,'arrived');shot(page,'guided-arrival.png',board)
 hud.get_by_role('button',name='زيارة',exact=True).click();expect(page.locator('.city-detail')).to_be_visible()
 expect(page.locator('.city-detail h2').first).to_contain_text('هنا بدأت الرحلة')
 assert page.locator('.city-route-hud').count()==0
 assert not page.evaluate("JSON.parse(localStorage.getItem('amk-city-progress-v2')||'{}').completed?.includes('experience')??false")
 print('Actual guided walking reached destination from spawn, no teleport; visitor opened story manually with no fake XP. Steps',steps,'destination',end,flush=True)
 page.get_by_role('button',name='أغلق المحطة').click()
 page.locator('.city-bottom button').click();expect(cv).to_have_attribute('data-player-z','89.00')
 board.focus();page.keyboard.press('f');expect(cv).to_have_attribute('data-player-mode','driving',timeout=10000);expect(page.locator('.city-local-map')).to_have_attribute('data-local-map-span','50')
 pos=location(cv);page.locator('[data-city-next-guide="experience"]').click();phase(hud,'active');expect(hud).to_contain_text('قيادة');assert distance(location(cv),pos)<.3
 shot(page,'drive-route.png',board)
 board.focus();page.keyboard.down('w');page.wait_for_function("(p)=>Math.hypot(Number(document.querySelector('canvas').dataset.playerX)-p[0],Number(document.querySelector('canvas').dataset.playerZ)-p[1])>2",arg=list(pos),timeout=20000);page.keyboard.up('w')
 hud.get_by_role('button',name='إلغاء المسار').click();expect(hud).to_have_count(0);expect(cv).to_have_attribute('data-guide-markers','0')
 # Select map guidance while driving, change mobility, verify new route radius.
 page.locator('.city-mini').click();page.locator('[data-city-map-guide="khotwa"]').click();phase(hud,'active');expect(hud).to_contain_text('قيادة')
 board.focus();page.keyboard.press('f');expect(cv).to_have_attribute('data-player-mode','walking');expect(page.locator('.city-local-map')).to_have_attribute('data-local-map-span','30');phase(hud,'active');expect(hud).to_contain_text('مشياً')
 hud.get_by_role('button',name='إلغاء المسار').click();expect(hud).to_have_count(0)
 assert not any('/models/' in u for u in req),req;assert not errors,errors
 print('Driving moves with planned guidance, cancel clears markers, switching to foot replans; no model requests or page errors.',flush=True)
 page.close()
 mobile=b.new_page(viewport={'width':390,'height':844},device_scale_factor=1,has_touch=True,is_mobile=True,reduced_motion='reduce')
 mreq=[];mobile.on('request',lambda r:mreq.append(r.url));mobile.goto(BASE+'/ar/',wait_until='domcontentloaded');mobile.locator('[data-city-start="lite"]').tap();mboard=mobile.locator('.city-stage');expect(mboard).to_have_attribute('data-city-mode','world',timeout=90000)
 mobile.locator('[data-city-next-guide="experience"]').tap();mhud=mobile.locator('.city-route-hud');phase(mhud,'active')
 assert mhud.evaluate('(e)=>e.scrollWidth<=e.clientWidth+2'),"HUD horizontal overflow"
 expect(mobile.locator('.city-local-map')).to_have_attribute('data-local-map-span','30');assert mobile.evaluate('document.documentElement.scrollWidth<=innerWidth+2')
 shot(mobile,'mobile-route.png',mboard)
 mcv=mobile.locator('canvas[data-city-canvas]');origin=location(mcv);j=mobile.locator('.city-joystick');r=j.bounding_box();cdp=mobile.context.new_cdp_session(mobile)
 x=r['x']+r['width']/2;y=r['y']+r['height']/2-35
 cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
 try:mobile.wait_for_function("(p)=>Math.hypot(Number(document.querySelector('canvas').dataset.playerX)-p[0],Number(document.querySelector('canvas').dataset.playerZ)-p[1])>.4",arg=list(origin),timeout=20000)
 finally:cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
 mhud.get_by_role('button',name='إلغاء المسار').tap();expect(mhud).to_have_count(0);assert not any('/models/' in u for u in mreq)
 print('Portrait mobile guidance by touch, joystick movement and cancellation, no HD requests.',flush=True)
 b.close()
