from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,json,statistics,sys,base64
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
STRICT=os.environ.get('CITY_REQUIRE_DEFERRED','0')=='1'
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']

# Synthetic dispatch isolates synchronous handler work. It is deliberately
# NOT a Vercel INP or physical-device GPU measurement. Also test real UI actions
# and next rendered frame independently, without changing engine state.
def direct(page,key):
 return page.evaluate("""key=>{const b=document.querySelector('.city-stage'),c=b.querySelector('canvas');const before=+c.dataset.renderCount;let t=performance.now();b.dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true,cancelable:true}));return{key,dispatchMs:performance.now()-t,before,after:+c.dataset.renderCount};}""",key)

with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS)
 page=b.new_page(viewport={'width':1280,'height':900},screen={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce')
 page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="lite"]').click()
 board=page.locator('.city-stage');expect(board).to_have_attribute('data-city-mode','world',timeout=90000);cv=page.locator('canvas[data-city-canvas]')
 # EventTiming data, when reported by Chrome, is separate from direct samples.
 page.evaluate("""()=>{window.cityEventTiming=[];if(PerformanceObserver.supportedEntryTypes.includes('event')){window.cityEventObserver=new PerformanceObserver(l=>{for(const e of l.getEntries())if(e.name==='keydown')window.cityEventTiming.push({duration:e.duration,inputDelay:e.processingStart-e.startTime,processing:e.processingEnd-e.processingStart,interactionId:e.interactionId})});window.cityEventObserver.observe({type:'event',buffered:true,durationThreshold:16});}}""")
 samples=[]
 for _ in range(6):
  page.get_by_role('button',name='انتقال سريع إلى استوديو AMK').click()
  expect(cv).to_have_attribute('data-player-x','-8.00')
  board.focus();page.keyboard.press('e');expect(page.locator('.city-detail-overlay')).to_be_visible(timeout=15000)
  s=direct(page,'Escape');samples.append({'case':'Escape studio modal',**s})
  expect(page.locator('.city-detail-overlay')).to_have_count(0)
  page.wait_for_function("(n)=>Number(document.querySelector('canvas[data-city-canvas]').dataset.renderCount)>n",arg=s['before'],timeout=20000)
  board.focus()
 for k in ['q','r']*6:
  s=direct(page,k);samples.append({'case':'orbit',**s})
  page.wait_for_function("(n)=>Number(document.querySelector('canvas[data-city-canvas]').dataset.renderCount)>n",arg=s['before'],timeout=20000)
 # Real actor enters and exits car via F (not synthetic engine call).
 board.focus();page.keyboard.press('f');expect(cv).to_have_attribute('data-player-mode','driving')
 page.keyboard.press('f');expect(cv).to_have_attribute('data-player-mode','walking')
 # Real keyboard Escape close to obtain browser event-timing if Chrome emits it.
 page.get_by_role('button',name='انتقال سريع إلى استوديو AMK').click();board.focus();page.keyboard.press('e');expect(page.locator('.city-detail-overlay')).to_be_visible();page.keyboard.press('Escape');expect(page.locator('.city-detail-overlay')).to_have_count(0)
 timings=page.evaluate("window.cityEventTiming||[]")
 old_size=cv.evaluate("(c)=>[c.width,c.height]")
 page.set_viewport_size({'width':1080,'height':850})
 page.wait_for_function("(old)=>{const c=document.querySelector('canvas[data-city-canvas]');return c.width!==old[0]&&c.width>200&&c.height>200}",arg=old_size,timeout=30000)
 new_size=cv.evaluate("(c)=>[c.width,c.height]")
 board.scroll_into_view_if_needed();page.wait_for_timeout(250)
 cdp=page.context.new_cdp_session(page);image=cdp.send('Page.captureScreenshot',{'format':'png','fromSurface':True,'captureBeyondViewport':False});(OUT/'render-queue-resized.png').write_bytes(base64.b64decode(image['data']));cdp.detach()
 def summary(group):
  d=[x['dispatchMs'] for x in group]
  return {'n':len(d),'medianMs':statistics.median(d),'maxMs':max(d),'syncRenderChanges':sum(x['before']!=x['after'] for x in group)}
 data={'mode':'software WebGL Lite 1280x900, reduced motion, local isolated preview','direct':'synthetic dispatch: synchronous work only','samples':samples,'escape':summary([x for x in samples if x['case']=='Escape studio modal']),'orbit':summary([x for x in samples if x['case']=='orbit']),'browserEventTimingEntries':timings,'actualResize':{'before':old_size,'after':new_size}}
 (OUT/'render-queue-input.json').write_text(json.dumps(data,indent=2));print(json.dumps({k:v for k,v in data.items() if k!='samples'},indent=2),flush=True)
 if STRICT:
  assert data['escape']['syncRenderChanges']==0 and data['orbit']['syncRenderChanges']==0
  assert data['escape']['maxMs']<200 and data['orbit']['maxMs']<200
 b.close()
