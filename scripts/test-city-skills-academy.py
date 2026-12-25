from playwright.sync_api import sync_playwright,expect
from pathlib import Path
from PIL import Image
import os,base64,re,json
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
AFTER=os.environ.get('ACADEMY_AFTER')=='1'
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
def screenshot(page,name,board=None):
 if board:board.scroll_into_view_if_needed()
 page.wait_for_timeout(500)
 cdp=page.context.new_cdp_session(page);cap=cdp.send('Page.captureScreenshot',{'format':'png','fromSurface':True,'captureBeyondViewport':False});(OUT/name).write_bytes(base64.b64decode(cap['data']));cdp.detach()
def photo(page,cv,name,distance=16,height=5,fov=55,yaw=0):
 page.locator('[data-city-photo-toggle]').click();expect(cv).to_have_attribute('data-photo-mode','yes');expect(cv).to_have_attribute('data-photo-yaw','-28',timeout=60000)
 for axis,value in [('yaw',str(yaw)),('distance',str(distance)),('height',str(height)),('fov',str(fov))]:
  page.locator('[data-photo-axis="'+axis+'"]').fill(value);page.wait_for_timeout(180)
 expect(cv).to_have_attribute('data-photo-yaw',str(yaw),timeout=60000);expect(cv).to_have_attribute('data-photo-fov',str(fov),timeout=60000)
 with page.expect_download(timeout=60000) as e:page.locator('[data-photo-capture]').click()
 e.value.save_as(OUT/name);im=Image.open(OUT/name);im.load();assert im.size==tuple(cv.evaluate('(c)=>[c.width,c.height]'));assert len(set(im.convert('RGB').resize((64,64)).getdata()))>70
 info=cv.evaluate("(e)=>({x:e.dataset.playerX,z:e.dataset.playerZ,arm:e.dataset.photoArm,yaw:e.dataset.photoYaw,fov:e.dataset.photoFov,confirmed:e.dataset.photoConfirmed,calls:e.dataset.drawCalls,triangles:e.dataset.triangles})")
 page.locator('[data-photo-close]').click();expect(cv).to_have_attribute('data-photo-mode','no');return info
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);metrics={}
 for tier in ['lite','hd']:
  page=b.new_page(viewport={'width':1280,'height':900},screen={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce',accept_downloads=True)
  req=[];err=[];page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:err.append(str(e)))
  page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="'+tier+'"]').click(timeout=90000)
  board=page.locator('.city-stage');expect(board).to_have_attribute('data-city-mode','world',timeout=90000);cv=page.locator('canvas[data-city-canvas]')
  if tier=='hd':
   expect(cv).to_have_attribute('data-avatar-model','animated-human',timeout=120000);expect(cv).to_have_attribute('data-pbr-materials','4',timeout=120000)
  before=int(cv.get_attribute('data-render-count'));page.get_by_role('button',name='انتقال سريع إلى أكاديمية المهارات').click();expect(cv).to_have_attribute('data-player-x','49.00');expect(cv).to_have_attribute('data-player-z','67.00')
  page.wait_for_function('(n)=>Number(document.querySelector("canvas[data-city-canvas]").dataset.renderCount)>n',arg=before,timeout=60000);page.wait_for_timeout(500)
  if AFTER:
   expect(cv).to_have_attribute('data-academy-visible','yes');assert 1000<int(cv.get_attribute('data-academy-triangles'))<9000
   expect(cv).to_have_attribute('data-camera-confirmed','true');print('actual safely framed academy camera arm',cv.get_attribute('data-camera-arm'),flush=True)
   assert float(cv.get_attribute('data-camera-arm'))>=4
   if float(cv.get_attribute('data-camera-arm'))<8:assert float(cv.get_attribute('data-follow-fov'))>=68
   print('actual follow lens',cv.get_attribute('data-follow-fov'),flush=True)
  screenshot(page,'academy-'+tier+'.png',board);print('actual '+tier+' academy capture',flush=True)
  if tier=='hd':
   metrics['hd']=photo(page,cv,'academy-hd-photo.png')
   if AFTER:
    metrics['wide']=photo(page,cv,'academy-hd-wide.png',20,6,69,-54)
    page.locator('[data-city-light="morning"]').click();expect(cv).to_have_attribute('data-light-mode','sunset')
    metrics['golden']=photo(page,cv,'academy-hd-golden.png',20,6,69,-54)
  if AFTER:
   board.focus();page.keyboard.press('e');lab=page.locator('.auth-lab');expect(lab).to_be_visible(timeout=30000)
   screenshot(page,'academy-'+tier+'-lab.png',lab)
   expect(lab).to_contain_text(re.compile('REST|HTTP|API'))
   page.keyboard.press('Escape');expect(lab).to_have_count(0)
  assert not err,err
  if tier=='lite':assert not any('/models/' in u for u in req)
  page.close()
 (OUT/'academy-camera.json').write_text(json.dumps(metrics,indent=2));b.close()
