from playwright.sync_api import sync_playwright,expect
from pathlib import Path
from PIL import Image
import os,json,base64
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
FINAL=os.environ.get('CITY_WINDOW_DETAIL_FINAL')=='1'
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def shot(page,cv,name):
    # WebGL photo pose screenshot, not an in-game PNG download. This avoids
    # occasional software GPU readback stalls in the separate export feature.
    cv.scroll_into_view_if_needed(timeout=90000)
    c=page.context.new_cdp_session(page);cap=c.send('Page.captureScreenshot',{'format':'png','fromSurface':True});(OUT/(name+'.png')).write_bytes(base64.b64decode(cap['data']));c.detach()
    im=Image.open(OUT/(name+'.png'));im.load();assert im.width>0 and im.height>0
def photo(page,cv,name):
    before=int(cv.get_attribute('data-render-count') or 0)
    page.locator('[data-city-photo-toggle]').click(timeout=90000);expect(cv).to_have_attribute('data-photo-mode','yes',timeout=90000)
    for axis,val in [('yaw','0'),('distance','12'),('height','3'),('fov','41')]:
        page.locator('[data-photo-axis="'+axis+'"]').fill(val,timeout=90000)
    expect(cv).to_have_attribute('data-photo-yaw','0',timeout=60000);expect(cv).to_have_attribute('data-photo-fov','41',timeout=60000)
    expect(cv).to_have_attribute('data-photo-height','3',timeout=60000);expect(cv).to_have_attribute('data-photo-confirmed','true',timeout=60000)
    page.wait_for_function("(n)=>+document.querySelector('canvas[data-city-canvas]').dataset.renderCount>n",arg=before,timeout=60000)
    page.wait_for_timeout(350);shot(page,cv,name);page.locator('[data-photo-close]').click(timeout=90000);expect(cv).to_have_attribute('data-photo-mode','no',timeout=90000)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS)
 page=b.new_page(viewport={'width':1000,'height':900},device_scale_factor=1,reduced_motion='reduce',accept_downloads=True)
 requests=[];errs=[];page.on('request',lambda r:requests.append(r.url));page.on('pageerror',lambda e:errs.append(str(e)))
 page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="hd"]').click(timeout=90000)
 cv=page.locator('canvas[data-city-canvas]');expect(page.locator('.city-stage')).to_have_attribute('data-city-mode','world',timeout=120000)
 expect(cv).to_have_attribute('data-pbr-materials','4',timeout=120000);expect(cv).to_have_attribute('data-real-avatar-model','ready',timeout=120000)
 page.locator('[data-scenery="plaza"]').click(timeout=90000);expect(cv).to_have_attribute('data-player-x','-94.10',timeout=60000)
 expect(cv).to_have_attribute('data-plaza-olive','licensed-hd',timeout=120000)
 loc=cv.evaluate("e=>[e.dataset.playerX,e.dataset.playerZ,e.dataset.travelEpoch]");prog=page.evaluate("localStorage.getItem('amk-city-progress-v2')")
 if FINAL:
    expect(cv).to_have_attribute('data-window-detail','recessed-frames-pbr');expect(cv).to_have_attribute('data-window-roughness','roughness-atlas')
    assert int(cv.get_attribute('data-window-frame-count'))==int(cv.get_attribute('data-window-styled-count'))
    assert int(cv.get_attribute('data-window-frame-batches'))<40
 photo(page,cv,'plaza-morning')
 renderStats={'hd':cv.evaluate('e=>({calls:e.dataset.drawCalls,triangles:e.dataset.triangles,frameCount:e.dataset.windowFrameCount,frameBatches:e.dataset.windowFrameBatches})')}
 page.locator('[data-city-light="morning"]').click(timeout=90000);expect(cv).to_have_attribute('data-light-mode','sunset',timeout=60000)
 page.locator('[data-city-light="sunset"]').click(timeout=90000);expect(cv).to_have_attribute('data-light-mode','night',timeout=60000)
 photo(page,cv,'plaza-night')
 if FINAL:
    before_render=int(cv.get_attribute("data-render-count") or 0)
    page.locator('[data-city-quality-toggle="hd"]').click(timeout=90000);expect(cv).to_have_attribute('data-quality-tier','lite',timeout=60000)
    expect(cv).to_have_attribute('data-window-detail','flat-atlas');expect(cv).to_have_attribute('data-window-roughness','flat')
    page.wait_for_function("(n)=>+document.querySelector('canvas[data-city-canvas]').dataset.renderCount>n",arg=before_render,timeout=60000)
    renderStats['lite']=cv.evaluate('e=>({calls:e.dataset.drawCalls,triangles:e.dataset.triangles})')
    page.locator('[data-city-quality-toggle="lite"]').click(timeout=90000);expect(cv).to_have_attribute('data-quality-tier','balanced',timeout=60000)
    page.locator('[data-city-quality-toggle="balanced"]').click(timeout=90000);expect(cv).to_have_attribute('data-quality-tier','hd',timeout=60000)
    expect(cv).to_have_attribute('data-window-detail','recessed-frames-pbr');expect(cv).to_have_attribute('data-window-roughness','roughness-atlas')
    assert not any('window' in u and '/models/' in u for u in requests),requests
 if FINAL:
    page.locator('[data-city-light="night"]').click(timeout=90000);expect(cv).to_have_attribute('data-light-mode','morning',timeout=60000)
    # Camera-only photo pose for a broader facade view.
    before=int(cv.get_attribute('data-render-count') or 0)
    page.locator('[data-city-photo-toggle]').click(timeout=90000);expect(cv).to_have_attribute('data-photo-mode','yes',timeout=90000)
    for axis,val in [('yaw','0'),('distance','12'),('height','2'),('fov','53')]:page.locator('[data-photo-axis="'+axis+'"]').fill(val,timeout=90000)
    expect(cv).to_have_attribute('data-photo-fov','53',timeout=60000);expect(cv).to_have_attribute('data-photo-height','2',timeout=60000);expect(cv).to_have_attribute('data-photo-confirmed','true',timeout=60000)
    page.wait_for_function("(n)=>+document.querySelector('canvas[data-city-canvas]').dataset.renderCount>n",arg=before,timeout=60000)
    page.wait_for_timeout(350);shot(page,cv,'plaza-wide');page.locator('[data-photo-close]').click(timeout=90000)
    (OUT/'frame-stats.json').write_text(json.dumps(renderStats,indent=2))
 assert cv.evaluate("e=>[e.dataset.playerX,e.dataset.playerZ,e.dataset.travelEpoch]")==loc
 assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==prog and not errs,errs
 print('PASS actual day/night camera screenshots, no position/progress change, final='+str(FINAL),flush=True);page.close()
 if FINAL:
    page=b.new_page(viewport={'width':390,'height':844},device_scale_factor=1,reduced_motion='reduce',has_touch=True,is_mobile=True)
    r=[];page.on('request',lambda q:r.append(q.url));page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="lite"]').tap(timeout=90000)
    c=page.locator('canvas[data-city-canvas]');expect(page.locator('.city-stage')).to_have_attribute('data-city-mode','world',timeout=120000);expect(c).to_have_attribute('data-window-detail','flat-atlas',timeout=60000)
    assert not any('/models/' in u for u in r);print('PASS fresh Lite flat window atlas, zero model downloads',flush=True)
 b.close()
