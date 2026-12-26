/** Fictional, in-memory demonstration of an atomic conditional stock update. */
export type StockMode="naive"|"atomic";
export type StockClient="A"|"B";
type Reservation={snapshot:number|null;status:200|409|null};
export type StockState={mode:StockMode;stock:number;clients:Record<StockClient,Reservation>};
export const createStockLab=(mode:StockMode="atomic"):StockState=>({mode,stock:1,clients:{A:{snapshot:null,status:null},B:{snapshot:null,status:null}}});
export function readStock(s:StockState,c:StockClient):StockState{
 if(s.clients[c].status!==null)return s;
 return {...s,clients:{...s.clients,[c]:{snapshot:s.stock,status:null}}};
}
export function reserveStock(s:StockState,c:StockClient):StockState{
 const r=s.clients[c];if(r.snapshot===null||r.status!==null)return s;
 const allowed=s.mode==="atomic"?s.stock>=1:r.snapshot>=1;
 return {...s,stock:s.stock-(allowed?1:0),clients:{...s.clients,[c]:{...r,status:allowed?200:409}}};
}
export const stockSQL={
 naive:"UPDATE products SET stock = stock - 1 WHERE id = $1 RETURNING stock",
 atomic:"UPDATE products SET stock = stock - 1 WHERE id = $1 AND stock >= 1 RETURNING stock",
};
