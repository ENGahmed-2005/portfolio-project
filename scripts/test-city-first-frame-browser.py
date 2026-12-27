from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,json,base64
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
PROBE=r"""(()=>{
 let cancel=false,done=false;const rows=[];
 window.__firstFrameProbe={arm(){cancel=true;done=false},read(){return rows.slice()}};
 const sample=()=>{const stage=document.querySelector('.city-stage'),arrival=document.querySelector('[data-loading-stage]'),canvas=document.querySelector('canvas[data-city-canvas]');
  if(!stage)return;
  const row={mode:stage.dataset.cityMode,stage:arrival?.dataset.loadingStage||null,canvas:!!canvas,frames:Number(canvas?.dataset.renderCount||0),text:arrival?.querySelector('[data-arrival-status]')?.textContent||null};
  if(!rows.length||JSON.stringify(rows[rows.length-1])!==JSON.stringify(row))rows.push(row);
  if(cancel&&!done&&row.stage==='render'){done=true;const button=arrival.querySelector('.city-cancel-load');if(button){rows.push({...row,event:'actual-ui-cancel'});button.click()}}
 };
 new MutationObserver(sample).observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:['data-city-mode','data-loading-stage','data-render-count']});
})()"""
def shot(page,name):
 c=page.context.new_cdp_session(page);(OUT/name).write_bytes(base64.b64decode(c.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));c.detach()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);report={}
 for lang,tier,width in [('ar','hd',1280),('en','lite',320)]:
  page=b.new_page(viewport={'width':width,'height':900 if width>500 else 740},device_scale_factor=1,reduced_motion='reduce',has_touch=width<500,is_mobile=width<500);page.add_init_script(PROBE);errs=[];req=[];page.on('pageerror',lambda e:errs.append(str(e)));page.on('request',lambda r:req.append(r.url))
  page.goto(BASE+('/ar/' if lang=='ar' else '/'),wait_until='domcontentloaded');stage=page.locator('.city-stage');expect(stage).to_have_attribute('data-city-mode','ready')
  progress=page.evaluate("localStorage.getItem('amk-city-progress-v2')");page.evaluate('window.__firstFrameProbe.arm()')
  page.locator('[data-city-start="'+tier+'"]').click(timeout=90000);expect(stage).to_have_attribute('data-city-mode','map',timeout=120000)
  expect(page.locator('canvas[data-city-canvas]')).to_have_count(0,timeout=90000);page.wait_for_timeout(500)
  rows=page.evaluate('window.__firstFrameProbe.read()');cancel=next(r for r in rows if r.get('event')=='actual-ui-cancel')
  assert cancel['canvas'] and cancel['frames']==0 and cancel['mode']=='loading',rows
  assert not any('/models/' in v for v in req),req
  assert not any(r['mode']=='world' or r['frames']>0 for r in rows),rows
  assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==progress
  shot(page,f'{lang}-canceled-map.png')
  # Reuse the downloaded bundle without duplicating engine state.
  close=page.locator('.city-map-panel button[aria-label="Close map"],.city-map-panel button[aria-label="أغلق الخريطة"]');expect(close).to_be_visible(timeout=90000);close.click()
  page.locator('[data-city-retry-3d]').click(timeout=90000);expect(stage).to_have_attribute('data-city-mode','ready')
  page.locator('[data-city-start="lite"]').click(timeout=90000);expect(stage).to_have_attribute('data-city-mode','world',timeout=120000)
  cv=page.locator('canvas[data-city-canvas]');assert int(cv.get_attribute('data-render-count') or 0)>0;expect(cv).to_have_attribute('data-camera-confirmed','true',timeout=90000)
  rows2=page.evaluate('window.__firstFrameProbe.read()');after=rows2[len(rows):];assert any(r['stage']=='render' and r['canvas'] and r['frames']==0 for r in after),after
  assert any(r['stage']=='ready' and r['frames']>0 for r in after),after
  assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==progress
  assert not errs and not any('/models/' in v for v in req),(errs,req)
  shot(page,f'{lang}-world-ready.png');report[lang]={'cancel':cancel,'after':after};page.close()
 b.close();(OUT/'first-frame.json').write_text(json.dumps(report,ensure_ascii=False,indent=2));print('PASS actual cancel after geometry and before first GPU draw, no HD model fetch, map ready, bundle reuse and actual world',flush=True)
