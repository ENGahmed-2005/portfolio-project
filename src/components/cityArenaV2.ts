/**
 * Fictional programming survival: players clear abstract software glitches.
 * No human adversaries or real weapons. The simulation has no DOM, audio,
 * network or persistence side effects. Rendering and accessibility cues are
 * the caller's responsibility; the city itself remains an optional quiet tour.
 */
export const arenaSite = { x: 98, z: 154, radius: 13 } as const;

export type ArenaDifficulty = "standard" | "relaxed";
export type ArenaStatus = "idle" | "playing" | "won" | "lost";
export type ArenaPhase = "idle" | "wave" | "intermission" | "finished";
export type GlitchKind = "tracker" | "runner" | "buffer" | "orbiter";
export type GlitchIntent = "spawn" | "track" | "warning" | "dash" | "recovery" | "disabled";
export type PickupKind = "energy" | "stamina" | "shield";
export type ArenaEvent =
  | "start" | "wave_start" | "wave_clear" | "pulse_clear" | "pulse_empty" | "buffer_unlocked"
  | "damage" | "shield_block" | "dodge" | "pickup_energy" | "pickup_stamina" | "pickup_shield"
  | "won" | "lost";

export type ArenaRunStats=Readonly<{
  pulses:number;effectivePulses:number;glitchesCleared:number;buffersUnlocked:number;
  dodges:number;pickups:number;damageEvents:number;shieldBlocks:number;clearedWaves:number;
}>;
export const emptyArenaRunStats:ArenaRunStats=Object.freeze({pulses:0,effectivePulses:0,glitchesCleared:0,buffersUnlocked:0,dodges:0,pickups:0,damageEvents:0,shieldBlocks:0,clearedWaves:0});
export const arenaPulseAccuracy=(s:ArenaRunStats)=>s.pulses?Math.round(s.effectivePulses/s.pulses*100):null;
export type ArenaSnapshot = {
  // Original arena fields, unchanged.
  active: boolean;
  wave: number;
  energy: number;
  remaining: number;
  score: number;
  status: ArenaStatus;
  pulseReady: boolean;
  // Optional HUD details.
  phase: ArenaPhase;
  stamina: number;
  pulseCooldown: number;
  dodgeReady: boolean;
  dodgeCooldown: number;
  dodgeTime: number;
  shield: number;
  recovery: number;
  intermission: number;
  elapsed: number;
  ringWarning: boolean;
  warningCount: number;
  lastEvent: ArenaEvent | null;
  eventSerial: number;
  bestScore: number;
  difficulty: ArenaDifficulty;
  stats: ArenaRunStats;
};

export type Glitch = {
  // Original renderer fields, unchanged.
  id: number; x: number; z: number; alive: boolean; phase: number;
  kind: GlitchKind;
  hp: number; maxHp: number;
  intent: GlitchIntent;
  timer: number;
  targetX: number;
  targetZ: number;
  hitInDash: boolean;
};

export type ArenaPickup = { id: number; x: number; z: number; kind: PickupKind; active: boolean };
export type ArenaResult = Readonly<{
  status: "won" | "lost"; score: number; bestScore: number; previousBest: number;
  clearedWaves: number; elapsed: number; difficulty: ArenaDifficulty; seed: number; stats: ArenaRunStats;
}>;
export type ArenaInput = { sprinting?: boolean };
export type ArenaOptions = { seed?: number; difficulty?: ArenaDifficulty; bestScore?: number };

const MAX_ENERGY = 100;
const MAX_STAMINA = 100;
const PULSE_COST = 16;
const PULSE_DURATION = .85;
const DODGE_COST = 27;
const DODGE_DURATION = .40;
const DODGE_COOLDOWN = 1.45;
const PICKUP_RADIUS = 1.2;
const WAVE_COUNTS = [5, 7, 9] as const;
const MIN_RADIUS = 6.5;
const TAU = Math.PI * 2;
const DEFAULT_SEED = 0x41504d4b;
const WAVE_TRANSITION = 2.8;
export const arenaRules = Object.freeze({
  maxEnergy: MAX_ENERGY, maxStamina: MAX_STAMINA, waves: WAVE_COUNTS.length,
  maxBots: WAVE_COUNTS[2], pulseRadius: 4.4, pulseCost: PULSE_COST,
  pulseCooldown: PULSE_DURATION, dodgeCost: DODGE_COST, dodgeDuration: DODGE_DURATION,
  dodgeCooldown: DODGE_COOLDOWN, minRadius: MIN_RADIUS,
});

export const initialArena: ArenaSnapshot = {
  active: false, wave: 1, energy: MAX_ENERGY, remaining: 0, score: 0, status: "idle", pulseReady: true,
  phase: "idle", stamina: MAX_STAMINA, pulseCooldown: 0, dodgeReady: false, dodgeCooldown: 0,
  dodgeTime: 0, shield: 0, recovery: 0, intermission: 0, elapsed: 0, ringWarning: false,
  warningCount: 0, lastEvent: null, eventSerial: 0, bestScore: 0, difficulty: "standard", stats: emptyArenaRunStats,
};

const clamp = (x: number, low: number, high: number) => Math.min(high, Math.max(low, x));
const initialBest = (n: number | undefined) => Number.isFinite(n) ? clamp(Math.floor(n!), 0, 1_000_000) : 0;
const normalizeSeed = (seed: number | undefined) => Number.isFinite(seed) ? (seed! >>> 0) || DEFAULT_SEED : DEFAULT_SEED;

const kindSequence: readonly GlitchKind[][] = [
  ["tracker", "tracker", "runner", "tracker", "buffer"],
  ["tracker", "runner", "buffer", "orbiter", "tracker", "runner", "buffer"],
  ["runner", "buffer", "orbiter", "tracker", "runner", "buffer", "orbiter", "tracker", "runner"],
];
const stats: Record<GlitchKind, { range: number; warning: number; damage: number; recovery: number; speed: number; hp: number; score: number }> = {
  tracker: { range: 1.6, warning: .65, damage: 10, recovery: 1.10, speed: 1.25, hp: 1, score: 25 },
  runner:  { range: 4.8, warning: .82, damage: 12, recovery: 1.40, speed: 1.65, hp: 1, score: 35 },
  buffer:  { range: 1.8, warning: .88, damage: 14, recovery: 1.40, speed: .82, hp: 2, score: 50 },
  orbiter: { range: 2.8, warning: .95, damage: 9, recovery: 1.20, speed: 1.15, hp: 1, score: 40 },
};

/** Renderer-safe instance. Must be restarted explicitly; never stores browser data. */
export function createArena(options: ArenaOptions = {}) {
  const seed = normalizeSeed(options.seed);
  const difficulty = options.difficulty === "relaxed" ? "relaxed" : "standard";
  const relaxed = difficulty === "relaxed";
  let best = initialBest(options.bestScore);
  let previousBest = best;
  let rng = seed;
  let state: ArenaSnapshot = { ...initialArena, bestScore: best, difficulty };
  let bots: Glitch[] = [];
  let pickups: ArenaPickup[] = [];
  let lastResult: ArenaResult | null = null;
  let waveClock = 0;
  let outsideClock = 0;
  let lastX = arenaSite.x as number;
  let lastZ = arenaSite.z as number;
  let pickupSequence = 0;
  let clearedWaves = 0;

  // Xorshift32. Fixed seeds produce the same placement; no Math.random or time.
  function random() {
    rng ^= rng << 13; rng ^= rng >>> 17; rng ^= rng << 5;
    return (rng >>> 0) / 0x1_0000_0000;
  }

  function countStats(delta:Partial<Record<keyof ArenaRunStats,number>>){
    const next={...state.stats};for(const key of Object.keys(delta) as (keyof ArenaRunStats)[])next[key]+=delta[key]??0;
    state.stats=Object.freeze(next);
  }
  function event(next: ArenaEvent) { state.lastEvent = next; state.eventSerial++; }
  function currentRadius() {
    const begin = relaxed ? 45 : 31;
    const shrinkRate = relaxed ? .035 : .06;
    return Math.max(MIN_RADIUS, arenaSite.radius - Math.max(0, waveClock - begin) * shrinkRate);
  }
  function updateReadiness() {
    state.pulseReady = state.active && state.phase === "wave" && state.pulseCooldown <= 0 && state.stamina >= PULSE_COST;
    state.dodgeReady = state.active && state.dodgeCooldown <= 0 && state.stamina >= DODGE_COST;
    state.warningCount = bots.reduce((count, b) => count + Number(b.alive && b.intent === "warning"), 0);
  }
  function addPickup(kind: PickupKind, x: number, z: number) {
    pickups.push({ id: pickupSequence++, kind, x, z, active: true });
  }
  function preparePickups(wave: number) {
    // One finite set per wave; no score for collecting and no respawn grinding.
    pickups = [];
    const items: PickupKind[] = wave === 1 ? ["energy", "stamina"] : ["energy", "shield", "stamina"];
    const base = random() * TAU;
    items.forEach((kind, i) => {
      const a = base + i / items.length * TAU;
      addPickup(kind, arenaSite.x + Math.cos(a) * 3.7, arenaSite.z + Math.sin(a) * 3.7);
    });
  }
  function spawn(wave: number, playerX: number, playerZ: number, initPickups = false) {
    const n = WAVE_COUNTS[wave - 1];
    const rotation = random() * TAU;
    bots = Array.from({ length: n }, (_, i) => {
      // Even spacing + a tiny seeded jitter. If the player stands near a planned
      // spawn, try the opposite side before activating the bot.
      const a = rotation + i / n * TAU + (random() - .5) * .09;
      const r = 10.3 + random() * .55;
      let x = arenaSite.x + Math.cos(a) * r;
      let z = arenaSite.z + Math.sin(a) * r;
      if (Math.hypot(playerX - x, playerZ - z) < 4.2) {
        x = arenaSite.x + Math.cos(a + Math.PI) * r;
        z = arenaSite.z + Math.sin(a + Math.PI) * r;
      }
      const kind = kindSequence[wave - 1][i];
      const hp = stats[kind].hp;
      return { id: i, x, z, alive: true, phase: i * .91, kind, hp, maxHp: hp,
        intent: "spawn", timer: 1.05 + i * .075, targetX: x, targetZ: z, hitInDash: false };
    });
    state.phase = "wave"; state.remaining = n; state.intermission = 0;
    state.ringWarning = false; waveClock = outsideClock = 0;
    if (initPickups) preparePickups(wave);
    event("wave_start");
    updateReadiness();
  }
  function finish(status: "won" | "lost") {
    if (state.status !== "playing") return;
    state.status = status; state.active = false; state.phase = "finished";
    if (status === "won") state.score += 180;
    best = Math.max(best, state.score);
    state.bestScore = best; state.ringWarning = false;
    event(status);
    lastResult = Object.freeze({
      status, score: state.score, bestScore: best, previousBest,
      clearedWaves, elapsed: Math.round(state.elapsed * 10) / 10, difficulty, seed, stats:state.stats,
    });
    updateReadiness();
  }
  function completeWave() {
    if (state.remaining !== 0 || state.phase !== "wave") return;
    clearedWaves = state.wave;
    countStats({clearedWaves:1});
    state.score += 70 * state.wave;
    if (state.wave >= WAVE_COUNTS.length) { finish("won"); return; }
    bots = [];
    state.wave++; state.phase = "intermission"; state.intermission = WAVE_TRANSITION;
    // Grace between waves: no automatic reset, but a guaranteed recharge.
    state.energy = Math.min(MAX_ENERGY, state.energy + 22);
    state.stamina = MAX_STAMINA;
    state.pulseCooldown = 0;
    state.recovery = Math.max(state.recovery, 1);
    waveClock = outsideClock = 0; state.ringWarning = false;
    preparePickups(state.wave);
    event("wave_clear");
    updateReadiness();
  }
  /** One hit at a time and a telegraphed wind-up keep clustered glitches fair. */
  function damage(amount: number) {
    if (state.recovery > 0 || state.dodgeTime > 0 || state.status !== "playing") return;
    if (state.shield > 0) { state.recovery = .28; countStats({shieldBlocks:1});event("shield_block"); return; }
    state.energy = Math.max(0, state.energy - amount * (relaxed ? .66 : 1));
    state.recovery = .58;
    countStats({damageEvents:1});event("damage");
    if (state.energy <= 0) finish("lost");
  }
  function collectAt(x: number, z: number) {
    for (const p of pickups) {
      if (!p.active || Math.hypot(x - p.x, z - p.z) > PICKUP_RADIUS) continue;
      // Full energy/stamina does not waste a recharge by walking over it.
      if (p.kind === "energy") {
        if (state.energy >= MAX_ENERGY - .01) continue;
        state.energy = Math.min(MAX_ENERGY, state.energy + 27); event("pickup_energy");
      } else if (p.kind === "stamina") {
        if (state.stamina >= MAX_STAMINA - .01) continue;
        state.stamina = Math.min(MAX_STAMINA, state.stamina + 45); event("pickup_stamina");
      } else {
        state.shield = Math.max(state.shield, 4.5); event("pickup_shield");
      }
      p.active = false;countStats({pickups:1});
    }
  }
  function moveTowards(b: Glitch, x: number, z: number, meters: number) {
    const dx = x - b.x, dz = z - b.z, d = Math.hypot(dx, dz);
    if (d < .001) return;
    const len = Math.min(d, meters);
    b.x += dx / d * len; b.z += dz / d * len;
  }
  function keepInArena(b: Glitch) {
    const dx = b.x - arenaSite.x, dz = b.z - arenaSite.z, d = Math.hypot(dx, dz);
    // Bots stay within the physical pad; the ring only constrains the player.
    const max = arenaSite.radius - .3;
    if (d > max) { b.x = arenaSite.x + dx / d * max; b.z = arenaSite.z + dz / d * max; }
  }
  function tickBot(b: Glitch, dt: number, x: number, z: number) {
    if (!b.alive) return;
    const s = stats[b.kind];
    const dist = Math.hypot(x - b.x, z - b.z);
    const speed = s.speed + (state.wave - 1) * .16;
    if (b.intent === "spawn") {
      b.timer -= dt;
      if (b.timer <= 0) { b.intent = "track"; b.timer = 0; }
    } else if (b.intent === "recovery") {
      b.timer -= dt;
      if (b.timer <= 0) { b.intent = "track"; b.timer = 0; }
    } else if (b.intent === "warning") {
      // Warning phase is stationary and visible. The runner commits to the
      // position where its warning began instead of tracking a dodging player.
      b.timer -= dt;
      if (b.timer <= 0) {
        if (b.kind === "runner") {
          b.intent = "dash"; b.timer = .65; b.hitInDash = false;
        } else {
          if (dist <= s.range + .4) damage(s.damage);
          b.intent = "recovery"; b.timer = s.recovery;
        }
      }
    } else if (b.intent === "dash") {
      b.timer -= dt;
      moveTowards(b, b.targetX, b.targetZ, (5.3 + .15 * state.wave) * dt);
      if (!b.hitInDash && Math.hypot(x - b.x, z - b.z) < 1.2) {
        b.hitInDash = true; damage(s.damage);
      }
      if (b.timer <= 0 || Math.hypot(b.targetX - b.x, b.targetZ - b.z) < .25) {
        b.intent = "recovery"; b.timer = s.recovery;
      }
    } else if (b.intent === "track") {
      if (dist < s.range) {
        b.intent = "warning"; b.timer = s.warning * (relaxed ? 1.35 : 1);
        b.targetX = x; b.targetZ = z;
      } else if (b.kind === "orbiter" && dist < 4.5) {
        // Circle toward a readable warning radius with a fixed handedness.
        const dx = x - b.x, dz = z - b.z, side = b.id % 2 ? 1 : -1;
        const tx = dx / dist * .62 - dz / dist * .78 * side;
        const tz = dz / dist * .62 + dx / dist * .78 * side;
        b.x += tx * speed * dt; b.z += tz * speed * dt;
      } else {
        moveTowards(b, x, z, speed * dt);
      }
    }
    keepInArena(b);
  }
  function tick(dt: number, x: number, z: number, sprinting: boolean) {
    if (!state.active) return;
    state.elapsed += dt;
    state.pulseCooldown = Math.max(0, state.pulseCooldown - dt);
    state.dodgeCooldown = Math.max(0, state.dodgeCooldown - dt);
    state.dodgeTime = Math.max(0, state.dodgeTime - dt);
    state.shield = Math.max(0, state.shield - dt);
    state.recovery = Math.max(0, state.recovery - dt);
    if (sprinting && state.stamina > .01 && state.dodgeTime <= 0) {
      state.stamina = Math.max(0, state.stamina - 17 * dt);
    } else {
      state.stamina = Math.min(MAX_STAMINA, state.stamina + (state.dodgeTime > 0 ? 4 : 19) * dt);
    }
    collectAt(x, z);
    if (state.phase === "intermission") {
      state.intermission = Math.max(0, state.intermission - dt);
      if (state.intermission <= 0) spawn(state.wave, x, z);
      return;
    }
    if (state.phase !== "wave") return;
    waveClock += dt;
    const distance = Math.hypot(x - arenaSite.x, z - arenaSite.z);
    state.ringWarning = distance > currentRadius() - .7;
    if (distance > currentRadius()) {
      outsideClock += dt;
      if (outsideClock > (relaxed ? 2.1 : 1.25)) {
        // Outside penalty is slow, visibly indicated and never stacks with
        // a bot hit in the same recovery window.
        damage(relaxed ? 5 : 7);
        outsideClock = relaxed ? 1.45 : .68;
      }
    } else outsideClock = 0;
    for (const b of bots) {
      if (!state.active) break;
      tickBot(b, dt, x, z);
    }
  }

  function start() {
    rng = seed;
    previousBest = best;
    state = { ...initialArena, active: true, status: "playing", phase: "wave", bestScore: best, difficulty };
    lastResult = null; pickups = []; pickupSequence = 0; clearedWaves = 0;
    lastX = arenaSite.x; lastZ = arenaSite.z; outsideClock = waveClock = 0;
    event("start"); spawn(1, lastX, lastZ, true);
  }
  function stop() {
    // Abort an unfinished run without granting or persisting a score.
    state = { ...initialArena, bestScore: best, difficulty };
    bots = []; pickups = []; outsideClock = waveClock = 0; lastResult = null;
    lastX = arenaSite.x; lastZ = arenaSite.z;
  }

  return {
    get state(): Readonly<ArenaSnapshot> { return state; },
    get bots(): readonly Glitch[] { return bots; },
    get pickups(): readonly ArenaPickup[] { return pickups; },
    get result() { return lastResult; },
    get radius() { return currentRadius(); },
    start, restart: start, stop,
    /**
     * A game loop supplies player position. Simulated dt is capped to avoid
     * frame skips/background resumes causing unfair damage. Sprint is optional;
     * if provided, the caller MUST also apply speedMultiplier().
     */
    update(dt: number, x: number, z: number, input: ArenaInput = {}) {
      if (!state.active || !Number.isFinite(dt) || dt <= 0 || !Number.isFinite(x) || !Number.isFinite(z)) return;
      const duration = Math.min(.25, dt);
      const steps = Math.ceil(duration / .04);
      const step = duration / steps;
      const moving = Math.hypot(x - lastX, z - lastZ) > .005;
      for (let i = 1; i <= steps && state.active; i++) {
        const fraction = i / steps;
        // Interpolate short motion over substeps, avoiding frame-rate tunneling.
        tick(step, lastX + (x - lastX) * fraction, lastZ + (z - lastZ) * fraction, Boolean(input.sprinting && moving));
      }
      lastX = x; lastZ = z; updateReadiness();
    },
    pulse(x: number, z: number) {
      if (!state.pulseReady || !Number.isFinite(x) || !Number.isFinite(z) || state.phase !== "wave") return false;
      state.stamina = Math.max(0, state.stamina - PULSE_COST);
      state.pulseCooldown = PULSE_DURATION;
      let cleared = 0, unlocked = 0;
      for (const b of bots) {
        if (!b.alive || Math.hypot(x - b.x, z - b.z) > arenaRules.pulseRadius) continue;
        b.hp--;
        if (b.hp <= 0) {
          b.hp = 0; b.alive = false; b.intent = "disabled"; b.timer = 0;
          state.remaining--; state.score += stats[b.kind].score; cleared++;
        } else {
          // A buffered glitch shows it was unlocked, then becomes clearable.
          b.intent = "recovery"; b.timer = .72; unlocked++;
        }
      }
      countStats({pulses:1,effectivePulses:Number(cleared+unlocked>0),glitchesCleared:cleared,buffersUnlocked:unlocked});
      event(cleared ? "pulse_clear" : unlocked ? "buffer_unlocked" : "pulse_empty");
      completeWave(); updateReadiness();
      return true;
    },
    /** Safe evasion window. No direct repositioning; engine may apply speed boost. */
    dodge() {
      if (!state.dodgeReady) return false;
      state.stamina = Math.max(0, state.stamina - DODGE_COST);
      state.dodgeTime = DODGE_DURATION;
      state.dodgeCooldown = DODGE_COOLDOWN;
      countStats({dodges:1});event("dodge"); updateReadiness();
      return true;
    },
    speedMultiplier(sprinting: boolean) {
      if (!state.active) return 1;
      if (state.dodgeTime > 0) return 1.65;
      return sprinting && state.stamina >= 7 ? 1.55 : 1;
    },
  };
}

export const createArenaV2 = createArena;
