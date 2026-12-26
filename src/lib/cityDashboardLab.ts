/** Fictional orders for a local dashboard aggregation exercise. */
export type DashPeriod="week"|"last3";
export type DashStatus="all"|"completed"|"pending";
type Order={day:number;status:Exclude<DashStatus,"all">;cents:number};
const sample:readonly Order[]=[
 {day:1,status:"completed",cents:1800},{day:1,status:"pending",cents:900},
 {day:2,status:"completed",cents:2400},{day:2,status:"completed",cents:1500},
 {day:3,status:"pending",cents:1100},{day:4,status:"completed",cents:3200},
 {day:5,status:"completed",cents:2100},{day:5,status:"pending",cents:1400},
 {day:6,status:"completed",cents:2800},{day:7,status:"completed",cents:1200},{day:7,status:"pending",cents:1700}
];
export function dashboardSummary(period:DashPeriod,status:DashStatus){
 const start=period==="last3"?5:1,selected=sample.filter(o=>o.day>=start&&(status==="all"||o.status===status)),finished=selected.filter(o=>o.status==="completed");
 const cents=finished.reduce((n,o)=>n+o.cents,0),rows=Array.from({length:8-start},(_,i)=>{const day=start+i,orders=selected.filter(o=>o.day===day);return {day,count:orders.length,cents:orders.filter(o=>o.status==="completed").reduce((n,o)=>n+o.cents,0)}});
 const params:unknown[]=[start];if(status!=="all")params.push(status);
 return {count:selected.length,completed:finished.length,revenue:cents,average:finished.length?Math.round(cents/finished.length):0,rows,params,sql:"SELECT day, COUNT(*) AS order_count, SUM(CASE WHEN status = 'completed' THEN cents ELSE 0 END) AS revenue_cents FROM demo_orders WHERE day >= $1"+(status==="all"?"":" AND status = $2")+" GROUP BY day ORDER BY day"};
}
