'use strict';
// Сохраняем только публичные файлы сборки. В кэш не попадают запросы с пользовательскими данными.
const CACHE='afrodita-offline-mak-6a7d47d9fdce0d08';
const base=self.registration.scope;
const full=name=>new URL(name,base).href;
const CORE=["./","surf.mp3", "shell.svg", "pearl.webp", "sea.webp", "text.woff2", "title.woff2", "italic.woff2", "icon180.png", "icon192.png", "icon512.png", "app.webmanifest"].map(full);
const IMAGES=["001.webp", "002.webp", "003.webp", "004.webp", "005.webp", "006.webp", "007.webp", "008.webp", "009.webp", "010.webp", "011.webp", "012.webp", "013.webp", "014.webp", "015.webp", "016.webp", "017.webp", "018.webp", "019.webp", "020.webp", "021.webp", "022.webp", "023.webp", "024.webp", "025.webp", "026.webp", "027.webp", "028.webp", "029.webp", "030.webp", "031.webp", "032.webp", "033.webp", "034.webp", "035.webp", "036.webp", "037.webp", "038.webp", "039.webp", "040.webp", "041.webp", "042.webp", "043.webp", "044.webp", "045.webp", "046.webp", "047.webp", "048.webp", "049.webp", "050.webp", "051.webp", "052.webp", "053.webp", "054.webp", "055.webp", "056.webp", "057.webp", "058.webp", "059.webp", "060.webp", "061.webp", "062.webp", "063.webp", "064.webp", "065.webp", "066.webp", "067.webp", "068.webp", "069.webp", "070.webp", "071.webp", "072.webp", "073.webp", "074.webp", "075.webp", "076.webp", "077.webp", "078.webp", "079.webp", "080.webp", "081.webp", "082.webp", "083.webp", "084.webp", "085.webp", "086.webp", "087.webp", "088.webp", "089.webp", "090.webp", "091.webp", "092.webp", "093.webp", "094.webp", "095.webp", "096.webp", "097.webp", "098.webp", "099.webp", "100.webp", "101.webp", "102.webp", "103.webp", "104.webp", "105.webp", "106.webp", "107.webp", "108.webp", "109.webp", "110.webp", "111.webp", "112.webp", "113.webp", "114.webp", "115.webp", "116.webp", "117.webp", "118.webp", "119.webp", "120.webp", "121.webp", "122.webp", "123.webp", "124.webp", "125.webp", "126.webp", "127.webp", "128.webp", "129.webp", "130.webp", "131.webp", "132.webp", "133.webp", "134.webp", "135.webp", "136.webp", "137.webp", "138.webp", "139.webp", "140.webp", "141.webp", "142.webp", "143.webp", "144.webp", "145.webp", "146.webp", "147.webp", "148.webp", "149.webp", "150.webp"].map(full);
const STATIC=new Set([...CORE,...IMAGES,full('index.html')]);
const HOME=full('./');
async function put(cache,url){
  const res=await fetch(url,{cache:'reload',redirect:'follow'});
  const mime=res.headers.get('content-type')||'';
  if(!res.ok || new URL(res.url).origin!==self.location.origin ||
      (url===HOME ? !mime.includes('text/html') : mime.includes('text/html')))throw Error('Загрузка прервана');
  if(url.endsWith('.webp')){
    const bytes=await res.arrayBuffer();
    const view=new DataView(bytes);
    if(bytes.byteLength<20 || view.getUint32(0)!==0x52494646 || view.getUint32(8)!==0x57454250 ||
       view.getUint32(4,true)+8!==bytes.byteLength)throw Error('Изображение неполное');
    const image=new Response(bytes,{headers:{'Content-Type':'image/webp'}});
    await cache.put(url,image.clone());
    return image;
  }
  await cache.put(url,res.clone());
  return res;
}
async function ensure(cache,urls,progress){
  const stored=new Set((await cache.keys()).map(k=>k.url));
  const missing=urls.filter(url=>!stored.has(url));
  let count=urls.length-missing.length;
  progress(count);
  async function next(){
    while(missing.length){
      const url=missing.shift();
      try{await put(cache,url)}
      catch{
        await new Promise(done=>setTimeout(done,650));
        try{await put(cache,url)}catch{continue}
      }
      progress(++count);
    }
  }
  await Promise.all(Array.from({length:Math.min(5,missing.length)},next));
  if(count!==urls.length)throw Error('Не все файлы доступны');
}
// Safari запрашивает звук частями, даже если он уже полностью сохранён офлайн.
async function audioResponse(cache,key,request){
  const cached=await cache.match(key,{ignoreVary:true});
  if(!cached)return fetch(request);
  const range=request.headers.get('Range');
  if(!range)return cached;
  const m=/^bytes=(\d*)-(\d*)$/i.exec(range.trim());
  if(!m||(!m[1]&&!m[2]))return cached;
  const data=await cached.arrayBuffer(), size=data.byteLength;
  const first=m[1]?Number(m[1]):Math.max(0,size-Number(m[2]));
  const last=m[1]&&m[2]?Math.min(size-1,Number(m[2])):size-1;
  if(first>last||first>=size)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+size}});
  return new Response(data.slice(first,last+1),{status:206,headers:{
    'Content-Type':'audio/mpeg','Accept-Ranges':'bytes',
    'Content-Range':'bytes '+first+'-'+last+'/'+size,
    'Content-Length':String(last-first+1)
  }});
}
// Переносим сохранённые ранее неизменённые иллюстрации без повторной загрузки.
async function carryCards(previous){
  try{
    if(!(await caches.has(previous)))return;
    const from=await caches.open(previous), to=await caches.open(CACHE);
    const old=new Set((await from.keys()).map(r=>r.url));
    for(const url of IMAGES){
      if(!old.has(url)||await to.match(url))continue;
      const image=await from.match(url,{ignoreVary:true});
      if(image&&image.ok&&image.headers.get('Content-Type')?.includes('image/webp'))await to.put(url,image);
    }
  }catch{}
}

self.addEventListener('install',event=>event.waitUntil((async()=>{
  await ensure(await caches.open(CACHE),CORE,()=>{});
  await carryCards('afrodita-offline-mak-d5ac2fe8a65ca433');
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event=>{
  const req=event.request;
  if(req.method!=='GET')return;
  const url=new URL(req.url);
  if(url.origin!==self.location.origin)return;
  const nav=req.mode==='navigate' && [HOME,full('index.html'),full('sea.html')].includes(url.origin+url.pathname);
  const key=nav?HOME:req.url;
  if(!STATIC.has(key))return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    if(key===full('surf.mp3'))return audioResponse(cache,key,req);
    if(nav)return (await cache.match(HOME,{ignoreVary:true})) || put(cache,HOME);
    const hit=await cache.match(key,{ignoreVary:true});
    if(hit)return hit;
    try{return await put(cache,key)}catch{return fetch(req)}
  })());
});
const listeners=new Set();
let running=null, saved=0;
function send(status){
  for(const port of listeners)port.postMessage({status,saved,total:IMAGES.length});
}
async function prepare(){
  try{
    const cache=await caches.open(CACHE);
    await ensure(cache,CORE,()=>{});
    await ensure(cache,IMAGES,n=>{saved=n;if(n%3===0)send('saving')});
    const urls=new Set((await cache.keys()).map(x=>x.url));
    if(![...CORE,...IMAGES].every(key=>urls.has(key)))throw Error('Не удалось проверить файлы');
    send('ready');
    for(const name of await caches.keys()){
      if(name.startsWith('afrodita-offline-mak-')&&name!==CACHE)await caches.delete(name);
    }
  }catch{send('retry')}
  finally{listeners.forEach(port=>port.close());listeners.clear();running=null}
}
self.addEventListener('message',event=>{
  if(event.data==='check-deck'&&event.ports.length){
    const port=event.ports[0];
    event.waitUntil((async()=>{
      try{
        const cache=await caches.open(CACHE);
        const urls=new Set((await cache.keys()).map(k=>k.url));
        const ok=[...CORE,...IMAGES].every(k=>urls.has(k));
        port.postMessage(ok?'complete':'partial');
        if(ok)for(const name of await caches.keys()){
          if(name.startsWith('afrodita-offline-mak-')&&name!==CACHE)await caches.delete(name);
        }
      }catch{port.postMessage('partial')}
      finally{port.close()}
    })());
    return;
  }
  if(event.data!=='offline-deck'||!event.ports.length)return;
  const port=event.ports[0];
  listeners.add(port);
  port.postMessage({status:'saving',saved,total:IMAGES.length});
  if(!running)running=prepare();
  event.waitUntil(running);
});
