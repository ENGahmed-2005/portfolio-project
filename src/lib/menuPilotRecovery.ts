/** Local order-recovery teaching model. No real network, database, IDs or
 * production idempotency promise. An attempt ID is deliberately reused. */
export type RecoveryScenario="received"|"not-received";
export type RecoveryPhase="ready"|"offline"|"unconfirmed"|"retry-ready"|"confirmed";
export type RecoveryState={scenario:RecoveryScenario;phase:RecoveryPhase;serverOrders:0|1;attempt:string;lastRequest:string;lastResponse:string;writes:number;checks:number};
export const recoveryAttempt="MP-DEMO-ATTEMPT-01";
export const createRecovery=(scenario:RecoveryScenario="received"):RecoveryState=>({scenario,phase:"ready",serverOrders:0,attempt:recoveryAttempt,lastRequest:"—",lastResponse:"—",writes:0,checks:0});
export type RecoveryAction="send"|"reconnect"|"check"|"retry";
export function recoverOrder(s:RecoveryState,action:RecoveryAction):RecoveryState{
 if(action==="send"&&s.phase==="ready")return {...s,phase:"offline",serverOrders:s.scenario==="received"?1:0,writes:1,lastRequest:"POST /demo/orders\nIdempotency-Key: "+s.attempt,lastResponse:"NO_HTTP_RESPONSE"};
 if(action==="reconnect"&&s.phase==="offline")return {...s,phase:"unconfirmed",lastResponse:"UNCONFIRMED"};
 if(action==="check"&&s.phase==="unconfirmed")return {...s,phase:s.serverOrders===1?"confirmed":"retry-ready",checks:s.checks+1,lastRequest:"GET /demo/order-attempts/"+s.attempt,lastResponse:s.serverOrders===1?'200 OK\n{ "orderId": "MP-DEMO-04", "status": "received" }':'404 NOT_FOUND\n{ "status": "no_order_for_attempt" }'};
 if(action==="retry"&&s.phase==="retry-ready")return {...s,phase:"confirmed",serverOrders:1,writes:s.writes+1,lastRequest:"POST /demo/orders\nIdempotency-Key: "+s.attempt,lastResponse:s.serverOrders===1?'200 OK\n{ "orderId": "MP-DEMO-04", "status": "received" }':'201 CREATED\n{ "orderId": "MP-DEMO-04", "status": "received" }'};
 return s;
}
