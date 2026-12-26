from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import os,base64,json,math
BASE=os.environ['CITY_BASE'];OUT=Path(os.environ['CITY_QA_DIR']);OUT.mkdir(parents=True,exist_ok=True)
ARGS=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']
def rows(cv):return json.loads(cv.get_attribute('data-pedestrians') or '[]')
def wait_npc(page,id,kind):
 page.wait_for_function("""a=>{const rows=JSON.parse(document.querySelector('canvas[data-city-canvas]').dataset.pedestrians||'[]');return rows.length<=2&&rows.some(n=>n.id===a.id&&n.representation===a.kind)}""",arg={'id':id,'kind':kind},timeout=90000)
def travel(page,id):
 page.locator('.city-destination:has([data-city-guide="'+id+'"]) > button:first-child').click()
def shot(page,name):
 c=page.context.new_cdp_session(page);(OUT/name).write_bytes(base64.b64decode(c.send('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']));c.detach()
def walk_to(page,stage,cv,tx,tz):
 for _ in range(65):
  d=cv.evaluate('(c)=>({...c.dataset})');x,z,a=float(d['playerX']),float(d['playerZ']),float(d['playerHeading']);dx,dz=tx-x,tz-z
  if math.hypot(dx,dz)<.9:return
  forward=dx*(-math.sin(a))+dz*(-math.cos(a));right=dx*math.cos(a)-dz*math.sin(a);keys=[]
  if abs(forward)>.3:keys.append('w' if forward>0 else 's')
  if abs(right)>.3:keys.append('d' if right>0 else 'a')
  stage.focus()
  for k in keys:page.keyboard.down(k)
  page.wait_for_timeout(220)
  for k in keys:page.keyboard.up(k)
 raise AssertionError(('path blocked',tx,tz,x,z))
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',headless=True,args=ARGS);report={}
 page=b.new_page(viewport={'width':1280,'height':900},reduced_motion='reduce');errs=[];req=[];page.on('pageerror',lambda e:errs.append(str(e)));page.on('request',lambda r:req.append(r.url));page.goto(BASE+'/ar/',wait_until='domcontentloaded');page.locator('[data-city-start="lite"]').click(timeout=90000);stage=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(stage).to_have_attribute('data-city-mode','world',timeout=90000)
 for station,id in [('rukza','library-west'),('process','studio-west'),('skills','academy-east'),('archive','archive-east'),('services','workshop-east')]:
  travel(page,station);wait_npc(page,id,'local');report[station]=rows(cv);assert len(report[station])<=2
 # The new workshop resident has no fixed guide competing for interaction.
 walk_to(page,stage,cv,49,-60.5);expect(cv).to_have_attribute('data-player-speed','0.000');expect(cv).to_have_attribute('data-resident-near','workshop-east',timeout=30000);expect(page.locator('[data-resident-talk="yes"]')).to_be_visible();before=page.evaluate("localStorage.getItem('amk-city-progress-v2')")
 stage.focus();page.keyboard.press('t');dialog=page.locator('.host-chat');expect(dialog).to_be_visible();expect(dialog).to_contain_text('ورشة الخدمات');dialog.locator('[data-topic="1"]').click();expect(dialog).to_contain_text('تحويل طلب عميل خيالي');expect(dialog.locator('[data-host-guide="services"]')).to_be_visible();shot(page,'workshop-resident-dialog.png')
 dialog.locator('[data-host-close]').click();expect(dialog).to_have_count(0);assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==before
 shot(page,'workshop-resident-street.png');assert not errs,errs;assert not any('/models/' in u for u in req),req;page.close()
 # Ordinary HD resident shares existing rig and actually moves on the sampled path.
 page=b.new_page(viewport={'width':1280,'height':900},reduced_motion='no-preference');errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.goto(BASE+'/',wait_until='domcontentloaded');page.locator('[data-city-start="hd"]').click(timeout=120000);stage=page.locator('.city-stage');cv=page.locator('canvas[data-city-canvas]');expect(stage).to_have_attribute('data-city-mode','world',timeout=120000);travel(page,'skills');wait_npc(page,'academy-east','hd')
 first=next(n for n in rows(cv) if n['id']=='academy-east')
 page.wait_for_function("""z=>{const n=JSON.parse(document.querySelector('canvas[data-city-canvas]').dataset.pedestrians).find(n=>n.id==='academy-east');return n&&n.representation==='hd'&&n.motion==='Walk'&&Math.abs(n.z-z)>.2}""",arg=first['z'],timeout=90000)
 second=next(n for n in rows(cv) if n['id']=='academy-east');assert 60<=second['z']<=73;assert len(rows(cv))<=2;shot(page,'academy-resident-hd.png');assert not errors,errors;report['hd']={'start':first,'moved':second};page.close()
 (OUT/'residents.json').write_text(json.dumps(report,indent=2));print('Actual five new Lite district residents, contextual workshop T, no extra reward, HD academy walk',report['hd'],flush=True);b.close()
