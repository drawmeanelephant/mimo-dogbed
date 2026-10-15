/* ============================================================
   MiMo 2.6 reference site — interactions
   scroll progress · nav · reveals · counters · bars · hero canvas
   ============================================================ */

(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- scroll progress bar ---------- */
  var progress = document.querySelector(".progress");
  function onScroll() {
    if (!progress) return;
    var h = document.documentElement.scrollHeight - window.innerHeight;
    var pct = h > 0 ? (window.scrollY / h) * 100 : 0;
    progress.style.width = pct + "%";
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- mobile nav ---------- */
  var burger = document.querySelector(".nav-burger");
  var links = document.querySelector(".nav-links");
  if (burger && links) {
    burger.addEventListener("click", function () {
      links.classList.toggle("open");
      burger.textContent = links.classList.contains("open") ? "CLOSE" : "MENU";
    });
    links.addEventListener("click", function (e) {
      if (e.target.tagName === "A") {
        links.classList.remove("open");
        burger.textContent = "MENU";
      }
    });
  }

  /* ---------- reveal on scroll ---------- */
  var revealEls = Array.prototype.slice.call(document.querySelectorAll("[data-reveal], .reveal"));
  if (reduceMotion || !("IntersectionObserver" in window)) {
    revealEls.forEach(function (el) { el.classList.add("in"); });
  } else {
    var revealObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("in");
          revealObs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    revealEls.forEach(function (el) { revealObs.observe(el); });
  }

  /* ---------- animated counters ----------
     Usage: <span class="counter" data-target="46.32" data-decimals="2">0</span>
     Suffixes live outside the element.                                    */
  var counters = Array.prototype.slice.call(document.querySelectorAll(".counter"));
  function runCounter(el) {
    var target = parseFloat(el.getAttribute("data-target") || "0");
    var decimals = parseInt(el.getAttribute("data-decimals") || "0", 10);
    var duration = parseInt(el.getAttribute("data-duration") || "1500", 10);
    if (reduceMotion) {
      el.textContent = target.toFixed(decimals);
      return;
    }
    var start = null;
    function step(ts) {
      if (!start) start = ts;
      var t = Math.min((ts - start) / duration, 1);
      var eased = 1 - Math.pow(1 - t, 3);
      el.textContent = (target * eased).toFixed(decimals);
      if (t < 1) requestAnimationFrame(step);
      else el.textContent = target.toFixed(decimals);
    }
    requestAnimationFrame(step);
  }
  if (counters.length) {
    if (!("IntersectionObserver" in window)) {
      counters.forEach(runCounter);
    } else {
      var counterObs = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            runCounter(entry.target);
            counterObs.unobserve(entry.target);
          }
        });
      }, { threshold: 0.5 });
      counters.forEach(function (el) { counterObs.observe(el); });
    }
  }

  /* ---------- animated bars ----------
     Usage: <div class="bar-fill" style="--w: 82%"></div>            */
  var bars = Array.prototype.slice.call(document.querySelectorAll(".bar-fill"));
  function fillBar(el) {
    el.style.width = el.getAttribute("data-w") || getComputedStyle(el).getPropertyValue("--w") || "0%";
  }
  if (bars.length) {
    if (!("IntersectionObserver" in window) || reduceMotion) {
      bars.forEach(fillBar);
    } else {
      var barObs = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            fillBar(entry.target);
            barObs.unobserve(entry.target);
          }
        });
      }, { threshold: 0.35 });
      bars.forEach(function (el) { barObs.observe(el); });
    }
  }

  /* ---------- ticker: duplicate content for seamless loop ---------- */
  Array.prototype.slice.call(document.querySelectorAll(".ticker-track")).forEach(function (track) {
    track.innerHTML = track.innerHTML + track.innerHTML;
  });

  /* ---------- footer year ---------- */
  var yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* ============================================================
     Hero canvas — sparse mixture-of-experts activation field.
     A router node sends pulses through a field of "expert" nodes;
     only a sparse subset lights up per pulse (sparse activation).
     ============================================================ */
  var canvas = document.getElementById("hero-canvas");
  if (!canvas || !canvas.getContext) return;

  var ctx = canvas.getContext("2d");
  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  var W = 0, H = 0;
  var nodes = [];
  var pulses = [];
  var t0 = performance.now();

  function rand(min, max) { return min + Math.random() * (max - min); }

  function build() {
    var rect = canvas.getBoundingClientRect();
    W = rect.width; H = rect.height;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // expert nodes scattered in a soft band across the upper-right field
    var count = Math.round(Math.min(90, Math.max(38, (W * H) / 19000)));
    nodes = [];
    for (var i = 0; i < count; i++) {
      nodes.push({
        x: rand(0.06, 0.98) * W,
        y: rand(0.04, 0.92) * H,
        r: rand(1.1, 2.9),
        phase: rand(0, Math.PI * 2),
        speed: rand(0.25, 0.85),
        heat: 0
      });
    }
  }

  function spawnPulse() {
    if (nodes.length < 4) return;
    // sparse activation: 2–4 experts per pulse
    var k = 2 + Math.floor(Math.random() * 3);
    var targets = [];
    for (var i = 0; i < k; i++) {
      var n = nodes[Math.floor(Math.random() * nodes.length)];
      if (targets.indexOf(n) === -1) targets.push(n);
    }
    pulses.push({
      targets: targets,
      t: 0,
      speed: rand(0.006, 0.013),
      trail: []
    });
    if (pulses.length > 7) pulses.shift();
  }

  var spawnTimer = 0;

  function draw(now) {
    var dt = Math.min((now - t0), 60);
    t0 = now;

    ctx.clearRect(0, 0, W, H);

    // faint connective web between nearby nodes
    ctx.lineWidth = 1;
    for (var i = 0; i < nodes.length; i++) {
      var a = nodes[i];
      for (var j = i + 1; j < nodes.length; j++) {
        var b = nodes[j];
        var dx = a.x - b.x, dy = a.y - b.y;
        var d2 = dx * dx + dy * dy;
        if (d2 < 20000) {
          var alpha = (1 - d2 / 20000) * 0.14;
          ctx.strokeStyle = "rgba(255,157,77," + alpha.toFixed(3) + ")";
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
    }

    // nodes
    for (var m = 0; m < nodes.length; m++) {
      var n = nodes[m];
      var breathe = 0.5 + 0.5 * Math.sin(now * 0.001 * n.speed + n.phase);
      n.heat = Math.max(0, n.heat - dt * 0.0018);
      var glow = breathe * 0.35 + n.heat;

      if (n.heat > 0.05) {
        var halo = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, 26 * n.heat + 8);
        halo.addColorStop(0, "rgba(255,140,50," + (0.32 * n.heat).toFixed(3) + ")");
        halo.addColorStop(1, "rgba(255,140,50,0)");
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(n.x, n.y, 26 * n.heat + 8, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = "rgba(255,190,130," + (0.16 + glow * 0.6).toFixed(3) + ")";
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.r + glow * 1.6, 0, Math.PI * 2);
      ctx.fill();
    }

    // pulses: travelling activation with a fading trail
    for (var p = pulses.length - 1; p >= 0; p--) {
      var pulse = pulses[p];
      pulse.t += pulse.speed * (dt / 16.7);
      if (pulse.t >= 1) {
        pulse.targets.forEach(function (n) { n.heat = 1; });
        pulses.splice(p, 1);
        continue;
      }
      for (var ti = 0; ti < pulse.targets.length; ti++) {
        var target = pulse.targets[ti];
        var e = pulse.t * pulse.t * (3 - 2 * pulse.t); // smoothstep
        var px = target.x * e + W * 0.5 * (1 - e);
        var py = target.y * e + H * 0.42 * (1 - e);
        if (ti === 0) {
          // dotted route from the router centroid
          ctx.strokeStyle = "rgba(255,106,0," + (0.35 * (1 - pulse.t)).toFixed(3) + ")";
          ctx.lineWidth = 1.2;
          ctx.setLineDash([3, 7]);
          ctx.beginPath();
          ctx.moveTo(W * 0.5, H * 0.42);
          ctx.lineTo(px, py);
          ctx.stroke();
          ctx.setLineDash([]);
        }
        var g = ctx.createRadialGradient(px, py, 0, px, py, 12);
        g.addColorStop(0, "rgba(255,200,140,0.9)");
        g.addColorStop(0.35, "rgba(255,120,30,0.5)");
        g.addColorStop(1, "rgba(255,120,30,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(px, py, 12, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // router core
    var rx = W * 0.5, ry = H * 0.42;
    var rg = ctx.createRadialGradient(rx, ry, 0, rx, ry, 70);
    rg.addColorStop(0, "rgba(255,120,30,0.20)");
    rg.addColorStop(1, "rgba(255,120,30,0)");
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(rx, ry, 70, 0, Math.PI * 2);
    ctx.fill();

    spawnTimer += dt;
    if (spawnTimer > 900) {
      spawnTimer = 0;
      spawnPulse();
    }

    requestAnimationFrame(draw);
  }

  build();
  spawnPulse();

  var resizeTimer;
  window.addEventListener("resize", function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(build, 180);
  });

  if (reduceMotion) {
    // render one static frame
    draw(performance.now());
  } else {
    requestAnimationFrame(draw);
  }
})();
