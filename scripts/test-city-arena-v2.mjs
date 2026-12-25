import assert from "node:assert/strict";
import { arenaRules, arenaSite, createArena, emptyArenaRunStats, arenaPulseAccuracy } from "../src/components/cityArenaV2.ts";

const center = { x: arenaSite.x, z: arenaSite.z };
const advance = (arena, duration, x = center.x, z = center.z, input = {}) => {
  for (let t = 0; t < duration - .00001 && arena.state.active; t += .04) {
    arena.update(Math.min(.04, duration - t), x, z, input);
  }
};

{
  const one = createArena({ seed: 11 }), two = createArena({ seed: 11 }), other = createArena({ seed: 12 });
  assert.equal(one.state.status, "idle");
  assert.equal(one.pulse(center.x, center.z), false);
  one.start(); two.start(); other.start();
  assert.deepEqual(one.bots, two.bots);
  assert.notDeepEqual(one.bots.map(b => [b.x, b.z]), other.bots.map(b => [b.x, b.z]));
  assert.equal(one.state.wave, 1);
  assert.equal(one.bots.length, 5);
  assert.equal(one.state.energy, 100);
  assert.equal(one.state.pulseReady, true);
  assert.equal(one.bots.every(b => b.intent === "spawn" && b.timer > 0), true);
  assert.equal(new Set(one.bots.map(b => b.kind)).size, 3);
  for (const b of one.bots) assert.ok(Math.hypot(b.x-center.x,b.z-center.z)>9);
  // No attack on the starting frame, even if a player visits a spawn.
  advance(one, .2, one.bots[0].x, one.bots[0].z);
  assert.equal(one.state.energy, 100);
  console.log("PASS: seeded spawn, readable grace, original API");
}
{
  const a = createArena();
  a.start();
  const before = a.state.stamina;
  assert.equal(a.pulse(center.x, center.z), true);
  assert.equal(a.state.stamina, before - arenaRules.pulseCost);
  assert.equal(a.state.pulseReady, false);
  assert.equal(a.pulse(center.x, center.z), false);
  assert.equal(a.state.lastEvent, "pulse_empty");
  advance(a, 1.04);
  assert.equal(a.state.pulseReady, true);
  const b = a.bots.find(b => b.kind === "buffer");
  assert.equal(b.hp, 2);
  assert.equal(a.pulse(b.x, b.z), true);
  assert.equal(b.hp, 1);
  assert.equal(b.alive, true);
  assert.equal(b.intent, "recovery");
  advance(a, 1);
  assert.equal(a.pulse(b.x, b.z), true);
  assert.equal(b.alive, false);
  assert.equal(b.intent, "disabled");
  assert.ok(a.state.score >= 50);
  assert.equal(a.dodge(), true);
  assert.equal(a.dodge(), false);
  assert.equal(a.speedMultiplier(false), 1.65);
  advance(a, 1.6);
  assert.equal(a.state.dodgeReady, true);
  assert.equal(a.speedMultiplier(false), 1);
  console.log("PASS: stamina, cooldown, two-stage glitch, dodge");
}
{
  const a = createArena({ seed: 177 });
  a.start();
  const b = a.bots.find(b => b.kind === "runner");
  // Stand inside its approach zone but not its collision zone.
  const angle = Math.atan2(b.z-center.z,b.x-center.x);
  const x = b.x - Math.cos(angle)*3.8, z = b.z-Math.sin(angle)*3.8;
  advance(a, b.timer+.04, x,z);
  assert.equal(b.intent,"warning");
  const energy = a.state.energy, locked = [b.targetX,b.targetZ];
  advance(a,.24,x-.5,z-.7);
  assert.equal(b.intent,"warning");
  assert.deepEqual([b.targetX,b.targetZ],locked);
  assert.equal(a.state.energy,energy);
  console.log("PASS: warning phase and runner fixed telegraph");
}
for(const difficulty of ["standard", "relaxed"]) {
  const a = createArena({ seed: 2026, difficulty, bestScore: 12 });
  a.start();
  // Simulate a reproducible player controller: stay mobile, move toward
  // the nearest live glitch and clear digital errors in range. No mutation
  // of engine internals; normal-speed position updates drive the arena.
  let x = center.x, z = center.z, maxTime = 160, observedKinds = new Set(), intermission = false, shieldCollected = false;
  const step = .04;
  for (let t=0;t<maxTime && a.state.active;t+=step) {
    const live=a.bots.filter(b=>b.alive);
    for(const b of live) observedKinds.add(b.kind);
    let target;
    if(a.state.phase==="intermission") {
      intermission=true;
      target=a.pickups.find(p=>p.active&&p.kind==="shield") ?? center;
    } else if(a.state.energy<60) {
      target=a.pickups.find(p=>p.active&&p.kind==="energy");
    }
    if(!target) target=live.slice().sort((b,c)=>Math.hypot(b.x-x,b.z-z)-Math.hypot(c.x-x,c.z-z))[0] ?? center;
    const dx=target.x-x,dz=target.z-z,d=Math.hypot(dx,dz);
    if(live.some(b=>Math.hypot(b.x-x,b.z-z)<=arenaRules.pulseRadius)&&a.state.pulseReady) a.pulse(x,z);
    if(live.some(b=>b.intent==="dash"&&Math.hypot(b.x-x,b.z-z)<2.5)&&a.state.dodgeReady) a.dodge();
    if(d>.001) {
      const movement=Math.min(d,3.3*step*a.speedMultiplier(false));
      x+=dx/d*movement; z+=dz/d*movement;
      const r=Math.hypot(x-center.x,z-center.z), safe=a.radius-.7;
      if(r>safe){x=center.x+(x-center.x)/r*safe;z=center.z+(z-center.z)/r*safe;}
    }
    a.update(step,x,z);
    if(a.state.shield>0) shieldCollected=true;
  }
  assert.equal(a.state.status,"won");
  assert.equal(shieldCollected,true);
  assert.equal(intermission,true);
  assert.equal(observedKinds.size,4);
  const result = a.result;
  assert.ok(result && result.score > 12);
  assert.equal(result.status,"won");
  assert.equal(result.clearedWaves,3);
  assert.equal(result.stats.clearedWaves,3);
  assert.equal(result.stats.glitchesCleared,21);
  assert(result.stats.pulses>=result.stats.effectivePulses&&result.stats.effectivePulses>0);
  assert(result.stats.buffersUnlocked>0&&result.stats.pickups>0);
  assert(Object.isFrozen(result.stats));
  assert(arenaPulseAccuracy(result.stats)>0);
  assert.equal(result.bestScore,result.score);
  assert.ok(result.elapsed<160);
  assert.equal(a.pulse(x,z),false);
  assert.equal(a.dodge(),false);
  a.restart();
  assert.equal(a.state.status,"playing");
  assert.equal(a.state.score,0);
  assert.deepEqual(a.state.stats,emptyArenaRunStats);
  assert.equal(a.state.bestScore,result.score);
  assert.equal(a.result,null);
  a.stop();
  assert.equal(a.state.status,"idle");
  assert.equal(a.state.bestScore,result.score);
  console.log("PASS: full three-wave victory by actual-position simulator, result and restart", result);
}
{
  const a=createArena({bestScore:1000});
  a.start();
  const e=a.state.energy;
  a.update(Number.NaN,center.x,center.z);
  a.update(0,center.x,center.z);
  assert.equal(a.state.energy,e);
  const x=center.x+arenaSite.radius+3,z=center.z;
  // The ring warns before imposing energy penalties.
  advance(a,.2,x,z);
  assert.equal(a.state.ringWarning,true);
  assert.equal(a.state.energy,100);
  for(let i=0;i<1200&&a.state.active;i++) a.update(.04,x,z);
  assert.equal(a.state.status,"lost");
  assert.equal(a.state.energy,0);
  assert.equal(a.result?.status,"lost");
  assert(a.result.stats.damageEvents>0);
  assert.equal(arenaPulseAccuracy(a.result.stats),null);
  assert.equal(a.result?.bestScore,1000);
  a.stop();
  assert.equal(a.state.active,false);
  assert.equal(a.bots.length,0);
  assert.equal(a.pickups.length,0);
  console.log("PASS: safe invalid inputs, ring warning, explicit loss and exit");
}
console.log("All arena V2 checks passed.");
