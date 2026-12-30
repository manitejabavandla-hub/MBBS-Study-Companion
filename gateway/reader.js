// Online reader only. Every document request is independently authorized by the server.
(() => {
  const root = document.documentElement;
  const account = "/?next=" + encodeURIComponent(location.pathname) + location.hash;
  const channel = typeof BroadcastChannel === "function" ? new BroadcastChannel("mbbs-lease") : null;
  let checking = false, done = false, until = 0;
  const hide = () => root.removeAttribute("data-reading");
  function lock() {
    if (done) return;
    done = true;
    hide();
    document.body.replaceChildren();
    location.replace(account);
  }
  async function check() {
    if (checking || done || document.hidden) return;
    if (!navigator.onLine) return lock();
    checking = true;
    try {
      const response = await fetch("/session/pulse", {
        method: "POST", cache: "no-store", signal: AbortSignal.timeout(8000)
      });
      if (response.status !== 204) return lock();
      until = Date.now() + 40000;
      if (!done && !document.hidden) root.setAttribute("data-reading", "");
    } catch { lock(); }
    finally { checking = false; }
  }
  const stop = document.createElement("button");
  stop.textContent = "End reading";
  stop.style.cssText = "display:block;margin:14px auto;padding:12px 20px;border:1px solid #b6c5dc;border-radius:8px;background:#fffefa;color:#173870;font:16px system-ui;cursor:pointer";
  stop.onclick = async () => {
    stop.disabled = true;
    hide();
    try {
      await fetch("/session/stop", {method:"POST", signal:AbortSignal.timeout(5000)});
    } catch { /* server lease expires automatically */ }
    channel?.postMessage("lock");
    lock();
  };
  // Keep the exit visible before long chapters without changing the order of existing siblings.
  document.body.prepend(stop);
  if (channel) channel.onmessage = e => { if (e.data === "lock") lock(); };
  addEventListener("offline", lock);
  addEventListener("pagehide", hide);
  addEventListener("pageshow", () => { hide(); check(); });
  document.addEventListener("visibilitychange", () => document.hidden ? hide() : check());
  setInterval(() => {
    if (until && Date.now() >= until) lock();
    else if (!document.hidden && Date.now() >= until - 15000) check();
  }, 1000);
  check();
})();
