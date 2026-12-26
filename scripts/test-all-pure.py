from pathlib import Path
import subprocess,json,time,os,concurrent.futures
out=Path(os.environ.get('CITY_QA_DIR','../qa-all-pure'));out.mkdir(parents=True,exist_ok=True)
files=sorted([*Path('scripts').glob('test-*.cjs'),*Path('scripts').glob('test-*.mjs')]);assert files
# Two CPU workers, no network or browser, individual timeout and log.
def run(path):
 start=time.monotonic();cmd=['node','--experimental-strip-types','--experimental-specifier-resolution=node',str(path)]
 try:
  proc=subprocess.run(cmd,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=120,text=True);rc=proc.returncode;log=proc.stdout
 except subprocess.TimeoutExpired as e:rc=124;log=(e.stdout or b'').decode(errors='replace') if isinstance(e.stdout,bytes) else str(e.stdout or '')
 (out/(path.name+'.log')).write_text(log)
 result={'file':str(path),'rc':rc,'seconds':round(time.monotonic()-start,2)}
 print(('PASS' if rc==0 else 'FAIL'),path.name,result['seconds'],flush=True)
 return result
with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:results=list(pool.map(run,files))
(out/'all-pure-results.json').write_text(json.dumps(results,indent=2));fails=[r for r in results if r['rc']];print('PURE TOTAL',len(results),'PASS',len(results)-len(fails),'FAIL',len(fails),flush=True);print(json.dumps(fails),flush=True);raise SystemExit(1 if fails else 0)
