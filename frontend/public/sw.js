
self.addEventListener('push', (event) => {
  let data = {};

  try {
    data = event.data ? event.data.json() : {};
  } catch (_) {
    data = { body: event.data?.text() || '' };
  }

  const title = data.title || 'Murabbi update';

  const options = {
    body: data.body || 'You have a new notification.',
    icon: '/logo.png',
    badge: '/logo.png',
    data: {
      url: data.url || '/portal'
    },
    tag: data.tag || 'murabbi-notification'
  };

  event.waitUntil(
    self.registration.showNotification(title, options)
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  const url = event.notification.data?.url || '/portal';

  event.waitUntil(
    clients.matchAll({
      type: 'window',
      includeUncontrolled: true
    }).then((windows) => {
      const existing = windows.find(
        (client) =>
          new URL(client.url).origin === self.location.origin
      );

      if (existing) {
        existing.focus();

        if ('navigate' in existing) {
          existing.navigate(url);
        }

        return;
      }

      return clients.openWindow(url);
    })
  );
});
