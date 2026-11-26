(() => {
  "use strict";

  const mobileMenu = document.querySelector(".mobile-menu");

  if (mobileMenu) {
    const summary = mobileMenu.querySelector("summary");

    mobileMenu.addEventListener("click", (event) => {
      if (event.target.closest("a")) {
        mobileMenu.open = false;
      }
    });

    document.addEventListener("click", (event) => {
      if (mobileMenu.open && !mobileMenu.contains(event.target)) {
        mobileMenu.open = false;
      }
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && mobileMenu.open) {
        mobileMenu.open = false;
        summary.focus();
      }
    });

    matchMedia("(min-width: 701px)").addEventListener("change", () => {
      mobileMenu.open = false;
    });
  }

  for (const player of document.querySelectorAll(".film-player")) {
    const film = player.querySelector("video");
    const playButton = player.querySelector(".film-play");
    const showPlay = () => { playButton.hidden = false; };

    playButton.addEventListener("click", () => {
      film.play().catch(() => {
        film.controls = true;
        showPlay();
      });
    });

    film.addEventListener("play", () => {
      film.controls = true;
      if (document.activeElement === playButton) {
        film.focus({ preventScroll: true });
      }
      playButton.hidden = true;
    });

    film.addEventListener("pause", showPlay);
    film.addEventListener("ended", showPlay);
    film.addEventListener("error", showPlay);
    film.controls = false;
    showPlay();
  }

  const hero = document.querySelector("[data-hero]");

  if (!hero) {
    return;
  }

  const panels = Array.from(hero.querySelectorAll("[data-hero-panel]"));
  const videos = panels.map((panel) => panel.querySelector("video"));
  const selectors = hero.querySelector("[data-hero-selectors]");
  const sceneButtons = Array.from(selectors.querySelectorAll("button"));
  const desktop = matchMedia("(min-width: 1024px)");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const connection = navigator.connection;

  let currentScene = panels.findIndex((panel) => panel.hasAttribute("data-current"));
  let visible = !("IntersectionObserver" in window);

  function updatePlayback() {
    const autoplay = !reducedMotion.matches && !connection?.saveData;
    const shouldPlay = visible && !document.hidden && autoplay;
    const activeVideos = shouldPlay ? (desktop.matches ? videos : [videos[currentScene]]) : [];

    for (const video of videos) {
      if (!activeVideos.includes(video)) {
        video.pause();
        continue;
      }

      if (!video.hasAttribute("src")) {
        video.muted = true;
        video.src = video.dataset.source;
      }

      video.play().catch(() => {
        // Autoplay can be blocked or interrupted by a scroll or scene change.
      });
    }
  }

  sceneButtons.forEach((button, index) => {
    button.addEventListener("click", () => {
      currentScene = index;
      panels.forEach((panel, panelIndex) => {
        panel.toggleAttribute("data-current", panelIndex === index);
        sceneButtons[panelIndex].setAttribute("aria-pressed", String(panelIndex === index));
      });
      updatePlayback();
    });
  });

  if ("IntersectionObserver" in window) {
    const threshold = 0.14;

    new IntersectionObserver(([entry]) => {
      visible = entry.intersectionRatio >= threshold;
      updatePlayback();
    }, { threshold }).observe(hero);
  }

  document.addEventListener("visibilitychange", updatePlayback);
  desktop.addEventListener("change", updatePlayback);
  reducedMotion.addEventListener("change", updatePlayback);
  connection?.addEventListener("change", updatePlayback);
  selectors.hidden = false;
  updatePlayback();
})();
