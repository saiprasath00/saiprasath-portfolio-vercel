/* =========================================================================
   glitch-loader.js — one window: .xlsx glitch  ->  morphs into .pbix  -> site
   Self-contained. Creates its own overlay (#sv-loader) synchronously.
   Works with or without GSAP. Respects prefers-reduced-motion. Skippable.
   NEVER strands the overlay: the timeline is setTimeout-driven and a raw,
   uncancellable safety timer always cleans up.
   ========================================================================= */
(function () {
  'use strict';

  var root = document.documentElement;
  var body = document.body || root;
  var savedOverflow = root.style.overflow;

  var overlay = document.createElement('div');
  overlay.id = 'sv-loader';
  overlay.setAttribute('aria-hidden', 'true');
  overlay.innerHTML =
    '<div class="sv-bg"></div>' +
    '<div class="sv-vignette"></div>' +
    '<div class="sv-pbi-bg"></div>' +
    '<div class="sv-stage">' +
      '<div class="sv-card">' +
        '<div class="sv-card-bar"><span class="sv-dots"><i></i><i></i><i></i></span>' +
          '<span class="sv-appname">Microsoft Excel</span></div>' +
        '<div class="sv-card-body">' +
          '<div class="sv-xlsx-icon"></div>' +
          '<div class="sv-card-text">' +
            '<div class="sv-title">Sai_Prasath_Portfolio.xlsx</div>' +
            '<div class="sv-sub"><span class="sv-typed"></span><span class="sv-caret"></span></div>' +
          '</div>' +
        '</div>' +
        '<div class="sv-progress"><div class="sv-progress-fill"></div></div>' +
      '</div>' +
    '</div>' +
    '<div class="sv-skip-hint">CLICK OR PRESS ANY KEY TO SKIP</div>';

  if (body.firstChild) { body.insertBefore(overlay, body.firstChild); }
  else { body.appendChild(overlay); }

  root.style.overflow = 'hidden';
  try { window.scrollTo(0, 0); } catch (e) {}

  function q(sel) { return overlay.querySelector(sel); }
  var card       = q('.sv-card');
  var cardBody   = q('.sv-card-body');
  var titleEl    = q('.sv-title');
  var typedEl    = q('.sv-typed');
  var appName    = q('.sv-appname');
  var fillEl     = q('.sv-progress-fill');
  var daxEl      = null;   // created only when the window becomes Power BI
  var pbiBg      = q('.sv-pbi-bg');

  var reduceMotion = false;
  try {
    reduceMotion = !!(window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  } catch (e) {}

  var timers = [];
  var rafs = [];
  var started = false;
  var finished = false;
  var cleaned = false;
  var skipArmed = false;
  var skipHandler = null;
  var hardTimer = null;

  function now() {
    return (window.performance && performance.now) ? performance.now() : Date.now();
  }

  function safe(fn) {
    return function () {
      try { fn(); }
      catch (err) { if (!finished) { try { reveal(); } catch (e) {} } }
    };
  }

  function later(fn, ms) {
    var id = window.setTimeout(safe(fn), ms);
    timers.push(id);
    return id;
  }

  function raf(fn) {
    var id = window.requestAnimationFrame(function () {
      for (var i = rafs.length - 1; i >= 0; i--) {
        if (rafs[i] === id) { rafs.splice(i, 1); }
      }
      try { fn(); }
      catch (err) { if (!finished) { try { reveal(); } catch (e) {} } }
    });
    rafs.push(id);
    return id;
  }

  function clearTimers() {
    for (var i = 0; i < timers.length; i++) { window.clearTimeout(timers[i]); }
    timers.length = 0;
    for (var j = 0; j < rafs.length; j++) { window.cancelAnimationFrame(rafs[j]); }
    rafs.length = 0;
  }

  function gs(fn) {
    if (!window.gsap || reduceMotion) { return false; }
    try { fn(window.gsap); return true; } catch (e) { return false; }
  }

  function finish() {
    if (cleaned) { return; }
    cleaned = true;
    finished = true;
    clearTimers();
    if (hardTimer !== null) { window.clearTimeout(hardTimer); hardTimer = null; }
    if (skipHandler) {
      document.removeEventListener('click', skipHandler, true);
      document.removeEventListener('keydown', skipHandler, true);
      skipHandler = null;
    }
    if (overlay && overlay.parentNode) { overlay.parentNode.removeChild(overlay); }
    root.style.overflow = savedOverflow;

    var event;
    try { event = new CustomEvent('sv-loader-done'); }
    catch (e) {
      event = document.createEvent('CustomEvent');
      event.initCustomEvent('sv-loader-done', false, false, null);
    }
    try { window.dispatchEvent(event); } catch (e2) {}
  }

  // Uncancellable master failsafe — unlocks the page even if everything else
  // throws or the tab is hidden and rAF/GSAP never tick.
  hardTimer = window.setTimeout(finish, 5000);

  function typeText(el, text) {
    if (!el) { return; }
    if (reduceMotion) { el.textContent = text; return; }
    var i = 0;
    (function step() {
      if (finished) { return; }
      el.textContent = text.slice(0, i);
      if (i >= text.length) { return; }
      var ch = text.charAt(i);
      i++;
      later(step, 16 + (ch === '.' ? 90 : ch === '_' ? 30 : Math.random() * 20));
    })();
  }

  function runProgress(duration) {
    if (reduceMotion) { if (fillEl) { fillEl.style.width = '100%'; } return; }
    var t0 = now();
    (function tick() {
      if (finished) { return; }
      var p = Math.min(1, (now() - t0) / duration);
      if (fillEl) { fillEl.style.width = (p * 100).toFixed(1) + '%'; }
      if (p < 1) { later(tick, 40); }
    })();
  }

  var GLYPHS = '▓▒░#@$%&*<>/\\\\|01アカサタナハマヤラワ';
  function scramble(el, target, duration, done) {
    if (!el) { return; }
    if (reduceMotion) { el.textContent = target; if (done) { done(); } return; }
    var t0 = now();
    (function tick() {
      if (finished) { return; }
      var p = Math.min(1, (now() - t0) / duration);
      var resolved = Math.floor(p * target.length);
      var out = '';
      for (var i = 0; i < target.length; i++) {
        if (i < resolved || target.charAt(i) === ' ') { out += target.charAt(i); }
        else { out += GLYPHS.charAt(Math.floor(Math.random() * GLYPHS.length)); }
      }
      el.textContent = out;
      if (p < 1) { later(tick, 32); }
      else if (done) { done(); }
    })();
  }

  // ---- Phase 2: the Excel WINDOW glitches (card + its text) ----
  function enterGlitch() {
    if (finished || reduceMotion) { return; }
    if (card) {
      card.classList.add('is-glitching');
      later(function () {
        if (!finished && card) { card.classList.remove('is-glitching'); }
      }, 950);
    }
    if (titleEl) {
      titleEl.classList.add('sv-text-glitch');
      scramble(titleEl, 'Sai_Prasath_Portfolio.xlsx', 720, function () {
        if (!finished && titleEl) {
          titleEl.classList.remove('sv-text-glitch');
          titleEl.textContent = 'Sai_Prasath_Portfolio.xlsx';
        }
      });
    }
    scramble(typedEl, 'ACCESSING Sai_Prasath_Portfolio.xlsx', 720);
  }

  // Power BI content is CREATED at the morph moment — never present during
  // the Excel phase, not even hidden in the DOM.
  function buildPBIContent() {
    if (!cardBody || q('.sv-in-card')) { return; }
    var logo = document.createElement('div');
    logo.className = 'sv-pbi-barlogo sv-in-card';
    logo.innerHTML = '<i></i><i></i><i></i><i></i><i></i>';
    var text = q('.sv-card-text');
    if (text) { cardBody.insertBefore(logo, text); }
    else { cardBody.appendChild(logo); }

    var extra = document.createElement('div');
    extra.className = 'sv-morph-extra';
    extra.innerHTML =
      '<div class="sv-pbi-kpis">' +
        '<div><small>Revenue index</small><b>265</b></div>' +
        '<div><small>CAGR</small><b>8.5%</b></div>' +
        '<div><small>Checks</small><b>11/11</b></div>' +
      '</div>' +
      '<div class="sv-dax">Total Revenue = <b>SUM</b>(\'TCS\'[FY25A])</div>';
    card.appendChild(extra);
    daxEl = q('.sv-dax');
  }

  // ---- Phase 3: THE SAME WINDOW rewrites itself into the .pbix report ----
  function morphToPBI() {
    if (finished) { return; }
    overlay.classList.add('sv-pbi');
    if (card) {
      card.classList.remove('is-glitching');
      card.style.animation = 'none';
    }
    buildPBIContent();
    if (appName) { appName.textContent = 'Power BI Desktop'; }
    if (card) { card.classList.add('sv-morphed'); }

    if (titleEl) {
      titleEl.classList.add('sv-text-glitch');
      scramble(titleEl, 'Sai_Prasath_Reports.pbix', 460, function () {
        if (!finished && titleEl) {
          titleEl.classList.remove('sv-text-glitch');
          titleEl.textContent = 'Sai_Prasath_Reports.pbix';
        }
      });
    }
    if (typedEl) { typedEl.textContent = 'Report ready.'; }

    var ok = pbiBg ? gs(function (g) {
      g.to(pbiBg, { scaleY: 1, opacity: 1, duration: 0.45, ease: 'power3.inOut' });
    }) : false;
    if (!ok && pbiBg) {
      pbiBg.style.transition = 'transform .45s ease, opacity .45s ease';
      pbiBg.style.transform = 'scaleY(1)';
      pbiBg.style.opacity = '1';
    }
    later(function () {
      if (finished || !daxEl) { return; }
      var daxOk = gs(function (g) {
        g.fromTo(daxEl, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.28 });
      });
      if (!daxOk) { daxEl.style.transition = 'opacity .28s'; daxEl.style.opacity = '1'; }
    }, 300);
  }

  // ---- Phase 4: reveal + cleanup ----
  function reveal() {
    if (finished) { return; }
    finished = true;
    clearTimers();
    if (reduceMotion) {
      overlay.style.transition = 'opacity .28s linear';
      void overlay.offsetWidth;
      overlay.style.opacity = '0';
    } else {
      var ok = gs(function (g) {
        g.to(overlay, { clipPath: 'inset(0 0 100% 0)', duration: 0.55, ease: 'power4.inOut' });
      });
      if (!ok) {
        overlay.style.transition = 'clip-path .55s cubic-bezier(.7,0,.3,1)';
        void overlay.offsetWidth;
        overlay.style.clipPath = 'inset(0 0 100% 0)';
      }
    }
    window.setTimeout(finish, reduceMotion ? 400 : 900);
  }

  function runReduced() {
    if (card) { card.style.animation = 'none'; }
    if (typedEl) { typedEl.textContent = 'Opening Sai_Prasath_Portfolio.xlsx…'; }
    if (fillEl) { fillEl.style.width = '100%'; }
    later(function () {
      if (finished) { return; }
      buildPBIContent();
      if (appName) { appName.textContent = 'Power BI Desktop'; }
      if (card) { card.classList.add('sv-morphed'); }
      if (titleEl) { titleEl.textContent = 'Sai_Prasath_Reports.pbix'; }
      if (typedEl) { typedEl.textContent = 'Report ready.'; }
      if (daxEl) { daxEl.style.opacity = '1'; }
      if (pbiBg) { pbiBg.style.opacity = '1'; pbiBg.style.transform = 'scaleY(1)'; }
    }, 300);
    later(reveal, 900);
  }

  function armSkip() {
    if (skipArmed) { return; }
    skipArmed = true;
    later(function () {
      if (finished || skipHandler) { return; }
      skipHandler = function () { reveal(); };
      document.addEventListener('click', skipHandler, true);
      document.addEventListener('keydown', skipHandler, true);
    }, 700);
  }

  function run() {
    if (started || finished) { return; }
    started = true;
    if (reduceMotion) { runReduced(); armSkip(); return; }

    typeText(typedEl, 'Opening Sai_Prasath_Portfolio.xlsx…');
    runProgress(1100);
    later(enterGlitch, 1100);
    later(morphToPBI, 2100);
    later(reveal, 2800);   // brief Power BI beat, then straight to the site
    later(function () { if (!finished) { reveal(); } }, 3400);
    armSkip();
  }

  function kickoff() { raf(function () { raf(run); }); }
  try { kickoff(); } catch (e) {}
  window.setTimeout(safe(run), 60);

  function keepOnTop() {
    if (!cleaned && overlay.parentNode === body && body.lastChild !== overlay) {
      try { body.appendChild(overlay); } catch (e) {}
    }
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      window.setTimeout(function () { safe(keepOnTop)(); }, 0);
    });
  } else {
    window.setTimeout(function () { safe(keepOnTop)(); }, 0);
  }
})();
