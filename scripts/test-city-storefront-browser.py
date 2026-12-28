from playwright.sync_api import sync_playwright,expect
from pathlib import Path
from PIL import Image
import math,os,json
BASE=os.environ['CITY_BASE']; OUT=Path(os.environ['CITY_QA_DIR']); OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def state(cv):
 return cv.evaluate("""c=>{const d=c.dataset;return {x:+d.playerX,z:+d.playerZ,heading:+d.playerHeading,travel:+d.travelDistance,speed:+d.playerSpeed,epoch:d.travelEpoch,mode:d.playerMode,arm:+d.photoArm,yaw:+d.photoYaw,height:+d.photoHeight,fov:+d.photoFov,framing:d.photoFraming,confirmed:d.photoConfirmed,triangles:+d.triangles,calls:+d.drawCalls,stores:d.urbanStores,upgraded:d.urbanStorefronts,displays:d.urbanDisplayPanels,shutters:d.urbanShutterPanels,kindCounts:d.urbanDisplayKinds,urbanTriangles:d.urbanTriangles,urbanDrawCalls:d.urbanDrawCalls,urbanMaterialBatches:d.urbanMaterialBatches,urbanVisibleTriangles:d.urbanVisibleTriangles,urbanVisibleBatches:d.urbanVisibleBatches,curbs:d.urbanCurbs,openings:d.urbanOpeningCount}}""")
def move(page,board,cv,key,axis,goal,direction):
 board.focus();page.keyboard.down(key)
 try:page.wait_for_function("(a)=>{const d=document.querySelector('canvas[data-city-canvas]').dataset;return (+d[a.axis]-a.goal)*a.direction>=0}",arg={'axis':axis,'goal':goal,'direction':direction},timeout=90000)
 finally:page.keyboard.up(key)
 expect(cv).to_have_attribute('data-player-speed','0.000',timeout=30000)
 print('moved',state(cv),flush=True)
def photo(page,cv,name,target,dist=5,height=2.5,fov=35):
 before=state(cv); target_angle=math.degrees(math.atan2(before['x']-target[0],before['z']-target[1])); offset=(target_angle-math.degrees(before['heading'])+180)%360-180; yaw=round(offset/3)*3
 page.locator('[data-city-photo-toggle]').click();expect(cv).to_have_attribute('data-photo-mode','yes')
 for axis,val in [('yaw',yaw),('distance',dist),('height',height),('fov',fov)]:
  page.locator('[data-photo-axis="'+axis+'"]').fill(str(val))
 expect(cv).to_have_attribute('data-photo-yaw',str(yaw),timeout=30000);expect(cv).to_have_attribute('data-photo-arm',f'{dist:.2f}',timeout=30000);expect(cv).to_have_attribute('data-photo-confirmed','true');expect(cv).to_have_attribute('data-photo-fov',str(fov));expect(cv).to_have_attribute('data-photo-height',str(height))
 with page.expect_download(timeout=60000) as e:page.locator('[data-photo-capture]').click()
 e.value.save_as(OUT/name);im=Image.open(OUT/name);im.load();assert im.size==tuple(cv.evaluate('c=>[c.width,c.height]'))
 s=state(cv);print(name,s,flush=True)
 assert all(s[k]==before[k] for k in ['x','z','heading','travel','epoch','mode']), (s,before)
 page.locator('[data-photo-close]').click();expect(cv).to_have_attribute('data-photo-mode','no')
 return s
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);report={}
 for tier in os.environ.get('CITY_STORE_TIERS','lite,hd').split(','):
  page=b.new_page(viewport={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce',accept_downloads=True);req=[];errs=[];page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:errs.append(str(e)))
  page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="'+tier+'"]').click();board=page.locator('.city-stage');expect(board).to_have_attribute('data-city-mode','world',timeout=90000);cv=page.locator('canvas[data-city-canvas]')
  if tier=='hd':
   for key,v in [('data-pbr-materials','4'),('data-avatar-model','animated-human'),('data-car-model','tesla-roadster')]:expect(cv).to_have_attribute(key,v,timeout=120000)
  progress=page.evaluate("localStorage.getItem('amk-city-progress-v2')")
  actual=state(cv);assert [actual[k] for k in ['stores','upgraded','displays','shutters','kindCounts']]==['38','21','32','5','6'],actual
  assert int(actual['openings'])>20 and actual['urbanMaterialBatches']=='5' and int(actual['urbanDrawCalls'])>5 and 0<int(actual['urbanVisibleTriangles'])<=int(actual['urbanTriangles']),actual
  # Existing public scenic travel then ordinary keyboard walk; no debug setters.
  page.locator('[data-scenery="market"]').click();expect(cv).to_have_attribute('data-player-x','-84.23',timeout=90000);expect(cv).to_have_attribute('data-player-z','38.85',timeout=90000);expect(cv.locator('..')).to_have_attribute('data-city-relocating','false',timeout=90000);epoch=state(cv)['epoch']
  # Stand on the road before the café's west-facing closed shutter.
  move(page,board,cv,'d','playerX',-80,1);assert state(cv)['epoch']==epoch and state(cv)['travel']>3
  closed=photo(page,cv,tier+'-closed.png',(-75,32),5,2.5,35)
  # MenuPilot bay then along the open west margin and toward the existing workshop.
  page.get_by_role('button',name='انتقال سريع إلى مطعم MenuPilot').click();expect(cv).to_have_attribute('data-player-x','8.00',timeout=90000);expect(cv.locator('..')).to_have_attribute('data-city-relocating','false',timeout=90000);epoch=state(cv)['epoch'];assert abs(state(cv)['heading']+math.pi/2)<.001
  move(page,board,cv,'a','playerZ',-17,-1); move(page,board,cv,'w','playerX',12,1)
  assert state(cv)['epoch']==epoch and state(cv)['travel']>18
  opened=photo(page,cv,tier+'-open.png',(15,-13.5),5,2.5,35)
  assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==progress
  assert not errs,errs
  if tier=='lite':assert not any('/models/' in u for u in req),req
  report[tier]={'closed':closed,'open':opened}
  page.close()
 b.close();(OUT/'storefront-results.json').write_text(json.dumps(report,indent=2));print('PASS actual storefront photos; physical walking and unchanged game progress, no errors',flush=True)
