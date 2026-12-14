// Qding PWA 서비스워커
// - 같은 출처의 정적 파일만 캐시 (네트워크 우선 → 실패 시 캐시)
// - Supabase API·CDN 요청은 건드리지 않음 (대기 정보는 항상 최신이어야 함)
// - admin/ 관리자 페이지는 PWA가 아니므로 캐시하지 않음
// 정적 파일을 바꾸면 CACHE_NAME 버전을 올린다.
const CACHE_NAME = 'qrwait-pwa-v3';
const APP_SHELL = [
  './wait.html',
  './style.css',
  './common.js',
  './config.js',
  './manifest.json',
  './icon.svg',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)),
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (url.pathname.includes('/admin/')) return;

  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return response;
      })
      // ?store= 같은 쿼리가 달라도 같은 페이지 캐시를 사용
      .catch(() => caches.match(request, { ignoreSearch: true })),
  );
});
