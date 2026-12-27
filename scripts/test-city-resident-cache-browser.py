from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,json,base64
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
FINAL=os.environ.get('CITY_RESIDENT_CACHE_FINAL')=='1'
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def rows(page,ids):
 page.wait_for_function("ids=>{const p=JSON.parse(document.querySelector('canvas[data-city-canvas]')?.dataset.pedestrians||'[]');return p.length<=2&&ids.every(id=>p.some(n=>n.id===id&&n.representation==='hd'))&&p.every(n=>n.representation==='hd')}",arg=ids,timeout=150000)
 return page.locator('canvas[data-city-canvas]').evaluate("c=>JSON.parse(c.dataset.pedestrians)")
def state(cv):
 return cv.evaluate("e=>({count:+e.dataset.pedestrianClones,wardrobes:+e.dataset.residentWardrobes,evictions:+e.dataset.residentCacheEvictions||0,ids:(e.dataset.residentCacheIds||'').split('|').filter(Boolean),position:[e.dataset.playerX,e.dataset.playerZ]})")
def saved(page):return page.evaluate("localStorage.getItem('amk-city-progress-v2')")
def scene(page,kind,id):
 if kind=='scenery':page.locator('[data-scenery="'+id+'"]').click(timeout=120000)
 else:page.locator('.city-destination:has([data-city-guide="'+id+'"]) > button:first-child').click(timeout=120000)
def shot(page,cv,name):
 page.locator('.city-stage').scroll_into_view_if_needed(timeout=120000)
 n=int(cv.get_attribute('data-render-count') or 0)
 page.locator('[data-city-photo-toggle]').click(timeout=120000);expect(cv).to_have_attribute('data-photo-mode','yes',timeout=120000)
 page.wait_for_function("(n)=>+document.querySelector('canvas[data-city-canvas]').dataset.renderCount>n",arg=n,timeout=150000)
 c=page.context.new_cdp_session(page);(OUT/(name+'.png')).write_bytes(base64.b64decode(c.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));c.detach()
 page.locator('[data-photo-close]').click(timeout=120000);expect(cv).to_have_attribute('data-photo-mode','no',timeout=120000)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS)
 page=b.new_page(viewport={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce')
 req=[];errors=[];page.on('request',lambda r:req.append(r.url));page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="hd"]').click(timeout=120000)
 board=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(board).to_have_attribute('data-city-mode','world',timeout=150000)
 before=saved(page);report={};seen=set()
 initial=rows(page,['central-west','central-east']);seen.update(n['id'] for n in initial);report['central']=state(cv)
 for kind,key,ids in [('scenery','market',['market-west','market-east']),('scenery','coast',['harbour']),('station','rukza',['library-west']),('station','process',['studio-west']),('station','skills',['academy-east']),('station','archive',['archive-east']),('station','services',['workshop-east'])]:
  scene(page,kind,key);people=rows(page,ids);seen.update(n['id'] for n in people)
  result=state(cv);report[key]={'cache':result,'people':people}
  if FINAL:assert result['count']<=4 and result['wardrobes']<=4 and set(n['id'] for n in people)<=set(result['ids']),(key,result,people)
  print(key,result,flush=True)
 assert len(seen)==10,seen
 if FINAL:
  assert state(cv)['evictions']>=6 and state(cv)['count']<=4
  assert not set(['market-west','market-east'])&set(state(cv)['ids'])
 else:assert state(cv)['count']==10 and state(cv)['wardrobes']==10,state(cv)
 # Revisit the earlier market residents after enough districts to evict them.
 scene(page,'scenery','market');returned=rows(page,['market-west','market-east'])
 assert returned==report['market']['people'],(returned,report['market']['people'])
 report['market-return']={'cache':state(cv),'people':returned}
 if FINAL:assert state(cv)['count']<=4 and state(cv)['wardrobes']<=4
 scene(page,'scenery','coast');restored=rows(page,['harbour'])
 assert restored==report['coast']['people'];expect(cv).to_have_attribute('data-resident-near','harbour',timeout=120000)
 board.focus();page.keyboard.press('t');dialog=page.locator('.host-chat');expect(dialog).to_be_visible(timeout=120000);expect(dialog.locator('[data-host-close]')).to_be_visible()
 dialog.locator('[data-host-close]').click(timeout=120000);expect(dialog).not_to_be_visible(timeout=120000);expect(cv).to_have_attribute("data-simulation-paused","false",timeout=120000);shot(page,cv,'resident-return')
 assert saved(page)==before and not errors,(saved(page),before,errors)
 assert sum('/models/amk-resident.glb' in u for u in req)==1,req
 report['coast-return']={'cache':state(cv),'people':restored}
 (OUT/'resident-cache.json').write_text(json.dumps(report,indent=2));print('PASS all ten identities, cached model, revisit and dialogue',state(cv),flush=True);page.close();b.close()
