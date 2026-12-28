from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ROUTES={'nabta':('Khotwa school','مدرسة خطوة','/ar/work/khotwa/','/work/khotwa/'),'midad':('Rukza library','مكتبة رُكزة','/ar/work/rukza/','/work/rukza/'),'vector':('Skills academy','أكاديمية المهارات','/ar/recruiter/#skills','/recruiter/#skills'),'wasl':('Next chapter','الفصل القادم','/media/ahmed-kahlout-cv.pdf','/media/ahmed-kahlout-cv.pdf')}
def shot(page,name):
 c=page.context.new_cdp_session(page);cap=c.send('Page.captureScreenshot',{'format':'png','fromSurface':True});(OUT/name).write_bytes(base64.b64decode(cap['data']));c.detach()
def check_topics(page,host,lang):
 d=page.locator('.host-chat');expect(d).to_be_visible();assert d.evaluate('(el)=>getComputedStyle(el).direction')==('rtl' if lang=='ar' else 'ltr');expect(d.locator('[data-topic]')).to_have_count(3);d.locator('[data-topic="1"]').click()
 expect(d.locator('a')).to_have_attribute('href',ROUTES[host][2 if lang=='ar' else 3]);dest=ROUTES[host][2 if lang=='ar' else 3];assert page.request.get(BASE+dest.split('#')[0]).status==200
 d.locator('[data-topic="2"]').click();expect(d.locator('a')).to_be_visible()
 shot(page,f'{lang}-{host}-dialog.png')
 page.keyboard.press('Escape');expect(d).to_have_count(0)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio'])
 page=b.new_page(viewport={'width':1366,'height':900},device_scale_factor=1,reduced_motion='reduce')
 req=[];err=[];page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:err.append(str(e)))
 page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="lite"]').click(timeout=90000);stage=page.locator('.city-stage');expect(stage).to_have_attribute('data-city-mode','world',timeout=90000);cv=page.locator('canvas[data-city-canvas]');expect(cv).to_have_attribute('data-host-count','6')
 saved=page.evaluate("localStorage.getItem('amk-city-progress-v2')")
 for host,(_,ar,_,_) in ROUTES.items():
  page.get_by_role('button',name='انتقال سريع إلى '+ar,exact=True).click()
  x,z={'nabta':('7.00','29.00'),'midad':('-8.00','-5.00'),'vector':('49.00','67.00'),'wasl':('9.00','-35.00')}[host];expect(cv).to_have_attribute('data-player-x',x,timeout=90000);expect(cv).to_have_attribute('data-player-z',z,timeout=90000);expect(cv.locator('..')).to_have_attribute('data-city-relocating','false',timeout=90000);expect(cv).to_have_attribute('data-host-motion-id',host,timeout=90000)
  expect(page.locator('.host-talk')).to_be_visible(timeout=30000);stage.scroll_into_view_if_needed();shot(page,f'ar-{host}-world.png')
  stage.focus();page.keyboard.press('t');expect(cv).to_have_attribute('data-simulation-paused','true');check_topics(page,host,'ar');expect(cv).to_have_attribute('data-simulation-paused','false')
 assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==saved
 assert not any('/models/' in u or '/api/' in u for u in req);assert not err,err
 print('Arabic Lite: six physical guides; all four new docents found from real station bays, T/dialog links/pause resume, no XP changes',flush=True);page.close()
 mobile=b.new_page(viewport={'width':390,'height':844},device_scale_factor=1,has_touch=True,is_mobile=True,reduced_motion='reduce');req=[];err=[];mobile.on('request',lambda r:req.append(r.url));mobile.on('pageerror',lambda e:err.append(str(e)))
 mobile.goto(BASE+'/',wait_until='domcontentloaded');mobile.locator('[data-city-start="map"]').tap(timeout=90000);panel=mobile.locator('.city-map-panel');expect(panel).to_be_visible();expect(panel.locator('[data-host]')).to_have_count(6);shot(mobile,'en-map-guides.png');before=mobile.evaluate("localStorage.getItem('amk-city-progress-v2')")
 for host in ROUTES:panel.locator(f'[data-host="{host}"]').tap();check_topics(mobile,host,'en')
 assert mobile.evaluate("localStorage.getItem('amk-city-progress-v2')")==before;assert not any('/models/' in u or '/api/' in u for u in req);assert not err,err
 assert mobile.evaluate('document.documentElement.scrollWidth<=innerWidth+2');print('English mobile Map: all six guide buttons, four new dialogues, local data stays untouched; no WebGL',flush=True)
 b.close()
