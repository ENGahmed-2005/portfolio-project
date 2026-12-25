from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64,json
base=os.environ['CITY_BASE'];out=Path(os.environ['CITY_QA_DIR']);out.mkdir(parents=True,exist_ok=True)
args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
seed='''localStorage.setItem("amk-city-progress-v2",JSON.stringify({visited:["experience","khotwa"],completed:["experience","khotwa"],collected:[],destroyed:[]}))'''
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=args)
 page=b.new_page(viewport={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce');page.add_init_script(seed);requests=[];errors=[];page.on('request',lambda r:requests.append(r.url));page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(base+'/ar/',wait_until='domcontentloaded');expect(page.locator('[data-city-start="map"]')).to_be_enabled(timeout=120000)
 page.locator('.city-directory button').filter(has_text='مطعم MenuPilot').click()
 lab=page.locator('.order-lab');expect(lab).to_be_visible(timeout=30000)
 def send():lab.get_by_role('button',name='أرسل الطلب المحاكى').click()
 def status(code):expect(lab.locator('.ol-response')).to_have_attribute('data-response-status',str(code))
 send();status(405);lab.get_by_label('طريقة الطلب').select_option('POST');send();status(422)
 lab.get_by_role('button',name='أضف ساندويش فلافل').click();lab.get_by_role('button',name='أضف ليموناضة بالنعناع').click();send();status(422)
 lab.get_by_role('button',name='أضف ليموناضة بالنعناع').click();send();status(201);expect(lab.locator('.ol-guest-status')).to_contain_text('وصل الطلب')
 lab.get_by_role('button',name='جاهز',exact=True).click();status(409);expect(lab.locator('.ol-guest-status')).to_contain_text('وصل الطلب')
 lab.get_by_role('button',name='أكّد',exact=True).click();status(200);expect(lab.locator('.ol-guest-status')).to_contain_text('تم التأكيد')
 lab.get_by_role('button',name='ابدأ التحضير').click();status(200);lab.get_by_role('button',name='جاهز',exact=True).click();status(200);expect(lab).to_have_attribute('data-lab-complete','yes');expect(lab.locator('.ol-guest-status')).to_contain_text('جاهز للاستلام')
 page.wait_for_function("JSON.parse(localStorage.getItem('amk-city-progress-v2')).completed.includes('menupilot')")
 saved=page.evaluate("JSON.parse(localStorage.getItem('amk-city-progress-v2'))")
 assert saved['completed'].count('menupilot')==1
 page.locator('.city-stage').scroll_into_view_if_needed();lab.locator('.ol-head').scroll_into_view_if_needed()
 # Screenshot viewport and lab state, not a fabricated mockup.
 cdp=page.context.new_cdp_session(page);cap=cdp.send('Page.captureScreenshot',{'format':'png','fromSurface':True,'captureBeyondViewport':False});(out/'desktop-complete.png').write_bytes(base64.b64decode(cap['data']))
 lab.locator('.ol-staff').scroll_into_view_if_needed();cap=cdp.send('Page.captureScreenshot',{'format':'png','fromSurface':True,'captureBeyondViewport':False});(out/'desktop-staff-flow.png').write_bytes(base64.b64decode(cap['data']))
 lab.get_by_role('button',name='أعد المحاكاة').click();expect(lab).to_have_attribute('data-lab-complete','no');lab.get_by_label('طريقة الطلب').select_option('POST');lab.get_by_role('button',name='أضف ساندويش فلافل').click();lab.get_by_role('button',name='أضف ليموناضة بالنعناع').click();lab.get_by_role('button',name='أضف ليموناضة بالنعناع').click();send();status(201)
 for name in ['أكّد','ابدأ التحضير','جاهز']:lab.get_by_role('button',name=name,exact=True).click()
 expect(lab).to_have_attribute('data-lab-complete','yes');assert page.evaluate("JSON.parse(localStorage.getItem('amk-city-progress-v2')).completed.filter(x=>x==='menupilot').length")==1
 assert not any('/models/' in url or '/demo/orders' in url for url in requests),requests
 print('Map mode: 405, 422, 201, 409, three valid lifecycle transitions, reward once, practice replay, zero model or API requests.',flush=True)
 page.get_by_role('button',name='أغلق المحطة').click();page.locator('[data-city-start="lite"]').click();expect(page.locator('.city-stage')).to_have_attribute('data-city-mode','world',timeout=90000)
 page.locator('.city-directory button').filter(has_text='مطعم MenuPilot').click();expect(page.locator('.city-location')).to_contain_text('مطعم MenuPilot')
 cdp=page.context.new_cdp_session(page);cap=cdp.send('Page.captureScreenshot',{'format':'png','fromSurface':True,'captureBeyondViewport':False});(out/'station-entry.png').write_bytes(base64.b64decode(cap['data']));page.locator('.city-action button').first.click();expect(lab).to_be_visible(timeout=30000);print('Lite 3D station visit opens lab; no model requests.',flush=True);assert not any('/models/' in u for u in requests)
 assert not errors,errors;page.close()
 mobile=b.new_page(viewport={'width':390,'height':844},device_scale_factor=1,has_touch=True,is_mobile=True,reduced_motion='reduce')
 mobile.add_init_script(seed);mobile.goto(base+'/ar/',wait_until='domcontentloaded');expect(mobile.locator('[data-city-start="map"]')).to_be_enabled(timeout=120000)
 mobile.locator('.city-directory button').filter(has_text='مطعم MenuPilot').tap();ml=mobile.locator('.order-lab');expect(ml).to_be_visible(timeout=30000);ml.get_by_role('button',name='أضف ساندويش فلافل').tap();expect(ml.locator('[data-item="wrap"]')).to_have_text('1')
 assert ml.evaluate('(e)=>e.scrollWidth<=e.clientWidth+2'),"horizontal lab overflow"
 ml.locator('.ol-head').scroll_into_view_if_needed();cdp=mobile.context.new_cdp_session(mobile);cap=cdp.send('Page.captureScreenshot',{'format':'png','fromSurface':True,'captureBeyondViewport':False});(out/'mobile-ticket.png').write_bytes(base64.b64decode(cap['data']))
 print('Mobile emulation: touch item button and no horizontal lab overflow.',flush=True)
 b.close()
