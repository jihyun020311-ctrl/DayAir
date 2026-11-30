// Resolves previously approximate nationwide locations at request time.
// No unrelated city's weather is silently substituted.
// Requires internet access from the DayAir server for new locations.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';

const cachePath = process.env.DAYAIR_LOCATION_CACHE || 'data/dayair-region-coordinates.json';
let saved = null;
const pending = new Map();
// Goseong-gun (Gangwon): Ganseong-eup administrative centre; never confuse with Gyeongnam Goseong.
const VERIFIED_CENTRES = { '강원특별자치도:고성군': {lat:38.3806,lon:128.4679} };
let lastLookup = 0;
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

async function cache() {
  if (saved) return saved;
  try { saved = JSON.parse(await readFile(cachePath, 'utf8')); }
  catch { saved = {}; }
  return saved;
}
async function persist() {
  await mkdir(dirname(cachePath), { recursive: true });
  await writeFile(cachePath, JSON.stringify(saved, null, 2), 'utf8');
}
// Korea Meteorological Administration's Lambert Conformal Conic grid.
export function toKmaGrid(lat, lon) {
  const RE=6371.00877, GRID=5, SLAT1=30, SLAT2=60, OLON=126, OLAT=38, XO=43, YO=136;
  const D=Math.PI/180;
  const re=RE/GRID, slat1=SLAT1*D, slat2=SLAT2*D, olon=OLON*D, olat=OLAT*D;
  let sn=Math.tan(Math.PI*.25+slat2*.5)/Math.tan(Math.PI*.25+slat1*.5);
  sn=Math.log(Math.cos(slat1)/Math.cos(slat2))/Math.log(sn);
  let sf=Math.tan(Math.PI*.25+slat1*.5);
  sf=Math.pow(sf,sn)*Math.cos(slat1)/sn;
  let ro=Math.tan(Math.PI*.25+olat*.5);
  ro=re*sf/Math.pow(ro,sn);
  let ra=Math.tan(Math.PI*.25+lat*D*.5);
  ra=re*sf/Math.pow(ra,sn);
  let theta=lon*D-olon;
  if(theta>Math.PI)theta-=2*Math.PI;
  if(theta< -Math.PI)theta+=2*Math.PI;
  theta*=sn;
  return {nx:Math.floor(ra*Math.sin(theta)+XO+.5),ny:Math.floor(ro-ra*Math.cos(theta)+YO+.5)};
}
function distance(a,b,c,d) {
  const rad=Math.PI/180, dl=(c-a)*rad, dn=(d-b)*rad;
  const x=Math.sin(dl/2)**2+Math.cos(a*rad)*Math.cos(c*rad)*Math.sin(dn/2)**2;
  return 6371*2*Math.atan2(Math.sqrt(x),Math.sqrt(1-x));
}
async function getJson(url, fetchImpl, timeout=12000) {
  const response=await fetchImpl(url, {headers:{'User-Agent':'DayAirWeatherProject/1.0 (region lookup; single-user local app)','Accept':'application/json'},signal:AbortSignal.timeout(timeout)});
  if(!response.ok)throw Error('LOCATION_LOOKUP_HTTP');
  return response.json();
}
async function geocode(location, fetchImpl) {
  // Respect Nominatim public instance's 1 request/second usage policy.
  const wait=Math.max(0,1100-(Date.now()-lastLookup));
  if(wait)await sleep(wait);
  lastLookup=Date.now();
  const q=[location.province,location.name,'대한민국'].join(' ');
  const u=new URL('https://nominatim.openstreetmap.org/search');
  u.search=new URLSearchParams({q,format:'json',limit:'5',countrycodes:'kr',addressdetails:'1'}).toString();
  const data=await getJson(u,fetchImpl);
  const match=data.find(x=>x.lat && x.lon && Number(x.lat)>33 && Number(x.lat)<39 && Number(x.lon)>124 && Number(x.lon)<132 && (x.address?.country_code === 'kr' || /대한민국|South Korea|Republic of Korea/.test(x.display_name || '')));
  if(!match)throw Error('LOCATION_NOT_FOUND');
  return {lat:Number(match.lat),lon:Number(match.lon)};
}
async function nearestAirStation(location, lat, lon, key, fetchImpl) {
  if(!key)return null;
  const u=new URL('https://apis.data.go.kr/B552584/MsrstnInfoInqireSvc/getMsrstnList');
  // Prefer local district, then province; nearest distance is calculated from returned station coordinates.
  for(const addr of [location.name.split(' ')[0],location.province]) {
    u.search=new URLSearchParams({serviceKey:key,returnType:'json',numOfRows:'1000',pageNo:'1',addr}).toString();
    try {
      const result=await getJson(u,fetchImpl);
      const items=result?.response?.body?.items;
      if(!Array.isArray(items))continue;
      const candidates=items.map(s=>({name:s.stationName,lat:Number(s.dmY),lon:Number(s.dmX)}))
        .filter(s=>s.name && s.lat>33 && s.lat<39 && s.lon>124 && s.lon<132);
      candidates.sort((a,b)=>distance(lat,lon,a.lat,a.lon)-distance(lat,lon,b.lat,b.lon));
      // Do not associate a distant station with the selected district.
      if(candidates.length && distance(lat,lon,candidates[0].lat,candidates[0].lon) <= 30)return candidates[0].name;
    } catch { /* air quality can be unavailable independently of forecast */ }
  }
  return null;
}
export async function resolveWeatherLocation(location,{fetchImpl=globalThis.fetch,key=process.env.DATA_GO_KR_SERVICE_KEY}={}) {
  if(!location.approximate)return location;
  if(pending.has(location.id))return pending.get(location.id);
  const task=(async()=>{
    const entries=await cache();
    let coords=entries[location.id];
    if(!coords) {
      coords=VERIFIED_CENTRES[`${location.province}:${location.name}`] || await geocode(location,fetchImpl);
      entries[location.id]=coords;
      await persist().catch(()=>{});
    }
    if (!Number.isFinite(coords.lat) || !Number.isFinite(coords.lon) || coords.lat <= 33 || coords.lat >= 39 || coords.lon <= 124 || coords.lon >= 132) {
      throw new Error('LOCATION_COORDINATES_INVALID');
    }
    const {nx,ny}=toKmaGrid(coords.lat,coords.lon);
    // If no measured station is confirmed, suppress air measurements rather than use another city's.
    const airStation=await nearestAirStation(location,coords.lat,coords.lon,key,fetchImpl);
    return {...location,nx,ny,airStation:airStation||('미확인-'+location.id),approximate:false,
      locationResolution:'geocoded',airStationVerified:Boolean(airStation)};
  })();
  pending.set(location.id,task);
  try{return await task;}finally{pending.delete(location.id);}
}
