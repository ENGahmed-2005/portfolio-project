from playwright.sync_api import sync_playwright,expect
import os,json
BASE=os.environ['CITY_BASE']
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def rows(cv):return cv.evaluate("e=>({contacts:JSON.parse(e.dataset.trafficContacts||'[]'),traffic:JSON.parse(e.dataset.trafficVisuals||'[]')})")
def check(value):
 assert len(value['contacts'])<=3
 for c in value['contacts']:
  t=next(v for v in value['traffic'] if v['kind']==c['kind'])
  assert t['visible'] and [c[k] for k in ['x','z','yaw']]==[t[k] for k in ['x','z','yaw']] and .008<c['opacity']<=.78,(c,t)
def wait_taxi(page,active):
 page.wait_for_function("active=>JSON.parse(document.querySelector('canvas[data-city-canvas]').dataset.trafficContacts||'[]').some(v=>v.kind==='taxi')===active",arg=active,timeout=90000)
def quick(page,name):
 page.get_by_role('button',name='انتقال سريع إلى '+name).click(timeout=90000)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS)
 page=b.new_page(viewport={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce')
 req=[];errors=[];page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="lite"]').click(timeout=90000);stage=page.locator('.city-stage');expect(stage).to_have_attribute('data-city-mode','world',timeout=120000);cv=page.locator('canvas[data-city-canvas]')
 quick(page,'مطعم MenuPilot');expect(cv).to_have_attribute('data-player-x','8.00',timeout=60000);wait_taxi(page,True);check(rows(cv))
 progress=page.evaluate("localStorage.getItem('amk-city-progress-v2')")
 stage.focus();page.keyboard.press('b');expect(cv).to_have_attribute('data-interior-id','menupilot',timeout=90000);wait_taxi(page,False);assert rows(cv)['contacts']==[]
 stage.focus();page.keyboard.press('b');expect(cv).to_have_attribute('data-interior-id','',timeout=90000);wait_taxi(page,True);check(rows(cv))
 aerial=page.locator('.city-tools button').filter(has_text='الكاميرا')
 aerial.click(timeout=90000);expect(cv).to_have_attribute('data-camera-mode','aerial',timeout=90000);wait_taxi(page,False);assert rows(cv)['contacts']==[]
 aerial.click(timeout=90000);expect(cv).to_have_attribute('data-camera-mode','follow',timeout=90000);wait_taxi(page,True);check(rows(cv))
 assert progress==page.evaluate("localStorage.getItem('amk-city-progress-v2')")
 quick(page,'معرض المشاريع');expect(cv).to_have_attribute('data-player-x','-51.00',timeout=60000);wait_taxi(page,False);assert rows(cv)['contacts']==[]
 quick(page,'مطعم MenuPilot');expect(cv).to_have_attribute('data-player-x','8.00',timeout=60000);wait_taxi(page,True);check(rows(cv))
 page.locator('[data-city-quality-toggle="lite"]').click(timeout=90000);expect(cv).to_have_attribute('data-quality-tier','balanced',timeout=90000);wait_taxi(page,True)
 page.locator('[data-city-quality-toggle="balanced"]').click(timeout=90000);expect(cv).to_have_attribute('data-quality-tier','hd',timeout=90000);wait_taxi(page,True);check(rows(cv))
 page.locator('[data-city-quality-toggle="hd"]').click(timeout=90000);expect(cv).to_have_attribute('data-quality-tier','lite',timeout=90000);wait_taxi(page,True);check(rows(cv))
 assert not errors,errors;page.close()
 page=b.new_page(viewport={'width':1280,'height':900},reduced_motion='no-preference');req=[];errors=[];page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="lite"]').click(timeout=90000);expect(page.locator('.city-stage')).to_have_attribute('data-city-mode','world',timeout=120000);cv=page.locator('canvas[data-city-canvas]')
 quick(page,'مطعم MenuPilot');expect(cv).to_have_attribute('data-player-x','8.00',timeout=60000);wait_taxi(page,True)
 page.wait_for_function("()=>JSON.parse(document.querySelector('canvas[data-city-canvas]').dataset.trafficVisuals||'[]').some(v=>v.kind==='taxi'&&v.speed>1)",timeout=90000)
 a=rows(cv);check(a);start=next(v for v in a['traffic'] if v['kind']=='taxi')
 page.wait_for_function("z=>JSON.parse(document.querySelector('canvas[data-city-canvas]').dataset.trafficContacts||'[]').some(v=>v.kind==='taxi'&&v.z>z+1)",arg=start['z'],timeout=90000)
 d=rows(cv);check(d);end=next(v for v in d['traffic'] if v['kind']=='taxi');assert end['phase']!=start['phase']
 page.locator('[data-city-photo-toggle]').click(timeout=90000);expect(cv).to_have_attribute('data-photo-mode','yes',timeout=90000);page.wait_for_timeout(700);frozen=rows(cv);page.wait_for_timeout(1100);assert rows(cv)==frozen
 assert not errors and not any('/models/' in u for u in req),(errors,req)
 print('PASS actual room/aerial/range suppression, restoration, quality switching, moving shadow follows car, photo freezes, Lite no models',start,end,flush=True);b.close()
