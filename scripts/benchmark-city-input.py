from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,json,statistics
base=os.environ['CITY_BASE'];out=Path(os.environ['CITY_QA_DIR']);out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 page=b.new_page(viewport={'width':1280,'height':900},screen={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce')
 page.goto(base+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="lite"]').click();board=page.locator('.city-stage');expect(board).to_have_attribute('data-city-mode','world',timeout=90000);cv=page.locator('canvas[data-city-canvas]');board.focus()
 # A bounded synthetic dispatch measures direct synchronous handler work,
 # not end-to-end real interaction latency or FPS.
 result=[]
 for key in ['r','q']*6:
  result.append(page.evaluate("""key=>{const b=document.querySelector('.city-stage'),c=b.querySelector('canvas');const before=c.dataset.renderCount??null;let s=performance.now();b.dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true,cancelable:true}));return {key,dispatchMs:performance.now()-s,before,after:c.dataset.renderCount??null};}""",key))
  page.wait_for_timeout(110)
 data={'mode':'software WebGL Lite / reduced motion / 1280x900','test':'synthetic synchronous keydown dispatch (not INP or FPS)','samples':result,'medianMs':statistics.median(r['dispatchMs'] for r in result),'maxMs':max(r['dispatchMs'] for r in result),'syncRenderCountChanges':sum(r['before']!=r['after'] for r in result)}
 (out/'input-dispatch.json').write_text(json.dumps(data,indent=2));print(json.dumps(data),flush=True);b.close()
