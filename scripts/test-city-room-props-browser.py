from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64,json
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
FINAL=True
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def shot(page,name):
 c=page.context.new_cdp_session(page);(OUT/(name+'.png')).write_bytes(base64.b64decode(c.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));c.detach()
def state(cv):return cv.evaluate("e=>[e.dataset.playerX,e.dataset.playerZ,e.dataset.travelEpoch,e.dataset.travelDistance]")
def wait_frame(page,n):page.wait_for_function("n=>+document.querySelector('canvas[data-city-canvas]').dataset.renderCount>n",arg=n,timeout=90000)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);report={}
 for quality,rooms in [('lite',[('rukza','wood'),('khotwa','ceramic'),('skills','concrete')]),('hd',[('rukza','wood')])]:
  page=b.new_page(viewport={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce');req=[];errs=[];page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:errs.append(str(e)))
  page.add_init_script("""(()=>{const original=CanvasRenderingContext2D.prototype.fillText;window.__roomPropText=[];CanvasRenderingContext2D.prototype.fillText=function(t,...a){if(typeof t==='string'&&window.__roomPropText.length<5000)window.__roomPropText.push(t);return original.call(this,t,...a)}})()""")
  page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="'+quality+'"]').click(timeout=90000)
  stage=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(stage).to_have_attribute('data-city-mode','world',timeout=120000)
  if quality=='hd':expect(cv).to_have_attribute('data-real-avatar-model','ready',timeout=120000)
  for room,kind in rooms:
   page.locator('.city-destination:has([data-city-guide="'+room+'"]) > button:first-child').click(timeout=90000)
   # Allow exact fast-travel position and the new frame before entering.
   ex,ez={"rukza":("-8.00","-5.00"),"khotwa":("7.00","29.00"),"skills":("49.00","67.00")}[room]
   expect(cv).to_have_attribute('data-player-x',ex,timeout=90000);expect(cv).to_have_attribute('data-player-z',ez,timeout=90000)
   start=state(cv);saved=page.evaluate("localStorage.getItem('amk-city-progress-v2')")
   n=int(cv.get_attribute('data-render-count') or 0);stage.focus();page.keyboard.press('b');expect(cv).to_have_attribute('data-interior-id',room,timeout=90000);expect(cv).to_have_attribute('data-camera-mode','interior',timeout=90000)
   if FINAL:
    expect(cv).to_have_attribute('data-interior-surface',kind,timeout=90000)
    theme,items,chairs,labels={"rukza":("bookcase","96","0",["READ","FOCUS","PLAN","NOTES","TIME","REVIEW","STUDY","TASKS"]),"khotwa":("learning","12","4",["أ","ب","ت","MATCH","PRACTICE"]),"skills":("workbench","8","4",["REACT UI","REST API","POSTGRESQL","LOCAL LAB","DATA MODEL"])}[room]
    expect(cv).to_have_attribute('data-interior-props',theme,timeout=90000);expect(cv).to_have_attribute('data-interior-prop-items',items,timeout=90000);expect(cv).to_have_attribute('data-interior-prop-chairs',chairs,timeout=90000);expect(cv).to_have_attribute('data-interior-prop-atlas','ready',timeout=90000)
    text=page.evaluate('window.__roomPropText');assert all(label in text for label in labels),[label for label in labels if label not in text]
   wait_frame(page,n);cv.scroll_into_view_if_needed(timeout=90000);page.wait_for_timeout(400);shot(page,quality+'-'+room+'-entry')
   if room in ['rukza','khotwa','skills']:
    n=int(cv.get_attribute('data-render-count') or 0);stage.focus();page.keyboard.down('w')
    try:expect(cv).to_have_attribute('data-interior-near','exhibit',timeout=90000)
    finally:page.keyboard.up('w')
    expect(cv).to_have_attribute('data-player-speed','0.000',timeout=90000);wait_frame(page,n);shot(page,quality+'-'+room+'-desk')
   stage.focus();page.keyboard.press('b');expect(cv).to_have_attribute('data-interior-id','',timeout=90000)
   if FINAL:
    expect(cv).to_have_attribute('data-interior-surface','',timeout=90000);expect(cv).to_have_attribute('data-interior-props','',timeout=90000);expect(cv).to_have_attribute('data-interior-prop-items','0',timeout=90000)
   after=state(cv);assert after[:2]==start[:2],(room,start,after)
   assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==saved
   report[quality+'-'+room]={'surface':kind,'propTheme':theme,'items':int(items),'chairs':int(chairs),'labels':labels,'exactExit':True,'progress':True}
  if quality=='lite':assert not any('/models/' in u for u in req),req
  assert not errs,errs;print('PASS original room props',quality,rooms,flush=True);page.close()
 (OUT/'room-props.json').write_text(json.dumps(report,indent=2));b.close()
