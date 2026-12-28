"""Actual cafe fabric vertex uploads, weather response, freeze and reduced motion."""
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,json,base64
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
PROBE=r"""(()=>{const p=WebGL2RenderingContext.prototype,b=p.bufferData,s=p.bufferSubData,values=[];
 function record(a){if(!a||a.length!==2808||Math.abs(a[0]-11.33)>.002||Math.abs(a[1]-2.98)>.002)return;
  let idx=-1;for(let i=0;i<a.length;i+=3)if(a[i]>9.2&&a[i]<9.47&&a[i+1]<2.51&&a[i+1]>2.42){idx=i;break;}
  if(idx>=0&&values.length<1200)values.push([+a[idx].toFixed(5),+a[idx+1].toFixed(5),+a[0].toFixed(5),+a[1].toFixed(5)]);
 }
 p.bufferData=function(target,data,...args){record(data);return b.call(this,target,data,...args)};
 p.bufferSubData=function(target,offset,data,...args){record(data);return s.call(this,target,offset,data,...args)};
 window.__cafeAwningBuffer=()=>values.slice();
})()"""
def shot(page,name):
 c=page.context.new_cdp_session(page);(OUT/name).write_bytes(base64.b64decode(c.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));c.detach()
def state(cv):
 return cv.evaluate("""c=>{const d=c.dataset;return {active:d.cafeAwningWind,phase:+d.cafeAwningPhase,strength:+d.cafeAwningStrength,max:+d.cafeAwningMax,sample:+d.cafeAwningSample,moved:+d.cafeAwningMoved,vertices:+d.cafeAwningVertices,anchor:+d.cafeAwningAnchor,frame:+d.renderCount,triangles:+d.cafeTerraceTriangles}}""")
def wait(page,cond):
 page.wait_for_function("()=>{const d=document.querySelector('canvas[data-city-canvas]').dataset;return "+cond+"}",timeout=90000)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);report={}
 for tier in ['lite','hd','mobile-reduced']:
  mob=tier=='mobile-reduced';page=b.new_page(viewport={'width':390 if mob else 1280,'height':844 if mob else 900},device_scale_factor=1,reduced_motion='reduce' if mob else 'no-preference',has_touch=mob,is_mobile=mob)
  page.add_init_script(PROBE);err=[];req=[];page.on('pageerror',lambda e:err.append(str(e)));page.on('request',lambda r:req.append(r.url))
  def act(loc):loc.tap(timeout=90000) if mob else loc.click(timeout=90000)
  page.goto(BASE+'/ar/',wait_until='domcontentloaded');act(page.locator('[data-city-start="'+('hd' if tier=='hd' else 'lite')+'"]'));stage=page.locator('.city-stage');cv=stage.locator('canvas[data-city-canvas]');expect(stage).to_have_attribute('data-city-mode','world',timeout=120000)
  if tier=='hd':
   expect(cv).to_have_attribute('data-avatar-portrait','amk-anatomical-hd',timeout=150000)
   if page.locator('[data-city-quality-advice-keep]').is_visible():page.locator('[data-city-quality-advice-keep]').click()
  expect(cv).to_have_attribute('data-cafe-awning-wind','still')
  act(page.get_by_role('button',name='انتقال سريع إلى مطعم MenuPilot'))
  expect(cv).to_have_attribute('data-player-x','8.00',timeout=90000);expect(cv).to_have_attribute('data-player-z','0.00',timeout=90000);expect(cv.locator('..')).to_have_attribute('data-city-relocating','false',timeout=90000)
  before=page.evaluate("localStorage.getItem('amk-city-progress-v2')")
  if mob:
   if page.locator('.city-tools').get_attribute('data-city-tools')=='compact':act(page.locator('[data-city-tools-toggle]'))
   wait(page,"d.cafeAwningWind==='still' && +d.cafeAwningStrength===0 && +d.cafeAwningMoved===0")
   act(page.locator('[data-city-weather="clear"]'));act(page.locator('[data-city-weather="overcast"]'));wait(page,"d.weatherMode==='rain'")
   a=state(cv);page.wait_for_timeout(600);assert a['phase']==0 and a['anchor']==0 and a['vertices']==936 and state(cv)['moved']==0
   shot(page,'mobile-reduced-rain.png');report[tier]=a
  else:
   wait(page,"d.cafeAwningWind==='active' && +d.cafeAwningStrength===.34 && +d.cafeAwningMax>0")
   a=state(cv);wait(page,"+d.cafeAwningPhase>"+str(a['phase']+.35)+" && +d.cafeAwningSample!=="+str(a['sample']))
   second=state(cv);assert second['anchor']==0 and second['vertices']==936 and second['moved']>0 and second['max']<.04
   shot(page,tier+'-clear.png')
   act(page.locator('[data-city-weather="clear"]'));act(page.locator('[data-city-weather="overcast"]'));wait(page,"d.weatherMode==='rain' && +d.cafeAwningStrength===1 && +d.cafeAwningMax>0")
   rain=state(cv);assert rain['anchor']==0 and rain['max']<.12 and rain['moved']>0
   shot(page,tier+'-rain.png')
   act(page.locator('[data-city-photo-toggle]'));expect(cv).to_have_attribute('data-photo-mode','yes');page.wait_for_timeout(500);frozen=state(cv);page.wait_for_timeout(800);later=state(cv);assert frozen['phase']==later['phase'] and frozen['sample']==later['sample']
   act(page.locator('[data-photo-close]'));expect(cv).to_have_attribute('data-photo-mode','no');wait(page,"+d.cafeAwningPhase>"+str(frozen['phase']+.1))
   # The actual WebGL position buffer (not just DOM telemetry) contains
   # changing free-edge values with its first mounting position fixed.
   probe=page.evaluate('window.__cafeAwningBuffer()');unique=len({tuple(x[:2]) for x in probe})
   assert len(probe)>2 and unique>1 and all(abs(x[2]-11.33)<.00001 and abs(x[3]-2.98)<.00001 for x in probe),(len(probe),unique,probe[:5])
   act(page.locator('[data-scenery="coast"]'));expect(cv).to_have_attribute('data-player-x','-122.00',timeout=90000);expect(cv.locator('..')).to_have_attribute('data-city-relocating','false',timeout=90000)
   wait(page,"d.cafeAwningWind==='still' && +d.cafeAwningMoved===0 && +d.cafeAwningMax===0")
   report[tier]={'clear':a,'next':second,'rain':rain,'photoFrozen':frozen,'bufferUploads':len(probe),'uniqueFreeEdge':unique,'far':state(cv)}
  assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==before and not err,err
  if tier!='hd':assert not any('/models/' in u for u in req),req
  assert not any('/api/' in u for u in req),req
  print(tier,report[tier],flush=True);page.close()
 b.close()
(OUT/'cafe-awning.json').write_text(json.dumps(report,indent=2));print('PASS actual cloth buffer motion, weather, frozen photo, far/reduced still, no API/Lite models.',flush=True)
