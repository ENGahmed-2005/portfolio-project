"use client";
import {useState} from "react";
import type {Language} from "@/lib/portfolio";
import {createStockLab,readStock,reserveStock,stockSQL,type StockClient,type StockMode} from "@/lib/cityStockLab";
import "./cityPernLab.css";
export default function CityStockLab({lang}:{lang:Language}){
 const ar=lang==="ar",t=(en:string,a:string)=>ar?a:en;
 const [s,setS]=useState(createStockLab);
 const bothRead=Object.values(s.clients).every(c=>c.snapshot!==null),done=Object.values(s.clients).every(c=>c.status!==null);
 const mode=(m:StockMode)=>setS(createStockLab(m));
 return <section className="pern-lab" data-stock-lab data-stock-mode={s.mode} dir={ar?"rtl":"ltr"}>
  <header><span>PERN / CONCURRENCY</span><h3>{t("Two orders, one item","طلبان ومنتج واحد")}</h3><p>{t("A fictional inventory race in memory. No real database, API requests or payment.","محاكاة محلية لتزامن طلبات المخزون، دون قاعدة حقيقية أو طلبات API أو دفع.")}</p></header>
  <div className="pern-tabs"><button type="button" data-stock-mode-choice="naive" aria-pressed={s.mode==="naive"} onClick={()=>mode("naive")}>{t("Unprotected","دون شرط ذري")}</button><button type="button" data-stock-mode-choice="atomic" aria-pressed={s.mode==="atomic"} onClick={()=>mode("atomic")}>{t("Atomic condition","شرط ذري")}</button></div>
  <div className="pern-result" role="status"><strong>{t("Current stock","المخزون الحالي")}: <bdi data-stock-count>{s.stock}</bdi></strong><p>{t("Read the same stock from both clients, then submit both orders.","اقرأ المخزون من العميلين أولاً، ثم أرسل الطلبين.")}</p></div>
  <div className="stock-clients">{(["A","B"] as StockClient[]).map(c=><div className="pern-code" key={c}><strong>{t("Client","العميل")} {c}</strong><p>{t("Read stock","القيمة المقروءة")}: <bdi data-stock-readout={c}>{s.clients[c].snapshot??"—"}</bdi></p><button data-stock-read={c} disabled={s.clients[c].snapshot!==null} onClick={()=>setS(x=>readStock(x,c))}>{t("GET stock","قراءة المخزون")}</button><button data-stock-reserve={c} disabled={!bothRead||s.clients[c].status!==null} onClick={()=>setS(x=>reserveStock(x,c))}>{t("POST reserve","إرسال الطلب")}</button><p role="status" dir="ltr" className="stock-status" data-stock-status={c}>{s.clients[c].status===200?"200 OK":s.clients[c].status===409?"409 OUT_OF_STOCK":"—"}</p></div>)}</div>
  <div className="pern-code"><strong>{t("Illustrative parameterized SQL","مثال SQL بمعاملات")}</strong><pre dir="ltr">{stockSQL[s.mode]+"\nParameters: [1]"}</pre><small>{t("SQL is shown for explanation; not executed.","الكود للشرح فقط، لا يُنفّذ.")}</small></div>
  {done&&<p className="pern-complete stock-outcome" role="status" data-stock-outcome={s.stock<0?"oversold":"safe"}>{s.stock<0?t("Stock: -1. Both stale reads passed; overselling exposes the race. Try the atomic condition.","المخزون: -1. نجح الطلبان اعتمادًا على قراءة قديمة، فبِيع أكثر من المتاح. جرّب الشرط الذري."):t("Stock: 0. Only one reservation succeeded; the second received 409. The condition protects stock.","المخزون: 0. نجح طلب واحد، ورُفض الثاني بـ409. الشرط يمنع بيع وحدات غير متوفرة.")}</p>}
  <button type="button" data-stock-reset onClick={()=>mode(s.mode)}>{t("Reset fictional scenario","إعادة المثال الوهمي")}</button>
 </section>
}
