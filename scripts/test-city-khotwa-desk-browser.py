from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,json,base64
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
BASELINE=os.environ.get('CITY_KHOTWA_BASELINE')=='1'
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def shot(page,name):
 c=page.context.new_cdp_session(page);(OUT/name).write_bytes(base64.b64decode(c.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));c.detach()
def wait_frame(page,n):
 page.wait_for_function("n=>+document.querySelector('canvas[data-city-canvas]').dataset.renderCount>n",arg=n,timeout=90000)
def info(cv):
 return cv.evaluate("""c=>{const d=c.dataset;return {x:+d.playerX,z:+d.playerZ,heading:+d.playerHeading,speed:+d.playerSpeed,mode:d.cameraMode,preset:d.followPreset,near:d.interiorNear,draws:+d.drawCalls,triangles:+d.triangles,room:d.interiorId,khotwa:d.interiorKhotwa||'',khotwaTriangles:+d.interiorKhotwaTriangles||0,khotwaBatches:+d.interiorKhotwaBatches||0,khotwaLogo:d.interiorKhotwaLogo||'',lights:d.interiorLight,frame:+d.renderCount}}""")
def entry(page,stage,cv,touch=False):
 action=lambda loc:loc.tap(timeout=90000) if touch else loc.click(timeout=90000)
 action(page.locator('.city-destination:has([data-city-guide="khotwa"]) > button:first-child'))
 expect(cv).to_have_attribute('data-player-x','7.00',timeout=90000);expect(cv).to_have_attribute('data-player-z','29.00',timeout=90000);expect(cv.locator('..')).to_have_attribute('data-city-relocating','false',timeout=90000)
 before=info(cv);story=page.evaluate("localStorage.getItem('amk-city-progress-v2')");action(page.locator('[data-city-enter-interior]'));expect(cv).to_have_attribute('data-interior-id','khotwa',timeout=90000);expect(cv).to_have_attribute('data-camera-mode','interior',timeout=90000);expect(cv).to_have_attribute('data-interior-layout','school')
 wait_frame(page,before['frame']);return before,story
def touch_walk(page,stage,cond):
 joy=stage.locator('.city-joystick');joy.scroll_into_view_if_needed();r=joy.bounding_box();c=page.context.new_cdp_session(page);c.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':r['x']+r['width']/2,'y':r['y']+r['height']*.22}]})
 try:cond()
 finally:c.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});c.detach()
def verify_khotwa(cv,page):
 if BASELINE:return
 expect(cv).to_have_attribute('data-interior-khotwa','learning-desk-v1',timeout=90000)
 expect(cv).to_have_attribute('data-interior-khotwa-logo','ready',timeout=90000)
 s=info(cv);assert 1000<s['khotwaTriangles']<8500 and 3<=s['khotwaBatches']<=11,s
 labels=page.evaluate("window.__khotwaText");assert all(v in labels for v in ['KHOTWA','FICTIONAL DEMO','الأدلة','مسودة الهدف','مراجعة المختص']),labels[-50:];assert page.evaluate("window.__khotwaLogoDraws")>=2
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);report={}
 for quality in ['lite','hd']:
  page=b.new_page(viewport={'width':1280,'height':900},reduced_motion='reduce');req=[];err=[];page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:err.append(str(e)))
  page.add_init_script("""(()=>{const old=CanvasRenderingContext2D.prototype.fillText;window.__khotwaText=[];CanvasRenderingContext2D.prototype.fillText=function(t,...args){if(typeof t==='string'&&window.__khotwaText.length<10000)window.__khotwaText.push(t);return old.call(this,t,...args)};const draw=CanvasRenderingContext2D.prototype.drawImage;window.__khotwaLogoDraws=0;CanvasRenderingContext2D.prototype.drawImage=function(i,...a){if(this.canvas.width===1024&&this.canvas.height===512&&typeof i?.src==='string'&&i.src.endsWith('/media/project-logos/khotwa.png'))window.__khotwaLogoDraws++;return draw.call(this,i,...a)}})()""")
  page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="'+quality+'"]').click(timeout=90000);stage=page.locator('.city-stage');cv=stage.locator('canvas[data-city-canvas]');expect(stage).to_have_attribute('data-city-mode','world',timeout=150000)
  if quality=='hd':
   expect(cv).to_have_attribute('data-avatar-portrait','amk-anatomical-hd',timeout=150000)
   if page.locator('[data-city-quality-advice-keep]').is_visible():page.locator('[data-city-quality-advice-keep]').click()
  # Real near preset, fixed subsequent room pose.
  page.locator('[data-city-follow-toggle]').click(timeout=90000);page.locator('[data-city-follow-choice="near"]').click(timeout=90000);expect(cv).to_have_attribute('data-follow-preset','near',timeout=90000)
  before,story=entry(page,stage,cv);verify_khotwa(cv,page);report[quality]={'entry':info(cv)};shot(page,quality+'-khotwa-entry.png')
  stage.focus();page.keyboard.down('w')
  try:expect(cv).to_have_attribute('data-path-blocked','true',timeout=90000)
  finally:page.keyboard.up('w')
  expect(cv).to_have_attribute('data-player-speed','0.000',timeout=90000);expect(cv).to_have_attribute('data-interior-near','exhibit');page.wait_for_timeout(450)
  desk=info(cv);assert abs(desk['x']-900)<.1 and 894<desk['z']<896,desk;report[quality]['desk']=desk;shot(page,quality+'-khotwa-desk.png')
  # E opens the existing local demo, no payment or real customer submission.
  stage.focus();page.keyboard.press('e');expect(page.locator('.khotwa-lab')).to_be_visible(timeout=90000);expect(page.locator('.khotwa-lab')).to_have_attribute('data-lab-complete','no');shot(page,quality+'-khotwa-lab.png')
  page.keyboard.press('Escape');expect(page.locator('.khotwa-lab')).not_to_be_visible();expect(cv).to_have_attribute('data-interior-id','khotwa');stage.focus();page.keyboard.press('b');expect(cv).to_have_attribute('data-interior-id','',timeout=90000)
  assert info(cv)['x']==before['x'] and info(cv)['z']==before['z'];progress=json.loads(page.evaluate("localStorage.getItem('amk-city-progress-v2')") or '{}');old=json.loads(story or '{}');assert progress.get('completed',[])==old.get('completed',[]) and progress.get('collected',[])==old.get('collected',[])
  if not BASELINE:
   expect(cv).to_have_attribute('data-interior-khotwa','');expect(cv).to_have_attribute('data-interior-khotwa-triangles','0')
   # Re-entry must produce one identical original counter, not accumulate.
   _,_=entry(page,stage,cv);verify_khotwa(cv,page);assert info(cv)['khotwaTriangles']==desk['khotwaTriangles'];stage.focus();page.keyboard.press('b');expect(cv).to_have_attribute('data-interior-id','')
  assert not err,err
  if quality=='lite':assert not any('/models/' in u for u in req),req
  assert all(u.startswith(BASE) or u.startswith('data:') or u.startswith('blob:') for u in req),req
  print(quality,'actual Khotwa entry, physical counter, local E lab, exact exit',desk,flush=True);page.close()
 if not BASELINE:
  page=b.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,reduced_motion='reduce');err=[];req=[];page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:err.append(str(e)));page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="lite"]').tap();stage=page.locator('.city-stage');cv=stage.locator('canvas[data-city-canvas]');expect(stage).to_have_attribute('data-city-mode','world',timeout=90000)
  before,story=entry(page,stage,cv,True);expect(cv).to_have_attribute('data-interior-khotwa','learning-desk-v1');touch_walk(page,stage,lambda:expect(cv).to_have_attribute('data-interior-near','exhibit',timeout=90000));shot(page,'mobile-khotwa-desk.png')
  expect(stage.locator('.city-action button').first).to_be_visible();stage.locator('.city-action button').first.tap();expect(page.locator('.khotwa-lab')).to_be_visible(timeout=90000)
  # Mobile is able to close the modal without a keyboard.
  page.locator('.city-detail .city-panel-head button[aria-label="أغلق المحطة"]').tap(timeout=90000)
  expect(page.locator('.khotwa-lab')).not_to_be_visible(timeout=90000);page.locator('[data-city-interior-exit]').tap();expect(cv).to_have_attribute('data-interior-id','');assert info(cv)['x']==before['x'] and info(cv)['z']==before['z'];assert not err and not any('/models/' in u for u in req);page.close();print('390 mobile actual touch Khotwa and local lab/exit',flush=True)
 if not BASELINE:
  page=b.new_page(viewport={'width':1280,'height':900},reduced_motion='reduce');requests=[];errors=[];page.on('request',lambda r:requests.append(r.url));page.on('pageerror',lambda e:errors.append(str(e)))
  page.add_init_script("""(()=>{const old=CanvasRenderingContext2D.prototype.fillText;window.__khotwaText=[];CanvasRenderingContext2D.prototype.fillText=function(t,...args){if(typeof t==='string'&&window.__khotwaText.length<10000)window.__khotwaText.push(t);return old.call(this,t,...args)};const draw=CanvasRenderingContext2D.prototype.drawImage;window.__khotwaLogoDraws=0;CanvasRenderingContext2D.prototype.drawImage=function(i,...a){if(this.canvas.width===1024&&this.canvas.height===512&&typeof i?.src==='string'&&i.src.endsWith('/media/project-logos/khotwa.png'))window.__khotwaLogoDraws++;return draw.call(this,i,...a)}})()""")
  page.route('**/media/project-logos/khotwa.png',lambda r:r.abort('failed'))
  page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="lite"]').click(timeout=90000);stage=page.locator('.city-stage');cv=stage.locator('canvas[data-city-canvas]');expect(stage).to_have_attribute('data-city-mode','world',timeout=90000)
  before,story=entry(page,stage,cv);page.wait_for_timeout(500);expect(cv).to_have_attribute('data-interior-khotwa-logo','text');assert len([u for u in requests if u.endswith('/media/project-logos/khotwa.png')])==1;assert page.evaluate("window.__khotwaLogoDraws")==0
  shot(page,'logo-text-fallback.png');page.unroute('**/media/project-logos/khotwa.png');page.context.set_offline(True);page.wait_for_function("()=>!navigator.onLine");page.context.set_offline(False);page.wait_for_function("()=>navigator.onLine")
  verify_khotwa(cv,page);assert len([u for u in requests if u.endswith('/media/project-logos/khotwa.png')])==2
  shot(page,'logo-recovered-inside.png');stage.focus();page.keyboard.press('b');expect(cv).to_have_attribute('data-interior-id','');assert info(cv)['x']==before['x'] and info(cv)['z']==before['z']
  assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==story and not errors and not any('/models/' in u for u in requests);page.close();report['logoRecovery']={'firstFailureText':True,'reconnectInside':True,'requests':2,'verifiedLogoDrawn':True}
 b.close()
(OUT/'khotwa-desk.json').write_text(json.dumps(report,indent=2))
