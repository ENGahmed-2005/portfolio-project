from playwright.sync_api import sync_playwright,expect
from pathlib import Path
from PIL import Image
import os,json
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS)
 ctx=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,reduced_motion='reduce',accept_downloads=True);page=ctx.new_page();page.set_default_timeout(90000);downloads=[];err=[];req=[];page.on('download',lambda d:downloads.append(d));page.on('pageerror',lambda e:err.append(str(e)));page.on('request',lambda r:req.append(r.url))
 # Explicitly injected test-only fence failure/hold, not an actual device
 # failure claim. Only the new capture fence is affected, never render fence.
 page.add_init_script("""(()=>{const gl=WebGL2RenderingContext.prototype,read=gl.readPixels,create=gl.fenceSync,wait=gl.clientWaitSync;let mark=new WeakMap(),pending='';
 window.amkSyntheticCapture='';
 gl.readPixels=function(...a){if(typeof a[6]==='number'&&this.canvas?.hasAttribute?.('data-city-canvas')&&window.amkSyntheticCapture){pending=window.amkSyntheticCapture;window.amkSyntheticCapture=''}return read.apply(this,a)};
 gl.fenceSync=function(...a){const f=create.apply(this,a);if(pending&&f){mark.set(f,pending);pending=''}return f};
 gl.clientWaitSync=function(f,...a){const kind=mark.get(f);if(kind==='fail')return this.WAIT_FAILED;if(kind==='hold')return this.TIMEOUT_EXPIRED;return wait.call(this,f,...a)};
 })()""")
 page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start=balanced]').tap();stage=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(stage).to_have_attribute('data-city-mode','world',timeout=120000);expect(cv).to_have_attribute('data-quality-tier','balanced');page.locator('[data-scenery=coast]').tap();expect(cv).to_have_attribute('data-player-x','-122.00')
 p0=page.evaluate("localStorage.getItem('amk-city-progress-v2')");state=lambda:cv.evaluate('(c)=>[c.dataset.playerX,c.dataset.playerZ,c.dataset.travelEpoch,c.dataset.travelDistance]');before=state();page.locator('[data-city-photo-toggle]').tap();expect(cv).to_have_attribute('data-photo-mode','yes')
 page.evaluate("window.amkSyntheticCapture='fail'");page.locator('[data-photo-capture]').tap();expect(cv).to_have_attribute('data-photo-capture-phase','error',timeout=45000);expect(page.locator('[data-photo-use-lite]')).to_be_visible();expect(page.locator('.cph-message')).to_contain_text('جودة أخف');expect(cv).to_have_attribute('data-quality-tier','balanced');assert not downloads
 page.screenshot(path=str(OUT/'photo-recovery-offer.png'));page.locator('[data-photo-use-lite]').tap();expect(cv).to_have_attribute('data-quality-tier','lite');expect(page.locator('[data-photo-use-lite]')).to_have_count(0);expect(page.locator('.cph-message')).to_contain_text('الرسومات الخفيفة')
 expect(cv).to_have_attribute('data-avatar-model','lite');expect(cv).to_have_attribute('data-photo-confirmed','true');page.locator('[data-photo-panel]').tap()
 with page.expect_download(timeout=60000) as d:page.locator('[data-photo-capture]').tap()
 path=OUT/'photo-recovered-lite.png';d.value.save_as(path);im=Image.open(path).convert('RGB');assert im.size==tuple(cv.evaluate('(c)=>[c.width,c.height]'));assert len(set(im.resize((64,64)).getdata()))>70
 assert state()==before and page.evaluate("localStorage.getItem('amk-city-progress-v2')")==p0
 # A pending capture must not deliver pixels after the visitor closes it.
 page.evaluate("window.amkSyntheticCapture='hold'");page.locator('[data-photo-capture]').tap();expect(cv).to_have_attribute('data-photo-capture-phase','waiting',timeout=30000);expect(page.locator('[data-photo-capture]')).to_be_disabled();page.locator('[data-photo-close]').tap();expect(cv).to_have_attribute('data-photo-mode','no');expect(cv).to_have_attribute('data-photo-capture-phase','cancelled');page.wait_for_timeout(800);assert len(downloads)==1;assert not err,err
 assert state()==before and page.evaluate("localStorage.getItem('amk-city-progress-v2')")==p0;assert not any('/api/' in u for u in req);assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+2')
 (OUT/'result.json').write_text(json.dumps({'explicitLiteChoice':True,'realRecoveryPng':True,'pendingCloseCancelled':True,'noProgressMutation':True,'png':im.size}));print('Actual Balanced injected fence failure, explicit Lite choice and genuine PNG, then pending close no stale download.',flush=True)
 ctx.close();b.close()
