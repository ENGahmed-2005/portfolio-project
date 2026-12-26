import type {CityId} from "./city";
export const CITY_CHECKPOINT_KEY="amk-city-checkpoint-v1";
const safeStations=new Set<CityId>(["experience","khotwa","menupilot","rukza","process","contact","archive","skills","services"]);
/** Store a whitelisted station ID only, never coordinates, identity or transient routes. */
export function normalizeCityCheckpoint(value:unknown):CityId|null{return typeof value==="string"&&safeStations.has(value as CityId)?value as CityId:null}
