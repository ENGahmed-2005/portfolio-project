const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-keyboard-layout-'));
try{
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/lib/cityKeyboard.ts','--module','commonjs','--target','es2020','--outDir',dir,'--skipLibCheck']);
 const {cityGameKey,cityMovement}=require(path.join(dir,'cityKeyboard.js'));
 for(const [code,key,want] of [['KeyW','ص','w'],['KeyA','ش','a'],['KeyS','س','s'],['KeyD','ي','d'],['KeyF','ب','f'],['KeyE','ث','e'],['KeyH','ا','h'],['ShiftRight','Shift','Shift'],['Space',' ',' '],['ArrowLeft','ArrowLeft','ArrowLeft']])assert.equal(cityGameKey({code,key}),want);
 assert.equal(cityGameKey({key:'F'}),'f');assert.equal(cityMovement[cityGameKey({code:'KeyW',key:'ص'})],'up');assert.equal(cityMovement[cityGameKey({code:'KeyD',key:'ي'})],'right');
 console.log('Physical Arabic-layout WASD/F/E/H, shift, space and key-only fallbacks passed.');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
