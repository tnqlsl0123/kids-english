/* 윤서신문 오프라인 서비스 워커
   - 1면 HTML(지난 호까지 모두 들어 있는 index.html): 네트워크 우선, 실패하면 저장된 사본
   - 사진·아이콘·매니페스트: 저장된 것 먼저 주고, 뒤에서 조용히 새 사본으로 갱신
   - 새 호에 새 사진이 늘어도 처음 불러올 때 자동으로 저장됩니다.
*/
var CACHE_VERSION = 20;
var CACHE_NAME = "yoonseo-news-cache-v" + CACHE_VERSION;
var CACHE_PREFIX = "yoonseo-news-cache-";
var SCOPE = self.registration.scope;
var INDEX_URL = new URL("./index.html", SCOPE).href;

var PRECACHE_URLS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icon-180.png",
  "./icon-192.png",
  "./icon-512.png",
  "./icon.svg",
  "./img/hubble-freggs.jpg",
  "./img/2026-12-17-wright.jpg",
  "./img/2026-12-17-koreanair.jpg",
  "./img/2026-12-18-nutcracker.jpg",
  "./img/2026-12-18-optimus.jpg",
  "./img/2026-12-18-wafer.jpg",
  "./img/2026-12-18-botanic.jpg",
  "./img/2026-12-18-robotaxi.jpg",
  "./img/2026-12-19-classroom.jpg",
  "./img/2026-12-19-acc.jpg",
  "./img/2026-12-19-gingerbread.jpg",
  "./img/2026-12-19-ballpark.jpg",
  "./img/2026-12-19-snow.jpg",
  "./img/2026-12-19-apollo17.jpg",
  "./img/2026-12-19-dickens.jpg",
  "./img/2026-12-20-malatang.jpg",
  "./img/2026-12-20-gold.jpg",
  "./img/2026-12-20-robot.jpg",
  "./img/2026-12-20-patjuk.jpg",
  "./img/2026-12-20-park.jpg",
  "./img/2026-12-20-bernerslee.jpg",
  "./img/2026-12-21-folkmuseum.jpg",
  "./img/2026-12-21-koreanair.jpg",
  "./img/2026-12-21-ces.jpg",
  "./img/2026-12-21-lggram.jpg",
  "./img/2026-12-21-sundial.jpg",
  "./img/2026-12-21-earthrise.jpg",
  "./img/2026-12-22-patjuk.jpg",
  "./img/2026-12-22-kia.jpg",
  "./img/2026-12-22-gwanghwamun.jpg",
  "./img/2026-12-22-boats.jpg",
  "./img/2026-12-22-patent.jpg",
  "./img/2026-12-22-oldtrafford.jpg",
  "./img/2026-12-22-beethoven.jpg",
  "./img/2026-12-23-leekangin.jpg",
  "./img/2026-12-23-shooting.jpg",
  "./img/2026-12-23-baekje.jpg",
  "./img/2026-12-23-transistor.jpg",
  "./img/2026-12-23-settop.jpg",
  "./img/2026-12-23-jecheon.jpg",
  "./img/2026-12-23-meal.jpg",
  "./img/2026-12-23-economy.jpg",
  "./img/2026-12-24-santa.jpg",
  "./img/2026-12-24-starship.jpg",
  "./img/2026-12-24-karm.jpg",
  "./img/2026-12-24-moon.jpg",
  "./img/2026-12-24-earthrise.jpg",
  "./img/2026-12-25-winter.jpg",
  "./img/2026-12-25-sledding.jpg",
  "./img/2026-12-25-slim.jpg",
  "./img/2026-12-25-helio.jpg",
  "./img/2026-12-25-bangudae.jpg",
  "./img/2026-12-25-newton.jpg",
  "./img/2026-12-26-snow.jpg",
  "./img/2026-12-26-spacewalk.jpg",
  "./img/2026-12-26-ev.jpg",
  "./img/2026-12-26-ocean.jpg",
  "./img/2026-12-26-boxingday.jpg",
  "./img/2026-12-26-curie.jpg",
  "./img/2026-12-27-snow.jpg",
  "./img/2026-12-27-tiangong.jpg",
  "./img/2026-12-27-sk-hynix.jpg",
  "./img/2026-12-27-snake.jpg",
  "./img/2026-12-27-dog.jpg",
  "./img/2026-12-27-shin.jpg",
  "./img/2026-12-27-kbs.jpg",
  "./img/2026-12-27-beagle.jpg",
  "./img/2026-12-27-peterpan.jpg",
  "./img/2026-12-28-snow.jpg",
  "./img/2026-12-28-carton.jpg",
  "./img/2026-12-28-hynix.jpg",
  "./img/2026-12-28-heatpump.jpg",
  "./img/2026-12-28-geunjeong.jpg",
  "./img/2026-12-28-andreeva.jpg",
  "./img/2026-12-28-lumiere.jpg",
  "./img/2026-12-28-jeonbongjun.jpg"
];

var OFFLINE_FALLBACK_HTML = [
  "<!DOCTYPE html><html lang=\"ko\"><head><meta charset=\"utf-8\">",
  "<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">",
  "<title>윤서신문</title><style>",
  "body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;",
  "background:#f3ecdf;color:#1a1712;font-family:Pretendard,-apple-system,\"Apple SD Gothic Neo\",sans-serif;",
  "text-align:center;padding:24px;line-height:1.7}",
  "b{display:block;font-size:19px;margin-bottom:8px}",
  "p{margin:0;color:#4a443a;font-size:15px}",
  "</style></head><body><div>",
  "<b>📡 아직 저장된 신문이 없어요</b>",
  "<p>인터넷이 되는 곳에서 윤서신문을 한 번 열어 두면,<br>그다음부터는 인터넷이 없어도 볼 수 있어요.</p>",
  "</div></body></html>"
].join("");

/* ── 설치: 지금 있는 신문과 사진을 미리 저장 ─────────────── */
self.addEventListener("install", function(event){
  event.waitUntil((async function(){
    var cache = await caches.open(CACHE_NAME);
    await Promise.all(PRECACHE_URLS.map(async function(url){
      try{
        var res = await fetch(new Request(url, { cache: "reload" }));
        if(res && (res.ok || res.type === "opaque")){
          await cache.put(new URL(url, SCOPE).href, res);
        }
      }catch(e){ /* 한 장 실패해도 설치를 막지 않음 */ }
    }));
    await self.skipWaiting();
  })());
});

/* ── 활성화: 옛 캐시 정리 후 바로 화면을 넘겨받음 ─────────── */
self.addEventListener("activate", function(event){
  event.waitUntil((async function(){
    var keys = await caches.keys();
    await Promise.all(keys.map(function(key){
      if(key.indexOf(CACHE_PREFIX) === 0 && key !== CACHE_NAME) return caches.delete(key);
      return null;
    }));
    await self.clients.claim();
  })());
});

/* ── 요청 처리 ──────────────────────────────────────────── */
self.addEventListener("fetch", function(event){
  var req = event.request;
  if(req.method !== "GET") return;

  var url;
  try{ url = new URL(req.url); }catch(e){ return; }
  if(url.origin !== self.location.origin) return;          /* 바깥 사이트는 그대로 */
  if(url.pathname.indexOf(new URL(SCOPE).pathname) !== 0) return; /* 효신신문 등 다른 앱은 건드리지 않음 */

  var isHTML = req.mode === "navigate" ||
    url.pathname.slice(-1) === "/" ||
    /\.html?$/.test(url.pathname) ||
    (req.headers.get("accept") || "").indexOf("text/html") !== -1;

  if(isHTML){
    event.respondWith(networkFirstHTML(req));
  }else{
    event.respondWith(staleWhileRevalidate(event, req));
  }
});

/* 1면 HTML: 온라인이면 항상 최신 호를 받아 저장, 오프라인이면 저장된 마지막 호 */
async function networkFirstHTML(req){
  var cache = await caches.open(CACHE_NAME);
  try{
    var res = await fetch(req, { cache: "no-store" });
    if(res && res.ok){
      try{ await cache.put(INDEX_URL, res.clone()); }catch(e){}
      return res;
    }
    throw new Error("bad response");
  }catch(e){
    var cached = await cache.match(INDEX_URL);
    if(!cached) cached = await cache.match(new URL("./", SCOPE).href);
    if(!cached) cached = await cache.match(req, { ignoreSearch: true });
    if(cached) return cached;
    return new Response(OFFLINE_FALLBACK_HTML, {
      status: 200,
      headers: { "Content-Type": "text/html; charset=utf-8" }
    });
  }
}

/* 사진·아이콘 등: 저장된 것 먼저, 없으면 받아서 저장 */
function staleWhileRevalidate(event, req){
  var networkPromise = fetch(req).then(function(res){
    if(res && res.ok){
      var copy = res.clone();
      caches.open(CACHE_NAME).then(function(cache){
        return cache.put(req, copy);
      }).catch(function(){});
    }
    return res;
  }).catch(function(){ return null; });

  event.respondWith((async function(){
    var cache = await caches.open(CACHE_NAME);
    var cached = await cache.match(req, { ignoreSearch: true });
    if(cached){
      event.waitUntil(networkPromise.catch(function(){}));
      return cached;
    }
    var res = await networkPromise;
    if(res) return res;
    var downloaded = await cache.match(req, { ignoreSearch: true });
    if(downloaded) return downloaded;
    return new Response("", { status: 504, statusText: "Offline" });
  })());
}
