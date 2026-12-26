from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64,time
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
def shot(page,name):
 c=page.context.new_cdp_session(page);d=c.send('Page.captureScreenshot',{'format':'png','fromSurface':True});(OUT/name).write_bytes(base64.b64decode(d['data']));c.detach()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio'])
 page=b.new_page(viewport={'width':1366,'height':900},device_scale_factor=1,reduced_motion='reduce')
 req=[];err=[];page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:err.append(str(e)))
 page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="lite"]').click(timeout=90000);stage=page.locator('.city-stage');expect(stage).to_have_attribute('data-city-mode','world',timeout=90000);cv=page.locator('canvas[data-city-canvas]')
 expect(cv).to_have_attribute('data-road-roughness','0.82');expect(cv).to_have_attribute('data-wet-road-patches','0')
 saved=page.evaluate("localStorage.getItem('amk-city-progress-v2')");stage.scroll_into_view_if_needed();shot(page,'dry-road.png')
 page.locator('[data-city-weather="clear"]').click();expect(cv).to_have_attribute('data-wet-road-patches','0')
 page.locator('[data-city-weather="overcast"]').click();expect(cv).to_have_attribute('data-road-roughness','0.32')
 assert int(cv.get_attribute('data-wet-road-patches'))>=20
 stage.scroll_into_view_if_needed();shot(page,'wet-road.png');page.locator('[data-city-weather="rain"]').click();expect(cv).to_have_attribute('data-wet-road-patches','0');expect(cv).to_have_attribute('data-road-roughness','0.82')
 page.get_by_role('button',name='مستويات الصوت').click();control=page.locator('[data-city-auto-time]');expect(control).to_be_visible();control.check();expect(page.locator('[data-city-light]')).to_have_attribute('data-city-auto-clock','on');shot(page,'auto-clock-control.png');page.get_by_role('button',name='مستويات الصوت').click()
 start=time.monotonic();page.wait_for_timeout(62000);expect(cv).to_have_attribute('data-light-mode','morning')
 # The last 13 seconds must not elapse while the native Photo Mode pauses exploration.
 page.locator('[data-city-photo-toggle]').click();expect(cv).to_have_attribute('data-photo-mode','yes');page.wait_for_timeout(20000);expect(cv).to_have_attribute('data-light-mode','morning');page.locator('[data-photo-close]').click();expect(cv).to_have_attribute('data-photo-mode','no')
 expect(cv).to_have_attribute('data-light-mode','sunset',timeout=50000);elapsed=time.monotonic()-start
 assert elapsed>=90,elapsed;stage.scroll_into_view_if_needed();shot(page,'auto-golden-hour.png')
 page.locator('[data-city-light="sunset"]').click();expect(cv).to_have_attribute('data-light-mode','night');expect(page.locator('[data-city-light]')).to_have_attribute('data-city-auto-clock','off')
 assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==saved
 assert not any('/models/' in u or '/api/' in u or not u.startswith(BASE) for u in req),req
 assert not err,err
 print('Actual weather wet surface restore and 75 s active clock; photo paused clock for 20 s; genuine transition after',round(elapsed,2),'seconds; manual disables auto.',flush=True)
 b.close()
