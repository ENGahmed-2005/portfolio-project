from playwright.sync_api import sync_playwright,expect
from pathlib import Path
from PIL import Image
import os,json,base64
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True);AFTER=os.environ.get('TOWER_AFTER')=='1'
def shot(page,name):
 c=page.context.new_cdp_session(page);cap=c.send('Page.captureScreenshot',{'format':'png','fromSurface':True});(OUT/name).write_bytes(base64.b64decode(cap['data']));c.detach()
def photo(page,cv,name,dist=24,height=7,fov=65,yaw=0):
 page.locator('[data-city-photo-toggle]').click();expect(cv).to_have_attribute('data-photo-mode','yes');expect(cv).to_have_attribute('data-photo-yaw','-28',timeout=60000)
 for axis,value in [('yaw',str(yaw)),('distance',str(dist)),('height',str(height)),('fov',str(fov))]:
  page.locator('[data-photo-axis="'+axis+'"]').fill(value);page.wait_for_timeout(180)
 expect(cv).to_have_attribute('data-photo-yaw',str(yaw),timeout=60000);expect(cv).to_have_attribute('data-photo-fov',str(fov),timeout=60000)
 with page.expect_download(timeout=60000) as e:page.locator('[data-photo-capture]').click()
 e.value.save_as(OUT/name);im=Image.open(OUT/name);im.load();assert im.size==tuple(cv.evaluate('(c)=>[c.width,c.height]'))
 info=cv.evaluate("(e)=>({x:e.dataset.playerX,z:e.dataset.playerZ,arm:e.dataset.photoArm,yaw:e.dataset.photoYaw,fov:e.dataset.photoFov,confirmed:e.dataset.photoConfirmed,calls:e.dataset.drawCalls,triangles:e.dataset.triangles,tower:e.dataset.contactTowerTriangles})")
 page.locator('[data-photo-close]').click();expect(cv).to_have_attribute('data-photo-mode','no');return info
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 page=b.new_page(viewport={'width':1366,'height':900},device_scale_factor=1,reduced_motion='reduce',accept_downloads=True)
 req=[];err=[];page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:err.append(str(e)))
 page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="lite"]').click(timeout=90000);stage=page.locator('.city-stage');expect(stage).to_have_attribute('data-city-mode','world',timeout=90000);cv=page.locator('canvas[data-city-canvas]')
 page.get_by_role('button',name='انتقال سريع إلى الفصل القادم').click();expect(cv).to_have_attribute('data-player-x','9.00');expect(cv).to_have_attribute('data-player-z','-35.00')
 page.wait_for_timeout(600);stage.scroll_into_view_if_needed();shot(page,'contact-street.png')
 metrics={'morning':photo(page,cv,'contact-morning.png',24,7,65,0)}
 if AFTER:
  expect(cv).to_have_attribute('data-contact-tower-visible','yes');assert 500<int(cv.get_attribute('data-contact-tower-triangles'))<6000
  expect(cv).to_have_attribute('data-camera-confirmed','true')
  page.locator('[data-city-light="morning"]').click();expect(cv).to_have_attribute('data-light-mode','sunset')
  metrics['sunset']=photo(page,cv,'contact-sunset.png',24,7,65,0)
  page.locator('[data-city-light="sunset"]').click();expect(cv).to_have_attribute('data-light-mode','night')
  metrics['night']=photo(page,cv,'contact-night.png',24,7,65,0)
  stage.focus();page.keyboard.press('e');detail=page.locator('.city-detail');expect(detail).to_be_visible();expect(detail.locator('a[href^="mailto:"]')).to_be_visible();expect(detail.locator('a[download]')).to_be_visible();shot(page,'contact-details.png');page.keyboard.press('Escape');expect(detail).to_have_count(0)
  page.locator('[data-city-light="night"]').click();expect(cv).to_have_attribute('data-light-mode','morning')
  # Step backwards into the open street to frame the complete roof, keeping actual player position.
  stage.focus();page.keyboard.down('s');page.wait_for_timeout(3400);page.keyboard.up('s');page.wait_for_timeout(300)
  print('wide photo actual x/z',cv.get_attribute('data-player-x'),cv.get_attribute('data-player-z'),flush=True)
  metrics['wide']=photo(page,cv,'contact-wide.png',24,5,75,15)
 assert not any('/models/' in u for u in req),req
 assert not err,err
 (OUT/'metrics.json').write_text(json.dumps(metrics,indent=2));print(metrics,flush=True);b.close()
