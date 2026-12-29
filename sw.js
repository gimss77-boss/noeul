/* 노을 당구동호회 점수판 v1.16 — 독립형 PWA 서비스 워커
 * 캐시 우선(Cache-First): 한 번 받아 둔 파일은 인터넷이 끊겨도 그대로 연다.
 * 앱을 새 버전으로 바꿀 때는 아래 CACHE 이름의 버전을 올리면(old 캐시는 activate 에서 지움)
 * 휴대폰이 새 파일을 다시 받는다. */
'use strict';

var CACHE = 'noeul-v1.16.1-pwa';
var PRECACHE = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-192.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png'
];

self.addEventListener('install', function(event){
  event.waitUntil(
    caches.open(CACHE).then(function(cache){
      return cache.addAll(PRECACHE.map(function(url){ return new Request(url, {cache:'reload'}); }));
    }).then(function(){ return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function(event){
  event.waitUntil(
    caches.keys().then(function(keys){
      return Promise.all(keys.filter(function(k){
        return k.indexOf('noeul-') === 0 && k !== CACHE;
      }).map(function(k){ return caches.delete(k); }));
    }).then(function(){ return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function(event){
  var req = event.request;
  if(req.method !== 'GET') return;
  var url;
  try{ url = new URL(req.url); }catch(e){ return; }
  if(url.origin !== self.location.origin) return;

  /* 화면 열기(주소 이동): 인터넷이 없어도 캐시에 있는 index.html 로 바로 연다 */
  if(req.mode === 'navigate'){
    event.respondWith(
      caches.open(CACHE).then(function(cache){
        return cache.match('./index.html').then(function(hit){
          if(hit) return hit;
          return fetch(req).then(function(res){
            if(res && res.ok) cache.put('./index.html', res.clone());
            return res;
          }).catch(function(){ return cache.match('./') || Response.error(); });
        });
      })
    );
    return;
  }

  /* 나머지 파일(아이콘·매니페스트·서비스 워커): 캐시 우선, 없으면 인터넷에서 받아 캐시에 넣는다 */
  event.respondWith(
    caches.open(CACHE).then(function(cache){
      return cache.match(req, {ignoreSearch:true}).then(function(hit){
        if(hit) return hit;
        return fetch(req).then(function(res){
          if(res && res.ok && res.type === 'basic') cache.put(req, res.clone());
          return res;
        }).catch(function(){ return Response.error(); });
      });
    })
  );
});
