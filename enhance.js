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
    // set initial state (empty) — script.js will type it in, we just add cursor blink
    typeLine.style.visibility = "visible";
    const cursor = document.createElement("span");
    cursor.className = "type-cursor";
    cursor.textContent = "▋";
    cursor.style.display = "inline-block";
    cursor.style.width = "0.2em";
    cursor.style.marginLeft = "0.1em";
    cursor.style.animation = "blink 1s step-end infinite";
    typeLine.appendChild(cursor);
    // add keyframes via stylesheet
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
      // we'll pulse when the counter animation finishes — the countObs already
      // calls animateCount en target; we hook into that by re-observing after
      // the counter finishes. Since we can't modify script.js, we add a simple
      // persistent hover/intent pulse using IntersectionObserver + GSAP.
      const io = new IntersectionObserver((entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            // pulse the fact value: scale up briefly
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
      // on hover: scale up + glow
      pt.addEventListener("pointerenter", () => {
        gsap.to(pt, {
          scale: 1.4,
          duration: 0.3,
          ease: "power2.out",
          onComplete: () => { gsap.set(pt, { scale: 1 }); }
        });
        // toggle glow on the matching path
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
        // no persistent change — just reset
        gsap.set(pt, { scale: 1 });
      });
    });
  }

  /* ---------- roadmap "now" breath pulse ---------- */
  function initRoadmapNowPulse() {
    if (reduce || fine) return;
    const nowItem = $(".rm-item--now");
    if (!nowItem) return;
    // breathing scale pulse forever - disabled on small phones to save battery
    gsap.to(nowItem, {
      scale: 1.1,
      duration: 2,
      ease: "sine.inOut",
      yoyo: true,
      repeat: -1,
      delay: 0.5
    });
    // also pulse the fill bar dynamically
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

  function setMode(on) {
    if (on === pbiOn) return;
    pbiOn = on;
    document.body.classList.toggle("pbi-mode", on);
    const ft = document.getElementById("formulaText");
    const nb = document.getElementById("namebox");
    if (ft) {
      if (on) {
        ft.textContent = "Total Revenue = SUM('TCS'[FY25A])";
        if (nb) nb.textContent = "Revenue";
      } else {
        ft.textContent = "";
        if (nb) nb.textContent = "B2";
      }
    }
  }

  /* ---------- smooth mode transition with GSAP ---------- */
  let modeTransitionTl = null; // stored timeline for cancellation
  function setModeWithTransition(on) {
    if (on === pbiOn) return;
    // cancel any overlapping timeline from rapid scroll changes
    if (modeTransitionTl) modeTransitionTl.kill();

    if (!hasGSAP || reduce) {
      // fall back to instant toggle for reduced motion or no GSAP
      setMode(on);
      return;
    }

    const ft = document.getElementById("formulaText");
    const nb = document.getElementById("namebox");
    const titlebar = document.querySelector(".titlebar");
    const menubar = document.querySelector(".menubar");
    const ribbon = document.querySelector(".ribbon");

    // Update pbiOn state immediately for class toggle
    pbiOn = on;
    document.body.classList.toggle("pbi-mode", on);

    modeTransitionTl = gsap.timeline({
      onComplete: () => { modeTransitionTl = null; }
    });

    // Timeline: 0s -> 0.25s: animate chrome colors
    if (titlebar) {
      if (on) {
        modeTransitionTl.to(titlebar, {
          background: "linear-gradient(#1B1B1B,#141414)",
          duration: 0.25, ease: "power2.inOut"
        }, 0);
      } else {
        modeTransitionTl.to(titlebar, {
          background: "linear-gradient(#F6F7F2,#EDEFE7)",
          duration: 0.25, ease: "power2.inOut"
        }, 0);
      }
    }

    if (menubar) {
      if (on) {
        modeTransitionTl.to(menubar, {
          background: "#1B1B1B", color: "#E4E4E4", duration: 0.25, ease: "power2.inOut"
        }, 0);
      } else {
        modeTransitionTl.to(menubar, {
          background: "var(--header)", color: "var(--ink-soft)", duration: 0.25, ease: "power2.inOut"
        }, 0);
      }
    }

    if (ribbon) {
      if (on) {
        modeTransitionTl.to(ribbon, {
          background: "#1B1B1B", duration: 0.25, ease: "power2.inOut"
        }, 0);
      } else {
        modeTransitionTl.to(ribbon, {
          background: "linear-gradient(#F4F5F0,#EDEFE6)", duration: 0.25, ease: "power2.inOut"
        }, 0);
      }
    }

    // Cross-fade formula bar text and namebox
    // Sequence: fade out (0s) -> swap text (0.1s) -> fade in (0.2s)
    const fadeOut = 0.15;
    const fadeIn = 0.15;
    const delay = 0.1;

    if (nb) {
      // Fade out namebox
      modeTransitionTl.to(nb, {
        opacity: 0, duration: fadeOut, ease: "power2.inOut"
      }, delay);

      // Swap text during fade (at same time as fade out for smooth transition)
      modeTransitionTl.call(() => {
        nb.textContent = on ? "Revenue" : "B2";
      }, null, delay);

      // Fade in namebox
      modeTransitionTl.to(nb, {
        opacity: 1, duration: fadeIn, ease: "power2.inOut"
      }, delay + fadeOut);
    }

    if (ft) {
      // Fade out formula text
      modeTransitionTl.to(ft, {
        opacity: 0, duration: fadeOut, ease: "power2.inOut"
      }, delay);

      // Swap text
      modeTransitionTl.call(() => {
        ft.textContent = on ? "Total Revenue = SUM('TCS'[FY25A])" : "";
      }, null, delay);

      // Fade in formula text
      modeTransitionTl.to(ft, {
        opacity: 1, duration: fadeIn, ease: "power2.inOut"
      }, delay + fadeOut);
    }

    // Pulse the transition band nodes and PBI logo bars on entering PBI mode
    if (transition && on) {
      modeTransitionTl.to(".x2p-node", {
        scale: 0.75,
        opacity: 0.75,
        duration: 0.3,
        ease: "power2.inOut",
        stagger: 0.1
      }, 0.4);

      // Pulse the Power BI logo bars
      gsap.fromTo(".pbi-logo i",
        { scaleY: 0.5 },
        { scaleY: 1, duration: 0.4, ease: "back.out(1.7)", stagger: 0.08 }
      );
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
    initPBIHover();
    initHeroButtonLift();
    initHeroGradientPulse();
    updateMode();
  }

  if (document.readyState === "complete") boot();
  else window.addEventListener("load", boot);
})();
