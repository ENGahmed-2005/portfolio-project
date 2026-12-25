from playwright.sync_api import sync_playwright,expect
from pathlib import Path
from PIL import Image
import os,json,base64,re
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
SEED='localStorage.setItem("amk-city-progress-v2",JSON.stringify({visited:["experience","khotwa","menupilot","rukza","process","contact"],completed:["experience","khotwa","menupilot","rukza","process","contact"],collected:[],destroyed:[]}))'
def shot(page,name,element):
 element.scroll_into_view_if_needed();page.wait_for_timeout(350);cdp=page.context.new_cdp_session(page);cap=cdp.send('Page.captureScreenshot',{'format':'png','fromSurface':True,'captureBeyondViewport':False});(OUT/name).write_bytes(base64.b64decode(cap['data']));cdp.detach();assert Image.open(OUT/name).size[0]>0
def saved(page):return json.loads(page.evaluate("localStorage.getItem('amk-city-progress-v2')||'{}'"))
def open_archive(page,world=False,touch=False):
 if world:
  page.get_by_role('button',name='انتقال سريع إلى معرض المشاريع').click()
  cv=page.locator('canvas[data-city-canvas]');expect(cv).to_have_attribute('data-player-x','-51.00');expect(cv).to_have_attribute('data-player-z','-71.00')
  page.locator('.city-stage').focus();page.keyboard.press('e')
 else:
  btn=page.locator('.city-directory button').filter(has_text='معرض المشاريع').first
  btn.tap() if touch else btn.click()
 lab=page.locator('.archive-lab');expect(lab).to_be_visible(timeout=30000);return lab
def choose(lab,project,correct,page,touch=False,capture=False):
 def act(locator):locator.tap() if touch else locator.click()
 act(lab.locator('[data-archive-tab="'+project+'"]'));expect(lab).to_have_attribute('data-archive-project',project)
 image=lab.locator('.ca-image img');expect(image).to_have_attribute('src',re.compile('/media/'+project+'-'))
 page.wait_for_function("(el)=>el.complete&&el.naturalWidth>0",arg=image.element_handle(),timeout=30000)
 expect(lab.locator('.ca-question')).to_have_attribute('data-archive-seen',re.compile('1|3'))
 check=lab.locator('[data-archive-check]')
 wrong=(correct+1)%3
 act(lab.locator('[data-archive-choice="'+str(wrong)+'"]'));expect(check).to_be_disabled()
 act(lab.locator('[data-archive-view="1"]'));expect(lab.locator('.ca-question')).to_have_attribute('data-archive-seen','3')
 page.wait_for_function("(el)=>el.complete&&el.naturalWidth>0",arg=image.element_handle(),timeout=30000)
 if capture:shot(page,'archive-'+project+'.png',lab.locator('.ca-evidence'))
 expect(check).to_be_enabled();act(check);expect(lab.locator('.ca-wrong')).to_be_visible()
 act(lab.locator('[data-archive-choice="'+str(correct)+'"]'));act(check);expect(lab.locator('.ca-correct')).to_be_visible()
 assert lab.locator('.ca-project a').get_attribute('href')=='/ar/work/'+project+'/'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS)
 page=b.new_page(viewport={'width':1280,'height':900},screen={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce')
 page.add_init_script(SEED);rq=[];errs=[];page.on('request',lambda r:rq.append(r.url));page.on('pageerror',lambda e:errs.append(str(e)))
 page.goto(BASE+'/ar/',wait_until='domcontentloaded');expect(page.locator('[data-city-start="map"]')).to_be_enabled(timeout=90000)
 lab=open_archive(page);assert not any('/models/' in u for u in rq)
 for i,(id,correct) in enumerate([('menupilot',1),('khotwa',2),('rukza',0)]):
  choose(lab,id,correct,page,capture=True);expect(lab).to_have_attribute('data-archive-checked',str(i+1))
 expect(lab).to_have_attribute('data-archive-complete','yes')
 page.wait_for_function("JSON.parse(localStorage.getItem('amk-city-progress-v2')).completed.includes('archive')")
 assert saved(page)['completed'].count('archive')==1
 shot(page,'archive-completed.png',lab.locator('.ca-finished'))
 lab.locator('[data-archive-replay]').click();expect(lab).to_have_attribute('data-archive-complete','no');expect(lab).to_have_attribute('data-archive-checked','0')
 # Replay does not remove an existing story completion or give additional XP.
 for id,correct in [('menupilot',1),('khotwa',2),('rukza',0)]:choose(lab,id,correct,page)
 expect(lab).to_have_attribute('data-archive-complete','yes');assert saved(page)['completed'].count('archive')==1 and not errs,errs
 assert not any('/models/' in u or '/api/' in u for u in rq)
 page.close()
 fresh=b.new_page(viewport={'width':1280,'height':900},screen={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce')
 fr=[];fresh.on('request',lambda r:fr.append(r.url));fresh.goto(BASE+'/ar/',wait_until='domcontentloaded');fresh.locator('[data-city-start="lite"]').click()
 expect(fresh.locator('.city-stage')).to_have_attribute('data-city-mode','world',timeout=90000)
 lab=open_archive(fresh,world=True)
 for id,correct in [('menupilot',1),('khotwa',2),('rukza',0)]:choose(lab,id,correct,fresh)
 expect(lab).to_have_attribute('data-archive-complete','yes');assert 'archive' not in saved(fresh).get('completed',[])
 shot(fresh,'archive-lite-practice.png',lab.locator('.ca-finished'))
 fresh.keyboard.press('Escape');expect(lab).to_have_count(0)
 assert not any('/models/' in u or '/api/' in u for u in fr);fresh.close()
 mobile=b.new_page(viewport={'width':390,'height':844},device_scale_factor=1,has_touch=True,is_mobile=True,reduced_motion='reduce')
 mr=[];mobile.on('request',lambda r:mr.append(r.url));mobile.goto(BASE+'/ar/',wait_until='domcontentloaded');expect(mobile.locator('[data-city-start="map"]')).to_be_enabled(timeout=90000)
 ml=open_archive(mobile,touch=True);choose(ml,'menupilot',1,mobile,touch=True)
 assert ml.evaluate('(e)=>e.scrollWidth<=e.clientWidth+2') and mobile.evaluate('document.documentElement.scrollWidth<=innerWidth+2')
 shot(mobile,'archive-mobile.png',ml.locator('.ca-question'));assert not any('/models/' in u or '/api/' in u for u in mr);b.close()
 print('Archive exhibit actual six image loads, three correct claims, wrong answers and locked guards, fixture-unlocked reward once, fresh Lite E practice, portrait touch, no model/API requests.')
