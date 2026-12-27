from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,json,base64
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
FINAL=os.environ.get('CITY_RELOCATION_FINAL','1')=='1'
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def shot(page,name):
 c=page.context.new_cdp_session(page);(OUT/name).write_bytes(base64.b64decode(c.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));c.detach()
def observe(page):
 page.evaluate("""()=>{const c=document.querySelector('canvas[data-city-canvas]'),host=c.parentElement;
 window.__relocation?.observer.disconnect();const rows=[];const log=()=>rows.push({x:c.dataset.playerX,z:c.dataset.playerZ,frame:+c.dataset.renderCount||0,epoch:c.dataset.travelEpoch,pending:host.dataset.cityRelocating||'false',busy:host.getAttribute('aria-busy'),camera:c.dataset.cameraConfirmed,status:getComputedStyle(document.querySelector('.city-relocation-status')||host).display,stamp:performance.now()});
 const observer=new MutationObserver(log);observer.observe(c,{attributes:true,attributeFilter:['data-player-x','data-player-z','data-render-count','data-travel-epoch']});observer.observe(host,{attributes:true,attributeFilter:['data-city-relocating','aria-busy']});log();window.__relocation={rows,observer}}""")
def rows(page):return page.evaluate("window.__relocation.rows")
def move(page,cv,selector,x,z,name):
 observe(page);prior=rows(page)[0];selector.click(timeout=90000);expect(cv).to_have_attribute('data-player-x',x,timeout=90000);expect(cv).to_have_attribute('data-player-z',z,timeout=90000)
 trail=rows(page);target=next(r for r in trail if r['x']==x and r['z']==z)
 if FINAL:
  assert target['frame']>prior['frame'] and target['pending']=='false',(prior,target,trail)
  assert any(r['pending']=='true' and r['busy']=='true' and r['status']=='grid' and r['x']==prior['x'] and r['z']==prior['z'] for r in trail),(prior,target,trail)
  assert any(r['pending']=='true' and r['frame']>=target['frame'] and r['x']==prior['x'] and r['z']==prior['z'] for r in trail),(prior,target,trail)
  assert target['busy'] is None and target['status']=='none'
 else:print('Baseline immediate new state before rendered frame:',prior,target,flush=True)
 page.wait_for_function("n=>+document.querySelector('canvas[data-city-canvas]').dataset.renderCount>n",arg=prior['frame'],timeout=90000)
 shot(page,name);return {'prior':prior,'target':target,'trail':trail}
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);all={}
 for tier in os.environ.get('CITY_RELOCATION_TIERS','lite,hd').split(','):
  page=b.new_page(viewport={'width':1280,'height':900},reduced_motion='reduce');req=[];errs=[];page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:errs.append(str(e)))
  page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="'+tier+'"]').click(timeout=90000);stage=page.locator('.city-stage');expect(stage).to_have_attribute('data-city-mode','world',timeout=120000);cv=page.locator('canvas[data-city-canvas]')
  if tier=='hd':expect(cv).to_have_attribute('data-real-avatar-model','ready',timeout=120000)
  expect(cv).to_have_attribute('data-camera-confirmed','true',timeout=90000)
  progress=page.evaluate("localStorage.getItem('amk-city-progress-v2')")
  row=move(page,cv,page.get_by_role('button',name='انتقال سريع إلى مطعم MenuPilot'),'8.00','0.00',tier+'-menupilot.png')
  print(tier,'MenuPilot',row['prior'],row['target'],flush=True)
  row2=move(page,cv,page.locator('[data-scenery="market"]'),'-84.23','38.85',tier+'-market.png')
  print(tier,'market',row2['prior'],row2['target'],flush=True)
  assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==progress
  if tier=='lite':assert not any('/models/' in r for r in req),req
  assert not errs,errs;all[tier]=[row,row2];page.close()
 (OUT/'relocation-results.json').write_text(json.dumps(all,indent=2));b.close()
