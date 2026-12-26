import assert from "node:assert/strict";
import {createStockLab,readStock,reserveStock} from "../src/lib/cityStockLab.ts";
for(const mode of ["atomic","naive"]){
 let s=createStockLab(mode);assert.equal(reserveStock(s,"A"),s);
 s=readStock(readStock(s,"A"),"B");assert.equal(s.clients.A.snapshot,1);assert.equal(s.clients.B.snapshot,1);
 s=reserveStock(s,"B");assert.equal(s.stock,0);assert.equal(s.clients.B.status,200);assert.equal(reserveStock(s,"B"),s);
 s=reserveStock(s,"A");assert.equal(s.stock,mode==="atomic"?0:-1);assert.equal(s.clients.A.status,mode==="atomic"?409:200);
}
console.log("PASS fictional stale read race and conditional atomic stock update");
