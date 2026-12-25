from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64
base=os.environ['CITY_BASE'];out=Path(os.environ['CITY_QA_DIR']);out.mkdir(parents=True,exist_ok=True)
seed='localStorage.setItem("amk-city-progress-v2",JSON.stringify({visited:["experience","khotwa","menupilot","rukza"],completed:["experience","khotwa","menupilot","rukza"],collected:[],destroyed:[]}))'
args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
def shot(page,name,element=None):
 if element:element.scroll_into_view_if_needed()
 page.wait_for_timeout(180);cdp=page.context.new_cdp_session(page);cap=cdp.send('Page.captureScreenshot',{'format':'png','fromSurface':True,'captureBeyondViewport':False});(out/name).write_bytes(base64.b64decode(cap['data']));cdp.detach()
def actual_layout(lab,viewport,dir,columns):
 preview=lab.locator('.sl-preview');expect(preview).to_have_attribute('data-viewport',str(viewport));expect(preview).to_have_attribute('dir',dir);expect(preview).to_have_attribute('data-grid',str(columns))
 data=preview.evaluate("""p=>{const g=p.querySelector('.sl-sample-grid'),h=p.querySelector('h3'),input=p.querySelector('input'),label=p.querySelector('label');return {width:p.offsetWidth,height:p.offsetHeight,scrollW:p.scrollWidth,scrollH:p.scrollHeight,columns:getComputedStyle(g).gridTemplateColumns.split(' ').length,margin:getComputedStyle(h).marginInlineStart,cardWidth:g.firstElementChild.offsetWidth,labelWidth:label.offsetWidth,outline:getComputedStyle(input).outlineWidth};}""")
 assert data['width']==viewport and data['columns']==columns,data
 assert data['scrollW']<=viewport+2 and data['scrollH']<=data['height']+2,data
 assert data['cardWidth']>=150 and data['labelWidth']>1 and data['margin']=='24px' and data['outline']=='3px',data
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=args)
 page=b.new_page(viewport={'width':1280,'height':900},screen={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce');page.add_init_script(seed)
 errors=[];req=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('request',lambda r:req.append(r.url))
 page.goto(base+'/ar/',wait_until='domcontentloaded');expect(page.locator('[data-city-start="map"]')).to_be_enabled(timeout=90000);page.locator('.city-directory button').filter(has_text='استوديو AMK').click()
 lab=page.locator('.studio-lab');expect(lab).to_be_visible(timeout=30000)
 preview=lab.locator('.sl-preview');expect(preview).to_have_attribute('data-grid','3')
 lab.locator('.sl-controls button').filter(has_text='RTL').click()
 test=lab.get_by_role('button',name='اختبر المعاينة الحالية');test.click();expect(lab.locator('.sl-matrix-grid [data-result="fail"]')).to_have_count(1);expect(lab).to_have_attribute('data-lab-complete','no')
 shot(page,'studio-before.png',lab.locator('.sl-preview-header'))
 for c in lab.locator('.sl-fix input').all():c.check()
 expect(lab.locator('.sl-matrix-grid [data-result="fail"]')).to_have_count(0)
 def run_matrix():
  for i,(v,dir) in enumerate([(390,'ltr'),(390,'rtl'),(768,'ltr'),(768,'rtl'),(1280,'ltr'),(1280,'rtl')]):
   lab.locator('.sl-matrix-grid button').nth(i).click()
   actual_layout(lab,v,dir,1 if v==390 else 2 if v==768 else 3)
   test.click();expect(lab.locator('.sl-matrix-grid button').nth(i)).to_have_attribute('data-result','pass')
   if i==1:shot(page,'studio-fixed-mobile-preview.png',lab.locator('.sl-preview-header'))
  expect(lab).to_have_attribute('data-lab-complete','yes');expect(lab.locator('.sl-matrix-grid [data-result="pass"]')).to_have_count(6)
 run_matrix();page.wait_for_function("JSON.parse(localStorage.getItem('amk-city-progress-v2')).completed.includes('process')")
 assert page.evaluate("JSON.parse(localStorage.getItem('amk-city-progress-v2')).completed.filter(x=>x==='process').length")==1
 shot(page,'studio-complete.png',lab.locator('.sl-matrix'))
 lab.locator('.sl-fix input').first.uncheck();expect(lab).to_have_attribute('data-lab-complete','no');expect(lab.locator('.sl-matrix-grid button[data-result="pending"]')).to_have_count(6)
 lab.locator('.sl-fix input').first.check();run_matrix()
 assert page.evaluate("JSON.parse(localStorage.getItem('amk-city-progress-v2')).completed.filter(x=>x==='process').length")==1
 assert not any('/models/' in u or '/api/' in u for u in req)
 print('Actual DOM: failed initial RTL/mobile, fixed four affordances, all six real viewport/direction layouts fit, matrix invalidation and replay, XP once, no API/model requests.',flush=True)
 page.get_by_role('button',name='أغلق المحطة').click();page.locator('[data-city-start="lite"]').click();board=page.locator('.city-stage');expect(board).to_have_attribute('data-city-mode','world',timeout=90000);cv=page.locator('canvas[data-city-canvas]')
 assert int(cv.get_attribute('data-canal-crossing-triangles'))>=5800
 page.locator('.city-directory button').filter(has_text='استوديو AMK').first.click();expect(page.locator('.city-location')).to_contain_text('استوديو AMK');page.locator('.city-action button').first.click();expect(lab).to_be_visible(timeout=30000);page.get_by_role('button',name='أغلق المحطة').click()
 page.locator('[data-scenery="bridge"]').click();expect(cv).to_have_attribute('data-player-z','25.70');expect(page.locator('.city-location')).to_contain_text('جسر القناة');shot(page,'bridge-lite.png',board)
 board.focus();page.keyboard.down('w');page.keyboard.down('Shift')
 try:page.wait_for_function("Number(document.querySelector('canvas[data-city-canvas]').dataset.playerZ)<14.6",timeout=60000)
 finally:page.keyboard.up('w');page.keyboard.up('Shift')
 assert float(cv.get_attribute('data-player-z'))<14.6;shot(page,'bridge-crossed.png',board)
 assert not any('/models/' in u or '/api/' in u for u in req);assert not errors,errors
 print('Lite actual Studio entry and real keyboard canal crossing, no model/API requests and no errors.',flush=True)
 page.close()
 mobile=b.new_page(viewport={'width':390,'height':844},device_scale_factor=1,has_touch=True,is_mobile=True,reduced_motion='reduce');mobile.add_init_script(seed)
 mobile.goto(base+'/ar/',wait_until='domcontentloaded');expect(mobile.locator('[data-city-start="map"]')).to_be_enabled(timeout=90000);mobile.locator('.city-directory button').filter(has_text='استوديو AMK').tap();ml=mobile.locator('.studio-lab');expect(ml).to_be_visible(timeout=30000)
 ml.locator('.sl-fix input').nth(1).tap();expect(ml.locator('.sl-preview')).to_have_attribute('data-grid','1');assert ml.evaluate('(e)=>e.scrollWidth<=e.clientWidth+2'),"horizontal studio overflow"
 shot(mobile,'mobile-studio.png',ml.locator('.sl-preview-header'));print('Portrait mobile controls and no horizontal studio overflow.',flush=True)
 b.close()
