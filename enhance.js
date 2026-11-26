/* ============================================================
   Enhancements — motion + Excel → Power BI transition
   Runs after script.js (defer order).
   ============================================================ */
(function () {
  "use strict";

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  const fine = window.matchMedia("(max-width:640px)").matches;
  const hasGSAP = typeof window.gsap !== "undefined";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  /* ---------- hero typewriter + blinking cursor ---------- */
  function initTypewriter() {
    if (reduce) return;
    const typeLine = $(".type-line");
    if (!typeLine) return;
    const full = typeLine.dataset.type || typeLine.textContent;
    typeLine.style.visibility = "visible";
    const cursor = document.createElement("span");
    cursor.className = "type-cursor";
    cursor.textContent = "▋";
    cursor.style.display = "inline-block";
    cursor.style.width = "0.2em";
    cursor.style.marginLeft = "0.1em";
    cursor.style.animation = "blink 1s step-end infinite";
    typeLine.appendChild(cursor);
    const style = document.createElement("style");
    style.textContent = `
      @keyframes blink {
        to { opacity: 0; }
      }
    `;
    document.head.appendChild(style);
  }

  /* ---------- skill fact pop on reach ---------- */
  function initFactPop() {
    if (reduce) return;
    const facts = $$(".facts .fact-v");
    if (!facts.length) return;
    facts.forEach((el) => {
      const target = parseFloat(el.dataset.count);
      const dec = parseInt(el.dataset.dec || "0", 10);
      const io = new IntersectionObserver((entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            gsap.to(en.target, {
              scale: 1.15,
              duration: 0.4,
              ease: "power2.out",
              yoyo: true,
              repeat: 1,
              onComplete: () => { gsap.set(en.target, { scale: 1 }); }
            });
            io.unobserve(en.target);
          }
        });
      }, { threshold: 0.3 });
      io.observe(el);
    });
  }

  /* ---------- chart point hover highlight ---------- */
  function initChartPointHighlight() {
    if (reduce) return;
    const svg = $("#revChart");
    if (!svg) return;
    const points = $$(".chart-point", svg);
    if (!points.length) return;
    points.forEach((pt) => {
      pt.addEventListener("pointerenter", () => {
        gsap.to(pt, {
          scale: 1.4,
          duration: 0.3,
          ease: "power2.out",
          onComplete: () => { gsap.set(pt, { scale: 1 }); }
        });
        const year = pt.dataset.year;
        const classMap = { "FY18": "p-actual", "FY19": "p-actual", "FY20": "p-actual", "FY21": "p-actual", "FY22": "p-actual", "FY23": "p-actual", "FY24": "p-actual", "FY25": "p-actual", "FY26": "p-bull", "FY27": "p-bull", "FY28": "p-bull" };
        const cls = classMap[year];
        if (cls) {
          const path = $(`.${cls}`, svg);
          if (path) {
            gsap.to(path, { opacity: 0.8, duration: 0.3, ease: "power2.out" });
          }
        }
      });
      pt.addEventListener("pointerleave", () => {
        gsap.set(pt, { scale: 1 });
      });
    });
  }

  /* ---------- KPI count-up on first view ---------- */
  function initKPICount() {
    if (reduce) return;
    const kpis = $$(".kpi b");
    if (!kpis.length) return;
    kpis.forEach((el) => {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            const text = en.target.textContent;
            const prefix = text.match(/^([₹])/)?.[0] || "";
            const suffix = text.match(/Cr$/)?.[0] || "";
            const numStr = text.match(/[\d,]+/)?.[0] || "0";
            const rawNum = parseFloat(numStr.replace(/,/g, ""));
            const start = performance.now();
            const dur = 1400;
            function tick(now) {
              const t = Math.min((now - start) / dur, 1);
              const eased = 1 - Math.pow(1 - t, 3);
              const animatedNum = rawNum * eased;
              const formatted = animatedNum.toLocaleString("en-IN");
              en.target.textContent = prefix + formatted + suffix;
              if (t < 1) requestAnimationFrame(tick);
              else en.target.textContent = prefix + numStr + suffix;
            }
            requestAnimationFrame(tick);
            io.unobserve(en.target);
          }
        });
      }, { threshold: 0.3 });
      io.observe(el);
    });
  }

  /* ---------- certificate grid staggered slide-in ---------- */
  function initCertGrid() {
    if (reduce || fine) return;
    const certGrid = $(".cert-grid");
    if (!certGrid) return;
    gsap.from(".cert-grid .cert", {
      y: 20, opacity: 0, duration: 0.6, ease: "power2.out",
      stagger: 0.08,
      scrollTrigger: { trigger: certGrid, start: "top 82%", once: true }
    });
    const openDetails = $$(".cert-group:has(> summary[open]) .cert-courses .course-row");
    openDetails.forEach((row, i) => {
      gsap.from(row, { y: 10, opacity: 0, duration: 0.4, ease: "power2.out", stagger: 0.04, delay: 0.1 });
    });
  }

  /* ---------- skill bar shimmer ---------- */
  function initSkillBarShimmer() {
    if (reduce || fine) return;
    const bars = $$(".bar i");
    if (!bars.length) return;
    const already = document.querySelector("#shimmer-keyframes");
    if (!already) {
      const s = document.createElement("style");
      s.id = "shimmer-keyframes";
      s.textContent = `@keyframes shimmer { 0% { background-position: 0% center; } 100% { background-position: 200% center; } }`;
      document.head.appendChild(s);
    }
    const barObs = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) {
          const bar = en.target;
          bar.style.background = "linear-gradient(90deg, transparent, rgba(255,255,255,0.25), transparent)";
          bar.style.backgroundSize = "200% auto";
          bar.style.animation = "shimmer 0.8s ease-out forwards";
          barObs.unobserve(bar);
        }
      });
    }, { threshold: 0.3 });
    bars.forEach((b) => barObs.observe(b));
  }

  /* ---------- roadmap "now" breath pulse ---------- */
  function initRoadmapNowPulse() {
    if (reduce || fine) return;
    const nowItem = $(".rm-item--now");
    if (!nowItem) return;
    gsap.to(nowItem, {
      scale: 1.1,
      duration: 2,
      ease: "sine.inOut",
      yoyo: true,
      repeat: -1,
      delay: 0.5
    });
    const rm = $("#rmFill");
    if (rm) {
      gsap.to(rm, {
        "--lvl": "100%",
        duration: 2,
        ease: "sine.inOut",
        yoyo: true,
        repeat: -1,
        delay: 1
      });
    }
  }

  /* ---------- Power BI tab hover lift + glow ---------- */
  function initPBIHover() {
    if (reduce) return;
    const tabs = $$(".pbi-tab");
    if (!tabs.length) return;
    tabs.forEach((tab) => {
      tab.addEventListener("pointerenter", () => {
        gsap.to(tab, {
          y: -4,
          duration: 0.2,
          ease: "power2.out",
          boxShadow: "0 0 12px rgba(33,115,70,0.4)",
        });
      });
      tab.addEventListener("pointerleave", () => {
        gsap.to(tab, {
          y: 0,
          duration: 0.3,
          ease: "power2.out",
          boxShadow: "",
        });
      });
    });
  }

  /* ---------- hero button floating lift ---------- */
  function initHeroButtonLift() {
    if (reduce) return;
    const buttons = $$(".hero-actions > *");
    if (!buttons.length) return;
    buttons.forEach((btn) => {
      gsap.set(btn, { y: 0, boxShadow: "" });
      btn.addEventListener("pointerenter", () => {
        gsap.to(btn, { y: -6, duration: 0.3, ease: "power2.out", boxShadow: "0 10px 30px rgba(0,0,0,0.25)" });
      });
      btn.addEventListener("pointerleave", () => {
        gsap.to(btn, { y: 0, duration: 0.4, ease: "power2.out", boxShadow: "" });
      });
    });
  }

  /* ---------- hero tag gradient pulse ---------- */
  function initHeroGradientPulse() {
    if (reduce) return;
    const heroTag = $(".hero-sub");
    if (!heroTag) return;
    let container = heroTag.parentElement;
    if (!container.classList.contains("hero-side") && !container.classList.contains("hero-main")) {
      container = $(".hero-side") || $(".hero-main");
    }
    if (!container) return;
    if (!container.style.background) {
      container.style.background = "linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%)";
      container.style.backgroundSize = "400% 400%";
    }
    gsap.to(container, {
      backgroundSize: "200% 200%",
      duration: 3,
      ease: "sine.inOut",
      yoyo: true,
      repeat: -1,
      delay: 1.5,
    });
    gsap.to(heroTag, {
      color: "#2c3e50",
      duration: 3,
      ease: "sine.inOut",
      yoyo: true,
      repeat: -1,
      delay: 2,
    });
  }

  /* ---------------- boot ---------------- */
  const sheet = $("#sheet");
  if (sheet && !reduce) {
    sheet.addEventListener("pointerdown", (e) => {
      const rect = sheet.getBoundingClientRect();
      const rip = document.createElement("span");
      rip.className = "ripple";
      rip.style.left = e.clientX - rect.left + "px";
      rip.style.top = e.clientY - rect.top + "px";
      sheet.appendChild(rip);
      rip.addEventListener("animationend", () => rip.remove());
    });
  }

  /* ---------- cursor-follow tilt ---------- */
  function initTilt() {
    if (reduce || coarse) return;
    $$(".project, .habit, .toolcol, .ccard").forEach((el) => {
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        el.style.transform = `perspective(900px) rotateX(${(-py * 3).toFixed(2)}deg) rotateY(${(px * 3).toFixed(2)}deg) translateY(-2px)`;
      });
      el.addEventListener("pointerleave", () => { el.style.transform = ""; });
    });
  }

  /* ---------- magnetic buttons ---------- */
  function initMagnetic() {
    if (reduce || coarse) return;
    $$(".btn").forEach((b) => {
      b.addEventListener("pointermove", (e) => {
        const r = b.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width / 2)) / r.width;
        const dy = (e.clientY - (r.top + r.height / 2)) / r.height;
        b.style.transform = `translate(${(dx * 5).toFixed(1)}px,${(dy * 5).toFixed(1)}px)`;
      });
      b.addEventListener("pointerleave", () => { b.style.transform = ""; });
    });
  }

  /* ============================================================
     EXCEL → POWER BI MODE
     The workbook flips to a .pbix report once you pass the
     transition band before the Power BI project.
     ============================================================ */
  const transition = $("#x2p");
  let pbiOn = false;

  /* ---------- smooth mode transition with GSAP ---------- */
  let modeTl = null;

  /* Reset every creative overlay so a killed/interrupted flip or a
     direction change never leaves the beam/glare/pointer visible. */
  function cleanUpCreative() {
    const wipe = document.getElementById("themeWipe");
    if (wipe && wipe.parentElement) wipe.parentElement.removeChild(wipe);
    const pointer = $(".x2p-pointer");
    if (pointer) {
      pointer.classList.remove("is-tapping", "is-clicked");
      gsap.set(pointer, { clearProps: "all" });
    }
    $$(".pbi-beam, .pbi-glare").forEach((el) => gsap.set(el, { clearProps: "opacity,scale" }));
    gsap.set(".project--pbi", { clearProps: "opacity" });
  }

  function swapFormula(on) {
    const ft = document.getElementById("formulaText");
    const nb = document.getElementById("namebox");
    if (ft) ft.textContent = on ? "Total Revenue = SUM('TCS'[FY25A])" : "";
    if (nb) nb.textContent = on ? "Revenue" : "B2";
  }

  function setModeWithTransition(on) {
    if (on === pbiOn) return;
    // cancel any overlapping timeline + clear creative leftovers
    if (modeTl) { modeTl.kill(); modeTl = null; }
    if (hasGSAP) cleanUpCreative();

    // Toggling the class lets CSS crossfade the chrome colors and swap the shell.
    pbiOn = on;
    document.body.classList.toggle("pbi-mode", on);

    const noMotion = !hasGSAP || reduce;
    // Creative projector reveal: only when ENTERING Power BI on a capable desktop.
    const creative = on && !noMotion && !coarse && !fine.matches;

    if (noMotion) {
      swapFormula(on);
      return;
    }

    modeTl = gsap.timeline({
      onComplete: () => { modeTl = null; },
      onInterrupt: () => { modeTl = null; cleanUpCreative(); }
    });

    // Formula-bar crossfade (both directions, ~0.18s).
    const ft = document.getElementById("formulaText");
    const nb = document.getElementById("namebox");
    if (ft) {
      modeTl.to(ft, { opacity: 0, duration: 0.07, ease: "power1.in" }, 0)
        .call(() => { ft.textContent = on ? "Total Revenue = SUM('TCS'[FY25A])" : ""; }, null, 0.07)
        .to(ft, { opacity: 1, duration: 0.07, ease: "power1.out" }, 0.14);
    }
    if (nb) {
      modeTl.to(nb, { opacity: 0, duration: 0.07, ease: "power1.in" }, 0)
        .call(() => { nb.textContent = on ? "Revenue" : "B2"; }, null, 0.07)
        .to(nb, { opacity: 1, duration: 0.07, ease: "power1.out" }, 0.14);
    }

    if (creative) {
      // 1) Pointer character taps the Power BI node (click burst ring is CSS).
      const pointer = $(".x2p-pointer");
      if (pointer) {
        gsap.set(pointer, { opacity: 0, x: 0, y: 0 });
        modeTl.to(pointer, { opacity: 1, x: 16, y: 12, duration: 0.12, ease: "power2.out" }, 0.02)
          .call(() => pointer.classList.add("is-tapping"), null, 0.14)
          .call(() => pointer.classList.add("is-clicked"), null, 0.18)
          .call(() => pointer.classList.remove("is-clicked", "is-tapping"), null, 0.44)
          .to(pointer, { opacity: 0, duration: 0.1, ease: "power1.in" }, 0.46);
      }
      // 2) Projector beam + glare light up the dashboard, 2-frame flicker.
      const beam = $(".pbi-beam");
      const glare = $(".pbi-glare");
      const proj = $(".project--pbi");
      if (beam) modeTl.fromTo(beam, { opacity: 0 }, { opacity: 0.9, duration: 0.1, ease: "power2.out" }, 0.14)
          .to(beam, { opacity: 0, duration: 0.14, ease: "power2.in" }, 0.24);
      if (glare) modeTl.fromTo(glare, { opacity: 0, scale: 0.6 }, { opacity: 0.8, scale: 1, duration: 0.3, ease: "power2.out" }, 0.14)
          .to(glare, { opacity: 0, duration: 0.16, ease: "power1.in" }, 0.44);
      if (proj) modeTl.to(proj, { opacity: 0.94, duration: 0.03, ease: "steps(1, end)" }, 0.22)
          .to(proj, { opacity: 1, duration: 0.04 }, 0.25);
      // 3) Status-bar "recalculating" tie-in over the reveal.
      const recalc = $("#recalc");
      if (recalc) {
        const start = performance.now();
        const dur = 0.5;
        function tick(now) {
          const t = Math.min((now - start) / (dur * 1000), 1);
          const eased = 1 - Math.pow(1 - t, 3);
          recalc.textContent = Math.round(eased * 100) + "%";
          if (t < 1) requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
      }
    }
  }

  function updateMode() {
    if (!transition) return;
    const r = transition.getBoundingClientRect();
    const shouldBeOn = r.bottom < window.innerHeight * 0.55;
    if (shouldBeOn === pbiOn) return; // no change needed
    setModeWithTransition(shouldBeOn);
  }
  let modeRaf = null;
  window.addEventListener("scroll", () => {
    if (modeRaf) return;
    modeRaf = requestAnimationFrame(() => {
      modeRaf = null;
      updateMode();
    });
  }, { passive: true });

  /* ---------- motion ---------- */
  function initFX() {
    if (!hasGSAP || reduce) {
      const fill = $(".x2p-fill");
      if (fill) fill.style.width = "100%";
      const spark = $(".x2p-spark");
      if (spark) spark.style.opacity = "0";
      const rm = $("#rmFill");
      if (rm) rm.style.height = "100%";
      return;
    }
    gsap.registerPlugin(window.ScrollTrigger);

    // floating hero KPI card - disabled on small phones to save battery
    if (!fine) {
      gsap.to(".minitable", { y: -8, duration: 3.4, ease: "sine.inOut", yoyo: true, repeat: -1, delay: 1.2 });
    }

    // Power BI logo bars pulse like a live chart - disabled on small phones to save battery
    if (!fine) {
      gsap.to(".pbi-logo i", {
        scaleY: () => 0.55 + Math.random() * 0.6,
        transformOrigin: "bottom center",
        duration: 0.85, ease: "sine.inOut", repeat: -1, yoyo: true, stagger: 0.12,
      });
    }

    // gentle parallax accents
    if (!coarse) {
      [".hero-note", ".chart-wrap"].forEach((sel) => {
        $$(sel).forEach((el) => {
          gsap.fromTo(el, { y: 10 }, {
            y: -12, ease: "none",
            scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: 1.1 },
          });
        });
      });
    }

    // transition band: nodes pop, the line fills, the spark crosses
    if (transition) {
      const st = { trigger: transition, start: "top 80%", once: true };
      gsap.from(".x2p-node", { scale: 0.75, opacity: 0, duration: 0.55, stagger: 0.18, ease: "back.out(1.7)", scrollTrigger: st });
      gsap.fromTo(".x2p-fill", { width: "0%" }, { width: "100%", duration: 1.15, ease: "power2.inOut", scrollTrigger: st });
      gsap.fromTo(".x2p-spark", { left: "0%", opacity: 1 }, { left: "100%", opacity: 0, duration: 1.15, ease: "power2.inOut", scrollTrigger: st });
      gsap.from(".x2p-cap", { y: 12, opacity: 0, duration: 0.6, delay: 0.5, ease: "power2.out", scrollTrigger: st });
    }

    // roadmap rail fills from start to now
    const roadmap = $(".roadmap");
    if (roadmap) {
      const rst = { trigger: roadmap, start: "top 72%", once: true };
      gsap.fromTo("#rmFill", { height: "0%" }, { height: "100%", duration: 1.3, ease: "power2.out", scrollTrigger: rst });
      gsap.from(".rm-item", { x: -16, opacity: 0, duration: 0.5, stagger: 0.12, ease: "power2.out", scrollTrigger: rst });
      gsap.from(".rm-summary", { y: 14, opacity: 0, duration: 0.6, ease: "power2.out", scrollTrigger: rst });
    }
  }

  function boot() {
    initTilt();
    initMagnetic();
    initFX();
    initTypewriter();
    initFactPop();
    initChartPointHighlight();
    initRoadmapNowPulse();
    initKPICount();
    initCertGrid();
    initSkillBarShimmer();
    initPBIHover();
    initHeroButtonLift();
    initHeroGradientPulse();
    updateMode();
  }

  if (document.readyState === "complete") boot();
  else window.addEventListener("load", boot);
})();