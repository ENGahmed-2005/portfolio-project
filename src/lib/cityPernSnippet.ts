import {queryString,requestBody,type Request} from "./cityPernLab";
export type PernSnippetKind="fetch"|"axios"|"curl";
/** Examples are text only. The reserved .example domain is never contacted
 * by the lab, and must be replaced by the visitor's own server. */
export const PERN_EXAMPLE_BASE="https://your-api.example";
const shellQuote=(value:string)=>"'"+value.replaceAll("'","'\"'\"'")+"'";
export function pernRequestSnippet(request:Request,kind:PernSnippetKind):string{
 const path="/api/products"+(request.resource==="item"?"/"+request.id:"")+queryString(request);
 const body=requestBody(request),headers=body===null?{"Accept":"application/json"}:{"Accept":"application/json","Content-Type":"application/json"};
 const config={method:request.method,headers};
 const note="// Example only: replace BASE_URL with your own API.\n";
 if(kind==="fetch"){
  const init=JSON.stringify(config,null,2).slice(0,-2)+(body===null?"":",\n  body: JSON.stringify("+JSON.stringify(body,null,2).replaceAll("\n","\n  ")+")")+"\n}";
  return note+`const BASE_URL = ${JSON.stringify(PERN_EXAMPLE_BASE)};\nconst response = await fetch(BASE_URL + ${JSON.stringify(path)}, ${init});\nconst data = response.status === 204 ? null : await response.json();\nconsole.log(response.status, data);\nif (!response.ok) throw new Error(\`HTTP \${response.status}\`);`;
 }
 if(kind==="axios"){
  const init={baseURL:PERN_EXAMPLE_BASE,url:path,method:request.method,headers,...(body===null?{}:{data:body})};
  return "// Example only: replace baseURL with your own API.\nimport axios from \"axios\";\nconst response = await axios.request({\n"+JSON.stringify(init,null,2).slice(2,-2)+",\n  validateStatus: () => true\n});\nconst data = response.status === 204 ? null : response.data;\nconsole.log(response.status, data);\nif (response.status >= 400) throw new Error(\`HTTP \${response.status}\`);";
 }
 const args=["curl --request "+request.method,"--url "+shellQuote(PERN_EXAMPLE_BASE+path),...Object.entries(headers).map(([k,v])=>"--header "+shellQuote(k+": "+v)),...(body===null?[]:["--data-raw "+shellQuote(JSON.stringify(body))])];
 return "# POSIX shell example. Replace the example host with your own API.\n"+args.join(" \\\n  ");
}
