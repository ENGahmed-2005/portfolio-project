from playwright.sync_api import sync_playwright,expect
from pathlib import Path
from PIL import Image
import os,json,base64
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
FINAL=os.environ.get('CITY_HARBOR_CONTACT_FINAL')=='1'
TRIM=os.environ.get('CITY_HARBOR_TRIM_FINAL')=='1'
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def state(cv):return cv.evaluate("c=>({x:c.dataset.playerX,z:c.dataset.playerZ,epoch:c.dataset.travelEpoch,distance:c.dataset.travelDistance,phase:+c.dataset.harborMotionPhase,contactPhase:+(c.dataset.harborContactPhase||0),contact:c.dataset.harborContactVisible,count:+(c.dataset.harborContactCount||0),tris:+(c.dataset.harborContactTriangles||0),boats:+c.dataset.harborBoatCount,boatTris:+c.dataset.harborBoatTriangles,trim:+(c.dataset.harborBoatTrimTriangles||0)})")
def progress(page):return page.evaluate("localStorage.getItem('amk-city-progress-v2')")
def shot(page,name):
 page.locator('.city-stage').scroll_into_view_if_needed(timeout=120000)
 c=page.context.new_cdp_session(page);(OUT/(name+'.png')).write_bytes(base64.b64decode(c.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));c.detach()
def setup(b,tier,reduce='reduce'):
 page=b.new_page(viewport={'width':1280,'height':900},device_scale_factor=1,reduced_motion=reduce,accept_downloads=True);req=[];errors=[]
 page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda e:errors.append(e.text) if e.type=='error' and ('Shader Error' in e.text or 'VALIDATE_STATUS' in e.text) else None)
 page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="'+tier+'"]').click(timeout=120000)
 board=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(board).to_have_attribute('data-city-mode','world',timeout=150000)
 if TRIM:
  v=state(cv);assert v['boats']==18 and v['boatTris']<12000 and v['trim']>1500 and v['boatTris']-v['trim']==5212,v
  expect(cv).to_have_attribute('data-harbor-boat-meshes','18')
 if FINAL:expect(cv).to_have_attribute('data-harbor-contact-visible','false');expect(cv).to_have_attribute('data-harbor-contact-triangles','36')
 else:assert not cv.get_attribute('data-harbor-contact-visible')
 page.locator('[data-scenery="coast"]').click(timeout=120000);expect(cv).to_have_attribute('data-player-x','-122.00',timeout=90000);expect(cv).to_have_attribute('data-player-z','44.00',timeout=90000);expect(cv.locator('..')).to_have_attribute('data-city-relocating','false',timeout=90000)
 if tier=='hd':page.wait_for_function("()=>+document.querySelector('canvas[data-city-canvas]').dataset.hdVisibleBoats>=1",timeout=150000);expect(cv).to_have_attribute('data-pbr-materials','4',timeout=150000)
 if FINAL:expect(cv).to_have_attribute('data-harbor-contact-visible','true');expect(cv).to_have_attribute('data-harbor-contact-count','18')
 return page,board,cv,req,errors
def photo(page,cv,name,tier):
 p=state(cv);page.locator('[data-city-photo-toggle]').click(timeout=120000);expect(cv).to_have_attribute('data-photo-mode','yes',timeout=120000)
 for axis,value in [('distance',12),('height',5),('fov',51),('yaw',0)]:
  page.locator('[data-photo-axis="'+axis+'"]').fill(str(value));expect(page.locator('[data-photo-axis="'+axis+'"]')).to_have_value(str(value))
 expect(cv).to_have_attribute('data-photo-confirmed','true',timeout=120000)
 if tier=='lite':
  with page.expect_download(timeout=150000) as d:page.locator('[data-photo-capture]').click(timeout=120000)
  d.value.save_as(OUT/(name+'.png'));im=Image.open(OUT/(name+'.png'));im.load();assert im.size==tuple(cv.evaluate('c=>[c.width,c.height]'))
 else:
  page.locator('[data-photo-grid]').click(timeout=120000);page.locator('[data-photo-panel]').click(timeout=120000);shot(page,name)
 page.locator('[data-photo-close]').click(timeout=120000);expect(cv).to_have_attribute('data-photo-mode','no',timeout=120000)
 assert all(state(cv)[k]==p[k] for k in ['x','z','epoch','distance'])
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);report={}
 for tier in os.environ.get('CITY_HARBOR_TIERS','lite,hd').split(','):
  page,board,cv,req,errors=setup(b,tier);saved=progress(page)
  photo(page,cv,tier+'-coast',tier)
  assert state(cv)['phase']==0
  if tier=='lite':
   board.focus();page.keyboard.down('w')
   try:expect(cv).to_have_attribute('data-boat-board','true',timeout=45000)
   finally:page.keyboard.up('w')
   expect(cv).to_have_attribute('data-player-speed','0.000',timeout=30000);x,z=cv.get_attribute('data-player-x'),cv.get_attribute('data-player-z')
   board.focus();page.keyboard.press('e');expect(cv).to_have_attribute('data-boating','true',timeout=120000);expect(cv).to_have_attribute('data-camera-mode','boat',timeout=120000)
   shot(page,'lite-docked-at-sea')
   board.focus();page.keyboard.press('e');expect(cv).to_have_attribute('data-boating','false',timeout=120000);expect(cv).to_have_attribute('data-player-x',x);expect(cv).to_have_attribute('data-player-z',z)
   assert not any('/models/' in u for u in req)
  assert saved==progress(page) and not errors,errors
  report[tier]=state(cv);print('PASS',tier,report[tier],flush=True);page.close()
 if FINAL:
  page,board,cv,req,errors=setup(b,'lite','no-preference')
  page.wait_for_function("()=>+document.querySelector('canvas[data-city-canvas]').dataset.harborContactPhase>.25",timeout=90000)
  s=state(cv);page.wait_for_function("v=>+document.querySelector('canvas[data-city-canvas]').dataset.harborContactPhase>v+.6",arg=s['contactPhase'],timeout=90000)
  assert abs(state(cv)['phase']-state(cv)['contactPhase'])<.002
  page.locator('[data-city-photo-toggle]').click(timeout=120000);expect(cv).to_have_attribute('data-photo-mode','yes')
  f=state(cv);page.wait_for_timeout(2000);assert state(cv)==f
  page.locator('[data-photo-close]').click(timeout=120000);expect(cv).to_have_attribute('data-photo-mode','no')
  assert not errors and not any('/models/' in u for u in req),errors
  report['frozen']=f;print('PASS animated contact phase, photo freeze, no downloads',flush=True);page.close()
 (OUT/'harbor-contact.json').write_text(json.dumps(report,indent=2));b.close()
