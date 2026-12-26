import assert from "node:assert/strict";
import {createRecovery,recoverOrder,recoveryAttempt} from "../src/lib/menuPilotRecovery.ts";
for(const scenario of ["received","not-received"]){
 let s=createRecovery(scenario);assert.equal(recoverOrder(s,"retry"),s);assert.equal(s.serverOrders,0);
 s=recoverOrder(s,"send");assert.equal(s.phase,"offline");assert.equal(s.lastResponse,"NO_HTTP_RESPONSE");assert.equal(s.writes,1);
 assert.equal(s.serverOrders,scenario==="received"?1:0);assert.equal(recoverOrder(s,"retry"),s);assert.equal(recoverOrder(s,"send"),s);
 s=recoverOrder(s,"reconnect");assert.equal(s.phase,"unconfirmed");assert.equal(recoverOrder(s,"retry"),s);
 s=recoverOrder(s,"check");assert.equal(s.checks,1);
 if(scenario==="not-received"){assert.equal(s.phase,"retry-ready");assert.match(s.lastResponse,/404/);s=recoverOrder(s,"retry");assert.match(s.lastResponse,/201/);assert.equal(s.writes,2)}else{assert.match(s.lastResponse,/200/);assert.equal(s.writes,1)}
 assert.equal(s.phase,"confirmed");assert.equal(s.serverOrders,1);assert.equal(s.attempt,recoveryAttempt);
 assert.equal(recoverOrder(s,"retry"),s);assert.equal(recoverOrder(s,"send"),s);
}
console.log("Both local interruption scenarios preserve one order and explicit attempt check");
