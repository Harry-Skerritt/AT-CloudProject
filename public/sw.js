const cache_name = 'omnitask-cache';
const urls_to_cache = [ '/', '/favicon.svg' ];

self.addEventListener("install", event => {
    console.log("Service worker installed");
    event.waitUntil(
        caches.open(cache_name).then(cache => {
            return cache.addAll(urls_to_cache);
        })
    )
});

self.addEventListener("activate", event => {
    console.log("Service worker activated");
});