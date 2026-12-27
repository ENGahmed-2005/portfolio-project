from playwright.sync_api import sync_playwright,expect
from pathlib import Path
from PIL import Image
import math,os,json
BASE=os.environ['CITY_BASE']; OUT=Path(os.environ['CITY_QA_DIR']); OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def state(cv):
 return cv.evaluate("""c=>{const d=c.dataset;return {x:+d.playerX,z:+d.playerZ,heading:+d.playerHeading,travel:+d.travelDistance,speed:+d.playerSpeed,epoch:d.travelEpoch,mode:d.playerMode,arm:+d.photoArm,yaw:+d.photoYaw,height:+d.photoHeight,fov:+d.photoFov,framing:d.photoFraming,confirmed:d.photoConfirmed,triangles:+d.triangles,calls:+d.drawCalls,trees:d.streetTreeCount,treeTriangles:d.streetTreeTriangles,treeCards:d.streetTreeCards,treeModels:d.streetTreeOliveSlots,leafSource:d.streetTreeLeaves,oliveVisible:d.hdVisibleOlives,selected:d.hdSelectedProps,cameraCells:d.cameraCells}}""")
def photo(page,cv,name,yaw,dist=5,height=3.5,fov=47):
 before=state(cv)
 page.locator('[data-city-photo-toggle]').click(timeout=90000);expect(cv).to_have_attribute('data-photo-mode','yes')
 for axis,val in [('yaw',yaw),('distance',dist),('height',height),('fov',fov)]:
  page.locator('[data-photo-axis="'+axis+'"]').fill(str(val))
 expect(cv).to_have_attribute('data-photo-yaw',str(yaw),timeout=30000);expect(cv).to_have_attribute('data-photo-arm',f'{dist:.2f}',timeout=30000);expect(cv).to_have_attribute('data-photo-confirmed','true');expect(cv).to_have_attribute('data-photo-fov',str(fov));expect(cv).to_have_attribute('data-photo-height',str(height))
 with page.expect_download(timeout=120000) as e:page.locator('[data-photo-capture]').click(timeout=90000)
 e.value.save_as(OUT/name);im=Image.open(OUT/name);im.load();assert im.size==tuple(cv.evaluate('c=>[c.width,c.height]'))
 s=state(cv);print(name,s,flush=True)
 assert all(s[k]==before[k] for k in ['x','z','heading','travel','epoch','mode']), (s,before)
 page.locator('[data-photo-close]').click(timeout=90000);expect(cv).to_have_attribute('data-photo-mode','no')
 return s
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);report={}
 for tier in os.environ.get('CITY_TREE_TIERS','lite,hd').split(','):
  page=b.new_page(viewport={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce',accept_downloads=True);req=[];errs=[];page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:errs.append(str(e)))
  page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="'+tier+'"]').click();board=page.locator('.city-stage');expect(board).to_have_attribute('data-city-mode','world',timeout=90000);cv=page.locator('canvas[data-city-canvas]')
  if tier=='hd':
   for key,v in [('data-pbr-materials','4'),('data-avatar-model','animated-human'),('data-car-model','tesla-roadster')]:expect(cv).to_have_attribute(key,v,timeout=120000)
   page.wait_for_function("()=>+document.querySelector('canvas[data-city-canvas]').dataset.hdVisibleOlives>0",timeout=120000)
  progress=page.evaluate("localStorage.getItem('amk-city-progress-v2')")
  actual=state(cv);assert [actual[k] for k in ['trees','treeTriangles','treeCards','treeModels','leafSource','cameraCells']]==['151','55266' if tier=='lite' else '113854','6342' if tier=='lite' else '8456','8','original-alpha-sprays','380'],actual
  if tier=='lite':spawned=photo(page,cv,tier+'-spawn.png',-75,7,4,51)
  else:
   spawned=state(cv)
   page.locator('[data-city-quality-toggle="hd"]').click(timeout=90000);expect(cv).to_have_attribute('data-quality-tier','lite',timeout=60000);expect(cv).to_have_attribute('data-hd-visible-olives','0',timeout=60000);downgrade=photo(page,cv,'hd-downgrade-spawn.png',-75,7,4,51);assert downgrade['treeTriangles']==actual['treeTriangles'] and downgrade['treeCards']==actual['treeCards']
   page.locator('[data-city-quality-toggle="lite"]').click(timeout=90000);expect(cv).to_have_attribute('data-quality-tier','balanced',timeout=60000);page.locator('[data-city-quality-toggle="balanced"]').click(timeout=90000);expect(cv).to_have_attribute('data-quality-tier','hd',timeout=60000);page.wait_for_function("()=>+document.querySelector('canvas[data-city-canvas]').dataset.hdVisibleOlives>0",timeout=120000)
  page.locator('[data-scenery="bridge"]').click();expect(cv).to_have_attribute('data-player-x','3.40',timeout=90000);expect(cv).to_have_attribute('data-player-z','25.70',timeout=90000)
  bridge=photo(page,cv,tier+'-bridge.png',-75,5,3.5,47)
  page.get_by_role('button',name='انتقال سريع إلى مطعم MenuPilot').click();expect(cv).to_have_attribute('data-player-x','8.00',timeout=90000);expect(cv).to_have_attribute('data-player-z','0.00',timeout=90000)
  shop=photo(page,cv,tier+'-shop.png',-105,5,3.5,47)
  # Physical walking away from the tree and car; not a debug position setter.
  before=state(cv);board.focus();page.keyboard.down('a')
  try:page.wait_for_function("(start)=>Number(document.querySelector('canvas[data-city-canvas]').dataset.travelDistance)>start+2",arg=before['travel'],timeout=90000)
  finally:page.keyboard.up('a')
  expect(cv).to_have_attribute('data-player-speed','0.000',timeout=30000);after=state(cv);assert after['epoch']==before['epoch'] and after['travel']>before['travel']+2
  assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==progress
  assert not errs,errs
  if tier=='lite':assert not any('/models/' in u for u in req),req
  report[tier]={'spawn':spawned,'bridge':bridge,'shop':shop,'walking':after}
  if tier=='hd':report[tier]['downgrade']=downgrade
  page.close()
 b.close();(OUT/'street-tree-results.json').write_text(json.dumps(report,indent=2));print('PASS actual street tree photos, licensed HD olive replacement/downgrade, physical walking and unchanged progress',flush=True)
