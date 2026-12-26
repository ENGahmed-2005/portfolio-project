from playwright.sync_api import sync_playwright,expect
from PIL import Image
from pathlib import Path
import os,json
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);page=b.new_page(viewport={'width':1280,'height':900},reduced_motion='reduce',accept_downloads=True);err=[];page.on('pageerror',lambda e:err.append(str(e)));page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="hd"]').click();stage=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(stage).to_have_attribute('data-city-mode','world',timeout=120000);expect(cv).to_have_attribute('data-pbr-materials','4',timeout=120000);page.locator('[data-scenery="overlook"]').click();expect(cv).to_have_attribute('data-player-x','-116.15');stage.focus();page.keyboard.down('w')
 try:page.wait_for_function("()=>Number(document.querySelector('canvas[data-city-canvas]').dataset.playerX)<-121.6",timeout=40000)
 finally:page.keyboard.up('w')
 page.locator('[data-city-photo-toggle]').click();expect(cv).to_have_attribute('data-photo-mode','yes');forbid=lambda:cv.evaluate('(c)=>[c.dataset.playerX,c.dataset.playerZ,c.dataset.travelDistance,c.dataset.travelEpoch]');before=forbid();page.locator('[data-photo-axis="yaw"]').fill('30');page.locator('[data-photo-axis="distance"]').fill('16');page.locator('[data-photo-axis="height"]').fill('7');page.locator('[data-photo-axis="fov"]').fill('43');page.locator('[data-photo-light]').click();expect(cv).to_have_attribute('data-light-mode','sunset');expect(cv).to_have_attribute('data-photo-confirmed','true',timeout=30000)
 with page.expect_download(timeout=45000) as d:page.locator('[data-photo-story]').click()
 d.value.save_as(OUT/'story-golden-coast-hd-ar.png');assert Image.open(OUT/'story-golden-coast-hd-ar.png').size==(1080,1920);assert forbid()==before;expect(page.locator('.cph-message')).to_contain_text('بطاقة');assert not err,err;print('HD golden-hour actual coastline portrait card, exact position retained.',flush=True);b.close()
