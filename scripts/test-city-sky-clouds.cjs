const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-sky-'));
try{
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/lib/citySkyClouds.ts','--module','commonjs','--target','es2020','--outDir',dir,'--skipLibCheck']);const {coastalCloud}=require(path.join(dir,'citySkyClouds.js'));
 let visible=0,opaque=0,total=0;
 for(let y=0;y<192;y++)for(let x=0;x<384;x++){const u=x/384,v=y/192,f=coastalCloud(u,v);assert(f.opacity>=0&&f.opacity<=.86&&f.light>=0&&f.light<=1);assert(Math.abs(f.opacity-coastalCloud(u+1,v).opacity)<1e-8);if(v>=.13&&v<=.495){total++;if(f.opacity>.08)visible++;if(f.opacity>.60)opaque++}else assert.equal(f.opacity,0)}
 assert(visible/total>.08&&visible/total<.75);assert(opaque/total<.25);
 console.log('Periodic day cloud field; visible coverage',visible/total,'dense coverage',opaque/total,'transparent poles/horizon.');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
