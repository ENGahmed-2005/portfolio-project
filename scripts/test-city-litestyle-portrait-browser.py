from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64,json
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS)
 page=b.new_page(viewport={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce');errors=[];req=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('request',lambda r:req.append(r.url))
 page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="lite"]').click();cv=page.locator('canvas[data-city-canvas]');expect(page.locator('.city-stage')).to_have_attribute('data-city-mode','world',timeout=90000);page.locator('[data-scenery="coast"]').click();expect(cv).to_have_attribute('data-player-x','-122.00');page.locator('[data-city-photo-toggle]').click();expect(cv).to_have_attribute('data-photo-mode','yes');page.locator('[data-photo-portrait]').click();expect(cv).to_have_attribute('data-photo-fov','19');expect(cv).to_have_attribute('data-photo-yaw','180');expect(cv).to_have_attribute('data-photo-confirmed','true');expect(cv).to_have_attribute('data-local-idle-pose','0.0000,0.0000,0.0000')
 with page.expect_download(timeout=90000) as d:
  page.locator('[data-photo-capture]').click()
 d.value.save_as(OUT/'portrait.png')
 assert not errors,errors;assert not any('/models/' in u for u in req),req
 (OUT/'pose.json').write_text(json.dumps(cv.evaluate("c=>({yaw:c.dataset.photoYaw,arm:c.dataset.photoArm,fov:c.dataset.photoFov,x:c.dataset.playerX,z:c.dataset.playerZ,pose:c.dataset.localIdlePose,quality:c.dataset.qualityTier})")))
 page.close();b.close()
