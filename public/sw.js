// Karvan veb push service worker-i (FR-BLD-09). Minimal: bildiriş göstərir, kliklənəndə panelə aparır.

self.addEventListener("push", (event) => {
  let data = { title: "Karvan", body: "" };
  try {
    data = event.data.json();
  } catch {
    data.body = event.data?.text() ?? "";
  }
  event.waitUntil(
    self.registration.showNotification(data.title || "Karvan", {
      body: data.body,
      icon: "/icon.svg",
      data: { linkPath: data.linkPath || "/dashboard" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const path = event.notification.data?.linkPath || "/dashboard";
  event.waitUntil(self.clients.openWindow(path));
});
