/** Position-based controls work with Arabic, English and other keyboard layouts. */
const physical:Record<string,string>={KeyB:"b",KeyW:"w",KeyA:"a",KeyS:"s",KeyD:"d",KeyF:"f",KeyE:"e",KeyG:"g",KeyT:"t",KeyM:"m",KeyP:"p",KeyV:"v",KeyQ:"q",KeyR:"r",KeyC:"c",KeyH:"h",Space:" ",ShiftLeft:"Shift",ShiftRight:"Shift",ArrowUp:"ArrowUp",ArrowDown:"ArrowDown",ArrowLeft:"ArrowLeft",ArrowRight:"ArrowRight",Escape:"Escape",Enter:"Enter"};
export function cityGameKey(e:{code?:string;key:string}){return physical[e.code??""]??(e.key.length===1?e.key.toLowerCase():e.key)}
export const cityMovement:Record<string,"up"|"down"|"left"|"right"|"boost">={ArrowUp:"up",w:"up",ArrowDown:"down",s:"down",ArrowLeft:"left",a:"left",ArrowRight:"right",d:"right",Shift:"boost"};
