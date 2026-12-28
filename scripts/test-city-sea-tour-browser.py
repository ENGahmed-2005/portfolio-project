"""Actual optional three-stop PERN sea tour, keyboard and touch. No fake movement."""
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,json,math,base64
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
STOPS=[(-146.2,67.5,2.8),(-168,87,5),(-182,112,6)]
def shot(page,name):
 c=page.context.new_cdp_session(page);(OUT/name).write_bytes(base64.b64decode(c.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));c.detach()
def state(cv):return cv.evaluate("""c=>{const d=c.dataset;return {x:+d.playerX,z:+d.playerZ,yaw:+d.playerHeading,speed:+d.playerSpeed,epoch:d.travelEpoch,travel:+d.travelDistance,target:JSON.parse(d.seaTourTarget||'null'),boating:d.boating}}""")
def touch_hold(page,joy,cond):
 joy.scroll_into_view_if_needed(timeout=90000);r=joy.bounding_box();assert r,r
 cx=r['x']+r['width']*.5;cy=r['y']+r['height']*.22
 c=page.context.new_cdp_session(page);c.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':cx,'y':cy,'id':1}]})
 try:cond()
 finally:c.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});c.detach()
def setup(b,mobile=False):
 page=b.new_page(viewport={'width':390,'height':844} if mobile else {'width':1280,'height':900},has_touch=mobile,is_mobile=mobile,reduced_motion='reduce');err=[];req=[];page.on('pageerror',lambda e:err.append(str(e)));page.on('request',lambda r:req.append(r.url))
 act=lambda loc:loc.tap(timeout=90000) if mobile else loc.click(timeout=90000)
 page.goto(BASE+('/' if mobile else '/ar/'),wait_until='domcontentloaded');board=page.locator('.city-stage');cv=board.locator('canvas[data-city-canvas]');act(page.locator('[data-city-start="lite"]'));expect(board).to_have_attribute('data-city-mode','world',timeout=150000)
 act(page.locator('[data-scenery="coast"]'));expect(cv).to_have_attribute('data-player-x','-122.00',timeout=90000);expect(cv).to_have_attribute('data-player-z','44.00',timeout=90000);expect(cv.locator('..')).to_have_attribute('data-city-relocating','false',timeout=90000)
 saved=page.evaluate("localStorage.getItem('amk-city-progress-v2')")
 if mobile:touch_hold(page,board.locator('.city-joystick'),lambda:expect(cv).to_have_attribute('data-boat-board','true',timeout=90000))
 else:
  board.focus();page.keyboard.down('w')
  try:expect(cv).to_have_attribute('data-boat-board','true',timeout=90000)
  finally:page.keyboard.up('w')
 expect(cv).to_have_attribute('data-player-speed','0.000',timeout=90000);pier=state(cv)
 if mobile:act(board.locator('.city-action button').first)
 else:board.focus();page.keyboard.press('e')
 expect(cv).to_have_attribute('data-boating','true',timeout=90000);expect(cv).to_have_attribute('data-camera-mode','boat',timeout=90000);expect(cv).to_have_attribute('data-boat-dock','true',timeout=90000)
 expect(board.locator('[data-sea-tour-start]')).to_be_visible(timeout=90000)
 return page,board,cv,act,err,req,saved,pier
def check_target(page,cv,i):
 x,z,r=STOPS[i];page.wait_for_function("""a=>{let m=JSON.parse(document.querySelector('canvas[data-city-canvas]').dataset.seaTourTarget||'null');return m?.x===a[0]&&m?.z===a[1]&&m?.radius===a[2]}""",arg=[x,z,r],timeout=90000)
def finish_leg(page,board,cv,index):
 # Real actual WASD pulses; choose direction only from observed boat pose.
 tour=board.locator('[data-sea-tour-status="active"]');tx,tz,r=STOPS[index]
 for i in range(150):
  s=state(cv);step=tour.get_attribute('data-sea-tour-step') if tour.count() else None
  if step!=str(index):return
  delta=math.atan2(math.sin(math.atan2(-(tx-s['x']),-(tz-s['z']))-s['yaw']),math.cos(math.atan2(-(tx-s['x']),-(tz-s['z']))-s['yaw']))
  keys=[]
  if s['speed']<5.5 or (abs(delta)<.20 and math.hypot(tx-s['x'],tz-s['z'])>14 and s['speed']<8):keys.append('w')
  if abs(delta)>.15:keys.append('d' if delta<0 else 'a')
  board.focus()
  for k in keys:page.keyboard.down(k)
  page.wait_for_timeout(220)
  for k in keys:page.keyboard.up(k)
  if i%20==0:print('leg',index,i,s,flush=True)
 raise AssertionError(('failed actual safe steering',index,state(cv)))
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);report={}
 page,board,cv,act,err,req,saved,pier=setup(b)
 act(board.locator('[data-sea-tour-start]'));expect(board.locator('[data-sea-tour-step="0"]')).to_be_visible();expect(board.locator('[data-sea-tour-step="0"]')).to_have_attribute('dir','rtl');check_target(page,cv,0)
 act(board.locator('[data-sea-tour-cancel]'));expect(cv).to_have_attribute('data-sea-tour-target','null',timeout=90000);expect(board.locator('[data-sea-tour-status="cancelled"]')).to_be_visible()
 act(board.locator('[data-sea-tour-start]'));check_target(page,cv,0);board.focus();page.keyboard.down('w')
 # The first stop is deliberately before the narrowing shore. Keep forward
 # thrust while beginning the genuine turn, rather than coast into the bank.
 try:
  expect(board.locator('[data-sea-tour-step="1"]')).to_be_visible(timeout=90000)
  report['stage1']=state(cv);print('real first stop',report['stage1'],flush=True)
  page.keyboard.down('d')
  try:page.wait_for_function("()=>+document.querySelector('canvas[data-city-canvas]').dataset.playerHeading<2.45",timeout=90000)
  finally:page.keyboard.up('d')
 finally:page.keyboard.up('w')
 check_target(page,cv,1);print('turn clear',state(cv),flush=True)
 shot(page,'desktop-stage2.png')
 finish_leg(page,board,cv,1);expect(board.locator('[data-sea-tour-step="2"]')).to_be_visible(timeout=90000);check_target(page,cv,2);report['stage2']=state(cv);print('real second stop',report['stage2'],flush=True)
 finish_leg(page,board,cv,2);done=board.locator('[data-sea-tour-status="complete"]');expect(done).to_be_visible(timeout=90000);expect(cv).to_have_attribute('data-sea-tour-target','null',timeout=90000);expect(done).to_contain_text('3/3');expect(done.locator('[data-sea-tour-skills]')).to_have_attribute('href','/ar/recruiter/#skills');assert page.request.get(BASE+'/ar/recruiter/').status==200
 report['complete']=state(cv);shot(page,'desktop-complete.png');act(board.locator('[data-city-return-pier]'));expect(cv).to_have_attribute('data-boating','false',timeout=90000);assert abs(state(cv)['x']-pier['x'])<.01 and abs(state(cv)['z']-pier['z'])<.01
 assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==saved and not err and not any('/models/' in u for u in req),(err,req);page.close()
 page,board,cv,act,err,req,saved,pier=setup(b,True);act(board.locator('[data-sea-tour-start]'));check_target(page,cv,0)
 expect(board.locator('[data-sea-tour-step="0"]')).to_be_visible();expect(board.locator('[data-sea-tour-step="0"]')).to_have_attribute('dir','ltr');shot(page,'mobile-start.png')
 touch_hold(page,board.locator('.city-joystick'),lambda:expect(board.locator('[data-sea-tour-step="1"]')).to_be_visible(timeout=90000))
 check_target(page,cv,1);report['mobile-stage1']=state(cv);shot(page,'mobile-stage2.png')
 d=board.locator('[data-sea-tour-status="active"]').bounding_box();assert d and d['x']>=0 and d['x']+d['width']<=390
 assert board.locator('[data-sea-tour-cancel]').bounding_box()['height']>=44
 act(board.locator('[data-sea-tour-cancel]'));expect(cv).to_have_attribute('data-sea-tour-target','null',timeout=90000);act(board.locator('[data-city-return-pier]'));expect(cv).to_have_attribute('data-boating','false',timeout=90000)
 assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==saved and not err and not any('/models/' in u for u in req),(err,req);page.close();b.close()
 (OUT/'sea-tour.json').write_text(json.dumps(report,indent=2));print('PASS actual desktop three sea checkpoints, physical touch first checkpoint, cancel and exact return, no progress/model/network changes',flush=True)
