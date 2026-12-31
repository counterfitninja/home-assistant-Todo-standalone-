const cacheName = "todo-shell-v1";

export async function registerServiceWorker(): Promise<void> {
  if (!("serviceWorker" in navigator)) return;
  try {
    await navigator.serviceWorker.register("/sw.js", { scope: "/" });
  } catch {
    // Offline task state remains usable when service-worker registration is unavailable.
  }
}

export { cacheName };
