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
 deadline=time.monotonic()+limit;held=set();steps=0;prior_pos=None;stalled=0
 board.focus()
 try:
  while time.monotonic()<deadline:
   if hud.get_attribute('data-route-status')=='arrived':return location(cv),steps
   if hud.get_attribute('data-route-status')=='planning':
    for k in held:page.keyboard.up(k)
    held=set();page.wait_for_timeout(150);continue
   phase(hud,'active',timeout=15000)
   data=page.evaluate("""()=>{const c=document.querySelector('canvas[data-city-canvas]'),p=document.querySelector('.city-mini [data-local-route-line]'),m=document.querySelector('.city-local-map');return {x:+c.dataset.playerX,z:+c.dataset.playerZ,heading:+c.dataset.playerHeading,d:p?.getAttribute('d'),gx:+m?.dataset.guidanceX,gz:+m?.dataset.guidanceZ}}""")
   if not data['d'] or not math.isfinite(data['gx']):page.wait_for_timeout(100);continue
   pos=(data['x'],data['z']);heading=data['heading'];goal=(data['gx'],data['gz'])
   stalled=stalled+1 if prior_pos is not None and distance(pos,prior_pos)<.04 else 0;prior_pos=pos
   dx,dz=goal[0]-pos[0],goal[1]-pos[1]
   right=dx*math.cos(heading)-dz*math.sin(heading);front=-dx*math.sin(heading)-dz*math.cos(heading)
   desired=set()
   # Use smaller steps around turns and the rail, rather than overrun the marker.
   if abs(front)>.12 and abs(front)>abs(right)*.55:desired.add('w' if front>0 else 's')
   if abs(right)>.12 and abs(right)>abs(front)*.55:desired.add('d' if right>0 else 'a')
   # When diagonal motion is blocked, alternate a small alignment step and forward.
   if stalled>=2:
    if stalled%4 in (2,3) and abs(right)>.09:desired={'d' if right>0 else 'a'}
    elif abs(front)>.09:desired={'w' if front>0 else 's'}
   near_bank=any(abs(pos[1]-z)<5.5 for z in (18,-24.5,96))
   if desired and not near_bank and distance(pos,goal)>5 and stalled==0:desired.add('Shift')
   for k in held-desired:page.keyboard.up(k)
   for k in desired-held:page.keyboard.down(k)
   held=desired;steps+=1
   if steps%45==0:print('Walking checkpoint',pos,'toward',goal,'stalled=',stalled,flush=True)
   page.wait_for_timeout(100 if near_bank or distance(pos,goal)<5 else 180)
  raise AssertionError("Unable to reach route destination, position="+str(location(cv))+" route="+str(points(page)))
 finally:
  for k in held:page.keyboard.up(k)

with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS)
 page=b.new_page(viewport={'width':1280,'height':900},screen={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce')
 req=[];errs=[];page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:errs.append(str(e)))
 page.goto(BASE+'/ar/',wait_until='domcontentloaded');expect(page.locator('[data-city-start="lite"]')).to_be_enabled(timeout=90000)
 page.locator('[data-city-start="lite"]').click();board=page.locator('.city-stage');expect(board).to_have_attribute('data-city-mode','world',timeout=90000);cv=page.locator('canvas[data-city-canvas]');expect(cv).to_have_attribute('data-player-z','89.00')
 passport=page.locator('.city-courier-hud');expect(passport).to_have_attribute('data-courier-state','idle');start=location(cv);epoch=cv.get_attribute('data-travel-epoch');origin=float(cv.get_attribute('data-travel-distance'))
 passport.get_by_role('button',name='ابدأ الجولة').click();expect(page.locator('.city-local-map')).to_have_attribute('data-local-map-span','30');expect(passport).to_have_attribute('data-courier-state','active')
 hud=page.locator('.city-route-hud');phase(hud,'active');assert distance(location(cv),start)<.2 and cv.get_attribute('data-travel-epoch')==epoch
 expect(page.locator('.city-mini [data-local-route-line]')).to_be_visible(timeout=40000);shot(page,'passport-start.png',board)
 # Cancel only guidance, retain challenge, resume without a teleport.
 hud.get_by_role('button',name='إلغاء المسار').click();expect(hud).to_have_count(0);expect(passport).to_have_attribute('data-courier-state','active')
 passport.get_by_role('button',name='استأنف المسار').click();phase(hud,'active');assert cv.get_attribute('data-travel-epoch')==epoch
 targets=[(-7,34),(7,29),(8,0)]
 leg_names=['بداية الرحلة','مدرسة خطوة','مطعم MenuPilot']
 def saved():
  return page.evaluate("JSON.parse(localStorage.getItem('amk-city-progress-v2')||'{}')")
 for i,(loc,name) in enumerate(zip(targets,leg_names)):
  phase(hud,'active');expect(hud).to_contain_text(name)
  end,steps=follow(page,cv,hud,board,limit=155)
  assert distance(end,loc)<=3,(end,loc);assert cv.get_attribute('data-travel-epoch')==epoch
  phase(hud,'arrived');shot(page,'passport-arrive-'+str(i+1)+'.png',board)
  # The final click alone should only earn badge: no project mission completion.
  before=saved()
  hud.get_by_role('button',name='اختم',exact=True).click()
  if i<2:
   expect(passport.locator('.cch-stamped')).to_have_count(i+1)
   assert not saved().get('courierCompleted',False)
  else:
   expect(passport).to_have_attribute('data-courier-state','completed');expect(passport.locator('.cch-stamped')).to_have_count(3)
   page.wait_for_function("JSON.parse(localStorage.getItem('amk-city-progress-v2')||'{}').courierCompleted===true")
   after=saved();assert after.get('completed',[])==before.get('completed',[])==[]
   assert after.get('visited',[])==before.get('visited',[]) # stamps are not story visits
  print('Stamp',i+1,'real position',end,'actual cumulative distance',cv.get_attribute('data-travel-distance'),'keyboard steps',steps,flush=True)
 assert float(cv.get_attribute('data-travel-distance'))-origin>70
 assert cv.get_attribute('data-travel-epoch')==epoch
 shot(page,'passport-complete.png',passport)
 # Practice replay, shortcut explicitly cancels circuit without earning more.
 passport.get_by_role('button',name='أعد الجولة').click();expect(passport).to_have_attribute('data-courier-state','active')
 page.locator('.city-directory button').filter(has_text='بداية الرحلة').first.click();expect(passport).to_have_attribute('data-courier-state','completed')
 assert cv.get_attribute('data-travel-epoch')!=epoch
 expect(passport.locator('.cch-message')).to_contain_text('الانتقال السريع')
 assert saved().get('courierCompleted') is True and saved().get('completed',[])==[]
 assert not errs,errs;assert not any('/models/' in u for u in req)
 print('Full optional 3-stop journey earned one persistent badge without teleport, no story XP or fake visits; replay quick travel cancels.',flush=True)
 # Active run is deliberately not restored across world recreation.
 page.reload(wait_until='domcontentloaded');page.locator('[data-city-start="lite"]').click();expect(page.locator('.city-stage')).to_have_attribute('data-city-mode','world',timeout=90000)
 expect(passport).to_have_attribute('data-courier-state','completed');expect(passport.locator('.cch-stamped')).to_have_count(3)
 print('Persistent badge survives reload; run is not restored into a reset world.',flush=True)
 # Unlock actually earned teal, then verify it through same-origin reload and actual language switch.
 page.locator('[data-scenery="garage"]').click();page.get_by_role('button',name='معاينة السيارة').click()
 teal=page.locator('button[data-garage-paint="teal"]');expect(teal).to_be_enabled();teal.click();expect(cv).to_have_attribute('data-garage-paint-actual','248986')
 page.wait_for_function("JSON.parse(localStorage.getItem('amk-city-progress-v2')).garagePaint==='teal'")
 shot(page,'earned-teal-same-origin.png',board)
 page.get_by_role('button',name='أغلق ورشة الألوان').click();page.get_by_role('link',name=re.compile('English')).first.click();page.wait_for_url(lambda url:'/ar/' not in url)
 page.locator('[data-city-start="lite"]').click();expect(cv).to_have_attribute('data-garage-paint-actual','248986',timeout=90000)
 expect(passport).to_have_attribute('data-courier-state','completed')
 page.get_by_role('button',name='Inspect car').click();expect(teal).to_have_attribute('data-selected','yes');shot(page,'earned-teal-english.png',board)
 page.reload(wait_until='domcontentloaded');page.locator('[data-city-start="lite"]').click();expect(cv).to_have_attribute('data-garage-paint-actual','248986',timeout=90000)
 assert saved().get('courierCompleted') is True and saved()['garagePaint']=='teal';assert not errs,errs
 print('Actual earned courier paint survives Arabic→English navigation and same-origin reload.',flush=True)
 page.close()
 mobile=b.new_page(viewport={'width':390,'height':844},device_scale_factor=1,has_touch=True,is_mobile=True,reduced_motion='reduce')
 mreq=[];mobile.on('request',lambda r:mreq.append(r.url));mobile.goto(BASE+'/ar/',wait_until='domcontentloaded');mobile.locator('[data-city-start="lite"]').tap();mboard=mobile.locator('.city-stage');expect(mboard).to_have_attribute('data-city-mode','world',timeout=90000)
 mp=mobile.locator('.city-courier-hud');mp.get_by_role('button',name='ابدأ الجولة').tap();mh=mobile.locator('.city-route-hud');phase(mh,'active')
 assert mp.evaluate('(e)=>e.scrollWidth<=e.clientWidth+2') and mh.evaluate('(e)=>e.scrollWidth<=e.clientWidth+2')
 shot(mobile,'mobile-passport-route.png',mboard)
 mcv=mobile.locator('canvas[data-city-canvas]');pos=location(mcv);origin=float(mcv.get_attribute('data-travel-distance'));j=mobile.locator('.city-joystick');r=j.bounding_box();cdp=mobile.context.new_cdp_session(mobile);x=r['x']+r['width']/2;y=r['y']+r['height']/2-35
 cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
 try:mobile.wait_for_function("(d)=>Number(document.querySelector('canvas[data-city-canvas]').dataset.travelDistance)>d+.4",arg=origin,timeout=20000)
 finally:cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
 mp.get_by_role('button',name='ألغِ التحدي').tap();expect(mp).to_have_attribute('data-courier-state','idle');expect(mh).to_have_count(0)
 shot(mobile,'mobile-passport-panel.png',mp);assert not any('/models/' in u for u in mreq)
 print('Portrait touch passport start, actual travel counter increments, cancel, no horizontal overflow or HD requests.',flush=True)
 b.close()
