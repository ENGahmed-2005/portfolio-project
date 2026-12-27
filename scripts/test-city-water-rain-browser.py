"""Actual fixed boat pose, weather-specific ripple uploads, reduced-motion and safe dock."""
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64,json
BASE=os.environ["CITY_BASE"];OUT=Path(os.environ["CITY_QA_DIR"]);OUT.mkdir(parents=True,exist_ok=True)
BASELINE=os.getenv('CITY_RAIN_BASELINE')=='1'
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio','--window-size=1280,900']
PROBE="""(()=>{const names=new WeakMap(),seen={};for(const C of [window.WebGLRenderingContext,window.WebGL2RenderingContext]){if(!C)continue;const p=C.prototype,loc=p.getUniformLocation,set=p.uniform1f;p.getUniformLocation=function(program,name){const l=loc.call(this,program,name);if(l&&['uRain','uTime'].includes(name))names.set(l,name);return l};p.uniform1f=function(l,value){const n=names.get(l);if(n){seen[n]=value}return set.call(this,l,value)}}window.__waterRainQA=()=>({...seen})})()"""
def shot(page,name):
 c=page.context.new_cdp_session(page);(OUT/name).write_bytes(base64.b64decode(c.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));c.detach()
def snap(page,cv):
 return cv.evaluate("c=>{const d=c.dataset;return {x:d.playerX,z:d.playerZ,heading:d.playerHeading,phase:+d.waterPhase,weather:d.weatherMode,rain:d.waterRain,sky:d.skySource,weatherDrops:d.weatherDrops,draws:+d.drawCalls,triangles:+d.triangles,quality:d.qualityTier}}")
def upload(page,v):
 if not BASELINE:
  page.wait_for_function("v=>window.__waterRainQA().uRain===v",arg=v,timeout=30000)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);out={}
 for tier in os.getenv('CITY_RAIN_TIERS','lite,hd').split(','):
  page=b.new_page(viewport={'width':1280,'height':900},device_scale_factor=1,reduced_motion='reduce');errs=[];req=[]
  page.add_init_script(PROBE);page.on('pageerror',lambda e:errs.append(str(e)));page.on('console',lambda e:errs.append(e.text) if e.type=='error' and any(x in e.text for x in ['Shader','VALIDATE_STATUS','GL_INVALID','THREE.WebGL']) else None);page.on('request',lambda r:req.append(r.url))
  page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="'+tier+'"]').click();stage=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(stage).to_have_attribute('data-city-mode','world',timeout=150000)
  if tier=='hd':expect(cv).to_have_attribute('data-pbr-materials','4',timeout=150000)
  page.locator('[data-scenery="coast"]').click();expect(cv).to_have_attribute('data-player-x','-122.00',timeout=90000);expect(cv).to_have_attribute('data-player-z','44.00',timeout=90000);expect(cv.locator('..')).to_have_attribute('data-city-relocating','false',timeout=90000);stage.focus();page.keyboard.down('w')
  try:expect(cv).to_have_attribute('data-boat-board','true',timeout=90000)
  finally:page.keyboard.up('w')
  expect(cv).to_have_attribute('data-player-speed','0.000',timeout=30000);progress=page.evaluate("localStorage.getItem('amk-city-progress-v2')");pier=(cv.get_attribute('data-player-x'),cv.get_attribute('data-player-z'))
  stage.focus();page.keyboard.press('e');expect(cv).to_have_attribute('data-boating','true');expect(cv).to_have_attribute('data-camera-mode','boat')
  expect(cv).to_have_attribute('data-boat-dock','true')
  # Fixed dock coordinates, reduced motion holds all visual clocks at zero.
  stage.evaluate("e=>e.scrollIntoView({block:'center',behavior:'instant'})");expect(cv).to_have_attribute('data-water-phase','0.000');page.wait_for_timeout(700)
  if tier=='hd':expect(cv).to_have_attribute('data-avatar-model','animated-human',timeout=150000)
  upload(page,0)
  page.locator('[data-city-weather="clear"]').click();expect(cv).to_have_attribute('data-weather-mode','overcast');upload(page,0)
  stage.evaluate("e=>e.scrollIntoView({block:'center',behavior:'instant'})");page.wait_for_timeout(500);before=snap(page,cv);shot(page,tier+'-overcast.png')
  page.locator('[data-city-weather="overcast"]').click();expect(cv).to_have_attribute('data-weather-mode','rain');upload(page,1)
  expect(cv).to_have_attribute('data-weather-drops','0');stage.evaluate("e=>e.scrollIntoView({block:'center',behavior:'instant'})");page.wait_for_timeout(700);after=snap(page,cv);shot(page,tier+'-rain.png')
  assert (before['x'],before['z'],before['heading'],before['phase'])==(after['x'],after['z'],after['heading'],after['phase']),(before,after)
  assert before['phase']==0 and before['sky']==after['sky']=='local-overcast'
  if not BASELINE:
   assert before['rain']=='0' and after['rain']=='1';assert page.evaluate("window.__waterRainQA().uRain")==1
  # Reduced motion is honored, but live preference change resumes the shared water clock.
  page.emulate_media(reduced_motion='no-preference');page.wait_for_function("()=>+document.querySelector('canvas[data-city-canvas]').dataset.waterPhase>.4",timeout=30000)
  if not BASELINE:upload(page,1)
  moving=snap(page,cv);page.emulate_media(reduced_motion='reduce');page.wait_for_timeout(500);held=snap(page,cv);page.wait_for_timeout(600);assert snap(page,cv)['phase']==held['phase']
  page.locator('[data-city-weather="rain"]').click();expect(cv).to_have_attribute('data-weather-mode','clear');upload(page,0)
  if not BASELINE:assert cv.get_attribute('data-water-rain')=='0'
  page.locator('[data-city-return-pier]').click();expect(cv).to_have_attribute('data-boating','false');expect(cv).to_have_attribute('data-player-x',pier[0]);expect(cv).to_have_attribute('data-player-z',pier[1])
  assert progress==page.evaluate("localStorage.getItem('amk-city-progress-v2')");assert not errs,errs
  if tier=='lite':assert not any('/models/' in u for u in req),req
  out[tier]={'overcast':before,'rain':after,'moving':moving,'held':held,'uniforms':page.evaluate("window.__waterRainQA()")}
  print(tier,out[tier],flush=True);page.close()
 b.close()
(OUT/'water-rain.json').write_text(json.dumps(out,indent=2));print('PASS actual boat rain weather, reduced motion, clear, safe dock, no errors',flush=True)
