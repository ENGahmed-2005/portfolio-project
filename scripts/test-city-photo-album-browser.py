from playwright.sync_api import sync_playwright,expect
from PIL import Image
from pathlib import Path
import os,json,hashlib,base64
BASE=os.environ["CITY_BASE"];OUT=Path(os.environ["CITY_QA_DIR"]);OUT.mkdir(parents=True,exist_ok=True)
ARGS=["--no-sandbox","--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--mute-audio"]
def state(cv):
 return cv.evaluate("""c=>{const d=c.dataset;return{x:+d.playerX,z:+d.playerZ,travel:+d.travelDistance,epoch:d.travelEpoch,mode:d.playerMode,light:d.lightMode,confirmed:d.photoConfirmed}}""")
def open_world(page):
 page.goto(BASE+"/ar/",wait_until="domcontentloaded");page.locator('[data-city-start="lite"]').click();stage=page.locator(".city-stage");expect(stage).to_have_attribute("data-city-mode","world",timeout=120000);return stage,page.locator("canvas[data-city-canvas]")
def capture(page):
 page.locator("[data-photo-save-album]").click(timeout=60000)
 expect(page.locator(".cph-message")).to_contain_text("حُفظت لقطة PNG",timeout=120000)
 expect(page.locator("[data-photo-save-album]")).to_be_enabled()
def screenshot(page,name):page.screenshot(path=str(OUT/name),timeout=90000)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path="/tmp/chromium",headless=True,args=ARGS);ctx=b.new_context(viewport={"width":1280,"height":900},device_scale_factor=1,reduced_motion="reduce",accept_downloads=True)
 page=ctx.new_page();page.set_default_timeout(60000);errs=[];req=[];page.on("pageerror",lambda e:errs.append(str(e)));page.on("request",lambda r:req.append(r.url))
 stage,cv=open_world(page)
 page.locator('[data-scenery="coast"]').click();expect(cv).to_have_attribute("data-player-x","-122.00")
 origin=state(cv);progress=page.evaluate("localStorage.getItem('amk-city-progress-v2')")
 page.locator("[data-city-photo-toggle]").click();expect(cv).to_have_attribute("data-photo-mode","yes")
 expect(cv).to_have_attribute("data-photo-confirmed","true")
 # The original download is still an explicit direct PNG and does not add
 # an album entry; no behavior change to the existing photo capture.
 with page.expect_download(timeout=90000) as direct:page.locator("[data-photo-capture]").click()
 direct.value.save_as(OUT/"direct-original.png");original_png=Image.open(OUT/"direct-original.png");original_png.load();assert original_png.format=="PNG"
 page.locator("[data-photo-album-open]").click();expect(page.locator(".city-album-empty")).to_be_visible();page.locator("[data-album-close]").click()
 # First real frame offline, no network needed after the world and its controls loaded.
 before_offline=len(req);ctx.set_offline(True);page.wait_for_function('!navigator.onLine');capture(page);expect(cv).to_have_attribute('data-photo-capture-phase','ready')
 page.locator("[data-photo-light]").click();expect(cv).to_have_attribute("data-light-mode","sunset");capture(page)
 # Four additional real frames (same local browser only) exercise the exact six-slot cap.
 for i in range(4):
  page.locator('[data-photo-axis="yaw"]').fill(str(-60+i*30));capture(page)
 page.locator("[data-photo-save-album]").click();expect(page.locator(".cph-message")).to_contain_text("الألبوم ممتلئ",timeout=120000)
 page.locator("[data-photo-album-open]").click()
 album=page.locator("[data-city-photo-album]");expect(album).to_be_visible();expect(album.locator(".city-album-card")).to_have_count(6,timeout=60000)
 expect(album.locator(".city-album-count")).to_contain_text("6/6")
 expect(album.locator("img").first).to_be_visible();page.wait_for_function("()=>Array.from(document.querySelectorAll('.city-album-card img')).every(i=>i.complete&&i.naturalWidth>0)")
 labels=album.locator(".city-album-meta strong").all_text_contents();assert all("شاطئ المتوسط" in x for x in labels),labels
 screenshot(page,"album-offline-six.png");assert not page.evaluate("navigator.onLine")
 ids=album.locator(".city-album-card").evaluate_all("els=>els.map(e=>e.dataset.albumId)")
 # Download original saved image, verify it decodes, and compare bytes to blob URL.
 first=album.locator(".city-album-card").first
 blob_hash=first.locator("img").evaluate("""async e=>{const bytes=await (await fetch(e.src)).arrayBuffer();return [...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(n=>n.toString(16).padStart(2,'0')).join('')}""")
 with page.expect_download(timeout=90000) as download:first.locator("[data-album-download]").click()
 out=OUT/"album-real-export.png";download.value.save_as(out);assert hashlib.sha256(out.read_bytes()).hexdigest()==blob_hash
 im=Image.open(out);im.load();assert im.format=="PNG" and im.size==tuple(cv.evaluate("c=>[c.width,c.height]"))
 # Delete is explicit two-step; cancel leaves all entries. One chosen deletion only.
 first.locator("[data-album-delete]").click();first.get_by_role("button",name="إلغاء",exact=True).click();expect(album.locator(".city-album-card")).to_have_count(6)
 first.locator("[data-album-delete]").click();first.locator("[data-album-confirm-delete]").click();expect(album.locator(".city-album-card")).to_have_count(5)
 after_ids=album.locator(".city-album-card").evaluate_all("els=>els.map(e=>e.dataset.albumId)");assert set(after_ids)==set(ids[1:])
 screenshot(page,"album-after-delete.png");assert not page.evaluate("navigator.onLine")
 page.keyboard.press("Escape");expect(album).to_have_count(0);expect(cv).to_have_attribute("data-photo-mode","yes")
 final=state(cv);assert all(final[k]==origin[k] for k in ["x","z","travel","epoch","mode"])
 assert page.evaluate("localStorage.getItem('amk-city-progress-v2')")==progress
 page.locator("[data-photo-close]").click()
 assert not page.evaluate("navigator.onLine");assert not any("/_next/static/" in u or "/media/" in u or "/api/" in u for u in req[before_offline:]),req[before_offline:];ctx.set_offline(False);page.reload(wait_until="domcontentloaded");page.locator('[data-city-start="lite"]').click();expect(stage).to_have_attribute("data-city-mode","world",timeout=120000)
 page.locator("[data-city-photo-toggle]").click();page.locator("[data-photo-album-open]").click();expect(album.locator(".city-album-card")).to_have_count(5)
 reloaded=album.locator(".city-album-card").evaluate_all("els=>els.map(e=>e.dataset.albumId)");assert set(reloaded)==set(after_ids)
 screenshot(page,"album-reload.png");assert not errs,errs
 # Mobile independent session: controls accessible, actual blank album overlay fits viewport.
 mobile=b.new_page(viewport={"width":390,"height":844},device_scale_factor=1,has_touch=True,is_mobile=True,reduced_motion="reduce");ms,mc=open_world(mobile);mobile.locator("[data-city-photo-toggle]").tap();mobile.locator("[data-photo-album-open]").tap();ma=mobile.locator("[data-city-photo-album]");expect(ma).to_be_visible();expect(ma.locator(".city-album-empty")).to_be_visible()
 assert ma.evaluate("e=>e.scrollWidth<=e.clientWidth+1 && e.getBoundingClientRect().width<=innerWidth")
 screenshot(mobile,"album-mobile-empty.png");mobile.close()
 assert not any("/models/" in u for u in req)
 report={"directDownloadNoImplicitSave":True,"saved":6,"fullRejected":True,"deletedOne":True,"persistedAfterReload":len(reloaded),"offlineCapture":True,"exactDownloadedHash":blob_hash,"pngDimensions":im.size,"original":origin,"after":final,"pageErrors":errs,"mobileFits":True}
 (OUT/"album.json").write_text(json.dumps(report,indent=2));print(json.dumps(report),flush=True);b.close()
