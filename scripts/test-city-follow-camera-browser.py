from playwright.sync_api import sync_playwright,expect
from pathlib import Path
from PIL import Image,ImageChops
import os,json,base64,math
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def shot(page,name):
 c=page.context.new_cdp_session(page);d=c.send('Page.captureScreenshot',{'format':'png','fromSurface':True});(OUT/name).write_bytes(base64.b64decode(d['data']));c.detach()
def state(cv):
 return cv.evaluate("""c=>{const d=c.dataset;return {x:+d.playerX,z:+d.playerZ,heading:+d.playerHeading,travel:+d.travelDistance,speed:+d.playerSpeed,epoch:d.travelEpoch,mode:d.playerMode,preset:d.followPreset,cameraMode:d.cameraMode,requested:+d.followRequestedArm,requestedHeight:+d.followRequestedHeight,arm:+d.cameraArm,actualHeight:+d.followActualHeight,framing:d.cameraFraming,confirmed:d.cameraConfirmed,retained:d.cameraRetainedSafe,checks:+d.cameraChecks,fov:+d.followFov,calls:+d.drawCalls,triangles:+d.triangles}}""")
def same_pose(a,b):
 for k in ['x','z','heading','travel','speed','epoch','mode']:assert a[k]==b[k],(k,a,b)
def wait_preset(cv,preset,requested=None):
 expect(cv).to_have_attribute('data-follow-preset',preset,timeout=60000);expect(cv).to_have_attribute('data-camera-mode','follow',timeout=60000)
 if requested is not None:expect(cv).to_have_attribute('data-follow-requested-arm',f'{requested:.2f}',timeout=60000)
def pick(page,board,cv,preset,requested=None,touch=False):
 toggle=page.locator('[data-city-follow-toggle]')
 (toggle.tap() if touch else toggle.click())
 panel=page.locator('#city-follow-options');expect(panel).to_be_visible()
 choice=panel.locator(f'[data-city-follow-choice="{preset}"]')
 (choice.tap() if touch else choice.click());expect(panel).to_have_count(0);wait_preset(cv,preset,requested)
 expect(board).to_be_focused(timeout=30000)
 page.wait_for_function("(p)=>localStorage.getItem('amk-city-follow-camera-v1')===p",arg=preset,timeout=10000)
 board.scroll_into_view_if_needed();page.wait_for_timeout(350)
 return state(cv)
def open_world(page,tier):
 page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="'+tier+'"]').click();board=page.locator('.city-stage');expect(board).to_have_attribute('data-city-mode','world',timeout=90000);cv=page.locator('canvas[data-city-canvas]')
 if tier=='hd':
  expect(cv).to_have_attribute('data-car-model','tesla-roadster',timeout=120000);expect(cv).to_have_attribute('data-pbr-materials','4',timeout=120000);expect(cv).to_have_attribute('data-avatar-model','animated-human',timeout=120000)
 return board,cv
def safe(s):return s['confirmed']=='true' or s['retained']=='true'
def compare_images(f1,f2):
 a=Image.open(OUT/f1).convert('RGB');b=Image.open(OUT/f2).convert('RGB');assert a.size==b.size;assert ImageChops.difference(a,b).getbbox()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);report={}
 for tier in os.environ.get('CITY_FOLLOW_TIERS','lite,hd').split(','):
  page=b.new_page(viewport={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce');requests=[];errors=[];page.on('request',lambda r:requests.append(r.url));page.on('pageerror',lambda e:errors.append(str(e)))
  board,cv=open_world(page,tier);wait_preset(cv,'standard',9.2);initial=state(cv);print(tier,'initial',initial,flush=True)
  progress=page.evaluate("localStorage.getItem('amk-city-progress-v2')")
  # Same actual spawn, no movement: three camera presets from real choices.
  board.scroll_into_view_if_needed();shot(page,tier+'-walk-standard.png')
  near=pick(page,board,cv,'near',6.5);same_pose(initial,near);shot(page,tier+'-walk-near.png')
  wide=pick(page,board,cv,'wide',14);same_pose(initial,wide);shot(page,tier+'-walk-wide.png')
  assert all(safe(z) for z in [initial,near,wide]);assert wide['arm']>near['arm']+1,(near,wide)
  compare_images(tier+'-walk-near.png',tier+'-walk-wide.png')
  assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==progress
  # Keyboard shortcut cycles and restores, no synchronous scene change.
  board.focus();page.keyboard.press('v');wait_preset(cv,'near',6.5)
  page.keyboard.press('v');wait_preset(cv,'standard',9.2)
  page.keyboard.press('v');wait_preset(cv,'wide',14)
  same_pose(initial,state(cv))
  # Both existing views remain independent: actual photo and aerial.
  board.focus();page.keyboard.press('p');expect(cv).to_have_attribute('data-camera-mode','photo');expect(cv).to_have_attribute('data-photo-mode','yes');expect(cv).to_have_attribute('data-follow-preset','wide')
  page.locator('[data-photo-close]').click();wait_preset(cv,'wide',14);same_pose(initial,state(cv))
  aerial=page.locator('.city-tools button').filter(has_text='الكاميرا')
  aerial.click();expect(cv).to_have_attribute('data-camera-mode','aerial');expect(cv).to_have_attribute('data-follow-preset','wide')
  aerial.click();wait_preset(cv,'wide',14);same_pose(initial,state(cv))
  # A real walk while the wide camera follows, not a waypoint movement.
  board.focus();page.keyboard.down('w')
  try:page.wait_for_function("()=>+document.querySelector('canvas[data-city-canvas]').dataset.travelDistance>2.1",timeout=120000)
  finally:page.keyboard.up('w')
  expect(cv).to_have_attribute('data-player-speed','0.000',timeout=45000);moving=state(cv);assert moving['preset']=='wide' and safe(moving) and moving['epoch']==initial['epoch'] and moving['travel']>2
  shot(page,tier+'-walk-moving.png')
  # Visit an existing narrow station, orbit using real input until the
  # collision solver chooses a valid non-nominal or shortened view.
  fallback=None
  for destination in ['بداية الرحلة','مكتبة رُكزة','مدرسة خطوة']:
   page.get_by_role('button',name='انتقال سريع إلى '+destination).click();wait_preset(cv,'wide')
   for i in range(15):
    cur=state(cv)
    if safe(cur) and (cur['framing']!='nominal' or cur['arm']<cur['requested']-.2):fallback=cur;break
    board.focus();page.keyboard.press('r');page.wait_for_timeout(200)
   if fallback:break
  assert fallback,f'no real fallback found in {tier}'
  assert fallback['checks']<=24;shot(page,tier+'-wide-obstacle.png');print(tier,'actual constrained',fallback,flush=True)
  # Real car, same exact parked state for all three requested distances.
  page.locator('[data-scenery="commons"]').click();expect(cv).to_have_attribute('data-player-x','53.00');board.focus();page.keyboard.press('f');expect(cv).to_have_attribute('data-player-mode','driving')
  wait_preset(cv,'wide',22);carwide=state(cv);shot(page,tier+'-car-wide.png')
  carnear=pick(page,board,cv,'near',11.2);same_pose(carwide,carnear);shot(page,tier+'-car-near.png')
  carstandard=pick(page,board,cv,'standard',16.2);same_pose(carwide,carstandard);shot(page,tier+'-car-standard.png')
  assert all(safe(z) for z in [carwide,carnear,carstandard]);assert carwide['arm']>carnear['arm']+.5,(carwide,carnear)
  compare_images(tier+'-car-near.png',tier+'-car-wide.png')
  pick(page,board,cv,'wide',22)
  board.focus();page.keyboard.down('w')
  try:page.wait_for_function(f"()=>+document.querySelector('canvas[data-city-canvas]').dataset.travelDistance>{carwide['travel']+1.1}",timeout=120000)
  finally:page.keyboard.up('w')
  expect(cv).to_have_attribute('data-player-speed','0.000',timeout=50000);driving=state(cv);assert driving['preset']=='wide' and driving['epoch']==carwide['epoch'] and driving['travel']>carwide['travel']+1
  shot(page,tier+'-car-moving.png')
  board.focus();page.keyboard.press('f');expect(cv).to_have_attribute('data-player-mode','walking');wait_preset(cv,'wide')
  if tier=='lite':assert not any('/models/' in u for u in requests),requests
  assert not errors,errors
  report[tier]={'walk':{'standard':initial,'near':near,'wide':wide,'movement':moving},'fallback':fallback,'car':{'standard':carstandard,'near':carnear,'wide':carwide,'movement':driving}}
  print(tier,report[tier],flush=True);page.close()
 # Real portrait controls, focus, persistent local preference on reload.
 for width,height in [(390,844),(320,740)]:
  m=b.new_page(viewport={'width':width,'height':height},has_touch=True,is_mobile=True,device_scale_factor=1,reduced_motion='reduce');req=[];m.on('request',lambda r:req.append(r.url))
  board,cv=open_world(m,'lite');wait_preset(cv,'standard',9.2)
  m.locator('[data-city-follow-toggle]').tap();panel=m.locator('#city-follow-options');expect(panel).to_be_visible()
  panel.evaluate('e=>e.scrollIntoView({block:"start",behavior:"auto"})')
  expect(panel.locator('[data-city-follow-choice="standard"]')).to_be_focused()
  assert panel.evaluate("""e=>{const r=e.getBoundingClientRect(),h=document.querySelector('header')?.getBoundingClientRect();return r.top>=0&&(!h||r.top>=h.bottom-1)&&r.bottom<=innerHeight&&e.scrollWidth<=e.clientWidth+1}"""),width
  for btn in panel.locator('button').all():
   br=btn.bounding_box();assert br and br['width']>=44 and br['height']>=44,br
  shot(m,f'mobile-{width}-options.png')
  panel.locator('[data-city-follow-choice="wide"]').tap();expect(panel).to_have_count(0);wait_preset(cv,'wide',14);expect(board).to_be_focused()
  m.wait_for_function("()=>localStorage.getItem('amk-city-follow-camera-v1')==='wide'")
  assert m.evaluate('document.documentElement.scrollWidth<=innerWidth+2');shot(m,f'mobile-{width}-wide.png')
  m.reload(wait_until='domcontentloaded');m.locator('[data-city-start="lite"]').tap();board=m.locator('.city-stage');expect(board).to_have_attribute('data-city-mode','world',timeout=90000);cv=m.locator('canvas[data-city-canvas]');wait_preset(cv,'wide',14);expect(m.locator('[data-city-follow-toggle]')).to_have_attribute('data-city-follow-toggle','wide')
  assert not any('/models/' in u for u in req),req
  report[f'mobile{width}']=state(cv);print(width,'actual portrait reload wide',report[f'mobile{width}'],flush=True);m.close()
 b.close();(OUT/'follow-camera-results.json').write_text(json.dumps(report,indent=2))
 print('PASS actual walk/car near-standard-wide, keyboard, real camera fallback, actual movement, photo/aerial independence, touch controls and persistence',flush=True)
