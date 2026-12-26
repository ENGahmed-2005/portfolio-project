from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,math,base64
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS)
 page=b.new_page(viewport={'width':1280,'height':900},reduced_motion='reduce',accept_downloads=True);page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="hd"]').click();stage=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(stage).to_have_attribute('data-city-mode','world',timeout=90000);expect(cv).to_have_attribute('data-pbr-materials','4',timeout=120000);page.locator('[data-scenery="coast"]').click();expect(cv).to_have_attribute('data-player-x','-122.00');expect(stage).to_be_focused()
 def walk_to(tx,tz):
  for _ in range(120):
   d=cv.evaluate('(c)=>({...c.dataset})');x,z,a=float(d['playerX']),float(d['playerZ']),float(d['playerHeading']);dx,dz=tx-x,tz-z
   if math.hypot(dx,dz)<.85:return
   f=dx*(-math.sin(a))+dz*(-math.cos(a));r=dx*math.cos(a)-dz*math.sin(a);keys=[]
   if abs(f)>.2:keys.append('w' if f>0 else 's')
   if abs(r)>.2:keys.append('d' if r>0 else 'a')
   for k in keys:page.keyboard.down(k)
   page.wait_for_timeout(300)
   for k in keys:page.keyboard.up(k)
  raise AssertionError(('path camera stop',x,z))
 walk_to(-122,70);walk_to(-117,70);expect(cv).to_have_attribute('data-player-speed','0.000',timeout=60000);stage.focus();a=float(cv.get_attribute('data-player-heading'));diff=math.atan2(math.sin(-a),math.cos(-a))
 for _ in range(round(abs(diff)/.3)):page.keyboard.press('r' if diff>0 else 'q')
 page.wait_for_function("()=>Math.abs(Math.atan2(Math.sin(+document.querySelector('canvas[data-city-canvas]').dataset.playerHeading),Math.cos(+document.querySelector('canvas[data-city-canvas]').dataset.playerHeading)))<.18",timeout=60000)
 page.locator('[data-city-photo-toggle]').click();expect(cv).to_have_attribute('data-photo-mode','yes')
 for axis,val in [('yaw','0'),('distance','12'),('height','7'),('fov','67')]:page.locator('[data-photo-axis="'+axis+'"]').fill(val)
 expect(cv).to_have_attribute('data-photo-confirmed','true');expect(cv).to_have_attribute('data-photo-yaw','0');expect(cv).to_have_attribute('data-photo-fov','67')
 with page.expect_download(timeout=120000) as d:page.locator('[data-photo-capture]').click()
 d.value.save_as(OUT/'hd-regular-balcony.png');print('Actual camera',cv.get_attribute('data-player-x'),cv.get_attribute('data-player-z'),cv.get_attribute('data-photo-arm'),flush=True);b.close()
