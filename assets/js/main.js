/* ==========================================================================
   SPROUTBOX — Core Interactivity (Vanilla JS)
   Navigation · Page Transitions · Accordions · Layer Inspector · Image Fallbacks
   ========================================================================== */

(function () {
  "use strict";

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ------------------------------------------------------------------------
     1. Sticky Header Elevation & Reading Progress Bar
     ------------------------------------------------------------------------ */
  const header = document.querySelector(".site-header");
  const progressBar = document.querySelector(".reading-progress");

  let ticking = false;
  function updateChrome() {
    const scrollY = window.scrollY || window.pageYOffset;
    if (header) {
      header.classList.toggle("is-scrolled", scrollY > 18);
    }
    if (progressBar) {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = docHeight > 0 ? Math.min(1, Math.max(0, scrollY / docHeight)) : 0;
      progressBar.style.transform = `scaleX(${ratio.toFixed(4)})`;
    }
    ticking = false;
  }

  window.addEventListener(
    "scroll",
    function () {
      if (!ticking) {
        window.requestAnimationFrame(updateChrome);
        ticking = true;
      }
    },
    { passive: true }
  );
  updateChrome();

  /* ------------------------------------------------------------------------
     2. Accessible Mobile Navigation Overlay
     ------------------------------------------------------------------------ */
  const navToggle = document.querySelector("[data-nav-toggle]");
  const mobileNav = document.querySelector("[data-mobile-nav]");

  function closeMobileNav() {
    if (!navToggle || !mobileNav) return;
    navToggle.setAttribute("aria-expanded", "false");
    mobileNav.classList.remove("is-open");
    mobileNav.setAttribute("aria-hidden", "true");
    document.body.classList.remove("nav-open");
  }

  function openMobileNav() {
    if (!navToggle || !mobileNav) return;
    navToggle.setAttribute("aria-expanded", "true");
    mobileNav.classList.add("is-open");
    mobileNav.setAttribute("aria-hidden", "false");
    document.body.classList.add("nav-open");
    const firstLink = mobileNav.querySelector("a");
    if (firstLink) firstLink.focus({ preventScroll: true });
  }

  if (navToggle && mobileNav) {
    navToggle.addEventListener("click", function () {
      const isOpen = navToggle.getAttribute("aria-expanded") === "true";
      if (isOpen) {
        closeMobileNav();
      } else {
        openMobileNav();
      }
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && navToggle.getAttribute("aria-expanded") === "true") {
        closeMobileNav();
        navToggle.focus();
      }
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth > 960 && navToggle.getAttribute("aria-expanded") === "true") {
        closeMobileNav();
      }
    });
  }

  /* ------------------------------------------------------------------------
     3. Smooth Editorial Page Transitions Between Local HTML Pages
     ------------------------------------------------------------------------ */
  const curtain = document.querySelector(".page-curtain");
  if (curtain && !reducedMotion) {
    curtain.classList.add("is-arriving");
    window.requestAnimationFrame(function () {
      window.requestAnimationFrame(function () {
        curtain.classList.add("is-done");
      });
    });

    window.addEventListener("pageshow", function (event) {
      if (event.persisted) {
        curtain.classList.remove("is-leaving");
        curtain.classList.add("is-arriving", "is-done");
      }
    });
  }

  document.addEventListener("click", function (event) {
    const link = event.target.closest("a[href]");
    if (!link) return;
    const href = link.getAttribute("href");
    if (
      !href ||
      href.startsWith("#") ||
      href.startsWith("mailto:") ||
      href.startsWith("tel:") ||
      href.startsWith("http") ||
      link.target === "_blank" ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      event.button !== 0
    ) {
      return;
    }

    if (mobileNav && mobileNav.classList.contains("is-open")) {
      closeMobileNav();
    }

    if (!curtain || reducedMotion) return;

    event.preventDefault();
    curtain.classList.remove("is-arriving", "is-done");
    curtain.classList.add("is-leaving");
    window.setTimeout(function () {
      window.location.href = href;
    }, 340);
  });

  /* ------------------------------------------------------------------------
     4. Resilient Zero-Broken-Image Fallbacks
     ------------------------------------------------------------------------ */
  document.querySelectorAll(".media-frame img").forEach(function (img) {
    const frame = img.closest(".media-frame");
    if (!frame) return;
    if (!frame.hasAttribute("data-fallback-label")) {
      frame.setAttribute("data-fallback-label", img.getAttribute("alt") || "SproutBox visual study");
    }
    if (img.complete && img.naturalWidth === 0) {
      frame.classList.add("has-error");
    }
    img.addEventListener("error", function () {
      frame.classList.add("has-error");
    });
  });

  /* ------------------------------------------------------------------------
     5. Editorial Accordions (Impact Challenges & Notes)
     ------------------------------------------------------------------------ */
  document.querySelectorAll("[data-accordion]").forEach(function (accordion) {
    const items = accordion.querySelectorAll(".accordion-item");
    items.forEach(function (item) {
      const trigger = item.querySelector(".accordion-trigger");
      const panel = item.querySelector(".accordion-panel");
      if (!trigger || !panel) return;

      if (item.classList.contains("is-open")) {
        trigger.setAttribute("aria-expanded", "true");
        panel.style.maxHeight = panel.scrollHeight + "px";
      } else {
        trigger.setAttribute("aria-expanded", "false");
        panel.style.maxHeight = "0px";
      }

      trigger.addEventListener("click", function () {
        const isOpen = item.classList.contains("is-open");

        items.forEach(function (other) {
          if (other !== item) {
            other.classList.remove("is-open");
            const otherBtn = other.querySelector(".accordion-trigger");
            const otherPanel = other.querySelector(".accordion-panel");
            if (otherBtn) otherBtn.setAttribute("aria-expanded", "false");
            if (otherPanel) otherPanel.style.maxHeight = "0px";
          }
        });

        item.classList.toggle("is-open", !isOpen);
        trigger.setAttribute("aria-expanded", String(!isOpen));
        panel.style.maxHeight = !isOpen ? panel.scrollHeight + "px" : "0px";
      });
    });
  });

  window.addEventListener("resize", function () {
    document.querySelectorAll(".accordion-item.is-open .accordion-panel").forEach(function (panel) {
      panel.style.maxHeight = panel.scrollHeight + "px";
    });
  });

  /* ------------------------------------------------------------------------
     6. Construction Page — Interactive Exploded-Layer Inspector
     ------------------------------------------------------------------------ */
  const inspector = document.querySelector("[data-layer-inspector]");
  if (inspector) {
    const stage = inspector.querySelector(".exploded-stage");
    const isoLayers = inspector.querySelectorAll(".iso-layer");
    const listItems = inspector.querySelectorAll(".layer-item");
    const viewButtons = inspector.querySelectorAll("[data-view-mode]");
    const archButtons = inspector.querySelectorAll("[data-arch-mode]");
    const stageCaption = inspector.querySelector("[data-stage-caption]");
    let selectedLayer = "1";

    function updateLayerHighlight(layerId) {
      selectedLayer = layerId;
      const isFuture = stage.getAttribute("data-arch") === "future";

      if (isFuture && layerId === "4") {
        selectedLayer = "3";
      }

      isoLayers.forEach(function (layer) {
        const id = layer.getAttribute("data-layer");
        const isMatch = id === selectedLayer;
        layer.classList.toggle("is-selected", isMatch);
        layer.classList.toggle("is-dimmed", selectedLayer !== "all" && !isMatch);
      });

      listItems.forEach(function (item) {
        const id = item.getAttribute("data-layer-item");
        const hiddenForFuture = isFuture && id === "4";
        item.classList.toggle("is-hidden", hiddenForFuture);
        const active = id === selectedLayer && !hiddenForFuture;
        item.classList.toggle("is-active", active);
        const btn = item.querySelector(".layer-trigger");
        if (btn) btn.setAttribute("aria-expanded", String(active));
      });
    }

    function updateCaption() {
      if (!stageCaption) return;
      const arch = stage.getAttribute("data-arch");
      const view = stage.getAttribute("data-view");
      if (arch === "future") {
        stageCaption.textContent =
          view === "exploded"
            ? "Future concept · 3-layer simplified assembly with integrated seed-and-nutrient sheet"
            : "Future concept · Assembled view with fewer separate internal components";
      } else {
        stageCaption.textContent =
          view === "exploded"
            ? "Initial design · 4-layer exploded view showing protective separation"
            : "Initial design · Assembled transport profile";
      }
    }

    viewButtons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        const mode = btn.getAttribute("data-view-mode");
        stage.setAttribute("data-view", mode);
        viewButtons.forEach(function (b) {
          b.setAttribute("aria-pressed", String(b === btn));
        });
        updateCaption();
      });
    });

    archButtons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        const arch = btn.getAttribute("data-arch-mode");
        stage.setAttribute("data-arch", arch);
        archButtons.forEach(function (b) {
          b.setAttribute("aria-pressed", String(b === btn));
        });
        const labelThree = inspector.querySelector('[data-layer-title="3"]');
        const noteThree = inspector.querySelector('[data-layer-note="3"]');
        if (labelThree && noteThree) {
          if (arch === "future") {
            labelThree.textContent = "Integrated Seed & Nutrient Sheet";
            noteThree.textContent =
              "Proposed future development combining seeds and plant nutrients inside a single biodegradable sheet, reducing separate components during assembly.";
          } else {
            labelThree.textContent = "Fertiliser-Paper Layer";
            noteThree.textContent =
              "A separate sheet designed to release nutrients gradually when exposed to water after unpacking and placement in suitable soil.";
          }
        }
        updateLayerHighlight(arch === "future" && selectedLayer === "4" ? "3" : selectedLayer);
        updateCaption();
      });
    });

    isoLayers.forEach(function (layer) {
      layer.addEventListener("click", function () {
        updateLayerHighlight(layer.getAttribute("data-layer"));
      });
      layer.addEventListener("keydown", function (event) {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          updateLayerHighlight(layer.getAttribute("data-layer"));
        }
      });
    });

    listItems.forEach(function (item) {
      const btn = item.querySelector(".layer-trigger");
      if (!btn) return;
      btn.addEventListener("click", function () {
        updateLayerHighlight(item.getAttribute("data-layer-item"));
      });
    });

    updateLayerHighlight("1");
    updateCaption();
  }

  /* ------------------------------------------------------------------------
     7. How It Works — Sticky Stage Rail Scroll Spy
     ------------------------------------------------------------------------ */
  const stageLinks = document.querySelectorAll(".stage-rail-link[data-stage-target]");
  const stageBlocks = document.querySelectorAll(".stage-block[id]");

  if (stageLinks.length && stageBlocks.length && "IntersectionObserver" in window) {
    const stageObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            const id = entry.target.getAttribute("id");
            stageLinks.forEach(function (link) {
              const active = link.getAttribute("data-stage-target") === id;
              link.classList.toggle("is-active", active);
              if (active) {
                link.setAttribute("aria-current", "true");
              } else {
                link.removeAttribute("aria-current");
              }
            });
          }
        });
      },
      { rootMargin: "-28% 0px -55% 0px", threshold: 0 }
    );

    stageBlocks.forEach(function (block) {
      stageObserver.observe(block);
    });
  }
})();
