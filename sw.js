// Saves the page, photos and calendar files on the phone so the plan still opens with weak or no signal.
const V="nyc-trip-v1", MAPC="nyc-trip-map-v1";
const CORE=["./", "manifest.webmanifest", "icon-180.png", "icon-192.png", "icon-512.png", "photos/bagel.jpg", "photos/bryant.jpg", "photos/chelsea.jpg", "photos/chinatown.jpg", "photos/doyers.jpg", "photos/doyers2.jpg", "photos/dumpling.jpg", "photos/highline.jpg", "photos/hudson.jpg", "photos/macys.jpg", "photos/nolita.jpg", "photos/park.jpg", "photos/plaza.jpg", "photos/rabbit.jpg", "photos/radiocity.jpg", "photos/ralphs.jpg", "photos/saks.jpg", "photos/soho.jpg", "photos/stpats.jpg", "photos/tree.jpg", "photos/unionsq.jpg", "photos/village.jpg", "cal/all-bookings.ics", "cal/follia.ics", "cal/la-dong.ics", "cal/limusina.ics", "cal/rockettes.ics"];
const EXT=["https://cdnjs.cloudflare.com/ajax/libs/maplibre-gl/4.7.1/maplibre-gl.min.js","https://cdnjs.cloudflare.com/ajax/libs/maplibre-gl/4.7.1/maplibre-gl.min.css"];
self.addEventListener("install",e=>{e.waitUntil((async()=>{
  const c=await caches.open(V); await c.addAll(CORE);
  const m=await caches.open(MAPC); await Promise.all(EXT.map(u=>fetch(u,{mode:"cors"}).then(r=>r.ok&&m.put(u,r)).catch(()=>{})));
  await self.skipWaiting();})())});
self.addEventListener("activate",e=>{e.waitUntil((async()=>{
  const ks=await caches.keys(); await Promise.all(ks.filter(k=>k!==V&&k!==MAPC).map(k=>caches.delete(k))); await self.clients.claim();})())});
const timeout=(p,ms)=>new Promise((res,rej)=>{const t=setTimeout(()=>rej(new Error("slow")),ms); p.then(v=>{clearTimeout(t);res(v)},e=>{clearTimeout(t);rej(e)})});
async function trim(name,max){const c=await caches.open(name); const ks=await c.keys(); if(ks.length>max)await Promise.all(ks.slice(0,ks.length-max+60).map(k=>c.delete(k)))}
self.addEventListener("fetch",e=>{
  const r=e.request; if(r.method!=="GET")return; const u=new URL(r.url);
  if(r.mode==="navigate"){ // newest page when online, saved page when not
    e.respondWith((async()=>{const c=await caches.open(V);
      try{const res=await timeout(fetch(r),5000); if(res.ok)c.put("./",res.clone()); return res}
      catch(x){return (await c.match("./"))||Response.error()}})()); return}
  if(u.origin===self.location.origin){ // photos, icons, calendar files: saved copy first
    e.respondWith((async()=>{const c=await caches.open(V); const hit=await c.match(r,{ignoreSearch:true}); if(hit)return hit;
      const res=await fetch(r); if(res.ok)c.put(r,res.clone()); return res})()); return}
  if(/(^|\.)openfreemap\.org$|^cdnjs\.cloudflare\.com$|^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)){ // map pieces and fonts: keep what has been seen
    e.respondWith((async()=>{const c=await caches.open(MAPC); const hit=await c.match(r); if(hit)return hit;
      const res=await fetch(r); if(res.ok&&res.type!=="opaque"){c.put(r,res.clone()); if(Math.random()<.05)trim(MAPC,700)} return res})()); return}
  if(/open-meteo\.com$/.test(u.hostname)){ // forecast: fresh when possible, last one seen otherwise
    e.respondWith((async()=>{const c=await caches.open(V);
      try{const res=await timeout(fetch(r),5000); if(res.ok)c.put(r,res.clone()); return res}
      catch(x){return (await c.match(r))||Response.error()}})()); return}
});
