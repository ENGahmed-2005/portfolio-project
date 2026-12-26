from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64,json
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
K='amk-city-checkpoint-v1'
def shot(page,name):
 c=page.context.new_cdp_session(page);cap=c.send('Page.captureScreenshot',{'format':'png','fromSurface':True});(OUT/name).write_bytes(base64.b64decode(cap['data']));c.detach()
def checkpoint(page):return page.evaluate("(k)=>localStorage.getItem(k)",K)
def world(page):
 page.locator('[data-city-start="lite"]').click();expect(page.locator('.city-stage')).to_have_attribute('data-city-mode','world',timeout=90000);return page.locator('canvas[data-city-canvas]')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS)
 page=b.new_page(viewport={'width':1280,'height':900},reduced_motion='reduce');errors=[];req=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('request',lambda r:req.append(r.url))
 page.goto(BASE+'/ar/',wait_until='domcontentloaded');expect(page.locator('[data-city-resume-checkpoint]')).to_have_count(0)
 cv=world(page);expect(cv).to_have_attribute('data-player-z','89.00')
 page.get_by_role('button',name='انتقال سريع إلى معرض المشاريع').click();expect(cv).to_have_attribute('data-player-x','-51.00');expect(cv).to_have_attribute('data-player-z','-71.00');assert checkpoint(page) is None
 page.locator('.city-stage').focus();page.keyboard.press('e');expect(page.locator('.archive-lab')).to_be_visible(timeout=30000)
 assert checkpoint(page)=='archive';page.keyboard.press('Escape');expect(page.locator('.archive-lab')).to_have_count(0)
 page.wait_for_function("JSON.parse(localStorage.getItem('amk-city-progress-v2')).visited.includes('archive')")
 saved=page.evaluate("localStorage.getItem('amk-city-progress-v2')")
 page.reload(wait_until='domcontentloaded');resume=page.locator('[data-city-resume-checkpoint]');expect(resume).to_be_visible();expect(resume).not_to_be_checked();shot(page,'resume-choice.png')
 cv=world(page);expect(cv).to_have_attribute('data-player-z','89.00');assert checkpoint(page)=='archive'
 page.reload(wait_until='domcontentloaded');expect(resume).to_be_visible();resume.check();cv=world(page);expect(cv).to_have_attribute('data-player-x','-51.00');expect(cv).to_have_attribute('data-player-z','-71.00')
 assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==saved;expect(page.locator('.archive-lab')).to_have_count(0);shot(page,'resumed-archive.png')
 page.once('dialog',lambda d:d.accept());page.locator('.city-reset-progress').click();page.wait_for_function("(k)=>localStorage.getItem(k)===null",arg=K)
 page.reload(wait_until='domcontentloaded');expect(page.locator('[data-city-start="lite"]')).to_be_visible();expect(resume).to_have_count(0)
 assert not errors,errors;assert not any('/models/' in u or '/api/' in u for u in req),req;page.close()
 mobile=b.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,reduced_motion='reduce');mobile.add_init_script("localStorage.setItem('amk-city-checkpoint-v1','bad-coordinates')")
 mobile.goto(BASE+'/ar/',wait_until='domcontentloaded');expect(mobile.locator('[data-city-resume-checkpoint]')).to_have_count(0);mobile.locator('[data-city-start="map"]').tap();mobile.locator('.city-directory button').filter(has_text='معرض المشاريع').first.tap();expect(mobile.locator('.archive-lab')).to_be_visible(timeout=30000);assert checkpoint(mobile)=='bad-coordinates'
 print('Actual 3D station checkpoint, default spawn, explicit resume, no extra reward or dialog, confirmed reset; malformed storage ignored and Map not recorded.',flush=True)
 b.close()
