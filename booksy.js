(() => {
  const links = document.querySelectorAll("[data-booksy-open]");
  const dialog = document.createElement("dialog");
  if (!links.length || typeof dialog.showModal !== "function") return;

  dialog.id = "booking-dialog";
  dialog.className = "booking-dialog";
  dialog.setAttribute("aria-labelledby", "booking-dialog-title");
  dialog.innerHTML = `
    <div class="booking-dialog-header">
      <div>
        <h2 id="booking-dialog-title">Rezerwacja wizyty</h2>
        <a class="text-link">Otwórz w Booksy <span class="click-pointer" aria-hidden="true"></span></a>
      </div>
      <form method="dialog">
        <button class="booking-close" type="submit" aria-label="Zamknij rezerwację" autofocus>×</button>
      </form>
    </div>
    <div class="booking-dialog-content">
      <div class="booking-status">
        <p role="status">Ładowanie rezerwacji…</p>
        <button class="button button--black" type="button" hidden>Spróbuj ponownie</button>
      </div>
      <div class="booksy-booking"></div>
    </div>`;
  document.body.append(dialog);

  const directLink = dialog.querySelector(".text-link");
  directLink.href = links[0].href;

  const host = dialog.querySelector(".booksy-booking");
  const status = dialog.querySelector(".booking-status");
  const message = status.querySelector("[role=status]");
  const retry = status.querySelector("button");
  let finishPendingLoad;
  let attempts = 0;

  function loadWidget() {
    if (finishPendingLoad || host.querySelector("iframe")) return;
    message.textContent = "Ładowanie rezerwacji…";
    if (document.activeElement === retry) directLink.focus();
    retry.hidden = true;
    status.hidden = false;

    const iframeTitle = "Rezerwacja fizjoterapii przez Booksy";
    const script = document.createElement("script");
    const widgetUrl = new URL("https://booksy.com/widget-2021/code.js?id=207144&country=pl&lang=pl&mode=inline");
    // Booksy skips widget script URLs that it has already initialized on this page.
    attempts += 1;
    if (attempts > 1) widgetUrl.searchParams.set("retry", attempts);
    script.src = widgetUrl.href;
    const listeners = new AbortController();
    const { signal } = listeners;

    function finishLoading() {
      clearTimeout(slowLoad);
      listeners.abort();
      finishPendingLoad = null;
    }

    function showFallback() {
      finishLoading();
      host.replaceChildren();
      message.textContent = "Kalendarz się nie załadował. Spróbuj ponownie lub wybierz „Otwórz w Booksy”.";
      retry.hidden = false;
    }

    // Booksy can still report ready after a slow load. Keep this frame until retry or a loader error.
    const slowLoad = window.setTimeout(() => {
      message.textContent = "Kalendarz nadal się ładuje. Możesz poczekać lub spróbować ponownie.";
      retry.hidden = false;
    }, 12000);
    finishPendingLoad = finishLoading;

    window.addEventListener("message", (event) => {
      const frame = host.querySelector("iframe");
      if (event.origin !== "https://booksy.com" || !frame || event.source !== frame.contentWindow) return;
      if (!event.data?.events?.ready) return;
      frame.title = iframeTitle;
      finishLoading();
      status.hidden = true;
    }, { signal });

    script.addEventListener("load", () => {
      const frame = host.querySelector("iframe");
      if (frame) frame.title = iframeTitle;
    }, { once: true, signal });
    script.addEventListener("error", showFallback, { once: true, signal });
    host.replaceChildren(script);
  }

  retry.addEventListener("click", () => {
    finishPendingLoad?.();
    host.replaceChildren();
    loadWidget();
  });

  function prepareWidget() {
    if (attempts === 0) loadWidget();
  }

  links.forEach((link) => {
    link.setAttribute("aria-haspopup", "dialog");
    link.addEventListener("pointerenter", (event) => {
      if (event.pointerType === "mouse") prepareWidget();
    });
    link.addEventListener("focus", prepareWidget, { once: true });
    link.addEventListener("click", (event) => {
      if (event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      event.preventDefault();
      dialog.showModal();
      loadWidget();
    });
  });

  const bookingSection = document.getElementById("rezerwacja");
  if (bookingSection && location.hash === "#rezerwacja") {
    prepareWidget();
  } else if (bookingSection && "IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      prepareWidget();
    }, { rootMargin: "240px 0px" });
    observer.observe(bookingSection);
  }
})();
