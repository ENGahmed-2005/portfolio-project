"""First real 3D frame, GPU fence queue, actual 2D/3D switching and fallbacks."""
from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,json,base64
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def shot(page,name):
 c=page.context.new_cdp_session(page);(OUT/name).write_bytes(base64.b64decode(c.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));c.detach()
def state(page):return page.locator('.quest-3d-viewport').evaluate('e=>({...e.dataset})')
def wait_ready(page,kind):
 expect(page.locator('.quest-3d')).to_have_attribute('data-3d-ready','true',timeout=120000)
 v=state(page);assert v['questFrameState']=='ready' and int(v['questSubmittedFrames'])>=1 and int(v['questConfirmedFrames'])>=1,v
 if kind=='gpu':assert v['questGpuGuard']=='software',v
 else:assert v['questGpuGuard']=='none',v
 return v
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);results={}
 page=b.new_page(viewport={'width':1280,'height':900},reduced_motion='reduce');errs=[];page.on('pageerror',lambda e:errs.append(str(e)));page.goto(BASE+'/quest/',wait_until='domcontentloaded')
 board=page.locator('[data-quest-board]');expect(board).to_have_attribute('aria-label','Design studio');initial=wait_ready(page,'gpu')
 # Ready only after a real GPU completion, then actual movement advances state.
 board.focus();page.keyboard.press('w');expect(board).to_have_attribute('data-position','1,6')
 page.wait_for_function("(n)=>+document.querySelector('.quest-3d-viewport').dataset.questConfirmedFrames>n",arg=int(initial['questConfirmedFrames']),timeout=90000);moved=state(page);shot(page,'gpu-confirmed-move.png')
 # Switch to 2D, move, switch back, and keep the same saved quest state.
 page.locator('[data-view-toggle]').click(timeout=90000);expect(page.locator('.quest-3d')).to_have_count(0);board.focus();page.keyboard.press('d');expect(board).to_have_attribute('data-position','2,6');expect(page.locator('[data-quest-moves]')).to_have_text('2')
 page.locator('[data-view-toggle]').click(timeout=90000);new=wait_ready(page,'gpu');expect(board).to_have_attribute('data-position','2,6')
 page.set_viewport_size({'width':1024,'height':768});page.wait_for_function("(n)=>+document.querySelector('.quest-3d-viewport').dataset.questConfirmedFrames>n",arg=int(new['questConfirmedFrames']),timeout=90000)
 after=state(page);assert int(after['questSubmittedFrames'])-int(after['questConfirmedFrames']) in [0,1]
 page.wait_for_function("()=>JSON.parse(localStorage.getItem('ak-build-quest:v1')||'{}').moves===2",timeout=30000);page.reload(wait_until='domcontentloaded');wait_ready(page,'gpu');expect(board).to_have_attribute('data-position','2,6');expect(page.locator('[data-quest-moves]')).to_have_text('2');assert not errs,errs;results['gpu']={'initial':initial,'moved':moved,'resized':after,'saved':True};page.close()
 # With WebGL capability disabled, existing CPU polygon renderer still
 # produces a genuine first frame and permits keyboard movement.
 page=b.new_page(viewport={'width':1280,'height':900},reduced_motion='reduce')
 page.add_init_script("""(()=>{const old=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){if(type==='webgl'||type==='webgl2'||type==='experimental-webgl')return null;return old.call(this,type,...args)}})()""")
 page.goto(BASE+'/quest/',wait_until='domcontentloaded');board=page.locator('[data-quest-board]');cpu=wait_ready(page,'cpu');expect(page.locator('[data-quest-software-canvas]')).to_be_visible();board.focus();page.keyboard.press('w');expect(board).to_have_attribute('data-position','1,6');page.wait_for_function("(n)=>+document.querySelector('.quest-3d-viewport').dataset.questConfirmedFrames>n",arg=int(cpu['questConfirmedFrames']),timeout=90000);shot(page,'cpu-fallback.png');results['cpu']=state(page);page.close()
 # Simulated WebGL2 fence failure verifies bounded fallback preserves the
 # same playable board (not a real GPU failure claim).
 page=b.new_page(viewport={'width':1280,'height':900},reduced_motion='reduce')
 page.add_init_script("""(()=>{const old=WebGL2RenderingContext.prototype.clientWaitSync;WebGL2RenderingContext.prototype.clientWaitSync=function(sync,flags,timeout){return this.WAIT_FAILED}})()""")
 page.goto(BASE+'/quest/',wait_until='domcontentloaded');board=page.locator('[data-quest-board]');expect(page.locator('.quest-fallback-note')).to_be_visible(timeout=90000);expect(page.locator('.quest-3d')).to_have_count(0);board.focus();page.keyboard.press('w');expect(board).to_have_attribute('data-position','1,6');shot(page,'fence-fallback.png');results['faultInjection']={'playable2d':True};page.close();b.close()
(OUT/'quest-first-frame.json').write_text(json.dumps(results,indent=2));print('PASS actual 3D GPU first frame/one outstanding, toggle/resize/restore, actual CPU 3D and simulated fence-failure 2D recovery',flush=True)
