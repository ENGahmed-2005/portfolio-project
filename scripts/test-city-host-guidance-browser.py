from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64,math
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
def shot(page,name):
 c=page.context.new_cdp_session(page);cap=c.send('Page.captureScreenshot',{'format':'png','fromSurface':True});(OUT/name).write_bytes(base64.b64decode(cap['data']));c.detach()
def pos(cv):return (float(cv.get_attribute('data-player-x')),float(cv.get_attribute('data-player-z')))
def stationary(cv,before):return math.dist(pos(cv),before)<.35
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio'])
 page=b.new_page(viewport={'width':1366,'height':900},device_scale_factor=1,reduced_motion='reduce')
 err=[];page.on('pageerror',lambda e:err.append(str(e)))
 page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="lite"]').click(timeout=90000);stage=page.locator('.city-stage');expect(stage).to_have_attribute('data-city-mode','world',timeout=90000);cv=page.locator('canvas[data-city-canvas]')
 # Reach Wave by actual player input; no position injection.
 stage.focus();page.keyboard.down('w');page.keyboard.down('d')
 try:expect(page.locator('.host-talk')).to_be_visible(timeout=30000)
 finally:page.keyboard.up('d');page.keyboard.up('w')
 page.wait_for_timeout(250);before=pos(cv);stage.focus();page.keyboard.press('t');dlg=page.locator('.host-chat');expect(dlg).to_be_visible();expect(cv).to_have_attribute('data-simulation-paused','true');before=pos(cv);shot(page,'wave-route-option.png')
 expect(dlg.locator('[data-host-guide="experience"]')).to_be_visible();dlg.locator('[data-host-guide="experience"]').click();expect(dlg).to_have_count(0)
 route=page.locator('.city-route-hud');expect(route).to_have_attribute('data-route-status','active',timeout=40000);expect(route).to_contain_text('بداية الرحلة');assert stationary(cv,before),(pos(cv),before);expect(cv).to_have_attribute('data-simulation-paused','false');shot(page,'wave-real-route.png')
 # Explicitly choose a nearby guide and open their actual project lab instead.
 page.get_by_role('button',name='انتقال سريع إلى مطعم MenuPilot',exact=True).click();expect(cv).to_have_attribute('data-player-x','8.00',timeout=90000);expect(cv).to_have_attribute('data-player-z','0.00',timeout=90000);expect(cv.locator('..')).to_have_attribute('data-city-relocating','false',timeout=90000);expect(page.locator('.host-talk')).to_be_visible();before=pos(cv);stage.focus();page.keyboard.press('t');expect(dlg.locator('[data-host-guide="menupilot"]')).to_be_visible()
 dlg.locator('[data-host-guide="menupilot"]').click();expect(dlg).to_have_count(0);expect(page.locator('.order-lab')).to_be_visible(timeout=30000);expect(cv).to_have_attribute('data-simulation-paused','true');assert stationary(cv,before)
 page.keyboard.press('Escape');expect(page.locator('.city-detail')).to_have_count(0)
 # Next story targets the real unfinished station from any other guide.
 page.get_by_role('button',name='انتقال سريع إلى مدرسة خطوة',exact=True).click();expect(cv).to_have_attribute('data-player-x','7.00',timeout=90000);expect(cv).to_have_attribute('data-player-z','29.00',timeout=90000);expect(cv.locator('..')).to_have_attribute('data-city-relocating','false',timeout=90000);expect(page.locator('.host-talk')).to_be_visible();before=pos(cv);stage.focus();page.keyboard.press('t')
 expect(dlg.locator('[data-host-next="experience"]')).to_be_visible();shot(page,'nabta-next-story.png');dlg.locator('[data-host-next="experience"]').click();expect(route).to_have_attribute('data-route-status','active',timeout=40000);assert stationary(cv,before)
 assert not err,err;print('Real walking to Wave, route without teleport, nearby MenuPilot lab, Nabta next mission, pause/close verified',flush=True);page.close()
 mobile=b.new_page(viewport={'width':390,'height':844},device_scale_factor=1,has_touch=True,is_mobile=True,reduced_motion='reduce');req=[];mobile.on('request',lambda r:req.append(r.url))
 mobile.goto(BASE+'/',wait_until='domcontentloaded');mobile.locator('[data-city-start="map"]').tap(timeout=90000);mobile.locator('[data-host="wasl"]').tap();dlg=mobile.locator('.host-chat');expect(dlg.locator('[data-host-guide="contact"]')).to_be_visible();shot(mobile,'mobile-wasl-option.png')
 dlg.locator('[data-host-guide="contact"]').tap();expect(dlg).to_have_count(0);detail=mobile.locator('.city-detail');expect(detail).to_be_visible();expect(detail.locator('a[download]')).to_be_visible();expect(mobile.locator('canvas[data-city-canvas]')).to_have_count(0);assert not any('/models/' in u for u in req);shot(mobile,'mobile-contact-station.png')
 mobile.keyboard.press('Escape');expect(detail).to_have_count(0);expect(mobile.locator('.city-map-panel')).to_be_visible();print('Mobile Map host opens contact station and CV without 3D, close restores map',flush=True);b.close()
