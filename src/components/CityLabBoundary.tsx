"use client";
import {Component,type ReactNode} from "react";
import type {Language} from "@/lib/portfolio";

type Props={lang:Language;online:boolean;onReload:()=>void;children:ReactNode;context?:"city"|"recruiter"};
type State={failed:boolean};

/** Keep an unavailable lazy lab isolated from the live world and its progress. */
export class CityLabBoundary extends Component<Props,State>{
 state:State={failed:false};
 static getDerivedStateFromError():State{return {failed:true}}
 render(){
  if(!this.state.failed)return this.props.children;
  const ar=this.props.lang==="ar";
  return <div className="city-lab-unavailable" data-city-offline-lab="failed" role="status">
   <strong>{ar?"تعذّر تجهيز المختبر":"The lab could not load"}</strong>
   <p>{this.props.context==="recruiter"?(ar?"يمكنك إغلاق المثال ومتابعة تصفح معرض الأعمال؛ لم تتغيّر بياناتك المحلية.":"Close the example to continue browsing the portfolio; your local data is unchanged."):(ar?"لا يزال عالم اللعبة مفتوحًا. يمكنك إغلاق المختبر ومتابعة الاستكشاف؛ تقدّمك المسجّل يبقى محفوظًا.":"The world is still open. Close the lab and continue exploring; your recorded progress remains saved.")}</p>
   <button disabled={!this.props.online} onClick={this.props.onReload}>{ar?"إعادة تحميل الصفحة":"Reload the page"}</button>
   <small>{this.props.context==="recruiter"?(ar?"إعادة التحميل تعيد فتح معرض الأعمال دون المثال.":"Reloading returns to the portfolio without the example."):(ar?"إعادة التحميل تحفظ التقدّم المسجّل وتنهي المسار الحالي.":"Reloading saves recorded progress and ends the current route.")}</small>
  </div>;
 }
}
