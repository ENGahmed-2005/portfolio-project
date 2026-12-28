"""Verify actual rendered bounds during real boat/swim movement, including
portrait viewports and the formerly offscreen slow-rendering orbit."""
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,json,base64,math
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def shot(page,name):
 c=page.context.new_cdp_session(page);(OUT/name).write_bytes(base64.b64decode(c.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));c.detach()
def wait(page,cond,ms=90000):
 page.wait_for_function("()=>{const d=document.querySelector('canvas[data-city-canvas]').dataset;return "+cond+"}",timeout=ms)
def state(cv):
 return cv.evaluate("""c=>{const d=c.dataset;return {x:+d.playerX,z:+d.playerZ,speed:+d.playerSpeed,yaw:+d.playerHeading,preset:d.followPreset,zoom:+d.followZoom,mode:d.cameraMode,arm:+d.waterCameraArm,fit:d.waterCameraFit,guard:d.waterCameraGuard,snaps:+d.waterCameraSnaps,bounds:JSON.parse(d.waterCameraBounds||'null'),frame:+d.renderCount,aspect:c.width/c.height}}""")
def track(page):
 page.evaluate("""()=>{const c=document.querySelector('canvas[data-city-canvas]');window.__waterFrames=[];new MutationObserver(()=>{const d=c.dataset;if(!d.waterCameraBounds)return;window.__waterFrames.push({mode:d.cameraMode,fit:d.waterCameraFit,guard:d.waterCameraGuard,arm:+d.waterCameraArm,bounds:JSON.parse(d.waterCameraBounds),frame:+d.renderCount,snaps:+d.waterCameraSnaps})}).observe(c,{attributes:true,attributeFilter:['data-render-count']})}""")
def check_frames(page):
 frames=page.evaluate('window.__waterFrames');assert len(frames)>=8,frames
 bad=[f for f in frames if f['fit']!='true' or not f['bounds'] or not (-.94<=f['bounds']['minX'] and f['bounds']['maxX']<=.94 and -.94<=f['bounds']['minY'] and f['bounds']['maxY']<=.90)]
 assert not bad,bad[:10]
 return {'frames':len(frames),'guards':{key:sum(f['guard']==key for f in frames) for key in ['smooth','snap-frame','snap-lag']},'minX':min(f['bounds']['minX'] for f in frames),'maxX':max(f['bounds']['maxX'] for f in frames),'minY':min(f['bounds']['minY'] for f in frames),'maxY':max(f['bounds']['maxY'] for f in frames)}
def hold_touch(page,stage,cond):
 r=stage.locator('.city-joystick').bounding_box();assert r
 c=page.context.new_cdp_session(page);c.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':r['x']+r['width']/2,'y':r['y']+r['height']*.22}]})
 try:cond()
 finally:c.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});c.detach()
def start(b,tier,mobile=False,width=390):
 page=b.new_page(viewport={'width':width,'height':844} if mobile else {'width':1280,'height':900},has_touch=mobile,is_mobile=mobile,reduced_motion='reduce' if mobile else 'no-preference')
 err=[];req=[];page.on('pageerror',lambda e:err.append(str(e)));page.on('request',lambda r:req.append(r.url))
 click=lambda sel:(page.locator(sel).tap(timeout=90000) if mobile else page.locator(sel).click(timeout=90000))
 page.goto(BASE+'/ar/',wait_until='domcontentloaded');click('[data-city-start="'+tier+'"]');stage=page.locator('.city-stage');cv=stage.locator('canvas[data-city-canvas]');expect(stage).to_have_attribute('data-city-mode','world',timeout=150000)
 if tier=='hd':
  expect(cv).to_have_attribute('data-avatar-portrait','amk-anatomical-hd',timeout=150000)
  if page.locator('[data-city-quality-advice-keep]').is_visible():click('[data-city-quality-advice-keep]')
 if mobile:
  click('[data-city-tools-toggle]');click('[data-city-follow-toggle]');click('[data-city-follow-choice="near"]');click('[data-city-tools-toggle]')
 else:
  # Use the actual visible selector. HD may still be rendering the first
  # frame after its assets have loaded; keyboard timing is tested at sea.
  click('[data-city-follow-toggle]');click('[data-city-follow-choice="near"]')
 expect(cv).to_have_attribute('data-follow-preset','near',timeout=90000)
 click('[data-scenery="coast"]');expect(cv).to_have_attribute('data-player-x','-122.00',timeout=90000);expect(cv).to_have_attribute('data-player-z','44.00',timeout=90000);expect(cv.locator('..')).to_have_attribute('data-city-relocating','false',timeout=90000)
 if mobile:hold_touch(page,stage,lambda:expect(cv).to_have_attribute('data-boat-board','true',timeout=90000))
 else:
  stage.focus();page.keyboard.down('w')
  try:expect(cv).to_have_attribute('data-boat-board','true',timeout=90000)
  finally:page.keyboard.up('w')
 expect(cv).to_have_attribute('data-player-speed','0.000',timeout=90000)
 pier=state(cv);story=page.evaluate("localStorage.getItem('amk-city-progress-v2')")
 return page,stage,cv,click,err,req,pier,story
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);report={}
 for tier in ['lite','hd']:
  page,stage,cv,click,err,req,pier,story=start(b,tier);track(page)
  stage.focus();page.keyboard.press('e');expect(cv).to_have_attribute('data-boating','true');wait(page,"d.cameraMode==='boat'&&d.waterCameraFit==='true'")
  # Near, zoomed, deliberately orbit to the side: V258's sampled HD moving
  # screenshot lost the boat through the left edge.
  for i in range(5):
   a=float(cv.get_attribute('data-camera-yaw'));stage.focus();page.keyboard.press('q')
   page.wait_for_function("(a)=>Math.abs(+document.querySelector('canvas[data-city-canvas]').dataset.cameraYaw-a)>.2",arg=a,timeout=20000)
  box=cv.bounding_box();page.mouse.move(box['x']+box['width']*.72,box['y']+box['height']*.72);page.mouse.wheel(0,-450);expect(cv).to_have_attribute('data-follow-zoom','0.720',timeout=90000)
  stage.focus();page.keyboard.down('w')
  try:
   wait(page,"+d.playerZ>65&&d.waterCameraFit==='true'&&+d.playerSpeed>7")
   shot(page,tier+'-moving.png')
   page.keyboard.down('d')
   try:wait(page,"+d.playerHeading<2.45&&d.waterCameraFit==='true'")
   finally:page.keyboard.up('d')
   wait(page,"+d.playerX<-155&&d.waterCameraFit==='true'")
  finally:page.keyboard.up('w')
  s=state(cv);shot(page,tier+'-turned.png');result=check_frames(page);print(tier,'boat actual frames',result,s,flush=True)
  assert s['preset']=='near' and s['zoom']==.72 and s['fit']=='true'
  report[tier]={'boat':result,'turned':s}
  click('[data-city-return-pier]');expect(cv).to_have_attribute('data-boating','false');expect(cv).to_have_attribute('data-water-camera-fit','');assert state(cv)['x']==pier['x'] and state(cv)['z']==pier['z']
  track(page);click('[data-city-swim]');expect(cv).to_have_attribute('data-swimming','true');stage.focus();page.keyboard.down('w')
  try:wait(page,"+d.playerZ>54&&d.waterCameraFit==='true'")
  finally:page.keyboard.up('w')
  shot(page,tier+'-swimming.png');report[tier]['swim']=check_frames(page)
  click('[data-city-return-pier]');expect(cv).to_have_attribute('data-swimming','false');expect(cv).to_have_attribute('data-water-camera-fit','');assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==story and not err
  if tier=='lite':assert not any('/models/' in u for u in req)
  page.close()
 for width in [320,390]:
  page,stage,cv,click,err,req,pier,story=start(b,'lite',True,width);track(page)
  stage.locator('.city-action button').first.tap();expect(cv).to_have_attribute('data-boating','true');wait(page,"d.waterCameraFit==='true'")
  initial=state(cv);assert initial['arm']>6.8 and initial['preset']=='near',initial
  hold_touch(page,stage,lambda:wait(page,"+d.playerZ>53&&+d.playerSpeed>3.5&&d.waterCameraFit==='true'"))
  shot(page,f'mobile-{width}-boat.png');res=check_frames(page);report[str(width)]={'boat':res,'initial':initial};print(width,'portrait real touch',res,initial,flush=True)
  click('[data-city-return-pier]');expect(cv).to_have_attribute('data-boating','false');expect(cv).to_have_attribute('data-water-camera-fit','')
  track(page);click('[data-city-swim]');expect(cv).to_have_attribute('data-swimming','true');hold_touch(page,stage,lambda:wait(page,"+d.playerZ>53&&d.waterCameraFit==='true'"))
  shot(page,f'mobile-{width}-swim.png');report[str(width)]['swim']=check_frames(page);click('[data-city-return-pier]');expect(cv).to_have_attribute('data-swimming','false')
  assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==story and not err and not any('/models/' in u for u in req);page.close()
 b.close()
(OUT/'water-camera.json').write_text(json.dumps(report,indent=2));print('PASS actual camera frame guard near/orbit/zoom on desktop Lite/HD and 320/390 portrait touch boat/swim')
