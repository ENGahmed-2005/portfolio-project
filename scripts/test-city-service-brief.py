from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,json,base64
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
SCOPES=[('restaurant','dashboard',['statuses','mobile','auth']),('education','landing',['claims','cta','speed']),('study','product',['rtl','recovery','privacy'])]
SEED={'visited':['experience','khotwa','menupilot','rukza','process','contact','archive','skills'],'completed':['experience','khotwa','menupilot','rukza','process','contact','archive','skills'],'destroyed':[],'collected':[]}
def shot(page,name,locator):
 locator.scroll_into_view_if_needed();page.wait_for_timeout(250);cdp=page.context.new_cdp_session(page);cap=cdp.send('Page.captureScreenshot',{'format':'png','fromSurface':True});(OUT/name).write_bytes(base64.b64decode(cap['data']));cdp.detach()
def read(page):return json.loads(page.evaluate("localStorage.getItem('amk-city-progress-v2')||'{}'"))
def options(lab,service,checks):
 lab.locator('[data-brief-service="'+service+'"]').check()
 for c in checks:lab.locator('[data-brief-criterion="'+c+'"]').check()
def correct(lab,scenario,service,checks):
 lab.locator('[data-brief-scenario="'+scenario+'"]').click()
 options(lab,service,checks);lab.locator('[data-brief-check]').click();expect(lab.locator('[data-brief-feedback]')).to_have_attribute('data-brief-feedback','ready')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);page=b.new_page(viewport={'width':1280,'height':900},accept_downloads=True,device_scale_factor=1,reduced_motion='reduce')
 page.add_init_script("if(!localStorage.getItem('amk-city-progress-v2'))localStorage.setItem('amk-city-progress-v2',"+json.dumps(json.dumps(SEED))+");localStorage.setItem('amk-city-audio-muted','1')")
 errs=[];req=[];page.on('pageerror',lambda e:errs.append(str(e)));page.on('request',lambda r:req.append(r.url))
 page.goto(BASE+'/ar/',wait_until='domcontentloaded')
 page.locator('.city-directory button').filter(has_text='ورشة الخدمات').first.click()
 lab=page.locator('.city-service-lab');expect(lab).to_be_visible(timeout=30000);expect(lab.locator('[data-brief-check]')).to_be_disabled()
 options(lab,'landing',['statuses','mobile','auth']);lab.locator('[data-brief-check]').click();expect(lab.locator('[data-brief-feedback]')).to_have_attribute('data-brief-feedback','service');expect(lab.locator('[data-brief-progress]')).to_have_attribute('data-brief-progress','0')
 lab.locator('[data-brief-service="dashboard"]').check();lab.locator('[data-brief-criterion="auth"]').uncheck();lab.locator('[data-brief-criterion="hero"]').check();lab.locator('[data-brief-check]').click();expect(lab.locator('[data-brief-feedback]')).to_have_attribute('data-brief-feedback','criteria');expect(lab.locator('[data-brief-progress]')).to_have_attribute('data-brief-progress','0')
 shot(page,'brief-wrong-scope.png',lab.locator('[data-brief-feedback]'))
 for i,(scenario,service,checks) in enumerate(SCOPES,1):
  correct(lab,scenario,service,checks);expect(lab.locator('[data-brief-progress]')).to_have_attribute('data-brief-progress',str(i));shot(page,'brief-'+scenario+'.png',lab.locator('[data-brief-output]'))
  if i==1:
   with page.expect_download() as evt:lab.locator('[data-brief-download]').click()
   f=OUT/'sample-brief-restaurant.txt';evt.value.save_as(f);txt=f.read_text();assert 'لوحة تحكم تشغيلية' in txt and 'ليس عرض سعر' in txt
 expect(lab.locator('[data-brief-complete]')).to_be_visible();page.wait_for_function("JSON.parse(localStorage.getItem('amk-city-progress-v2')).completed.includes('services')")
 assert read(page)['completed'].count('services')==1;completed=read(page);shot(page,'brief-completed.png',lab.locator('[data-brief-complete]'))
 lab.get_by_role('button',name='إعادة التدريب').click();expect(lab.locator('[data-brief-progress]')).to_have_attribute('data-brief-progress','0')
 for row in SCOPES:correct(lab,*row)
 assert read(page)==completed and not errs,errs
 assert not any('/api/' in u or '/models/' in u for u in req),req
 page.close()
 # Fresh mobile player physically visits services and completes as practice.
 m=b.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,reduced_motion='reduce',device_scale_factor=1)
 err2=[];req2=[];m.on('pageerror',lambda e:err2.append(str(e)));m.on('request',lambda r:req2.append(r.url))
 m.goto(BASE+'/ar/',wait_until='domcontentloaded');m.locator('[data-city-start="lite"]').tap();expect(m.locator('.city-stage')).to_have_attribute('data-city-mode','world',timeout=90000)
 m.get_by_role('button',name='انتقال سريع إلى ورشة الخدمات').tap();expect(m.locator('canvas[data-city-canvas]')).to_have_attribute('data-player-x','50.00')
 m.locator('.city-stage').focus();m.keyboard.press('e');lab=m.locator('.city-service-lab');expect(lab).to_be_visible(timeout=30000)
 for scenario,service,checks in SCOPES:
  lab.locator('[data-brief-scenario="'+scenario+'"]').tap();lab.locator('[data-brief-service="'+service+'"]').tap()
  for c in checks:lab.locator('[data-brief-criterion="'+c+'"]').tap()
  lab.locator('[data-brief-check]').tap();expect(lab.locator('[data-brief-feedback]')).to_have_attribute('data-brief-feedback','ready')
 expect(lab.locator('[data-brief-complete]')).to_contain_text('اكتمل التدريب');assert 'services' not in read(m).get('completed',[])
 assert m.evaluate("document.documentElement.scrollWidth<=innerWidth+2") and not err2,err2
 assert not any('/api/' in u or '/models/' in u for u in req2)
 shot(m,'brief-mobile-practice.png',lab.locator('[data-brief-complete]'));m.get_by_role('button',name='أغلق المحطة').tap();expect(lab).to_have_count(0);expect(m.locator('.city-stage')).to_have_attribute('data-city-mode','world');b.close()
 print('Actual fictional scope lab: wrong service/criteria, 3 valid reviews, real TXT download, +100 mission once, replay, fresh Lite physical E and portrait practice; no API/model requests or uncaught errors.',flush=True)
