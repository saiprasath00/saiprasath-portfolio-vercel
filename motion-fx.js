/* ============================================================
   motion-fx.js — additive ambient motion layer
   New, complementary effects only. Does NOT re-implement:
   cursor-tilt, magnetic buttons, click ripple, Excel→PBI mode
   switch (enhance.js) or counters / bars / chart / block reveals
   (script.js). All decorative layers are pointer-events:none.
   Respects prefers-reduced-motion throughout, including changes
   made while the page is open.
   ============================================================ */
(function () {
  "use strict";

  var reduceMQ = window.matchMedia("(prefers-reduced-motion: reduce)");
  var fineMQ = window.matchMedia("(hover: hover) and (pointer: fine)");
  var coarseMQ = window.matchMedia("(pointer: coarse)");

  var reduce = false;
  var fine = false;

  function readPrefs() {
    reduce = !!reduceMQ.matches;
    fine = !!fineMQ.matches && !coarseMQ.matches;
  }
  readPrefs();

  function make(tag, cls) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    return el;
  }

  function removeNode(node) {
    if (node && node.parentNode) node.parentNode.removeChild(node);
  }

  function watchMQ(mq, fn) {
    if (!mq) return;
    if (typeof mq.addEventListener === "function") {
      mq.addEventListener("change", fn);
    } else if (typeof mq.addListener === "function") {
      mq.addListener(fn); // Safari < 14
    }
  }

  /* ==========================================================
     1. SCROLL PROGRESS BAR  (kept even under reduced-motion)
     ========================================================== */
  function initProgress() {
    var bar = make("div", "fx-progress");
    bar.setAttribute("aria-hidden", "true");
    document.body.appendChild(bar);

    var ticking = false;
    function update() {
      ticking = false;
      var doc = document.documentElement;
      var max = (doc.scrollHeight - doc.clientHeight) || 1;
      var y = window.pageYOffset || doc.scrollTop || 0;
      var p = Math.min(1, Math.max(0, y / max));
      // scaleX avoids layout; transform-origin is left edge (CSS).
      bar.style.transform = "scaleX(" + p.toFixed(4) + ")";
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

  /* ==========================================================
     2. POINTER GLOW  (fine pointer, no reduced-motion)
     ========================================================== */
  var glowState = null;

  function initGlow() {
    if (reduce || !fine || glowState) return;

    var glow = make("div", "fx-glow");
    glow.setAttribute("aria-hidden", "true");
    document.body.appendChild(glow);

    var tx = window.innerWidth / 2, ty = window.innerHeight / 2; // target
    var cx = tx, cy = ty;                                         // current (lerped)
    var raf = null, active = false;

    function render() {
      cx += (tx - cx) * 0.14;
      cy += (ty - cy) * 0.14;
      glow.style.transform = "translate3d(" + cx.toFixed(1) + "px," + cy.toFixed(1) + "px,0)";
      if (Math.abs(tx - cx) > 0.4 || Math.abs(ty - cy) > 0.4) {
        raf = window.requestAnimationFrame(render);
      } else {
        raf = null; // converged: loop stops instead of spinning forever
      }
    }
    function kick() {
      if (raf == null && !reduce) raf = window.requestAnimationFrame(render);
    }
    function onMove(e) {
      tx = e.clientX; ty = e.clientY;
      if (!active) { active = true; glow.classList.add("is-on"); }
      kick();
    }
    function onLeave() {
      active = false;
      glow.classList.remove("is-on");
      // Stop the lerp immediately; no work while the pointer is away.
      if (raf != null) { window.cancelAnimationFrame(raf); raf = null; }
    }
    function onOut(e) {
      if (!e.relatedTarget) onLeave(); // left the window entirely
    }

    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave, { passive: true });
    window.addEventListener("pointerout", onOut, { passive: true });
    window.addEventListener("blur", onLeave);

    glowState = {
      stop: function () {
        if (raf != null) { window.cancelAnimationFrame(raf); raf = null; }
        window.removeEventListener("pointermove", onMove);
        document.removeEventListener("pointerleave", onLeave);
        window.removeEventListener("pointerout", onOut);
        window.removeEventListener("blur", onLeave);
        glow.classList.remove("is-on");
        removeNode(glow);
        glowState = null;
      }
    };
  }

  function stopGlow() {
    if (glowState) glowState.stop();
  }

  /* ==========================================================
     3. COMIC HOVER GLITCH on headings (.display / .h2 / .h3)
     ========================================================== */
  var glitchState = null;

  function initGlitch() {
    if (reduce || !fine || glitchState) return;

    var nodes = document.querySelectorAll(".display, .h2, .h3");
    var entries = [];

    Array.prototype.forEach.call(nodes, function (el) {
      var timer = null;
      function onEnter() {
        if (reduce) return;
        el.classList.remove("is-glitching");
        // force reflow so the animation can restart on rapid re-entry
        void el.offsetWidth;
        el.classList.add("is-glitching");
        if (timer) clearTimeout(timer);
        timer = setTimeout(function () {
          el.classList.remove("is-glitching");
          timer = null;
        }, 320);
      }
      el.classList.add("fx-glitch");
      el.addEventListener("pointerenter", onEnter);
      entries.push({
        el: el,
        onEnter: onEnter,
        clear: function () { if (timer) { clearTimeout(timer); timer = null; } }
      });
    });

    glitchState = {
      stop: function () {
        entries.forEach(function (x) {
          x.el.removeEventListener("pointerenter", x.onEnter);
          x.clear();
          x.el.classList.remove("is-glitching");
          x.el.classList.remove("fx-glitch");
        });
        entries.length = 0;
        glitchState = null;
      }
    };
  }

  function stopGlitch() {
    if (glitchState) glitchState.stop();
  }

  /* ==========================================================
     4. AMBIENT FLOATING DATA PARTICLES  (hero / #about)
     ========================================================== */
  var particlesState = null;

  function initParticles() {
    if (reduce || particlesState) return;
    var hero = document.getElementById("about");
    if (!hero) return;

    var layer = make("div", "fx-particles");
    layer.setAttribute("aria-hidden", "true");

    var glyphs = ["0","1","2","3","4","5","6","7","8","9","%","₹","Σ","=","+","·"];
    var COUNT = 14;
    var frag = document.createDocumentFragment();
    for (var i = 0; i < COUNT; i++) {
      var p = make("span", "fx-particle");
      p.textContent = glyphs[(Math.random() * glyphs.length) | 0];
      var size = 11 + Math.random() * 9;            // 11–20px
      var op = 0.05 + Math.random() * 0.07;         // 0.05–0.12
      var dur = 14 + Math.random() * 16;            // 14–30s
      var delay = -Math.random() * dur;             // desync start
      var drift = (Math.random() * 2 - 1) * 40;     // ±40px
      p.style.left = (Math.random() * 100).toFixed(2) + "%";
      p.style.setProperty("--fx-size", size.toFixed(1) + "px");
      p.style.setProperty("--fx-op", op.toFixed(3));
      p.style.setProperty("--fx-drift", drift.toFixed(1) + "px");
      p.style.animationDuration = dur.toFixed(1) + "s";
      p.style.animationDelay = delay.toFixed(1) + "s";
      frag.appendChild(p);
    }
    layer.appendChild(frag);
    // Sit behind hero content. Hero children already use z-index:1.
    hero.insertBefore(layer, hero.firstChild);

    particlesState = {
      stop: function () {
        removeNode(layer);
        particlesState = null;
      }
    };
  }

  function stopParticles() {
    if (particlesState) particlesState.stop();
  }

  /* ==========================================================
     5. GRID SHIMMER SWEEP  (every ~9s)
     ========================================================== */
  var shimmerState = null;

  function initShimmer() {
    if (reduce || shimmerState) return;
    var wrap = make("div", "fx-shimmer");
    wrap.setAttribute("aria-hidden", "true");
    document.body.appendChild(wrap);

    var busy = false;
    var loopTimer = null;
    var sweepTimer = null;

    function sweep() {
      if (busy || reduce || document.hidden) return;
      busy = true;
      wrap.classList.add("is-sweeping");
      sweepTimer = setTimeout(function () {
        sweepTimer = null;
        wrap.classList.remove("is-sweeping");
        busy = false;
      }, 1700);
    }
    function loop() {
      loopTimer = null;
      if (reduce || document.hidden) return;
      sweep();
      loopTimer = setTimeout(loop, 9000);
    }
    function schedule(delay) {
      if (reduce || document.hidden || loopTimer != null) return;
      loopTimer = setTimeout(loop, delay);
    }
    function onVisibility() {
      if (document.hidden) {
        if (loopTimer != null) { clearTimeout(loopTimer); loopTimer = null; }
      } else {
        schedule(3000);
      }
    }
    document.addEventListener("visibilitychange", onVisibility);
    schedule(4500); // first sweep a bit sooner

    shimmerState = {
      stop: function () {
        if (loopTimer != null) { clearTimeout(loopTimer); loopTimer = null; }
        if (sweepTimer != null) { clearTimeout(sweepTimer); sweepTimer = null; }
        document.removeEventListener("visibilitychange", onVisibility);
        wrap.classList.remove("is-sweeping");
        removeNode(wrap);
        shimmerState = null;
      }
    };
  }

  function stopShimmer() {
    if (shimmerState) shimmerState.stop();
  }

  /* ==========================================================
     6. KONAMI CODE EASTER EGG
     ========================================================== */
  function initKonami() {
    var seq = [38,38,40,40,37,39,37,39,66,65]; // ↑↑↓↓←→←→ B A
    var pos = 0;
    var unlocked = false;
    var unlockTimer = null;
    var toastEl = null, toastTimer = null;
    var rainLayer = null, rainTimer = null;

    function flashToast() {
      if (!toastEl) {
        toastEl = make("div", "fx-toast");
        toastEl.setAttribute("role", "status");
        toastEl.setAttribute("aria-live", "polite");
        // "30 lives, 0 formulas broken" with the punchline highlighted
        toastEl.innerHTML = "CHEAT CODE ACCEPTED &mdash; <b>30 lives</b>, 0 formulas broken";
        document.body.appendChild(toastEl);
      }
      // restart transition
      toastEl.classList.remove("is-on");
      void toastEl.offsetWidth;
      toastEl.classList.add("is-on");
      if (toastTimer) clearTimeout(toastTimer);
      toastTimer = setTimeout(function () {
        toastEl.classList.remove("is-on");
        toastTimer = null;
      }, 2600);
    }

    function burstRain() {
      // reduced-motion → single static flash instead of motion
      if (reduce) {
        flashToast();
        return;
      }
      var layer = make("div", "fx-rain");
      layer.setAttribute("aria-hidden", "true");
      document.body.appendChild(layer);

      var cols = Math.min(46, Math.floor(window.innerWidth / 26));
      var chars = "0123456789₹%Σ=+-*/".split("");
      var frag = document.createDocumentFragment();
      for (var c = 0; c < cols; c++) {
        var col = make("div", "fx-rain-col");
        var len = 8 + ((Math.random() * 16) | 0);
        var str = "";
        for (var k = 0; k < len; k++) str += chars[(Math.random() * chars.length) | 0] + (k < len - 1 ? "\n" : "");
        col.textContent = str;
        var dur = 1.6 + Math.random() * 1.2;      // 1.6–2.8s
        col.style.left = ((c / cols) * 100 + Math.random() * 1.5).toFixed(2) + "%";
        col.style.setProperty("--fx-size", (12 + Math.random() * 6).toFixed(1) + "px");
        col.style.animationDuration = dur.toFixed(2) + "s";
        col.style.animationDelay = (Math.random() * 0.5).toFixed(2) + "s";
        frag.appendChild(col);
      }
      layer.appendChild(frag);
      if (rainLayer) removeNode(rainLayer); // never stack two bursts
      rainLayer = layer;
      flashToast();
      // cleanup after the slowest column (2.8s + .5s delay) + margin
      if (rainTimer) clearTimeout(rainTimer);
      rainTimer = setTimeout(function () {
        removeNode(layer);
        if (rainLayer === layer) rainLayer = null;
        rainTimer = null;
      }, 3800);
    }

    // e.key is layout/region independent; keyCode/which are deprecated.
    function normKey(e) {
      if (typeof e.key === "string") {
        switch (e.key) {
          case "ArrowUp": return 38;
          case "ArrowDown": return 40;
          case "ArrowLeft": return 37;
          case "ArrowRight": return 39;
        }
        if (e.key.length === 1) return e.key.toUpperCase().charCodeAt(0);
      }
      return e.keyCode || e.which || 0;
    }

    function onKey(e) {
      if (unlocked) return;
      // ignore when typing in a field
      var t = e.target;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      var code = normKey(e);
      if (code === seq[pos]) {
        pos++;
        if (pos === seq.length) {
          unlocked = true;
          pos = 0;
          burstRain();
          // allow re-trigger after the burst settles
          if (unlockTimer) clearTimeout(unlockTimer);
          unlockTimer = setTimeout(function () { unlocked = false; unlockTimer = null; }, 4000);
        }
      } else {
        // restart matching from current key if it's the first of the seq
        pos = (code === seq[0]) ? 1 : 0;
      }
    }

    document.addEventListener("keydown", onKey);
  }

  /* ==========================================================
     7. SECTION TAG PARALLAX  (GSAP ScrollTrigger, ≤8px)
     ========================================================== */
  var parallaxState = null;

  function tryInitParallax() {
    if (reduce || parallaxState) return;
    // GSAP/ScrollTrigger are deferred; check at call time, not at parse time.
    var gsap = window.gsap;
    var ST = window.ScrollTrigger;
    if (!gsap || !ST) return;

    var created = [];
    try {
      gsap.registerPlugin(ST);
      var tags = document.querySelectorAll(".cell-tag, .tag, .chip");
      Array.prototype.forEach.call(tags, function (el) {
        try {
          var originalTransform = el.style.transform || "";
          el.classList.add("fx-tag-parallax");
          var tween = gsap.fromTo(el,
            { y: 0 },
            {
              y: -8,                       // ≤8px, subtle
              ease: "none",
              scrollTrigger: {
                trigger: el,
                start: "top bottom",
                end: "bottom top",
                scrub: 0.8
              }
            }
          );
          created.push({ el: el, tween: tween, originalTransform: originalTransform });
        } catch (inner) {
          /* one bad element must not break the rest */
        }
      });
    } catch (err) {
      /* GSAP/ScrollTrigger failure must never break the page */
    }

    parallaxState = {
      stop: function () {
        created.forEach(function (x) {
          try {
            if (x.tween && x.tween.scrollTrigger) x.tween.scrollTrigger.kill();
            if (x.tween && typeof x.tween.kill === "function") x.tween.kill();
          } catch (e) {}
          // Restore the exact inline transform we replaced.
          x.el.style.transform = x.originalTransform;
          x.el.classList.remove("fx-tag-parallax");
        });
        created.length = 0;
        parallaxState = null;
      }
    };
  }

  function stopParallax() {
    if (parallaxState) parallaxState.stop();
  }

  /* ==========================================================
     MOTION PREFERENCE CHANGES
     JS state and every running loop/timer stay in sync with the
     media queries, even if the user toggles them mid-session.
     ========================================================== */
  function applyPrefs() {
    var wasReduce = reduce;
    var wasFine = fine;
    readPrefs();

    if (reduce) {
      stopGlow();
      stopGlitch();
      stopParticles();
      stopShimmer();
      stopParallax();
      return;
    }

    if (!fine) {
      stopGlow();
      stopGlitch();
    } else if (wasReduce || !wasFine) {
      initGlow();
      initGlitch();
    }

    if (wasReduce) {
      initParticles();
      initShimmer();
      tryInitParallax();
    }
  }

  function onPrefsChange() {
    try { applyPrefs(); } catch (e) {}
  }

  watchMQ(reduceMQ, onPrefsChange);
  watchMQ(fineMQ, onPrefsChange);
  watchMQ(coarseMQ, onPrefsChange);

  /* ==========================================================
     BOOT
     ========================================================== */
  function boot() {
    try { initProgress(); } catch (e) {}
    try { initGlow(); } catch (e) {}
    try { initGlitch(); } catch (e) {}
    try { initParticles(); } catch (e) {}
    try { initShimmer(); } catch (e) {}
    try { initKonami(); } catch (e) {}
    // Parallax depends on ScrollTrigger being ready (defer order).
    if (document.readyState === "complete") {
      try { tryInitParallax(); } catch (e) {}
    } else {
      window.addEventListener("load", function () {
        try { tryInitParallax(); } catch (e) {}
      });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
