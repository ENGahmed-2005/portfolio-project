import assert from "node:assert/strict";
import {dashboardSummary as f} from "../src/lib/cityDashboardLab.ts";
let a=f("week","all");assert.equal(a.count,11);assert.equal(a.completed,7);assert.equal(a.revenue,15000);assert.equal(a.rows.length,7);assert.equal(a.rows.reduce((n,r)=>n+r.cents,0),a.revenue);
let b=f("last3","completed");assert.equal(b.count,3);assert.equal(b.revenue,6100);assert.deepEqual(b.params,[5,"completed"]);assert.equal(b.average,2033);
let c=f("week","pending");assert.equal(c.count,4);assert.equal(c.revenue,0);assert.equal(c.average,0);assert(c.rows.every(r=>r.cents===0));assert.equal(f("week","all").revenue,a.revenue);console.log("PASS repeatable fictional aggregates, filters, zero revenue and parameterized SQL.");
