from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,json
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS)
 ctx=b.new_context(viewport={'width':320,'height':844},has_touch=True,is_mobile=True,reduced_motion='reduce');page=ctx.new_page();req=[];page.on('request',lambda r:req.append(r.url));page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start=map]').tap();expect(page.locator('.city-map-panel')).to_be_visible();expect(page.locator('[data-city-graphics-advice]')).to_have_count(0);expect(page.locator('canvas[data-city-canvas]')).to_have_count(0);assert not any('/models/' in u for u in req);ctx.close()
 ctx=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,reduced_motion='reduce');page=ctx.new_page();page.set_default_timeout(90000);errs=[];req=[];page.on('pageerror',lambda e:errs.append(str(e)));page.on('request',lambda r:req.append(r.url));page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start=hd]').tap();stage=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(stage).to_have_attribute('data-city-mode','world',timeout=180000);expect(cv).to_have_attribute('data-render-profile','software-adaptive');expect(cv).to_have_attribute('data-quality-tier','hd')
 advice=page.locator('[data-city-graphics-advice=software]');expect(advice).to_be_visible(timeout=90000);expect(advice).to_contain_text('تم اكتشاف');assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2')
 before=cv.evaluate('(c)=>[c.dataset.playerX,c.dataset.playerZ,c.dataset.travelDistance,c.dataset.travelEpoch,c.dataset.playerMode]');progress=page.evaluate("localStorage.getItem('amk-city-progress-v2')")
 page.screenshot(path=str(OUT/'graphics-advice-mobile.png'),timeout=90000)
 advice.locator('[data-city-quality-advice-choice=balanced]').tap();expect(cv).to_have_attribute('data-quality-tier','balanced',timeout=90000);expect(advice).to_have_count(0);expect(stage).to_be_focused()
 assert cv.evaluate('(c)=>[c.dataset.playerX,c.dataset.playerZ,c.dataset.travelDistance,c.dataset.travelEpoch,c.dataset.playerMode]')==before
 assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==progress
 page.locator('[data-city-quality-toggle=balanced]').tap();expect(cv).to_have_attribute('data-quality-tier','hd',timeout=90000);expect(advice).to_be_visible();advice.locator('[data-city-quality-advice-keep]').tap();expect(advice).to_have_count(0);expect(cv).to_have_attribute('data-quality-tier','hd');expect(stage).to_be_focused()
 page.locator('[data-city-quality-toggle=hd]').tap();expect(cv).to_have_attribute('data-quality-tier','lite',timeout=90000);expect(advice).to_have_count(0);expect(stage).to_be_focused()
 assert cv.evaluate('(c)=>[c.dataset.playerX,c.dataset.playerZ,c.dataset.travelDistance,c.dataset.travelEpoch,c.dataset.playerMode]')==before;assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==progress;assert not errs,errs;assert not any('/api/' in u for u in req);assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2')
 page.screenshot(path=str(OUT/'graphics-advice-lite.png'),timeout=90000)
 (OUT/'advice.json').write_text(json.dumps({'mapNoAdviceOrModels':True,'actualSoftwareRenderer':True,'explicitBalanced':True,'keptHD':True,'explicitLite':True,'progressUnchanged':True,'focusRestored':True}));print('Actual 320 Map no advice/models; 390 software HD optional advice, explicit Balanced/Keep HD/Lite, unchanged position/progress and restored focus.',flush=True);ctx.close();b.close()
