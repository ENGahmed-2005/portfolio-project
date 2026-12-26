export const evidenceKey = "amk.evidence.v1";
export const milestones = ["university", "taqat", "foundations", "advanced"] as const;
export function readCards(raw:string|null, ids:readonly string[]):string[] {
  if (!raw || raw.length>1024) return [];
  try {
    const saved:unknown = JSON.parse(raw);
    return Array.isArray(saved) ? ids.filter(id=>saved.includes(id)) : [];
  } catch { return []; }
}
export function updateCards(saved:string[], id:string, add:boolean, ids:readonly string[]){
  return ids.filter(key=>key===id ? add : saved.includes(key));
}
