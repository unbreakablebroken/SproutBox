/* ==========================================================================
   SPROUTBOX — Scroll Animations & Subtle Parallax Engine (Vanilla JS)
   Uses IntersectionObserver · Zero Scroll-Jacking · Reduced-Motion Safe
   ========================================================================== */

(function () {
  "use strict";

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const docEl = document.documentElement;

  /* 1. Prepare multi-line headline reveals cleanly */
  document.querySelectorAll('[data-reveal="lines"]').forEach(function (el) {
    if (el.dataset.linesReady === "true") return;
    const rawHtml = el.innerHTML.trim();
    const parts = rawHtml.split(/<br\s*\/?>/i);
    if (parts.length > 1) {
      el.innerHTML = parts
        .map(function (line) {
          return '<span class="reveal-line"><span>' + line.trim() + "</span></span>";
        })
        .join("");
    } else {
      el.innerHTML = '<span class="reveal-line"><span>' + rawHtml + "</span></span>";
    }
    el.dataset.linesReady = "true";
  });

  if (reducedMotion || !("IntersectionObserver" in window)) {
    document
      .querySelectorAll("[data-reveal], [data-stagger], [data-bar-target]")
      .forEach(function (el) {
        el.classList.add("is-visible");
      });
    return;
  }

  /* 2. Reveal elements entering the viewport */
  const revealObserver = new IntersectionObserver(
    function (entries, observer) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        const target = entry.target;
        target.classList.add("is-visible");

        if (target.hasAttribute("data-count-to")) {
          animateNumericLabel(target);
        }

        observer.unobserve(target);
      });
    },
    {
      rootMargin: "0px 0px -8% 0px",
      threshold: 0.08,
    }
  );

  /* Reveal anything already near/above the fold immediately after first paint */
  const targets = document.querySelectorAll(
    "[data-reveal], [data-stagger], [data-bar-target], [data-count-to]"
  );

  targets.forEach(function (el) {
    revealObserver.observe(el);
  });

  window.requestAnimationFrame(function () {
    const vh = window.innerHeight || 900;
    targets.forEach(function (el) {
      const rect = el.getBoundingClientRect();
      if (rect.top < vh * 0.94 && rect.bottom > 0) {
        el.classList.add("is-visible");
        if (el.hasAttribute("data-count-to") && !el.dataset.counted) {
          animateNumericLabel(el);
        }
        revealObserver.unobserve(el);
      }
    });
  });

  /* 3. Subtle number interpolation for objective figures */
  function animateNumericLabel(el) {
    if (el.dataset.counted === "true") return;
    el.dataset.counted = "true";

    const endVal = parseFloat(el.getAttribute("data-count-to"));
    const startVal = parseFloat(el.getAttribute("data-count-from") || "0");
    const prefix = el.getAttribute("data-count-prefix") || "";
    const suffix = el.getAttribute("data-count-suffix") || "";
    const decimals = parseInt(el.getAttribute("data-count-decimals") || "0", 10);

    if (Number.isNaN(endVal)) return;

    const duration = 900;
    const startTime = performance.now();

    function step(now) {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = startVal + (endVal - startVal) * eased;
      el.textContent = prefix + current.toFixed(decimals) + suffix;
      if (progress < 1) {
        window.requestAnimationFrame(step);
      } else {
        el.textContent = prefix + endVal.toFixed(decimals) + suffix;
      }
    }

    window.requestAnimationFrame(step);
  }

  /* 4. Gentle GPU-composited parallax on editorial media */
  const parallaxItems = Array.from(document.querySelectorAll("[data-parallax]"));
  if (parallaxItems.length > 0) {
    let rafId = null;

    function applyParallax() {
      const vh = window.innerHeight || 900;
      parallaxItems.forEach(function (el) {
        const rect = el.getBoundingClientRect();
        if (rect.bottom < -120 || rect.top > vh + 120) return;
        const speed = parseFloat(el.getAttribute("data-parallax")) || 0.08;
        const centerOffset = rect.top + rect.height / 2 - vh / 2;
        const shift = Math.max(-42, Math.min(42, centerOffset * speed * -1));
        el.style.transform = `translate3d(0, ${shift.toFixed(2)}px, 0)`;
      });
      rafId = null;
    }

    function scheduleParallax() {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(applyParallax);
      }
    }

    window.addEventListener("scroll", scheduleParallax, { passive: true });
    window.addEventListener("resize", scheduleParallax, { passive: true });
    scheduleParallax();
  }

  /* Mark ready only after initial setup succeeds so content is never stranded invisible */
  docEl.classList.add("js-ready");
})();
