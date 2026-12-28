const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-pern-snippets-'));
(async()=>{try{
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/lib/cityPernSnippet.ts','src/lib/cityPernLab.ts','--module','nodenext','--moduleResolution','nodenext','--target','es2022','--outDir',dir,'--skipLibCheck'],{stdio:'inherit'});
 const {pernRequestSnippet,PERN_EXAMPLE_BASE}=require(path.join(dir,'cityPernSnippet.js')),{initialRequest,requestBody,queryString}=require(path.join(dir,'cityPernLab.js'));
 const AsyncFunction=Object.getPrototypeOf(async function(){}).constructor;
 const requests=[
  {...initialRequest,q:"  olive & citrus  ",filterCategory:"home",sort:"priceAsc",page:"2",limit:"1"},
  {...initialRequest,method:"POST",name:"Demo \"olive\" O'Brien",price:"14.50",stock:"6",category:"food"},
  {...initialRequest,method:"PATCH",resource:"item",id:4,stock:"9"},
  {...initialRequest,method:"DELETE",resource:"item",id:4},
 ];
 for(const [i,r] of requests.entries()){
  const body=requestBody(r),route="/api/products"+(r.resource==="item"?"/"+r.id:"")+queryString(r),status=i===3?204:i===1?201:200;
  let sent,logged,jsonCalls=0;
  const fetchCode=pernRequestSnippet(r,"fetch");
  await new AsyncFunction('fetch','console',fetchCode)(async(url,o)=>{sent={url,o};return {status,ok:true,json:async()=>{jsonCalls++;return {fictional:true}}}},{log:(...v)=>logged=v});
  assert.equal(sent.url,PERN_EXAMPLE_BASE+route);assert.equal(sent.o.method,r.method);assert.deepEqual(sent.o.body===undefined?null:JSON.parse(sent.o.body),body);
  assert.equal(jsonCalls,status===204?0:1);assert.deepEqual(logged,[status,status===204?null:{fictional:true}]);
  const axiosCode=pernRequestSnippet(r,"axios").replace('import axios from "axios";','');
  await new AsyncFunction('axios','console',axiosCode)({request:async o=>{sent=o;assert.equal(o.validateStatus(400),true);return {status,data:{fictional:true}}}},{log:(...v)=>logged=v});
  assert.equal(sent.baseURL,PERN_EXAMPLE_BASE);assert.equal(sent.url,route);assert.equal(sent.method,r.method);assert.deepEqual(sent.data??null,body);assert.deepEqual(logged,[status,status===204?null:{fictional:true}]);
  const curl=pernRequestSnippet(r,'curl');const cmd=curl.split('\n').slice(1).join('\n').replaceAll('\\\n',' ');
  // Parse the authored POSIX argument quoting without executing curl.
  const argv=JSON.parse(execFileSync('python',['-c','import shlex,json,sys;print(json.dumps(shlex.split(sys.argv[1])))',cmd],{encoding:'utf8'}));
  assert.equal(argv[0],'curl');assert.equal(argv[argv.indexOf('--request')+1],r.method);assert.equal(argv[argv.indexOf('--url')+1],PERN_EXAMPLE_BASE+route);assert.deepEqual(argv.includes('--data-raw')?JSON.parse(argv[argv.indexOf('--data-raw')+1]):null,body);
 }
 let statusLogged;await assert.rejects(new AsyncFunction('fetch','console',pernRequestSnippet(initialRequest,'fetch'))(async()=>({status:404,ok:false,json:async()=>({error:"PRODUCT_NOT_FOUND"})}),{log:(s)=>statusLogged=s}),/HTTP 404/);assert.equal(statusLogged,404);
 console.log('PASS four matching simulated forms, fetch/Axios mock-only execution, POSIX escaped curl arguments, JSON 204 and 404 handling; zero network');
}finally{fs.rmSync(dir,{recursive:true,force:true})}})().catch(e=>{console.error(e);process.exitCode=1});
