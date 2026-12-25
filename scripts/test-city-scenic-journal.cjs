const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-journal-'));
try{
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/lib/cityScenicJournal.ts','--module','commonjs','--target','es2020','--outDir',dir,'--skipLibCheck']);
 const j=require(path.join(dir,'cityScenicJournal.js'));
 const start={x:0,z:0,epoch:2,distance:10,walking:true},goal={x:10,z:0};
 const leg=j.beginJournalLeg('commons',goal,start),finish={...start,x:9,distance:19};
 assert.equal(j.journalDestinations.length,9);
 assert.equal(j.finishJournalLeg(leg,'commons',finish,true),'commons');
 assert.equal(j.beginJournalLeg('memory',goal,start),null);
 assert.equal(j.beginJournalLeg('commons',goal,{...start,x:9}),null);
 assert.equal(j.beginJournalLeg('commons',goal,{...start,epoch:NaN}),null);
 assert.equal(j.finishJournalLeg(leg,'commons',{...finish,epoch:3},true),null);
 assert.equal(j.finishJournalLeg(leg,'commons',{...finish,walking:false},true),null);
 assert.equal(j.finishJournalLeg(leg,'commons',{...finish,distance:12},true),null);
 assert.equal(j.finishJournalLeg(leg,'commons',{...finish,x:5},true),null);
 assert.equal(j.finishJournalLeg(leg,'market',finish,true),null);
 assert.equal(j.finishJournalLeg(leg,'commons',finish,false),null);
 assert.equal(j.finishJournalLeg(null,'commons',finish,true),null);
 assert.deepEqual(j.normalizeJournal(['commons','memory','commons',null,3,'coast','admin']),['commons','coast']);
 assert.deepEqual(j.normalizeJournal({}),[]);
 console.log('Nine ordinary destinations, actual travel, same epoch, finish on foot, no quick/near/cancel/invalid arrival, deduplication and memory exclusion pass.');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
