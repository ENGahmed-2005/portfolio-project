from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,json,base64
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
BASELINE=os.environ.get('CITY_CONTACT_DESK_BASELINE')=='1'
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def shot(page,name):
 c=page.context.new_cdp_session(page);(OUT/name).write_bytes(base64.b64decode(c.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));c.detach()
def wait_frame(page,n):
 page.wait_for_function("n=>+document.querySelector('canvas[data-city-canvas]').dataset.renderCount>n",arg=n,timeout=90000)
def info(cv):
 return cv.evaluate("""c=>{const d=c.dataset;return {x:+d.playerX,z:+d.playerZ,heading:+d.playerHeading,speed:+d.playerSpeed,mode:d.cameraMode,preset:d.followPreset,near:d.interiorNear,draws:+d.drawCalls,triangles:+d.triangles,room:d.interiorId,contact:d.interiorContactDesk||'',contactTriangles:+d.interiorContactDeskTriangles||0,contactBatches:+d.interiorContactDeskBatches||0,contactScreen:d.interiorContactDeskScreen||'',lights:d.interiorLight,frame:+d.renderCount}}""")
def entry(page,stage,cv,touch=False):
 action=lambda loc:loc.tap(timeout=90000) if touch else loc.click(timeout=90000)
 action(page.locator('.city-destination:has([data-city-guide="contact"]) > button:first-child'))
 expect(cv).to_have_attribute('data-player-x','9.00',timeout=90000);expect(cv).to_have_attribute('data-player-z','-35.00',timeout=90000);expect(cv.locator('..')).to_have_attribute('data-city-relocating','false',timeout=90000)
 before=info(cv);story=page.evaluate("localStorage.getItem('amk-city-progress-v2')");action(page.locator('[data-city-enter-interior]'));expect(cv).to_have_attribute('data-interior-id','contact',timeout=90000);expect(cv).to_have_attribute('data-camera-mode','interior',timeout=90000);expect(cv).to_have_attribute('data-interior-layout','contact')
 wait_frame(page,before['frame']);return before,story
def touch_walk(page,stage,cond):
 joy=stage.locator('.city-joystick');joy.scroll_into_view_if_needed();r=joy.bounding_box();c=page.context.new_cdp_session(page);c.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':r['x']+r['width']/2,'y':r['y']+r['height']*.22}]})
 try:cond()
 finally:c.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});c.detach()
def verify_contact(cv,page):
 if BASELINE:return
 expect(cv).to_have_attribute('data-interior-contact-desk','reception-v1',timeout=90000)
 expect(cv).to_have_attribute('data-interior-contact-desk-screen','ready',timeout=90000)
 s=info(cv);assert s['contactTriangles']==2988 and s['contactBatches']==5,s
 labels=page.evaluate("window.__contactText");assert all(t in labels for t in ['AMK / CONTACT','PERN STACK DEVELOPER','أحمد الكحلوت','السيرة الذاتية','المشاريع','تواصل معي','اضغط E لفتح بطاقة التواصل']),labels[-40:]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);report={}
 for quality in ['lite','hd']:
  page=b.new_page(viewport={'width':1280,'height':900},reduced_motion='reduce');req=[];err=[];page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:err.append(str(e)))
  page.add_init_script("""(()=>{const old=CanvasRenderingContext2D.prototype.fillText;window.__contactText=[];CanvasRenderingContext2D.prototype.fillText=function(t,...args){if(typeof t==='string'&&window.__contactText.length<10000)window.__contactText.push(t);return old.call(this,t,...args)}})()""")
  page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="'+quality+'"]').click(timeout=90000);stage=page.locator('.city-stage');cv=stage.locator('canvas[data-city-canvas]');expect(stage).to_have_attribute('data-city-mode','world',timeout=150000)
  if quality=='hd':
   expect(cv).to_have_attribute('data-avatar-portrait','amk-anatomical-hd',timeout=150000)
   if page.locator('[data-city-quality-advice-keep]').is_visible():page.locator('[data-city-quality-advice-keep]').click()
  # Real near preset, fixed subsequent room pose.
  page.locator('[data-city-follow-toggle]').click(timeout=90000);page.locator('[data-city-follow-choice="near"]').click(timeout=90000);expect(cv).to_have_attribute('data-follow-preset','near',timeout=90000)
  before,story=entry(page,stage,cv);verify_contact(cv,page);report[quality]={'entry':info(cv)};shot(page,quality+'-contact-entry.png')
  stage.focus();page.keyboard.down('w')
  try:expect(cv).to_have_attribute('data-path-blocked','true',timeout=90000)
  finally:page.keyboard.up('w')
  expect(cv).to_have_attribute('data-player-speed','0.000',timeout=90000);expect(cv).to_have_attribute('data-interior-near','exhibit');page.wait_for_timeout(450)
  desk=info(cv);assert abs(desk['x']-900)<.1 and 894<desk['z']<896,desk;report[quality]['desk']=desk;shot(page,quality+'-contact-desk.png')
  # E opens the existing local demo, no payment or real customer submission.
  stage.focus();page.keyboard.press('e');expect(page.locator('.city-detail')).to_be_visible(timeout=90000);expect(page.locator('.city-detail a[href^="mailto:"]')).to_be_visible();expect(page.locator('.city-detail a[download]')).to_be_visible();shot(page,quality+'-contact-lab.png')
  page.keyboard.press('Escape');expect(page.locator('.city-detail')).not_to_be_visible();expect(cv).to_have_attribute('data-interior-id','contact');stage.focus();page.keyboard.press('b');expect(cv).to_have_attribute('data-interior-id','',timeout=90000)
  assert info(cv)['x']==before['x'] and info(cv)['z']==before['z'];progress=json.loads(page.evaluate("localStorage.getItem('amk-city-progress-v2')") or '{}');old=json.loads(story or '{}');assert progress.get('completed',[])==old.get('completed',[]) and progress.get('collected',[])==old.get('collected',[])
  if not BASELINE:
   expect(cv).to_have_attribute('data-interior-contact-desk','');expect(cv).to_have_attribute('data-interior-contact-desk-triangles','0')
   # Re-entry must produce one identical original counter, not accumulate.
   _,_=entry(page,stage,cv);verify_contact(cv,page);assert info(cv)['contactTriangles']==desk['contactTriangles'];stage.focus();page.keyboard.press('b');expect(cv).to_have_attribute('data-interior-id','')
  assert not err,err
  if quality=='lite':assert not any('/models/' in u for u in req),req
  assert all(u.startswith(BASE) or u.startswith('data:') or u.startswith('blob:') for u in req),req
  assert not any('/api/' in u for u in req),req
  print(quality,'actual Contact entry, physical reception desk, local E contact card, exact exit',desk,flush=True);page.close()
 if not BASELINE:
  page=b.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,reduced_motion='reduce');req=[];err=[];page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:err.append(str(e)))
  page.add_init_script("""(()=>{const old=CanvasRenderingContext2D.prototype.fillText;window.__contactText=[];CanvasRenderingContext2D.prototype.fillText=function(t,...args){if(typeof t==='string'&&window.__contactText.length<10000)window.__contactText.push(t);return old.call(this,t,...args)}})()""")
  page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="lite"]').tap(timeout=90000);stage=page.locator('.city-stage');cv=stage.locator('canvas[data-city-canvas]');expect(stage).to_have_attribute('data-city-mode','world',timeout=150000)
  before,story=entry(page,stage,cv,True);verify_contact(cv,page);touch_walk(page,stage,lambda:expect(cv).to_have_attribute('data-interior-near','exhibit',timeout=90000))
  page.locator('.city-action button').tap(timeout=90000);expect(page.locator('.city-detail a[href^="mailto:"]')).to_be_visible(timeout=90000);expect(page.locator('.city-detail a[download]')).to_be_visible();shot(page,'touch-contact-card.png')
  assert not any('/models/' in u or '/api/' in u for u in req) and not err
  report['mobile']=info(cv);page.locator('.city-detail .city-panel-head button[aria-label="أغلق المحطة"]').tap(timeout=90000);expect(page.locator('.city-detail')).not_to_be_visible(timeout=90000);page.locator('[data-city-interior-exit]').tap(timeout=90000);expect(cv).to_have_attribute('data-interior-id','');assert info(cv)['x']==before['x'] and info(cv)['z']==before['z'];page.close();print('390 mobile actual touch reception and contact card/exit',flush=True)
 b.close();(OUT/'contact-desk.json').write_text(json.dumps(report,indent=2))
