/** Fictional, fully in-memory HTTP authentication exercise.
 * No fetch, network, real identity, password storage or usable session token.
 * The values deliberately use example.test and a "mock-session" label. */
export const AUTH_EMAIL="learner@example.test";
export const AUTH_PASSWORD="training-only";
export const methods=["GET","POST","PATCH"] as const;
export const paths=["/auth/me","/auth/login","/dashboard/admin","/auth/logout","/dashboard","/missing"] as const;
export const bodies=["missing","incorrect","valid"] as const;
export const headers=["none","session","invalid"] as const;
export type Method=typeof methods[number];export type Path=typeof paths[number];export type Body=typeof bodies[number];export type Header=typeof headers[number];
export type Status=200|204|400|401|403|404|405;
export type Outcome="login"|"profile"|"forbidden"|"revoked"|"dashboard"|"missing_body"|"invalid_login"|"unauthorized"|"not_found"|"wrong_method";
export type AuthRequest={method:Method;path:Path;body:Body;header:Header};
export type AuthResponse={status:Status;outcome:Outcome;body:Record<string,unknown>|null};
export type AuthLog={method:Method;path:Path;status:Status;outcome:Outcome};
export type AuthState={request:AuthRequest;clientToken:string|null;activeToken:string|null;generation:number;phase:number;response:AuthResponse|null;history:AuthLog[];completed:boolean};
export type AuthAction={type:"method";value:Method}|{type:"path";value:Path}|{type:"body";value:Body}|{type:"header";value:Header}|{type:"send"|"reset"};
const user={id:"demo-01",displayName:"Demo learner",role:"learner"} as const;
export const authSteps=["unauthorized","login","profile","forbidden","revoked","unauthorized"] as const;
export const createAuthLab=():AuthState=>({request:{method:"GET",path:"/auth/me",body:"missing",header:"none"},clientToken:null,activeToken:null,generation:0,phase:0,response:null,history:[],completed:false});
export function authRequestPreview(s:AuthState){
 const r=s.request,h:Record<string,string>={};
 if(r.path==="/auth/login"&&r.method==="POST")h["Content-Type"]="application/json";
 if(r.header==="invalid")h.Authorization="Bearer invalid-demo-token";
 if(r.header==="session")h.Authorization=s.clientToken?"Bearer "+s.clientToken:"Bearer (no session stored)";
 const body=r.path==="/auth/login"&&r.method==="POST"?r.body==="valid"?{email:AUTH_EMAIL,password:AUTH_PASSWORD}:r.body==="incorrect"?{email:AUTH_EMAIL,password:"wrong-demo-password"}:{}:null;
 return {method:r.method,path:r.path,headers:h,body};
}
function response(status:Status,outcome:Outcome,body:Record<string,unknown>|null):AuthResponse{return{status,outcome,body}}
function run(s:AuthState):{response:AuthResponse;clientToken:string|null;activeToken:string|null;generation:number}{
 const {request:r}=s;let clientToken=s.clientToken,activeToken=s.activeToken,generation=s.generation;
 const answer=(status:Status,outcome:Outcome,body:Record<string,unknown>|null)=>({response:response(status,outcome,body),clientToken,activeToken,generation});
 if(r.path==="/missing")return answer(404,"not_found",{error:"NOT_FOUND"});
 const expected=r.path==="/auth/login"||r.path==="/auth/logout"?"POST":"GET";
 if(r.method!==expected)return answer(405,"wrong_method",{error:"METHOD_NOT_ALLOWED",allow:expected});
 if(r.path==="/auth/login"){
  if(r.body==="missing")return answer(400,"missing_body",{error:"EMAIL_AND_PASSWORD_REQUIRED"});
  if(r.body==="incorrect")return answer(401,"invalid_login",{error:"INVALID_DEMO_CREDENTIALS"});
  generation++;clientToken=activeToken="mock-session-"+generation;
  return answer(200,"login",{token:clientToken,tokenType:"Mock Bearer",user});
 }
 const authorised=r.header==="session"&&Boolean(clientToken)&&clientToken===activeToken;
 if(!authorised)return answer(401,"unauthorized",{error:"AUTHENTICATION_REQUIRED"});
 if(r.path==="/auth/me")return answer(200,"profile",{user});
 if(r.path==="/dashboard/admin")return answer(403,"forbidden",{error:"INSUFFICIENT_ROLE",required:"admin",current:"learner"});
 if(r.path==="/dashboard")return answer(200,"dashboard",{user,enabled:true,scope:"learner"});
 // Deliberately retain the client copy until the learner proves revocation.
 activeToken=null;return answer(204,"revoked",null);
}
export function simulateAuth(s:AuthState,a:AuthAction):AuthState{
 if(a.type==="reset")return createAuthLab();
 if(a.type==="method"&&methods.includes(a.value))return {...s,request:{...s.request,method:a.value}};
 if(a.type==="path"&&paths.includes(a.value))return {...s,request:{...s.request,path:a.value}};
 if(a.type==="body"&&bodies.includes(a.value))return {...s,request:{...s.request,body:a.value}};
 if(a.type==="header"&&headers.includes(a.value))return {...s,request:{...s.request,header:a.value}};
 if(a.type!=="send")return s;
 const result=run(s),r=s.request,res=result.response;let phase=s.phase;
 // Completion is a chronological, observed lifecycle (not a quiz).
 const step=phase===0?r.method==="GET"&&r.path==="/auth/me"&&r.header==="none"&&res.outcome==="unauthorized":
 phase===1?r.path==="/auth/login"&&res.outcome==="login":
 phase===2?r.path==="/auth/me"&&res.outcome==="profile":
 phase===3?r.path==="/dashboard/admin"&&res.outcome==="forbidden":
 phase===4?r.path==="/auth/logout"&&res.outcome==="revoked":
 phase===5?r.path==="/auth/me"&&r.header==="session"&&Boolean(s.clientToken)&&s.activeToken===null&&res.outcome==="unauthorized":false;
 if(step)phase++;
 return {...s,...result,phase,completed:phase===authSteps.length,history:[...s.history,{method:r.method,path:r.path,status:res.status,outcome:res.outcome}].slice(-6)};
}
