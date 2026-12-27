from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,json,base64,statistics
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def stats(cv):return cv.evaluate("""c=>{const d=c.dataset;return Object.fromEntries(['renderCount','drawCalls','triangles','shadowRefresh','detailTiles','urbanVisibleTriangles','urbanVisibleBatches','characterShadowCount','playerX','playerZ','qualityTier','prepareMs','renderMs','staticTiledGroups','staticTiledBatches','staticTiledTriangles'].map(k=>[k,d[k]]))}""")
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);rows=[]
 for tier in ['hd','lite']:
  page=b.new_page(viewport={'width':1280,'height':900},reduced_motion='reduce');errs=[];page.on('pageerror',lambda e:errs.append(str(e)))
  page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="'+tier+'"]').click();cv=page.locator('canvas[data-city-canvas]');expect(page.locator('.city-stage')).to_have_attribute('data-city-mode','world',timeout=150000)
  if tier=='hd':
   for k,v in [('data-pbr-materials','4'),('data-real-avatar-model','ready'),('data-car-model','tesla-roadster')]:expect(cv).to_have_attribute(k,v,timeout=150000)
  assert int(cv.get_attribute('data-static-tiled-groups'))>=2
  assert int(cv.get_attribute('data-static-tiled-triangles'))>100000
  page.locator('.city-stage').scroll_into_view_if_needed()
  saved=page.evaluate("localStorage.getItem('amk-city-progress-v2')")
  for site in ['bridge','plaza','commons']:
   page.locator('[data-scenery="'+site+'"]').click()
   x,z={'bridge':('3.40','25.70'),'plaza':('-94.10','49.20'),'commons':('53.00','-56.00')}[site]
   expect(cv).to_have_attribute('data-player-x',x,timeout=90000);expect(cv).to_have_attribute('data-player-z',z,timeout=90000);expect(cv.locator('..')).to_have_attribute('data-city-relocating','false',timeout=90000)
   page.locator('[data-city-photo-toggle]').click();expect(cv).to_have_attribute('data-photo-mode','yes')
   for axis,v in [('distance','5'),('height','3'),('fov','49')]:page.locator('[data-photo-axis="'+axis+'"]').fill(v)
   for yaw in [0,90,180,-90]:
    before=int(cv.get_attribute('data-render-count'));page.locator('[data-photo-axis="yaw"]').fill(str(yaw))
    expect(cv).to_have_attribute('data-photo-yaw',str(yaw));page.wait_for_function("n=>+document.querySelector('canvas[data-city-canvas]').dataset.renderCount>n",arg=before,timeout=120000)
    expect(cv).to_have_attribute('data-photo-confirmed','true')
    r=stats(cv);r.update({'site':site,'yaw':yaw});rows.append(r);print(r,flush=True)
    if yaw==0:
     c=page.context.new_cdp_session(page);(OUT/f'{tier}-{site}.png').write_bytes(base64.b64decode(c.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));c.detach()
   page.locator('[data-photo-close]').click()
  assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==saved and not errs,errs
  page.close()
 b.close();(OUT/'render-profile.json').write_text(json.dumps(rows,indent=2))
 # A same-camera comparison excludes shadow-pass mismatches, which would
 # otherwise look like geometry savings. The expected win is submission,
 # not a claimed device FPS or a reduction in the authored geometry.
 baseline=os.environ.get('CITY_STATIC_BASELINE')
 if baseline:
  before=json.loads(Path(baseline).read_text());key=lambda r:(r['qualityTier'],r['site'],r['yaw']);old={key(r):r for r in before}
  for tier in ['hd','lite']:
   matched=[(old[key(r)],r) for r in rows if r['qualityTier']==tier and old[key(r)]['shadowRefresh']==r['shadowRefresh']]
   assert len(matched)>=6,(tier,len(matched))
   reductions=[1-int(b['triangles'])/int(a['triangles']) for a,b in matched]
   assert statistics.median(reductions)>.10,(tier,reductions)
   assert sum(v>.05 for v in reductions)>=len(reductions)*.7,(tier,reductions)
   print(tier,'matched',len(matched),'median submitted triangle reduction',statistics.median(reductions),flush=True)
