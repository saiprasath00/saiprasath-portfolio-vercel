/* PARENT — add exactly these two tags (no existing file needs editing):
   In <head>, immediately AFTER the styles.css <link>:
     <link rel="stylesheet" href="more-motion.css">
   Near the end of <body>, immediately AFTER motion-fx.js:
     <script src="more-motion.js" defer></script>
   ============================================================
   more-motion.js — additive "workbook has weight" motion layer.
   New effects only: sheet-tab wipe, scroll-velocity worksheet
   skew, scroll-driven hero depth, tactile button squish/focus.
   Pure JS + CSS: works with OR without GSAP/ScrollTrigger.
   All decorative nodes are pointer-events:none and aria-hidden.
   Honours prefers-reduced-motion at boot and at runtime.
   ============================================================ */
(function () {
  "use strict";

  var reduceMQ = window.matchMedia
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : { matches: false, addEventListener: null, addListener: null };
  var reduce = !!reduceMQ.matches;

  var root = document.documentElement;
  var sheetWrap = null;
  var heroMain = null;
  var heroSide = null;
  var wipe = null;

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function py() { return window.pageYOffset || root.scrollTop || document.body.scrollTop || 0; }
  function vh() { return window.innerHeight || root.clientHeight || 800; }

  /* =========================================================
     1. SHEET-TAB SWITCHING WIPE
     Re-triggerable CSS animation; JS only toggles a class.
     ========================================================= */
  function initWipe() {
    var triggers = document.querySelectorAll(".tabs .tab[data-jump], .hero-actions [data-jump]");
    if (!triggers.length) return;

    wipe = document.createElement("div");
    wipe.className = "mm-wipe";
    wipe.setAttribute("aria-hidden", "true");
    wipe.innerHTML =
      '<i class="mm-wipe__band"></i>' +
      '<i class="mm-wipe__band mm-wipe__band--b"></i>';
    document.body.appendChild(wipe);

    var timer = 0;
    function run() {
      if (reduce) return;
      wipe.classList.remove("is-running");
      // force reflow so a rapid second tab click restarts the bands
      void wipe.offsetWidth;
      wipe.classList.add("is-running");
      window.clearTimeout(timer);
      timer = window.setTimeout(function () {
        if (wipe) wipe.classList.remove("is-running");
      }, 760);
    }
    Array.prototype.forEach.call(triggers, function (el) {
      el.addEventListener("click", run);
    });
  }

  /* =========================================================
     2. SCROLL-VELOCITY SHEET SKEW
     The worksheet flexes a fraction of a degree with scroll
     speed, then springs back to flat. rAF loop stops when idle.
     ========================================================= */
  function initVelocitySkew() {
    sheetWrap = document.querySelector(".sheetwrap");
    if (!sheetWrap) return;

    var lastY = py();
    var vel = 0;
    var running = false;
    var raf = 0;

    function frame() {
      if (reduce) {
        sheetWrap.style.transform = "";
        running = false;
        raf = 0;
        return;
      }
      vel *= 0.86;                                  // inertial decay
      var skew = clamp(vel * 0.055, -0.85, 0.85);   // max < 1 degree
      if (Math.abs(skew) < 0.02 && Math.abs(vel) < 0.4) {
        sheetWrap.style.transform = "";             // drop the containing block
        running = false;
        raf = 0;
        return;
      }
      sheetWrap.style.transform = "skewY(" + skew.toFixed(3) + "deg)";
      raf = window.requestAnimationFrame(frame);
    }

    function onScroll() {
      var y = py();
      if (reduce) {
        sheetWrap.style.transform = "";
        lastY = y;
        return;
      }
      vel = vel * 0.5 + (y - lastY) * 0.5;
      lastY = y;
      if (!running) {
        running = true;
        raf = window.requestAnimationFrame(frame);
      }
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
  }

  /* =========================================================
     3. SCROLL-DRIVEN HERO DEPTH
     Transforms only the hero's wrappers — GSAP script.js animates
     the children (.hero-sub, .minitable, ...) and enhance.js floats
     .minitable, so those inline transforms are never overwritten.
     ========================================================= */
  function initHeroDepth() {
    var hero = document.querySelector(".block--hero");
    heroMain = document.querySelector(".hero-main");
    heroSide = document.querySelector(".hero-side");
    if (!hero || !heroMain || !heroSide) return;

    var ticking = false;
    function update() {
      ticking = false;
      if (reduce) {
        heroMain.style.transform = "";
        heroSide.style.transform = "";
        return;
      }
      var r = hero.getBoundingClientRect();
      var h = vh();
      if (r.bottom < -120 || r.top > h) {
        heroMain.style.transform = "";
        heroSide.style.transform = "";
        return;
      }
      var p = clamp((h * 0.18 - r.top) / (r.height + h * 0.35), 0, 1);
      var mainY = (-16 * p).toFixed(1);
      var sideY = (-38 * p).toFixed(1);
      var sideS = (1 - 0.018 * p).toFixed(4);
      heroMain.style.transform = "translate3d(0," + mainY + "px,0)";
      heroSide.style.transform = "translate3d(0," + sideY + "px,0) scale(" + sideS + ")";
    }
    function onScroll() {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(update);
      }
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    update();
  }

  /* =========================================================
     4. LIVE REDUCED-MOTION TOGGLE
     Turning the OS preference on mid-session stops everything;
     turning it off lets the listeners resume naturally.
     ========================================================= */
  function watchReduce() {
    function onChange() {
      reduce = !!reduceMQ.matches;
      root.classList.toggle("mm-reduced", reduce);
      if (reduce) {
        if (sheetWrap) sheetWrap.style.transform = "";
        if (heroMain) heroMain.style.transform = "";
        if (heroSide) heroSide.style.transform = "";
        if (wipe) wipe.classList.remove("is-running");
      }
    }
    if (reduceMQ.addEventListener) reduceMQ.addEventListener("change", onChange);
    else if (reduceMQ.addListener) reduceMQ.addListener(onChange);
    onChange();
  }

  function boot() {
    watchReduce();
    initWipe();
    initVelocitySkew();
    initHeroDepth();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
})();
