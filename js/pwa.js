// Installs the service worker and offers "Update now" when a new version
// has been published. Nothing reloads without the user's tap, so a
// recording or a half-filled form is never lost to an update.

export function startOfflineSupport({ onUpdateReady, onError }) {
  const sw = navigator.serviceWorker;
  if (!sw || !window.isSecureContext) return;

  let reloading = false;
  // Only reload for an update the user asked for: the very first install
  // also takes control, and that must not reload the page.
  let updateRequested = false;
  sw.addEventListener("controllerchange", () => {
    if (!updateRequested || reloading) return;
    reloading = true;
    location.reload();
  });

  function offer(worker) {
    onUpdateReady(() => {
      updateRequested = true;
      worker.postMessage("update-now");
    });
  }

  function watch(registration) {
    // A new version that finished installing while the app was closed.
    if (registration.waiting && sw.controller) offer(registration.waiting);
    registration.addEventListener("updatefound", () => {
      const worker = registration.installing;
      if (!worker) return;
      worker.addEventListener("statechange", () => {
        // With no controller this is the first install, not an update.
        if (worker.state === "installed" && sw.controller) offer(worker);
      });
    });
  }

  sw.register("sw.js", { scope: "./" })
    .then((registration) => {
      watch(registration);
      // A home-screen app can stay open for days, so look for a new version
      // each time it comes back to the front.
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible" && navigator.onLine) {
          registration.update().catch(() => {});
        }
      });
    })
    .catch((err) => onError(err));
}
