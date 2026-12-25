from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64,json,re
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
# Isolated synthetic fixture only to unlock the last city chapter. No real
# account or earlier earned missions claimed; the six auth steps are actual UI.
PREVIOUS=['experience','khotwa','menupilot','rukza','process','contact']
SEED="localStorage.setItem('amk-city-progress-v2',JSON.stringify({visited:"+json.dumps(PREVIOUS)+",completed:"+json.dumps(PREVIOUS)+",collected:[],destroyed:[]}))"
def shot(page,name,el):
 el.scroll_into_view_if_needed();page.wait_for_timeout(250)
 cdp=page.context.new_cdp_session(page);cap=cdp.send('Page.captureScreenshot',{'format':'png','fromSurface':True,'captureBeyondViewport':False});(OUT/name).write_bytes(base64.b64decode(cap['data']));cdp.detach()
def saved(page):
 return json.loads(page.evaluate("localStorage.getItem('amk-city-progress-v2')||'{}'"))
def open_lab(page,map_mode=True,touch=False):
 target=page.get_by_role('button',name='انتقال سريع إلى أكاديمية المهارات') if not map_mode else page.locator('.city-directory button').filter(has_text='أكاديمية المهارات').first
 (target.tap() if touch else target.click())
 if not map_mode:
  board=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(cv).to_have_attribute('data-player-x','49.00');expect(cv).to_have_attribute('data-floating-labels-hidden',re.compile('project-skills:near-station'))
  board.focus();page.keyboard.press('e')
 lab=page.locator('.auth-lab');expect(lab).to_be_visible(timeout=30000);return lab
def set_fields(lab,**kw):
 for k,v in kw.items():lab.locator('[data-auth-'+k+']').select_option(v)
def send(lab,status,phase,active=None,token=None,touch=False):
 btn=lab.locator('[data-auth-send]');(btn.tap() if touch else btn.click())
 expect(lab.locator('[data-auth-status]')).to_have_attribute('data-auth-status',str(status))
 expect(lab).to_have_attribute('data-auth-phase',str(phase))
 if active is not None:expect(lab.locator('[data-auth-active]')).to_have_attribute('data-auth-active','yes' if active else 'no')
 if token is not None:expect(lab.locator('[data-auth-client]')).to_have_text(token)
def run(lab,page,record=False,touch=False):
 send(lab,401,1,False,"—",touch);set_fields(lab,path="/missing");send(lab,404,1,touch=touch);set_fields(lab,path="/auth/login");send(lab,405,1,False,touch=touch)
 set_fields(lab,method="POST");send(lab,400,1,touch=touch)
 set_fields(lab,body="incorrect");send(lab,401,1,False,touch=touch)
 set_fields(lab,body="valid");send(lab,200,2,True,"mock-session-1",touch)
 expect(lab.locator('[data-auth-response]')).to_contain_text('Mock Bearer')
 if record:shot(page,'auth-login.png',lab.locator('[data-auth-response]'))
 set_fields(lab,method="GET",path="/auth/me",header="invalid");send(lab,401,2,touch=touch)
 set_fields(lab,header="session");send(lab,200,3,True,touch=touch)
 expect(lab.locator('[data-auth-response]')).to_contain_text('learner')
 set_fields(lab,path="/dashboard/admin");send(lab,403,4,True,touch=touch)
 if record:shot(page,'auth-role-forbidden.png',lab.locator('.al-panel-title'))
 set_fields(lab,method="POST",path="/auth/logout");send(lab,204,5,False,"mock-session-1",touch)
 set_fields(lab,method="GET",path="/auth/me");send(lab,401,6,False,"mock-session-1",touch)
 expect(lab).to_have_attribute('data-auth-complete','yes')
 expect(lab.locator('[data-auth-log-status]')).to_have_count(6)
 history=lab.locator('.al-history');expect(history).not_to_have_attribute('open','');history.locator('summary').click();expect(history).to_have_attribute('open','');expect(history.locator('li').first).to_be_visible();history.locator('summary').click()
 if record:shot(page,'auth-complete.png',lab.locator('.al-current'))
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS)
 page=b.new_page(viewport={'width':1280,'height':900},screen={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce')
 page.add_init_script(SEED);rq=[];errors=[];page.on('request',lambda r:rq.append(r.url));page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(BASE+'/ar/',wait_until='domcontentloaded');expect(page.locator('[data-city-start="map"]')).to_be_enabled(timeout=90000);lab=open_lab(page)
 run(lab,page,True)
 page.wait_for_function("JSON.parse(localStorage.getItem('amk-city-progress-v2')||'{}').completed.includes('skills')")
 assert saved(page)['completed'].count('skills')==1
 assert 'mock-session' not in page.evaluate("localStorage.getItem('amk-city-progress-v2')")
 lab.locator('[data-auth-reset]').click();expect(lab).to_have_attribute('data-auth-phase','0');run(lab,page)
 assert saved(page)['completed'].count('skills')==1 and not errors,errors
 assert not any('/models/' in u or '/api/' in u or '/auth/' in u for u in rq),rq
 print('Actual simulator UI: 401/405/400/invalid login/200/403/204/revoked401, role and token memory, six steps, fixture-unlocked reward once, no API/model requests.',flush=True)
 page.close()
 # Fresh Lite profile opens actual skills station via keyboard, not a synthetic panel.
 fresh=b.new_page(viewport={'width':1280,'height':900},screen={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce')
 fr=[];fresh.on('request',lambda r:fr.append(r.url));fresh.goto(BASE+'/ar/',wait_until='domcontentloaded');fresh.locator('[data-city-start="lite"]').click()
 board=fresh.locator('.city-stage');expect(board).to_have_attribute('data-city-mode','world',timeout=90000)
 lab=open_lab(fresh,False);run(lab,fresh)
 assert 'skills' not in saved(fresh).get('completed',[]) # practice while locked
 assert not any('/models/' in u or '/api/' in u or '/auth/' in u for u in fr)
 shot(fresh,'auth-fresh-lite-practice.png',lab.locator('.al-current'))
 fresh.keyboard.press('Escape');expect(lab).to_have_count(0);print('Actual Lite station via E; full locked practice without story reward.',flush=True);fresh.close()
 mobile=b.new_page(viewport={'width':390,'height':844},device_scale_factor=1,has_touch=True,is_mobile=True,reduced_motion='reduce')
 mr=[];mobile.on('request',lambda r:mr.append(r.url));mobile.goto(BASE+'/ar/',wait_until='domcontentloaded');expect(mobile.locator('[data-city-start="map"]')).to_be_enabled(timeout=90000)
 ml=open_lab(mobile,touch=True);send(ml,401,1,touch=True);set_fields(ml,path="/auth/login",method="POST",body="valid");send(ml,200,2,True,touch=True)
 assert ml.evaluate('(e)=>e.scrollWidth<=e.clientWidth+2') and mobile.evaluate('document.documentElement.scrollWidth<=innerWidth+2')
 shot(mobile,'auth-mobile.png',ml.locator('.al-current'));assert not any('/models/' in u or '/api/' in u or '/auth/' in u for u in mr)
 print('Portrait touch request builder and response, no horizontal overflow.',flush=True);b.close()
