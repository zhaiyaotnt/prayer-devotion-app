// Keep the cached shell usable until a complete replacement controls this page.
export function watchUpdates(workers: ServiceWorkerContainer, page: Document, win: Window, safeToReload: () => boolean) {
  let controller = workers.controller;
  let pending = false, reloading = false, checking = false;
  let timer: number | undefined;
  function apply() {
    if (!pending || reloading || page.visibilityState !== 'visible') return;
    if (!safeToReload()) {
      if (timer === undefined) timer = win.setTimeout(() => { timer = undefined; apply(); }, 1000);
      return;
    }
    reloading = true;
    win.location.reload();
  }
  workers.addEventListener('controllerchange', () => {
    const next = workers.controller;
    if (!next || next === controller) return;
    if (controller) pending = true; // First installation does not require a reload.
    controller = next;
    apply();
  });
  let registration: ServiceWorkerRegistration | undefined;
  async function check() {
    apply();
    if (checking || reloading || page.visibilityState !== 'visible') return;
    checking = true;
    try {
      registration ??= await workers.register('./sw.js', {updateViaCache: 'none'});
      await registration.update();
    } catch { /* Offline or interrupted download: keep using the installed version. */ }
    finally { checking = false; }
  }
  page.addEventListener('visibilitychange', check);
  win.addEventListener('pageshow', check);
  win.addEventListener('online', check);
  void check();
}
