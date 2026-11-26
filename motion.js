(() => {
  "use strict";

  const { gsap, Lenis, ScrollTrigger } = window;
  const hero = document.querySelector("[data-hero]");

  if (!gsap) {
    return;
  }

  if (ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
  }

  const pageIntro = document.querySelector(".page-intro");
  const photoFrames = document.querySelectorAll("[data-photo-reveal]");
  const ruleLists = document.querySelectorAll("[data-rule-reveal]");
  const revealedPhotos = new WeakSet();
  const revealedRules = new WeakSet();
  const prefersMotion = "(prefers-reduced-motion: no-preference)";
  let openingPending = matchMedia(prefersMotion).matches && ["", "#start", "#intro"].includes(location.hash);
  let pageIntroPlayed = false;

  gsap.matchMedia().add(`(hover: hover) and (pointer: fine) and ${prefersMotion}`, () => {
    const buttonSelector = "button:enabled, a:is(.button, .header-contact, .text-link, .skip-link, [data-hover-cursor])[href], .mobile-menu > summary";
    const dot = document.createElement("span");
    dot.className = "hover-cursor";
    dot.setAttribute("aria-hidden", "true");
    document.body.append(dot);

    const moveX = gsap.quickTo(dot, "x", { duration: 0.18, ease: "power3.out" });
    const moveY = gsap.quickTo(dot, "y", { duration: 0.18, ease: "power3.out" });
    let activeArea;
    let pointerPosition;

    const hide = () => {
      activeArea?.classList.remove("has-hover-cursor");
      activeArea = undefined;
      dot.classList.remove("is-visible", "is-over-control");
    };

    const update = (target, pointerMoved = false) => {
      const button = target?.closest(buttonSelector);
      const area = button || target?.closest(".offer-section");
      if (!area) {
        if (activeArea) hide();
        return;
      }

      const { clientX, clientY } = pointerPosition;
      if (!activeArea) {
        moveX(clientX, clientX);
        moveY(clientY, clientY);
        dot.classList.add("is-visible");
      } else if (pointerMoved) {
        moveX(clientX);
        moveY(clientY);
      }
      if (activeArea !== area) {
        activeArea?.classList.remove("has-hover-cursor");
        activeArea = area;
        area.classList.add("has-hover-cursor");
        const layer = area.closest("dialog[open]") || document.body;
        if (dot.parentElement !== layer) layer.append(dot);
      }
      dot.classList.toggle("is-over-control", Boolean(button || target.closest("a")));
    };

    const move = ({ pointerType, clientX, clientY, target }) => {
      if (pointerType !== "mouse") return;

      pointerPosition = { clientX, clientY };
      update(target, true);
    };

    const syncOnScroll = () => {
      if (pointerPosition) {
        update(document.elementFromPoint(pointerPosition.clientX, pointerPosition.clientY));
      }
    };

    const reset = () => {
      pointerPosition = undefined;
      hide();
    };

    window.addEventListener("pointermove", move);
    window.addEventListener("scroll", syncOnScroll, { capture: true, passive: true });
    document.documentElement.addEventListener("pointerleave", reset);
    window.addEventListener("pointercancel", reset);
    window.addEventListener("blur", reset);

    return () => {
      reset();
      window.removeEventListener("pointermove", move);
      window.removeEventListener("scroll", syncOnScroll, true);
      document.documentElement.removeEventListener("pointerleave", reset);
      window.removeEventListener("pointercancel", reset);
      window.removeEventListener("blur", reset);
      dot.remove();
    };
  });

  if (Lenis) {
    gsap.matchMedia().add(`(min-width: 1024px) and (hover: hover) and (pointer: fine) and ${prefersMotion}`, () => {
      const lenis = new Lenis({
        duration: 1,
        stopInertiaOnNavigate: true,
        virtualScroll: () => !document.querySelector(".booking-dialog[open]"),
      });
      if (ScrollTrigger) lenis.on("scroll", ScrollTrigger.update);

      const tick = (seconds) => lenis.raf(seconds * 1000);
      const releaseWheelScroll = (event) => {
        if (lenis.isScrolling === "smooth" && event.target.closest('a[href^="#"], [data-booksy-open]')) {
          lenis.scrollTo(window.scrollY, { immediate: true });
        }
      };

      gsap.ticker.add(tick);
      document.addEventListener("click", releaseWheelScroll, true);
      return () => {
        document.removeEventListener("click", releaseWheelScroll, true);
        gsap.ticker.remove(tick);
        lenis.destroy();
      };
    });
  }

  document.addEventListener("click", (event) => {
    if (event.target.closest('a[href^="#"]:not(.skip-link)')) {
      const root = document.documentElement;
      root.classList.add("smooth-anchor-scroll");
      requestAnimationFrame(() => root.classList.remove("smooth-anchor-scroll"));
    }
  }, true);

  function playOpening(desktop) {
    const opening = gsap.timeline({ defaults: { ease: "power2.out" } });
    const [left, middle, right] = hero.querySelectorAll(".hero-video-frame");
    const frames = desktop ? [middle, left, right] : [hero.querySelector("[data-current] .hero-video-frame")];
    const inset = desktop ? "inset(7% 6% 5%)" : "inset(9% 7% 6%)";

    for (const [index, frame] of frames.entries()) {
      const start = 0.08 + index * 0.15;
      opening.fromTo(
        frame,
        { clipPath: inset },
        { clipPath: "inset(0% 0% 0%)", duration: 1.16, ease: "power2.inOut", clearProps: "clipPath" },
        start
      );
      opening.fromTo(
        frame.querySelector("video"),
        { scale: 1.1, yPercent: 3.25 },
        { scale: 1, yPercent: 0, duration: 1.2, ease: "power2.inOut", clearProps: "transform" },
        start
      );
    }

    const titleFrames = Array.from(hero.querySelectorAll(".hero-title-line"));
    const titleLines = titleFrames.map((frame) => frame.firstElementChild);
    opening.set(titleFrames, { clipPath: "inset(-0.14em -0.12em -0.1em)" }, 0);
    opening.fromTo(
      titleLines,
      { yPercent: 86, opacity: 0.55 },
      {
        yPercent: 0,
        opacity: 1,
        duration: 0.98,
        stagger: 0.2,
        ease: "power2.inOut",
        clearProps: "transform,opacity",
      },
      0.18
    );
    opening.set(titleFrames, { clearProps: "clipPath" }, ">");

    opening.fromTo(
      hero.querySelector(".hero-copy .button"),
      { y: desktop ? 12 : 8, opacity: 0.7 },
      { y: 0, opacity: 1, duration: 0.56, clearProps: "transform,opacity" },
      0.62
    );

    return opening;
  }

  function bindOpening(desktop) {
    const media = hero.querySelector(".hero-media");
    const supportsObserver = "IntersectionObserver" in window;
    let mediaVisible = !supportsObserver;
    let observer;
    let opening;

    function startOpening() {
      openingPending = false;
      observer?.disconnect();
      opening = playOpening(desktop);
    }

    function updateOpening() {
      if (opening && opening.progress() < 1) {
        opening.paused(document.hidden);
      } else if (openingPending && mediaVisible && !document.hidden) {
        startOpening();
      }
    }

    if (openingPending && scrollY >= 24) {
      openingPending = false;
    }

    if (openingPending && supportsObserver) {
      observer = new IntersectionObserver(([entry]) => {
        mediaVisible = entry.intersectionRatio >= 0.3;
        updateOpening();
      }, { threshold: 0.3 });
      observer.observe(media);
    }

    document.addEventListener("visibilitychange", updateOpening);
    updateOpening();

    return () => {
      observer?.disconnect();
      document.removeEventListener("visibilitychange", updateOpening);
      opening?.revert();
    };
  }

  function bindPageIntro() {
    if (pageIntroPlayed || location.hash || scrollY >= 24) {
      return;
    }

    pageIntroPlayed = true;
    const heading = pageIntro.querySelector("h1");
    const details = Array.from(heading.parentElement.children).filter((element) => element !== heading);
    const photo = pageIntro.querySelector(".page-intro-image img");
    const entrance = gsap.timeline({ paused: document.hidden, defaults: { ease: "power2.out" } });

    entrance.set(heading, { clipPath: "inset(-10% -6% -10% -6%)" }, 0);
    entrance.fromTo(
      heading.firstElementChild,
      { yPercent: 92, opacity: 0.55 },
      { yPercent: 0, opacity: 1, duration: 0.78, clearProps: "opacity,transform" },
      0.06
    );
    entrance.set(heading, { clearProps: "clipPath" }, 0.84);
    entrance.fromTo(
      details,
      { y: 16, opacity: 0.6 },
      { y: 0, opacity: 1, duration: 0.54, stagger: 0.1, clearProps: "opacity,transform" },
      0.34
    );
    entrance.fromTo(photo, { scale: 1.06 }, { scale: 1, duration: 1.1, clearProps: "transform" }, 0);

    const onVisibilityChange = () => entrance.paused(document.hidden);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => document.removeEventListener("visibilitychange", onVisibilityChange);
  }

  function bindPhotoReveals(desktop, linkedSection) {
    const insets = {
      left: "inset(0% 0% 0% 74%)",
      right: "inset(0% 74% 0% 0%)",
      up: "inset(0% 0% 65% 0%)",
    };
    let active = true;

    for (const [index, frame] of photoFrames.entries()) {
      if (revealedPhotos.has(frame) || linkedSection?.contains(frame) || frame.getBoundingClientRect().top < innerHeight) {
        revealedPhotos.add(frame);
        continue;
      }

      const photo = frame.querySelector("img");
      const inset = desktop ? (insets[frame.dataset.photoReveal] ?? insets.up) : insets.up;

      const reveal = gsap.fromTo(
        photo,
        { clipPath: inset, opacity: 0 },
        {
          // Matching percentage units keep the clip path valid during the reveal.
          clipPath: "inset(0% 0% 0% 0%)",
          opacity: 1,
          duration: desktop ? 0.9 : 0.68,
          delay: desktop ? (index % 3) * 0.1 : 0,
          ease: "power2.inOut",
          paused: true,
          immediateRender: true,
          clearProps: "clipPath,opacity",
        }
      );

      ScrollTrigger.create({
        trigger: frame,
        start: "top bottom",
        once: true,
        async onEnter() {
          const ready = await photo.decode().then(() => true, () => false);
          if (!active) {
            return;
          }

          revealedPhotos.add(frame);
          if (ready) {
            reveal.restart(true);
          } else {
            reveal.revert();
          }
        },
      });
    }

    return () => { active = false; };
  }

  function bindRuleReveals(linkedSection) {
    for (const list of ruleLists) {
      if (revealedRules.has(list) || linkedSection?.contains(list) || list.getBoundingClientRect().top < innerHeight) {
        continue;
      }

      gsap.fromTo(
        Array.from(list.children),
        { "--rule-progress": 0 },
        {
          "--rule-progress": 1,
          duration: 0.66,
          stagger: 0.14,
          ease: "power2.inOut",
          scrollTrigger: {
            trigger: list,
            start: "top 88%",
            once: true,
            onEnter: () => revealedRules.add(list),
          },
        }
      );
    }
  }

  function bindSceneCrossfade() {
    const selectors = hero.querySelector("[data-hero-selectors]");
    let current = hero.querySelector("[data-current]");
    let outgoing;
    let transition;

    function clearOutgoing() {
      if (outgoing) {
        outgoing.removeAttribute("data-outgoing");
        outgoing.removeAttribute("aria-hidden");
        outgoing.style.removeProperty("opacity");
      }
      outgoing = null;
    }

    function resetTransition() {
      transition?.revert();
      transition = null;
      clearOutgoing();
    }

    function sceneChanged() {
      // The selector buttons update playback and selection before the event bubbles here.
      const next = hero.querySelector("[data-current]");
      if (next === current) {
        return;
      }

      resetTransition();
      outgoing = current;
      current = next;
      outgoing.setAttribute("data-outgoing", "");
      outgoing.setAttribute("aria-hidden", "true");
      transition = gsap.timeline({ onComplete: () => { transition = null; } });
      transition.to(outgoing, { opacity: 0, duration: 0.34, ease: "power1.inOut", onComplete: clearOutgoing }, 0);
      transition.fromTo(
        current.querySelector(".hero-video-frame"),
        { scale: 1.08, yPercent: 2.65 },
        { scale: 1, yPercent: 0, duration: 0.85, ease: "power2.inOut", clearProps: "transform" },
        0.08
      );
    }

    selectors.addEventListener("click", sceneChanged);
    return () => {
      selectors.removeEventListener("click", sceneChanged);
      resetTransition();
    };
  }

  gsap.matchMedia().add(
    { desktop: "(min-width: 1024px)", motion: prefersMotion },
    ({ conditions: { desktop, motion } }) => {
      if (!motion) {
        return;
      }

      const linkedSection = document.getElementById(location.hash.slice(1))?.closest("section");
      const unbindOpening = hero ? bindOpening(desktop) : pageIntro && bindPageIntro();
      const unbindPhotos = ScrollTrigger && bindPhotoReveals(desktop, linkedSection);
      const unbindCrossfade = hero && !desktop ? bindSceneCrossfade() : null;
      if (ScrollTrigger) {
        bindRuleReveals(linkedSection);
      }

      return () => {
        unbindCrossfade?.();
        unbindPhotos?.();
        unbindOpening?.();
      };
    }
  );
})();
