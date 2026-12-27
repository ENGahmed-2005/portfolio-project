// Original compact 24px line icons. The button owns its accessible name;
// a decorative SVG never becomes a separately focusable or announced item.
const strokes={
 sound:"M4 9h4l5-4v14l-5-4H4z M16 9a4 4 0 0 1 0 6 M19 6a8 8 0 0 1 0 12",
 muted:"M4 9h4l5-4v14l-5-4H4z M17 10l5 5m0-5-5 5",
 mixer:"M5 4v16M12 4v16M19 4v16 M2 8h6m1 8h6m1-5h6",
 quality:"M12 3 22 9l-10 6L2 9z M2 15l10 6 10-6",
 morning:"M3 18h18 M6 15a6 6 0 0 1 12 0 M12 3v3 M3 9l3 2M21 9l-3 2",
 sunset:"M3 18h18 M6 15a6 6 0 0 1 12 0 M12 2v6m-3-3 3 3 3-3",
 night:"M20 15a9 9 0 0 1-11-11 9 9 0 1 0 11 11z",
 clear:"M12 8a4 4 0 1 0 0 8 4 4 0 1 0 0-8z M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M19 5l-2 2M7 17l-2 2",
 overcast:"M6 17a4 4 0 0 1-.6-8A6 6 0 0 1 17 10a3.5 3.5 0 1 1 .5 7z",
 rain:"M6 15a4 4 0 0 1-.6-8A6 6 0 0 1 17 8a3.5 3.5 0 1 1 .5 7z M8 18l-1 3m6-3-1 3m6-3-1 3",
 aerial:"M4 4h16v16H4z M8 12h8m-4-4v8 M4 8h2m12 0h2m-16 8h2m12 0h2",
 follow:"M3 7v10m18-10v10 M6 12h12m-9-3-3 3 3 3m6-6 3 3-3 3",
 car:"M4 10l2-5h12l2 5M3 11l1-1h16l1 1v7H3z M5 18v2m14-2v2M6 14h2m8 0h2",
 pause:"M8 5h3v14H8zM15 5h3v14h-3z",
 practice:"M12 21a9 9 0 1 0 0-18 9 9 0 1 0 0 18z M9 9a3 3 0 1 1 4 2.8c-1 .5-1 1.2-1 2.2m0 3h.01",
 photo:"M3 7h4l2-3h6l2 3h4v13H3z M12 10a3.5 3.5 0 1 0 0 7 3.5 3.5 0 1 0 0-7z",
 full:"M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6",
 exit:"M3 9h6V3m12 6h-6V3M3 15h6v6m12-6h-6v6",
 map:"m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2z M9 3v16m6-14v16",
 tools:"M4 6h16M4 12h16M4 18h16"
} as const;
export default function CityToolGlyph({name}:{name:keyof typeof strokes}){
 return <svg data-city-tool-glyph={name} width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d={strokes[name]}/></svg>;
}
