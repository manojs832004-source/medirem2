
self.addEventListener('push', function(event) {
  const data = event.data.json();
  const options = {
    body: data.body,
    icon: '/icon-192x192.png', // Path to your app's icon
    badge: '/icon-72x72.png', // Path to a smaller badge icon
    vibrate: [200, 100, 200, 100, 200, 100, 200], // Vibration pattern
    tag: 'medication-reminder', // Ensures multiple reminders don't stack up visually
    renotify: true,
    actions: [
      { action: 'dismiss', title: 'Dismiss' },
      // You could add a 'snooze' action here in the future
    ]
  };

  event.waitUntil(
    self.registration.showNotification(data.title, options)
  );
});

self.addEventListener('notificationclick', function(event) {
  event.notification.close();
  // Future: Handle clicks to open the app or snooze
});
