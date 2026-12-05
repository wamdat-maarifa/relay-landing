/* Relay — interaction layer
   light trails · reveal on scroll · counters · pricing estimate */

(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ─────────────── light trails ─────────────── */
  function trails() {
    var canvas = document.getElementById("trails");
    if (!canvas) return;
    var ctx = canvas.getContext("2d");
    var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    var w = 0, h = 0;

    /* each streak: baseline, wave shape, colour, core + glow widths */
    var streaks = [
      { y: 0.42, amp: 0.13, freq: 1.6, phase: 0.4,  rgb: "205,251,77",  core: 1.7, glow: 74,  alpha: 0.62, speed: 0.00034 },
      { y: 0.52, amp: 0.18, freq: 1.15, phase: 2.1, rgb: "205,251,77",  core: 1.2, glow: 110, alpha: 0.46, speed: 0.00023 },
      { y: 0.34, amp: 0.10, freq: 2.1, phase: 3.7,  rgb: "226,255,134", core: 1.0, glow: 46,  alpha: 0.55, speed: 0.00041 },
      { y: 0.63, amp: 0.15, freq: 1.35, phase: 5.2, rgb: "111,216,196", core: 1.1, glow: 92,  alpha: 0.34, speed: 0.00028 },
      { y: 0.28, amp: 0.09, freq: 2.4, phase: 1.3,  rgb: "150,240,220", core: 0.8, glow: 40,  alpha: 0.26, speed: 0.00047 }
    ];

    function size() {
      var rect = canvas.getBoundingClientRect();
      w = rect.width;
      h = rect.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function pathOf(s, time) {
      var pts = [];
      var steps = 34;
      for (var i = 0; i <= steps; i++) {
        var p = i / steps;
        var x = -w * 0.08 + p * w * 1.16;
        var drift = time * s.speed * 1000;
        var y =
          s.y * h +
          Math.sin(p * Math.PI * s.freq + drift + s.phase) * s.amp * h * 0.55 +
          Math.sin(p * Math.PI * s.freq * 2.3 + drift * 1.7 + s.phase * 1.4) * s.amp * h * 0.22;
        pts.push([x, y]);
      }
      return pts;
    }

    function trace(pts) {
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (var j = 1; j < pts.length - 1; j++) {
        var mx = (pts[j][0] + pts[j + 1][0]) / 2;
        var my = (pts[j][1] + pts[j + 1][1]) / 2;
        ctx.quadraticCurveTo(pts[j][0], pts[j][1], mx, my);
      }
      ctx.stroke();
    }

    function frame(now) {
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = "lighter";

      /* central flare where the trails converge */
      var fx = w * 0.66, fy = h * 0.46;
      var flare = ctx.createRadialGradient(fx, fy, 0, fx, fy, Math.max(w, h) * 0.42);
      flare.addColorStop(0, "rgba(205,251,77,.14)");
      flare.addColorStop(0.35, "rgba(205,251,77,.06)");
      flare.addColorStop(1, "rgba(205,251,77,0)");
      ctx.fillStyle = flare;
      ctx.fillRect(0, 0, w, h);

      for (var i = 0; i < streaks.length; i++) {
        var s = streaks[i];
        var pts = pathOf(s, now);
        ctx.lineCap = "round";
        ctx.lineJoin = "round";

        /* soft halo */
        ctx.filter = "blur(" + (s.glow * 0.5).toFixed(0) + "px)";
        ctx.strokeStyle = "rgba(" + s.rgb + "," + (s.alpha * 0.15).toFixed(3) + ")";
        ctx.lineWidth = s.glow;
        trace(pts);

        /* glow */
        ctx.filter = "blur(6px)";
        ctx.strokeStyle = "rgba(" + s.rgb + "," + (s.alpha * 0.32).toFixed(3) + ")";
        ctx.lineWidth = s.glow * 0.22;
        trace(pts);

        /* bright core */
        ctx.filter = "none";
        ctx.strokeStyle = "rgba(" + s.rgb + "," + s.alpha.toFixed(3) + ")";
        ctx.lineWidth = s.core;
        trace(pts);
      }

      ctx.filter = "none";
      ctx.globalCompositeOperation = "source-over";
      if (!reduceMotion) requestAnimationFrame(frame);
    }

    size();
    window.addEventListener("resize", function () {
      size();
      if (reduceMotion) frame(1200);
    });

    if (reduceMotion) frame(1200);
    else requestAnimationFrame(frame);
  }

  /* ─────────────── reveal on scroll ─────────────── */
  function reveals() {
    var items = document.querySelectorAll("[data-reveal]");
    if (!("IntersectionObserver" in window)) {
      Array.prototype.forEach.call(items, function (el) { el.classList.add("is-in"); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-in");
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    Array.prototype.forEach.call(items, function (el) { io.observe(el); });
    /* safety: never leave content invisible */
    window.setTimeout(function () {
      Array.prototype.forEach.call(items, function (el) { el.classList.add("is-in"); });
    }, 1800);
  }

  /* ─────────────── counters ─────────────── */
  function counters() {
    var nums = document.querySelectorAll("[data-count]");
    if (!nums.length) return;

    function run(el) {
      var target = parseFloat(el.getAttribute("data-count"));
      var suffix = el.getAttribute("data-suffix") || "";
      var decimals = (String(el.getAttribute("data-count")).split(".")[1] || "").length;
      var start = performance.now();
      var dur = 1400;

      function tick(now) {
        var p = Math.min((now - start) / dur, 1);
        var eased = 1 - Math.pow(1 - p, 3);
        var value = target * eased;
        var text;
        if (decimals) {
          text = value.toFixed(decimals);
        } else {
          text = Math.round(value).toLocaleString("en-US");
        }
        el.textContent = text + suffix;
        el.dataset.done = "1";
        if (p < 1) requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    }

    if (!("IntersectionObserver" in window) || reduceMotion) {
      Array.prototype.forEach.call(nums, function (el) {
        var v = parseFloat(el.getAttribute("data-count"));
        el.textContent = v.toLocaleString("en-US") + (el.getAttribute("data-suffix") || "");
      });
      return;
    }

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          run(entry.target);
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.5 });
    Array.prototype.forEach.call(nums, function (el) { io.observe(el); });
    /* safety: numbers must never stay at zero */
    window.setTimeout(function () {
      Array.prototype.forEach.call(nums, function (el) {
        if (el.dataset.done) return;
        el.dataset.done = "1";
        var v = parseFloat(el.getAttribute("data-count"));
        var suffix = el.getAttribute("data-suffix") || "";
        var decimals = (String(el.getAttribute("data-count")).split(".")[1] || "").length;
        el.textContent = (decimals ? v.toFixed(decimals) : Math.round(v).toLocaleString("en-US")) + suffix;
      });
    }, 2000);
  }

  /* ─────────────── pricing estimate ─────────────── */
  function estimate() {
    var input = document.getElementById("runs");
    if (!input) return;
    var price = document.getElementById("price");
    var out = document.getElementById("runsOut");

    function money(n) {
      return "$" + n.toLocaleString("en-US");
    }

    function update() {
      var runs = parseInt(input.value, 10);
      var dollars = Math.max(29, Math.round((runs / 30000) * 89));
      price.textContent = money(dollars);
      out.textContent = runs.toLocaleString("en-US");
      var fill = ((runs - input.min) / (input.max - input.min)) * 100;
      input.style.setProperty("--fill", fill.toFixed(1) + "%");
    }

    input.addEventListener("input", update);
    update();
  }

  /* ─────────────── mobile nav ─────────────── */
  function nav() {
    var burger = document.getElementById("burger");
    var menu = document.getElementById("nav");
    if (!burger || !menu) return;

    burger.addEventListener("click", function () {
      var open = menu.classList.toggle("is-open");
      burger.setAttribute("aria-expanded", open ? "true" : "false");
    });

    menu.addEventListener("click", function (e) {
      if (e.target.tagName === "A") {
        menu.classList.remove("is-open");
        burger.setAttribute("aria-expanded", "false");
      }
    });
  }

  /* ─────────────── gentle card tilt ─────────────── */
  function tilt() {
    if (reduceMotion) return;
    var card = document.querySelector(".canvas-card");
    if (!card || window.matchMedia("(max-width: 900px)").matches) return;
    var raf = null;

    card.addEventListener("pointermove", function (e) {
      var rect = card.getBoundingClientRect();
      var x = (e.clientX - rect.left) / rect.width - 0.5;
      var y = (e.clientY - rect.top) / rect.height - 0.5;
      if (raf) cancelAnimationFrame(raf);
      raf = requestAnimationFrame(function () {
        card.style.transform =
          "perspective(1200px) rotateY(" + (x * 2.4).toFixed(2) + "deg) rotateX(" +
          (-y * 2.0).toFixed(2) + "deg)";
      });
    });

    card.addEventListener("pointerleave", function () {
      if (raf) cancelAnimationFrame(raf);
      card.style.transform = "perspective(1200px) rotateY(0deg) rotateX(0deg)";
    });
  }

  /* ─────────────── scroll progress ─────────────── */
  function progress() {
    var bar = document.getElementById("progressBar");
    if (!bar) return;
    function update() {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      var p = max > 0 ? window.scrollY / max : 0;
      bar.style.height = (p * 100).toFixed(2) + "%";
    }
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();
  }

  function boot() {
    trails();
    reveals();
    counters();
    estimate();
    nav();
    tilt();
    progress();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
