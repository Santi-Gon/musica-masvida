import { clientsClaim } from 'workbox-core';
import { CacheableResponsePlugin } from 'workbox-cacheable-response';
import { ExpirationPlugin } from 'workbox-expiration';
import { createHandlerBoundToURL, precacheAndRoute } from 'workbox-precaching';
import { NavigationRoute, registerRoute } from 'workbox-routing';
import { NetworkFirst } from 'workbox-strategies';

self.skipWaiting();
clientsClaim();

precacheAndRoute(self.__WB_MANIFEST);

registerRoute(
  new NavigationRoute(createHandlerBoundToURL('/index.html'), {
    denylist: [/^\/api\//],
  }),
);

const useCachedPublicDataAfterServerError = {
  fetchDidSucceed: ({ response }) => {
    if (response.status >= 500) {
      throw new Error(`Public API returned HTTP ${response.status}`);
    }
    return response;
  },
};

registerRoute(
  ({ request, url }) =>
    request.method === 'GET' &&
    /\/api\/v1\/(?:events|teachers|pricing)\/?$/.test(url.pathname),
  new NetworkFirst({
    cacheName: 'public-api-v1',
    networkTimeoutSeconds: 3,
    plugins: [
      new CacheableResponsePlugin({ statuses: [200] }),
      new ExpirationPlugin({ maxEntries: 30, maxAgeSeconds: 60 * 60 }),
      useCachedPublicDataAfterServerError,
    ],
  }),
);

self.addEventListener('push', (event) => {
  let data = {};
  if (event.data) {
    try {
      data = event.data.json();
    } catch {
      data = { title: 'Nueva notificación', body: event.data.text() };
    }
  }

  const title = data.title || 'Música Más Vida';
  const options = {
    body: data.body || 'Tienes un nuevo mensaje.',
    icon: data.icon || '/icons/pwa-192.png',
    badge: '/icons/pwa-192.png',
    data: {
      url: data.url || '/',
    },
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const urlToOpen = event.notification.data?.url || '/';

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      // Check if there is already a window/tab open with the target URL
      for (let i = 0; i < windowClients.length; i++) {
        const client = windowClients[i];
        if (client.url === urlToOpen && 'focus' in client) {
          return client.focus();
        }
      }
      // If not, open a new window/tab
      if (clients.openWindow) {
        return clients.openWindow(urlToOpen);
      }
    })
  );
});
