/* 효신신문 오프라인 서비스 워커
   - 1면 HTML(지난 호까지 모두 들어 있는 index.html): 네트워크 우선, 실패하면 저장된 사본
   - 사진·아이콘·매니페스트: 저장된 것 먼저 주고, 뒤에서 조용히 새 사본으로 갱신
   - 새 호에 새 사진이 늘어도 처음 불러올 때 자동으로 저장됩니다.
*/
var CACHE_VERSION = 27;
var CACHE_NAME = "hyoshin-news-cache-v" + CACHE_VERSION;
var CACHE_PREFIX = "hyoshin-news-cache-";
var SCOPE = self.registration.scope;
var INDEX_URL = new URL("./index.html", SCOPE).href;

var PRECACHE_URLS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./apple-touch-icon.png",
  "./icon-192.png",
  "./icon-512.png",
  "./img/ddp.jpg",
  "./img/stadium.jpg",
  "./img/stars.jpg",
  "./img/snow.jpg",
  "./img/lantern.jpg",
  "./img/snowboard.jpg",
  "./img/miami.jpg",
  "./img/berlin.jpg",
  "./img/tuna.jpg",
  "./img/cheonggye.jpg",
  "./img/seyoung.jpg",
  "./img/panda.jpg",
  "./img/dino.jpg",
  "./img/robot.jpg",
  "./img/2026-12-17-plane.jpg",
  "./img/2026-12-17-platform.jpg",
  "./img/2026-12-17-dome.jpg",
  "./img/2026-12-17-wright.jpg",
  "./img/2026-12-17-milk.jpg",
  "./img/2026-12-18-mcd.jpg",
  "./img/2026-12-18-robot.jpg",
  "./img/2026-12-18-botanic.jpg",
  "./img/2026-12-18-nutcracker.jpg",
  "./img/2026-12-19-tree.jpg",
  "./img/2026-12-19-ginger.jpg",
  "./img/2026-12-19-baseball.jpg",
  "./img/2026-12-19-history.jpg",
  "./img/2026-12-20-malatang.jpg",
  "./img/2026-12-20-gold.jpg",
  "./img/2026-12-20-robot.jpg",
  "./img/2026-12-20-art.jpg",
  "./img/2026-12-20-history.jpg",
  "./img/2026-12-21-patjuk.jpg",
  "./img/2026-12-21-plane.jpg",
  "./img/2026-12-21-aicar.jpg",
  "./img/2026-12-21-laptop.jpg",
  "./img/2026-12-21-apollo.jpg",
  "./img/2026-12-22-patjuk.jpg",
  "./img/2026-12-22-car.jpg",
  "./img/2026-12-22-gwanghwamun.jpg",
  "./img/2026-12-22-boat.jpg",
  "./img/2026-12-22-beethoven.jpg",
  "./img/2026-12-23-lee.jpg",
  "./img/2026-12-23-kt.jpg",
  "./img/2026-12-23-ice.jpg",
  "./img/2026-12-23-lunch.jpg",
  "./img/2026-12-23-transistor.jpg",
  "./img/2026-12-24-santa.jpg",
  "./img/2026-12-24-starship.jpg",
  "./img/2026-12-24-moon.jpg",
  "./img/2026-12-24-robot.jpg",
  "./img/2026-12-24-earthrise.jpg",
  "./img/2026-12-25-snow.jpg",
  "./img/2026-12-25-moon.jpg",
  "./img/2026-12-25-whale.jpg",
  "./img/2026-12-26-snow.jpg",
  "./img/2026-12-26-space.jpg",
  "./img/2026-12-26-sea.jpg",
  "./img/2026-12-27-snowroad.jpg",
  "./img/2026-12-27-tiangong.jpg",
  "./img/2026-12-27-snake.jpg",
  "./img/2026-12-27-shinyubin.jpg",
  "./img/2026-12-28-penguin.jpg",
  "./img/2026-12-28-milk.jpg",
  "./img/2026-12-28-map.jpg",
  "./img/2026-12-28-kim.jpg",
  "./img/2026-12-29-ice.jpg",
  "./img/2026-12-29-glasses.jpg",
  "./img/2026-12-29-lee.jpg",
  "./img/2026-12-29-hwang.jpg",
  "./img/2026-12-30-yundongju.jpg",
  "./img/2026-12-30-kimyeonkoung.jpg",
  "./img/2026-12-31-bosingak.jpg",
  "./img/2026-12-31-moon.jpg",
  "./img/2026-12-31-lebron.jpg",
  "./img/2027-01-01-lamb.jpg",
  "./img/2027-01-01-meteor.jpg"
];

var OFFLINE_FALLBACK_HTML = [
  "<!DOCTYPE html><html lang=\"ko\"><head><meta charset=\"utf-8\">",
  "<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">",
  "<title>효신신문</title><style>",
  "body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;",
  "background:#FFF7E6;color:#4A3A27;font-family:Pretendard,-apple-system,\"Apple SD Gothic Neo\",sans-serif;",
  "text-align:center;padding:24px;line-height:1.7}",
  "b{display:block;font-size:19px;margin-bottom:8px}",
  "p{margin:0;color:#7B664E;font-size:15px}",
  "</style></head><body><div>",
  "<b>🐣 아직 저장된 신문이 없어요</b>",
  "<p>인터넷이 되는 곳에서 효신신문을 한 번 열어 두면,<br>그다음부터는 인터넷이 없어도 볼 수 있어요.</p>",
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
  if(url.pathname.indexOf(new URL(SCOPE).pathname) !== 0) return; /* 윤서신문 등 다른 앱은 건드리지 않음 */

  var isHTML = req.mode === "navigate" ||
    url.pathname.slice(-1) === "/" ||
    /\.html?$/.test(url.pathname) ||
    (req.headers.get("accept") || "").indexOf("text/html") !== -1;

  if(isHTML){
    networkFirstHTML(event, req);
  }else{
    event.respondWith(staleWhileRevalidate(event, req));
  }
});

/* 1면 HTML: 온라인이면 3초 안에 최신 호를 받아 저장하고 보여 줌.
   3초가 지나거나 실패하면 저장된 마지막 호를 바로 보여 주고(없으면 오프라인 안내),
   뒤에서 늦게 받아진 최신 호가 성공하면 다음 열기를 위해 캐시만 조용히 갱신합니다. */
var HTML_TIMEOUT_MS = 3000;
var HTML_BACKGROUND_TIMEOUT_MS = 20000;

function networkFirstHTML(event, req){
  var cachePromise = caches.open(CACHE_NAME);
  var controller = (typeof AbortController !== "undefined") ? new AbortController() : null;
  var fetchInit = { cache: "no-store" };
  if(controller) fetchInit.signal = controller.signal;

  var networkPromise = fetch(req, fetchInit).then(function(res){
    return (res && res.ok) ? res : null;
  }).catch(function(){ return null; });

  /* 성공한 응답은 타임아웃 여부와 상관없이 캐시에 조용히 저장 */
  var backgroundUpdate = networkPromise.then(function(res){
    if(!res) return null;
    return cachePromise.then(function(cache){
      return cache.put(INDEX_URL, res.clone());
    }).catch(function(){});
  }).catch(function(){});

  /* 3초 타임아웃 뒤에도 백그라운드 요청이 영원히 남지 않도록 타이머로 정리 */
  var backgroundTimer = setTimeout(function(){
    try{ if(controller) controller.abort(); }catch(e){}
  }, HTML_BACKGROUND_TIMEOUT_MS);
  backgroundUpdate.then(function(){ clearTimeout(backgroundTimer); });

  var timeoutTimer = null;
  var timeoutPromise = new Promise(function(resolve){
    timeoutTimer = setTimeout(function(){ resolve(null); }, HTML_TIMEOUT_MS);
  });

  event.waitUntil(backgroundUpdate);

  event.respondWith((async function(){
    var cached = null;
    try{
      var cache = await cachePromise;
      cached = await cache.match(INDEX_URL);
      if(!cached) cached = await cache.match(new URL("./", SCOPE).href);
      if(!cached) cached = await cache.match(req, { ignoreSearch: true });
    }catch(e){}

    var res = await Promise.race([networkPromise, timeoutPromise]);
    clearTimeout(timeoutTimer);

    if(res && res.ok){
      await backgroundUpdate; /* 캐시 저장이 끝나면 그대로 반환 */
      return res;
    }
    if(cached) return cached;
    return new Response(OFFLINE_FALLBACK_HTML, {
      status: 200,
      headers: { "Content-Type": "text/html; charset=utf-8" }
    });
  })());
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
