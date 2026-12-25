from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64,re,json
base=os.environ['CITY_BASE'];out=Path(os.environ['CITY_QA_DIR']);out.mkdir(parents=True,exist_ok=True)
args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
def shot(page,name,board):
 board.scroll_into_view_if_needed();page.wait_for_timeout(250);cdp=page.context.new_cdp_session(page);cap=cdp.send('Page.captureScreenshot',{'format':'png','fromSurface':True,'captureBeyondViewport':False});(out/name).write_bytes(base64.b64decode(cap['data']));cdp.detach()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=args)
 page=b.new_page(viewport={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce');err=[];page.on('pageerror',lambda e:err.append(str(e)))
 # Explicit isolated earned-badge fixture. No inference that this new test earned the whole passport.
 seed={'visited':[],'completed':[],'collected':[],'destroyed':[],'courierCompleted':True}
 page.add_init_script("if(!localStorage.getItem('amk-city-progress-v2'))localStorage.setItem('amk-city-progress-v2',"+json.dumps(json.dumps(seed))+");localStorage.setItem('amk-city-audio-muted','1')")
 page.goto(base+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="lite"]').click();board=page.locator('.city-stage');expect(board).to_have_attribute('data-city-mode','world',timeout=90000);cv=page.locator('canvas[data-city-canvas]')
 passport=page.locator('.city-courier-hud');expect(passport).to_have_attribute('data-courier-state','completed')
 # Practice at physically nearby first station, real stamp UI, no duplicated XP.
 page.locator('.city-directory button').filter(has_text='بداية الرحلة').first.click();expect(cv).to_have_attribute('data-player-x','-7.00')
 passport.get_by_role('button',name='أعد الجولة').click();hud=page.locator('.city-route-hud');expect(hud).to_have_attribute('data-route-status','arrived',timeout=40000)
 hud.get_by_role('button',name='اختم',exact=True).click();expect(passport.locator('.cch-stamped')).to_have_count(1)
 # Garage quick travel cancels the practice, earned badge persists.
 page.locator('[data-scenery="garage"]').click();expect(passport).to_have_attribute('data-courier-state','completed')
 page.get_by_role('button',name='معاينة السيارة').click();teal=page.locator('button[data-garage-paint="teal"]');expect(teal).to_be_enabled();teal.click();expect(cv).to_have_attribute('data-garage-paint-actual','248986')
 page.wait_for_function("JSON.parse(localStorage.getItem('amk-city-progress-v2')).garagePaint==='teal'");shot(page,'origin-teal-ar.png',board)
 page.get_by_role('button',name='أغلق ورشة الألوان').click();page.get_by_role('link',name=re.compile('English')).first.click();page.wait_for_url(lambda url:'/ar/' not in url)
 page.locator('[data-city-start="lite"]').click();expect(cv).to_have_attribute('data-garage-paint-actual','248986',timeout=90000);expect(passport).to_have_attribute('data-courier-state','completed')
 page.get_by_role('button',name='Inspect car').click();expect(teal).to_have_attribute('data-selected','yes');shot(page,'origin-teal-en.png',board)
 page.reload(wait_until='domcontentloaded');page.locator('[data-city-start="lite"]').click();expect(cv).to_have_attribute('data-garage-paint-actual','248986',timeout=90000)
 result=page.evaluate("JSON.parse(localStorage.getItem('amk-city-progress-v2'))")
 assert result['courierCompleted'] is True and result['garagePaint']=='teal' and result['completed']==[] and result['visited']==[],result
 assert not err,err
 print('PASS actual practice stamp from first station, seeded earned badge/actual teal selection persists through Arabic→English UI and reload on same host; no story XP or visits.',flush=True)
 b.close()
