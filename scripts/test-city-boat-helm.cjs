const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process'),T=require('three');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'amk-helm-'));
try{
 execFileSync(process.execPath,['node_modules/typescript/bin/tsc','src/components/cityBoatHelm.ts','src/components/cityLocalAvatar.ts','--module','nodenext','--moduleResolution','nodenext','--target','es2022','--outDir',dir,'--skipLibCheck'],{stdio:'inherit'});
 fs.symlinkSync(path.resolve('node_modules'),path.join(dir,'node_modules'),'dir');
 const {alignHelmOperator,helmWheelStep,helmDeckAnchor,createHelmGrip}=require(path.join(dir,'components/cityBoatHelm.js'));
 const {createLocalAvatar}=require(path.join(dir,'components/cityLocalAvatar.js'));
 const hull=new T.Group(),person=new T.Group();const wheelMount=new T.Group(),wheel=new T.Group();hull.add(wheelMount);wheelMount.position.set(0,1.52,.105);wheelMount.rotation.x=-.32;wheelMount.add(wheel);
 const v=createLocalAvatar();person.add(v.root);
 const grip=createHelmGrip(v.arms.map((upper,i)=>{const end=new T.Object3D();end.position.set(0,-.273,-.003);v.elbows[i].add(end);return {upper,lower:v.elbows[i],end,side:i===0?-1:1}}));
 const base=[...v.arms,...v.elbows].map(a=>a.quaternion.clone());
 let worst=0;
 for(const heading of [-Math.PI,0,1.8,Math.PI*2])for(const tilt of [-.04,0,.04])for(const steering of [-.4,0,.4]){
  hull.position.set(-155,.1,55);hull.rotation.set(tilt,heading,tilt*.8);wheel.rotation.z=steering;
  alignHelmOperator(person,hull);
  assert(hull.worldToLocal(person.getWorldPosition(new T.Vector3())).distanceTo(helmDeckAnchor)<1e-9);
  const orientation=hull.quaternion.clone().invert().multiply(person.quaternion);
  assert(orientation.angleTo(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),Math.PI))<1e-6);
  const errors=grip.apply(wheel);worst=Math.max(worst,...errors);
  assert(errors.every(e=>Number.isFinite(e)&&e<.055),errors);
  grip.restore();[...v.arms,...v.elbows].forEach((a,i)=>assert(a.quaternion.angleTo(base[i])<1e-6));
 }
 let a=0;for(let i=0;i<30;i++)a=helmWheelStep(a,1,1+.04,.04);assert(a>.30&&a<=.40);
 for(let i=0;i<30;i++)a=helmWheelStep(a,1,1,.04);assert(Math.abs(a)<.001);
 assert(helmWheelStep(0,Math.PI-.01,-Math.PI+.01,.04)>0);assert(helmWheelStep(0,0,-1,.04)<0);
 assert.equal(helmWheelStep(0,NaN,0,.04),0);
 console.log('Hull/feet frame and visual wheel across angles, local actual rig hand error maximum',worst,'m; restore, wrap, spring return pass.');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
