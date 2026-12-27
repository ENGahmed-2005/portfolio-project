from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,json,base64
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
FINAL=os.environ.get('CITY_COMMONS_SPRAYS_FINAL')=='1'
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def shot(page,name):
 c=page.context.new_cdp_session(page);(OUT/(name+'.png')).write_bytes(base64.b64decode(c.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));c.detach()
def pose(page,cv,name,distance,height,yaw,fov):
 n=int(cv.get_attribute('data-render-count') or 0)
 page.locator('[data-city-photo-toggle]').click(timeout=120000);expect(cv).to_have_attribute('data-photo-mode','yes',timeout=120000)
 for axis,value in [('distance',distance),('height',height),('yaw',yaw),('fov',fov)]:page.locator('[data-photo-axis="'+axis+'"]').fill(str(value),timeout=120000)
 page.wait_for_function("([yaw,fov,n])=>{const d=document.querySelector('canvas[data-city-canvas]').dataset;return d.photoConfirmed==='true'&&+d.photoYaw===yaw&&+d.photoFov===fov&&+d.renderCount>n}",arg=[yaw,fov,n],timeout=150000)
 cv.scroll_into_view_if_needed(timeout=120000);shot(page,name);page.locator('[data-photo-close]').click(timeout=120000);expect(cv).to_have_attribute('data-photo-mode','no',timeout=120000)
def tier(page,cv,old,new):
 page.locator('[data-city-quality-toggle="'+old+'"]').click(timeout=120000);expect(cv).to_have_attribute('data-quality-tier',new,timeout=120000)
def pos(cv):return cv.evaluate("c=>[c.dataset.playerX,c.dataset.playerZ,c.dataset.travelEpoch,c.dataset.travelDistance]")
def progress(page):return page.evaluate("localStorage.getItem('amk-city-progress-v2')")
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);report={}
 page=b.new_page(viewport={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce');errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="hd"]').click(timeout=120000)
 board=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(board).to_have_attribute('data-city-mode','world',timeout=150000)
 expect(cv).to_have_attribute('data-pbr-materials','4',timeout=150000);expect(cv).to_have_attribute('data-real-avatar-model','ready',timeout=150000)
 page.locator('[data-scenery="commons"]').click(timeout=120000);expect(cv).to_have_attribute('data-player-x','53.00',timeout=120000);expect(cv).to_have_attribute('data-player-z','-56.00',timeout=120000)
 start=pos(cv);saved=progress(page);base=int(cv.get_attribute('data-commons-triangles'))
 if FINAL:expect(cv).to_have_attribute('data-commons-leaf-cards','400',timeout=120000)
 pose(page,cv,'hd-commons-wide',14,5,-24,65);pose(page,cv,'hd-commons-close',6,3.5,12,47)
 tier(page,cv,'hd','lite')
 if FINAL:expect(cv).to_have_attribute('data-commons-leaf-cards','0')
 pose(page,cv,'lite-commons-wide',14,5,-24,65)
 tier(page,cv,'lite','balanced');tier(page,cv,'balanced','hd')
 if FINAL:expect(cv).to_have_attribute('data-commons-leaf-cards','400')
 assert start==pos(cv) and progress(page)==saved
 board.focus();page.keyboard.down('w')
 try:
  page.wait_for_function("()=>{const d=document.querySelector('canvas[data-city-canvas]').dataset;return +d.playerX>=57.6&&d.pathBlocked==='true'}",timeout=150000)
 finally:page.keyboard.up('w')
 edge=float(cv.get_attribute('data-player-x'));assert 57.6<=edge<58.0,edge
 assert progress(page)==saved and not errors,errors;report['hd']={'start':start,'basinStopX':edge,'progress':True,'baseTriangles':base,'leafCards':400 if FINAL else None};page.close()
 page=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,reduced_motion='reduce');req=[];page.on('request',lambda r:req.append(r.url));page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="lite"]').tap(timeout=120000);expect(page.locator('.city-stage')).to_have_attribute('data-city-mode','world',timeout=150000)
 cv=page.locator('canvas[data-city-canvas]');page.locator('[data-scenery="commons"]').tap(timeout=120000);expect(cv).to_have_attribute('data-player-x','53.00')
 if FINAL:expect(cv).to_have_attribute('data-commons-leaf-cards','0')
 assert not any('/models/' in u for u in req),req;page.close();report['mobileLiteNoModel']=True
 (OUT/'commons-sprays.json').write_text(json.dumps(report,indent=2));print('PASS actual commons foliage/collision/progress final='+str(FINAL),report,flush=True);b.close()
