from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,json,base64,math
from PIL import Image,ImageChops
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
def wait(page,expr,timeout=60000):
 page.wait_for_function("()=>{const d=document.querySelector('canvas[data-city-canvas]').dataset;return "+expr+"}",timeout=timeout)
def state(cv):
 return cv.evaluate("""c=>{const d=c.dataset;return {x:+d.playerX,z:+d.playerZ,heading:+d.playerHeading,travel:+d.travelDistance,speed:+d.playerSpeed,left:+d.wheelSteerLeft,right:+d.wheelSteerRight,spin:+d.wheelSpin,rig:d.wheelRig,pivots:+d.wheelSteeringPivots,brakes:+d.wheelBrakePivots,meshes:d.vehicleMeshesAfter,triangles:d.vehicleTriangles,drawCalls:d.drawCalls,epoch:d.travelEpoch}}""")
def shot(page,name):
 c=page.context.new_cdp_session(page);d=c.send('Page.captureScreenshot',{'format':'png','fromSurface':True});(OUT/name).write_bytes(base64.b64decode(d['data']));c.detach()
def enter(page,tier):
 page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="'+tier+'"]').click();board=page.locator('.city-stage');expect(board).to_have_attribute('data-city-mode','world',timeout=90000)
 cv=page.locator('canvas[data-city-canvas]')
 if tier=='hd':
  expect(cv).to_have_attribute('data-car-model','tesla-roadster',timeout=120000);expect(cv).to_have_attribute('data-model-wheels','4');expect(cv).to_have_attribute('data-pbr-materials','4',timeout=120000)
  expect(cv).to_have_attribute('data-wheel-rig','roadster',timeout=60000);expect(cv).to_have_attribute('data-wheel-brake-pivots','2')
 else:expect(cv).to_have_attribute('data-wheel-rig','local')
 expect(cv).to_have_attribute('data-wheel-steering-pivots','2')
 return board,cv
def freeze(page,board,cv,key,label):
 board.focus()
 if key:
  page.keyboard.down(key)
  try:
   wait(page,"+d.wheelSteerLeft< -18&&+d.wheelSteerRight< -24" if key=='d' else "+d.wheelSteerLeft>24&&+d.wheelSteerRight>18")
   page.keyboard.press('p')
  finally:page.keyboard.up(key)
 else:page.keyboard.press('p')
 expect(cv).to_have_attribute('data-photo-mode','yes',timeout=30000)
 page.locator('button[data-photo-subject="car"]').click()
 for axis,value in [('distance',5),('height',2),('yaw',135),('fov',41)]:page.locator('[data-photo-axis="'+axis+'"]').fill(str(value))
 wait(page,"d.photoConfirmed==='true'&&d.photoSubject==='car'&&+d.photoYaw===135&&+d.photoArm===5&&+d.photoFov===41&&+d.photoHeight===2")
 data=state(cv);print(label,data,flush=True)
 if key=='d':assert data['right']< -24 and data['left']< -18,data
 elif key=='a':assert data['left']>24 and data['right']>18,data
 else:assert abs(data['left'])<.02 and abs(data['right'])<.02,data
 with page.expect_download(timeout=150000) as d:page.locator('[data-photo-capture]').click(timeout=150000)
 file=OUT/(label+'.png');d.value.save_as(file);im=Image.open(file);im.load();assert im.width>300 and len(set(im.convert('RGB').resize((32,32)).getdata()))>40
 page.locator('[data-photo-close]').click();expect(cv).to_have_attribute('data-photo-mode','no');wait(page,"Math.abs(+d.wheelSteerLeft)<.02&&Math.abs(+d.wheelSteerRight)<.02")
 return data
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);report={}
 for tier in os.environ.get('CITY_STEERING_TIERS','lite,hd').split(','):
  page=b.new_page(viewport={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce',accept_downloads=True);req=[];errors=[];page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:errors.append(str(e)))
  board,cv=enter(page,tier)
  page.locator('[data-scenery="commons"]').click();expect(cv).to_have_attribute('data-player-x','53.00')
  board.focus();page.keyboard.press('f');expect(cv).to_have_attribute('data-player-mode','driving')
  wait(page,"+d.playerSpeed===0");initial=state(cv)
  print(tier,'stationary input setup',initial,flush=True)
  progress=page.evaluate("localStorage.getItem('amk-city-progress-v2')")
  values={k:freeze(page,board,cv,key,tier+'-'+k) for k,key in [('straight',None),('right','d'),('left','a')]}
  for v in values.values():
   assert v['x']==initial['x'] and v['z']==initial['z'] and v['heading']==initial['heading'] and v['travel']==initial['travel'] and v['speed']==0 and v['spin']==initial['spin'],(initial,v)
  # Difference must be real rendered pixels, not just exposed state.
  si=Image.open(OUT/(tier+'-straight.png')).convert('RGB');ri=Image.open(OUT/(tier+'-right.png')).convert('RGB');li=Image.open(OUT/(tier+'-left.png')).convert('RGB')
  assert si.size==ri.size==li.size
  assert ImageChops.difference(si,ri).getbbox() and ImageChops.difference(si,li).getbbox()
  assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==progress
  # Physical driving: throttle and steering alter achieved travel and heading.
  board.focus();page.keyboard.down('w');page.keyboard.down('d')
  try:
   wait(page,f"+d.travelDistance>{initial['travel']+.7}&&+d.playerSpeed>.8&&Math.abs(+d.playerHeading-({initial['heading']}))>.22&&+d.wheelSteerRight< -10")
   moving=state(cv);assert moving['spin']!=initial['spin'];shot(page,tier+'-driving.png')
  finally:page.keyboard.up('d');page.keyboard.up('w')
  wait(page,"Math.abs(+d.wheelSteerLeft)<.02&&Math.abs(+d.wheelSteerRight)<.02&&Math.abs(+d.playerSpeed)<.05")
  centered=state(cv);assert centered['travel']>=moving['travel']
  # Reverse left: steering sign follows the chosen wheel direction while
  # actual vehicle yaw changes in the opposite sense when rolling backward.
  board.focus();page.keyboard.down('s');page.keyboard.down('a')
  try:
   wait(page,f"+d.playerSpeed<-.8&&+d.travelDistance>{centered['travel']+.35}&&+d.wheelSteerLeft>10&&Math.abs(+d.playerHeading-({centered['heading']}))>.15")
   reverse=state(cv);assert reverse['spin']!=centered['spin']
  finally:page.keyboard.up('a');page.keyboard.up('s')
  wait(page,"Math.abs(+d.playerSpeed)<.05&&Math.abs(+d.wheelSteerLeft)<.02")
  if tier=='hd':
   page.locator('[data-city-quality-toggle="hd"]').click();expect(cv).to_have_attribute('data-wheel-rig','local',timeout=60000);expect(cv).to_have_attribute('data-road-surface','local-asphalt')
   page.locator('[data-city-quality-toggle="lite"]').click();expect(cv).to_have_attribute('data-wheel-rig','roadster',timeout=60000);expect(cv).to_have_attribute('data-wheel-steering-pivots','2')
   page.locator('[data-city-quality-toggle="balanced"]').click();expect(cv).to_have_attribute('data-quality-tier','hd');expect(cv).to_have_attribute('data-road-surface','licensed-pbr');expect(cv).to_have_attribute('data-model-wheels','4')
  board.focus();page.keyboard.press('f');expect(cv).to_have_attribute('data-player-mode','walking');wait(page,"Math.abs(+d.wheelSteerLeft)<.02&&Math.abs(+d.wheelSteerRight)<.02")
  if tier=='lite':assert not any('/models/' in u for u in req),req
  assert not errors,errors
  report[tier]={'stationary':values,'moving':moving,'centered':centered,'reverse':reverse,'final':state(cv)}
  print(tier,'actual driving and reverse',moving,reverse,flush=True);page.close()
 mobile=b.new_page(viewport={'width':390,'height':844},device_scale_factor=1,has_touch=True,is_mobile=True,reduced_motion='reduce');req=[];mobile.on('request',lambda r:req.append(r.url))
 board,cv=enter(mobile,'lite');mobile.locator('[data-scenery="commons"]').tap();expect(cv).to_have_attribute('data-player-x','53.00')
 # Vehicle action is an ordinary UI button on touch devices.
 mobile.get_by_role('button',name='اركب السيارة').tap();expect(cv).to_have_attribute('data-player-mode','driving')
 joystick=mobile.locator('.city-joystick');r=joystick.bounding_box();assert r
 c=mobile.context.new_cdp_session(mobile);x=r['x']+r['width']/2;y=r['y']+r['height']/2
 c.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x+35,'y':y,'id':1}]})
 try:
  wait(mobile,"+d.wheelSteerRight< -10");report['mobile']=state(cv);assert report['mobile']['speed']==0;shot(mobile,'mobile-steering.png')
 finally:c.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
 wait(mobile,"Math.abs(+d.wheelSteerRight)<.02&&Math.abs(+d.wheelSteerLeft)<.02");assert not any('/models/' in u for u in req)
 assert mobile.evaluate('document.documentElement.scrollWidth<=innerWidth+2')
 mobile.close();b.close();(OUT/'steering-results.json').write_text(json.dumps(report,indent=2))
