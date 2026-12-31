// ШГА Биелэлт — апп болгон суулгахад шаардлагатай. Үргэлж шинэ хувилбарыг сүлжээнээс авна; сүлжээгүй үед сүүлийн хувилбарыг харуулна.
const C="sga-v1";
self.addEventListener("install",()=>self.skipWaiting());
self.addEventListener("activate",e=>e.waitUntil(self.clients.claim()));
self.addEventListener("fetch",e=>{
  const r=e.request;
  if(r.method!=="GET"||new URL(r.url).origin!==location.origin)return;
  e.respondWith(fetch(r).then(res=>{const c=res.clone();caches.open(C).then(x=>x.put(r,c));return res;}).catch(()=>caches.match(r)));
});
// ---------- SOS мэдэгдэл (апп хаалттай үед ч ажиллана). Илгээгч: tools/sos-push.gs ----------
self.addEventListener("push",e=>{let d={};try{d=e.data.json()||{};}catch{}e.waitUntil(sos(d));});
async function sos(d){
  const g=self.registration,root=g.scope.replace(/test\/$/,""),p=n=>String(n).padStart(2,"0"),hm=t=>{const x=new Date(t);return p(x.getHours())+":"+p(x.getMinutes());},x=new Date(d.ts||Date.now()),day=p(x.getMonth()+1)+"."+p(x.getDate())+" "+hm(x);
  const test=d.k==="test",tag=test?"sos-test":"sos-"+d.no+"-"+d.ts,loc=!!(d.lat&&d.lng),lt=loc?d.lt||d.ts:0,old=(await g.getNotifications({tag}))[0];
  if(old&&!test&&old.data&&old.data.lt>=lt)return; // хожуу ирсэн хуучин мэдэгдэл шинэ байршлыг дарахгүй
  const xy=loc?d.lat+", "+d.lng+(d.acc?" (±"+d.acc+" м)":""):"";
  const ad=String(d.ad||"").replace(/,?\s*(Монгол Улс|Монгол|Mongolia)\s*$/i,"").replace(/ \d{5}(?=,|$)/,"");
  const L=loc?["📍 "+(ad||xy),ad?xy:"","Дохио "+day+(hm(lt)!==hm(x)?", байршил "+hm(lt):"")+". Дарж газрын зургийг нээнэ."]:["Байршил хараахан ирээгүй байна. Шууд залгана уу.","Дохио "+day];
  const o={body:L.filter(Boolean).join("\n"),tag,renotify:!d.q,silent:!!d.q,requireInteraction:true,icon:root+"icon-192.png",badge:root+"badge.png",timestamp:d.ts||Date.now(),data:{lt,test,m:loc?"https://maps.google.com/?q="+(+d.lat)+","+(+d.lng):""},actions:(loc?[{action:"map",title:"Газрын зураг"}]:[]).concat({action:"app",title:"Апп нээх"})};
  if(!d.q)o.vibrate=[600,200,600,200,600,200,1000];
  await g.showNotification((test?"ЖИШЭЭ: ":"")+"🚨 SOS, "+(d.no?d.no+"-р тойрог":"дохио ирлээ")+(d.name?", "+d.name:""),o);
  if(!test)(await self.clients.matchAll({type:"window",includeUncontrolled:true})).forEach(c=>c.postMessage({sos:1}));
}
self.addEventListener("notificationclick",e=>{const n=e.notification,d=n.data||{},map=d.m&&e.action!=="app";if(!map||d.test)n.close(); // газрын зураг нээхэд мэдэгдэл үлдэнэ, дахин дарж болно
  e.waitUntil((async()=>{if(map)return self.clients.openWindow(d.m);
    const c=(await self.clients.matchAll({type:"window",includeUncontrolled:true})).find(c=>c.url.startsWith(self.registration.scope));if(c)return c.focus();return self.clients.openWindow(self.registration.scope);})());});
