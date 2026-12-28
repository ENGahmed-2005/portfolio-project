"""Actual fixed Lite taxi render before/after, no imported model or network API."""
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,json,base64
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def render(page,cv,name,pose):
 old=int(cv.get_attribute('data-render-count') or 0)
 page.locator('[data-city-photo-toggle]').click(timeout=90000);expect(cv).to_have_attribute('data-photo-mode','yes',timeout=90000)
 for axis,val in pose.items():page.locator(f'[data-photo-axis="{axis}"]').fill(str(val),timeout=90000)
 expect(cv).to_have_attribute('data-photo-confirmed','true',timeout=90000)
 expect(cv).to_have_attribute('data-photo-yaw',str(pose['yaw']));expect(cv).to_have_attribute('data-photo-fov',str(pose['fov']))
 page.wait_for_function("n=>+document.querySelector('canvas[data-city-canvas]').dataset.renderCount>n",arg=old,timeout=90000)
 page.wait_for_timeout(600)
 if page.locator('[data-photo-grid]').get_attribute('aria-pressed')=='true':page.locator('[data-photo-grid]').click()
 page.locator('[data-photo-panel]').click();expect(page.locator('[data-photo-panel]')).to_have_attribute('aria-expanded','false')
 c=page.context.new_cdp_session(page);(OUT/(name+'-screen.png')).write_bytes(base64.b64decode(c.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));c.detach()
 # Exact actual rendered canvas downloaded, no postprocessing or fabricated screenshot.
 with page.expect_download(timeout=90000) as dl:page.locator('[data-photo-capture]').click()
 dl.value.save_as(OUT/(name+'.png'))
 stats=cv.evaluate("""c=>({traffic:JSON.parse(c.dataset.trafficVisuals),draws:+c.dataset.drawCalls,triangles:+c.dataset.triangles,x:c.dataset.playerX,z:c.dataset.playerZ})""")
 page.locator('[data-photo-close]').click(timeout=90000);expect(cv).to_have_attribute('data-photo-mode','no',timeout=90000)
 return stats
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);page=b.new_page(viewport={'width':1280,'height':900},reduced_motion='reduce',device_scale_factor=1,accept_downloads=True);req=[];err=[]
 page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:err.append(str(e)))
 page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="lite"]').click(timeout=90000)
 stage=page.locator('.city-stage');cv=stage.locator('canvas[data-city-canvas]');expect(stage).to_have_attribute('data-city-mode','world',timeout=120000)
 page.get_by_role('button',name='انتقال سريع إلى مطعم MenuPilot').click(timeout=90000)
 expect(cv).to_have_attribute('data-player-x','8.00',timeout=90000);expect(cv).to_have_attribute('data-player-z','0.00',timeout=90000);expect(cv.locator('..')).to_have_attribute('data-city-relocating','false',timeout=90000)
 page.wait_for_function("()=>JSON.parse(document.querySelector('canvas[data-city-canvas]').dataset.trafficVisuals||'[]').some(v=>v.kind==='taxi'&&v.visible&&v.local)",timeout=90000)
 before=page.evaluate("localStorage.getItem('amk-city-progress-v2')")
 report={}
 stats=render(page,cv,'taxi-rear',dict(yaw=-105,distance=5,height=3.5,fov=47));taxi=next(v for v in stats['traffic'] if v['kind']=='taxi');assert taxi['local'] and taxi['x']==2.8 and taxi['z']==5 and taxi['wheels']==4,taxi;report['taxi-rear']=stats
 # Approach on foot from the café bay, staying outside the vehicle's collision zone.
 stage.focus();page.keyboard.down('s')
 try:page.wait_for_function("()=>+document.querySelector('canvas[data-city-canvas]').dataset.playerX<5.5",timeout=60000)
 finally:page.keyboard.up('s')
 expect(cv).to_have_attribute('data-player-speed','0.000',timeout=90000)
 stage.focus();page.keyboard.down('d')
 try:page.wait_for_function("()=>+document.querySelector('canvas[data-city-canvas]').dataset.playerZ>3.8",timeout=60000)
 finally:page.keyboard.up('d')
 expect(cv).to_have_attribute('data-player-speed','0.000',timeout=90000)
 stats=render(page,cv,'taxi-side',dict(yaw=-150,distance=7,height=4.5,fov=47));taxi=next(v for v in stats['traffic'] if v['kind']=='taxi')
 assert taxi['local'] and taxi['x']==2.8 and taxi['z']==5 and taxi['wheels']==4,taxi;report['taxi-side']=stats
 print('Physical side pose',stats['x'],stats['z'],flush=True)
 assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==before and not err,err
 assert not any('/models/' in u or '/api/' in u for u in req),req
 (OUT/'traffic-body.json').write_text(json.dumps(report,indent=2));print('PASS actual fixed taxi Lite views, exported actual PNG, no model/API, no altered progress',flush=True);b.close()
