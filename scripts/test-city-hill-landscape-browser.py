from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,json,base64
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
def move(page,board,key,condition):
 board.focus();page.keyboard.down('Shift');page.keyboard.down(key)
 try:page.wait_for_function(condition,timeout=60000)
 except Exception:
  print('movement timeout',key,page.locator('canvas[data-city-canvas]').evaluate('(e)=>({...e.dataset})'),flush=True);shot(page,'movement-timeout.png');raise
 finally:page.keyboard.up(key);page.keyboard.up('Shift')
def shot(page,path):
 cdp=page.context.new_cdp_session(page);cap=cdp.send('Page.captureScreenshot',{'format':'png','fromSurface':True});(OUT/path).write_bytes(base64.b64decode(cap['data']));cdp.detach()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);report={}
 for tier in os.environ.get('CITY_TIERS','lite,hd').split(','):
  page=b.new_page(viewport={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce',accept_downloads=True);err=[];req=[];page.on('pageerror',lambda e:err.append(str(e)));page.on('request',lambda r:req.append(r.url))
  page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="'+tier+'"]').click();board=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(board).to_have_attribute('data-city-mode','world',timeout=90000)
  if tier=='hd':expect(cv).to_have_attribute('data-avatar-model','animated-human',timeout=120000);expect(cv).to_have_attribute('data-pbr-materials','4',timeout=120000)
  expect(cv).to_have_attribute('data-graded-road-patches','15');triangles=int(cv.get_attribute('data-graded-road-triangles'));assert 1000<triangles<25000,triangles
  landscape=int(cv.get_attribute('data-hill-landscape-triangles'));trees=int(cv.get_attribute('data-hill-trees'));shrubs=int(cv.get_attribute('data-hill-shrubs'));assert 15000<landscape<90000 and 15<trees<50 and 70<shrubs<400
  page.get_by_role('button',name='انتقال سريع إلى ورشة الخدمات').click();expect(cv).to_have_attribute('data-player-x','50.00')
  move(page,board,'ArrowDown',"Number(document.querySelector('canvas[data-city-canvas]').dataset.playerX)<=47.5")
  move(page,board,'ArrowLeft',"Number(document.querySelector('canvas[data-city-canvas]').dataset.playerZ)<=-104.4")
  move(page,board,'ArrowUp',"Number(document.querySelector('canvas[data-city-canvas]').dataset.playerX)>=62.8")
  r=cv.evaluate("(e)=>({x:e.dataset.playerX,z:e.dataset.playerZ,ground:e.dataset.groundY,travel:e.dataset.travelDistance})");assert 62.8<=float(r['x'])<65.7 and -107.5<float(r['z'])<-103 and float(r['ground'])>3,r
  board.scroll_into_view_if_needed();shot(page,tier+'-hill-walk.png')
  page.locator('[data-city-photo-toggle]').click();expect(cv).to_have_attribute('data-photo-mode','yes')
  for axis,value in [('yaw','-24'),('distance','14'),('height','5'),('fov','65')]:page.locator('[data-photo-axis="'+axis+'"]').fill(value)
  expect(cv).to_have_attribute('data-photo-yaw','-24')
  with page.expect_download(timeout=60000) as d:page.locator('[data-photo-capture]').click()
  d.value.save_as(OUT/(tier+'-hill-photo.png'));r.update({'gradedTriangles':triangles,'landscapeTriangles':landscape,'trees':trees,'shrubs':shrubs});r.update(cv.evaluate("(e)=>({arm:e.dataset.photoArm,yaw:e.dataset.photoYaw,fov:e.dataset.photoFov,confirmed:e.dataset.photoConfirmed})"));report[tier]=r;print(tier,r,flush=True)
  assert not err,err
  if tier=='lite':assert not any('/models/' in u for u in req)
  page.close()
 (OUT/'hill-landscape-tests.json').write_text(json.dumps(report,indent=2));b.close()
