// Local-only score categories; the previous unlabelled score is retained
// separately and not guessed to belong to either difficulty.
export const ARENA_BEST_KEY="amk-arena-best-by-difficulty-v1";
export const LEGACY_ARENA_BEST_KEY="amk-arena-best";
export type ArenaBestCategory="standard"|"relaxed";
export type ArenaBests=Readonly<Record<ArenaBestCategory,number>>;
export const arenaScore=(raw:unknown)=>typeof raw==="number"&&Number.isFinite(raw)?Math.max(0,Math.min(1_000_000,Math.floor(raw))):0;
export function normalizeArenaBests(raw:unknown):ArenaBests{
 const p=raw&&typeof raw==="object"?raw as Partial<Record<ArenaBestCategory,unknown>>:{};
 return {standard:arenaScore(p.standard),relaxed:arenaScore(p.relaxed)};
}
export function withArenaBest(bests:ArenaBests,difficulty:ArenaBestCategory,resultScore:number):ArenaBests{
 const score=arenaScore(resultScore);return {...bests,[difficulty]:Math.max(bests[difficulty],score)};
}
export const overallArenaBest=(bests:ArenaBests,legacy:number)=>Math.max(arenaScore(legacy),bests.standard,bests.relaxed);
