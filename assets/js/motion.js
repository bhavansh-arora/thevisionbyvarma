/* ==========================================================================
   The Vision by Varma — motion
   - [data-reveal]   fades up as it comes into view (--d sets a small delay)
   - [data-words]    a statement whose words light up as it scrolls through
   - [data-slides]   the hero's photos, shown like Instagram stories
   - [data-scroller] a sideways row, with prev / next buttons in its
                     [data-scroll-scope]
   No libraries. Reduced motion, or a browser without IntersectionObserver,
   shows the page as it is.
   ========================================================================== */
(function () {
  "use strict";

  var doc = document.documentElement;
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var io = null;
  var cleanups = [];
  var moving = function () { return doc.classList.contains("motion"); };

  /* ---------- Reveal ---------- */
  function reveal(root) {
    var els = $$("[data-reveal]", root);
    if (!moving()) { els.forEach(function (el) { el.classList.add("is-in"); }); return; }
    if (!io) {
      io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); }
        });
      }, { rootMargin: "0px 0px -6% 0px", threshold: 0.06 });
    }
    els.forEach(function (el) { if (!el.classList.contains("is-in")) io.observe(el); });
  }

  /* ---------- Words that light up ---------- */
  function splitWords(el) {
    if (el.getAttribute("data-split")) return;
    el.setAttribute("data-split", "1");
    var walk = function (node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var parts = n.textContent.split(/(\s+)/);
          var frag = document.createDocumentFragment();
          parts.forEach(function (p) {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(p)); return; }
            var s = document.createElement("span"); s.className = "w"; s.textContent = p; frag.appendChild(s);
          });
          n.parentNode.replaceChild(frag, n);
        } else if (n.nodeType === 1 && !n.classList.contains("inl")) walk(n);
      });
    };
    walk(el);
  }
  function words(root) {
    var els = $$("[data-words]", root);
    if (!els.length || !moving()) return;
    var items = els.map(function (el) { splitWords(el); return { el: el, parts: $$(".w, .inl", el) }; });
    var ticking = false;
    function update() {
      ticking = false;
      var vh = window.innerHeight;
      items.forEach(function (it) {
        var r = it.el.getBoundingClientRect();
        /* 0 when the top reaches 88% of the screen, 1 when the bottom passes 55% */
        var p = (vh * 0.88 - r.top) / (r.height + vh * 0.33);
        p = Math.max(0, Math.min(1, p));
        var n = Math.round(p * it.parts.length);
        it.parts.forEach(function (w, i) { w.classList.toggle("is-on", i < n); });
      });
    }
    function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    update();
    cleanups.push(function () { window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); });
  }

  /* ---------- Hero stories ---------- */
  function slides(root) {
    $$("[data-slides]", root).forEach(function (box) {
      var list = $$(".slide", box), bars = $$(".hcard__stories i", box);
      var capEl = box.querySelector("[data-slide-cap]"), nEl = box.querySelector("[data-slide-n]");
      if (list.length < 2) return;
      var i = 0, timer = null, visible = true, DUR = 6000;
      box.style.setProperty("--dur", DUR / 1000 + "s");
      function show(k) {
        i = (k + list.length) % list.length;
        list.forEach(function (s, j) { s.classList.toggle("is-on", j === i); });
        bars.forEach(function (b, j) {
          b.classList.remove("is-on");
          b.classList.toggle("is-done", j < i);
        });
        /* restart the bar's fill */
        if (bars[i]) { void bars[i].offsetWidth; bars[i].classList.add("is-on"); }
        if (capEl) capEl.innerHTML = list[i].getAttribute("data-cap") || "";
        if (nEl) nEl.textContent = String(i + 1).padStart(2, "0");
      }
      function stop() { clearTimeout(timer); timer = null; }
      function play() { stop(); if (!moving() || !visible || document.hidden) return; timer = setTimeout(function () { show(i + 1); play(); }, DUR); }
      show(0);
      if (!moving()) { bars.forEach(function (b) { b.classList.remove("is-on"); }); return; }
      play();
      var vio = new IntersectionObserver(function (en) { visible = en[0].isIntersecting; if (visible) { show(i); play(); } else stop(); }, { threshold: 0.15 });
      vio.observe(box);
      var onVis = function () { if (document.hidden) stop(); else { show(i); play(); } };
      document.addEventListener("visibilitychange", onVis);
      cleanups.push(function () { stop(); vio.disconnect(); document.removeEventListener("visibilitychange", onVis); });
    });
  }

  /* ---------- Sideways rows ---------- */
  function scrollers(root) {
    $$("[data-scroll-scope]", root).forEach(function (scope) {
      var row = scope.querySelector("[data-scroller]");
      var prev = scope.querySelector("[data-scroll-prev]"), next = scope.querySelector("[data-scroll-next]");
      if (!row) return;
      function step() { var c = row.querySelector(".story, a, figure"); return c ? c.getBoundingClientRect().width + 14 : row.clientWidth * 0.8; }
      function state() {
        if (prev) prev.disabled = row.scrollLeft < 4;
        if (next) next.disabled = row.scrollLeft + row.clientWidth > row.scrollWidth - 4;
      }
      var smooth = moving() ? "smooth" : "auto";
      if (prev) prev.addEventListener("click", function () { row.scrollBy({ left: -step(), behavior: smooth }); });
      if (next) next.addEventListener("click", function () { row.scrollBy({ left: step(), behavior: smooth }); });
      row.addEventListener("scroll", function () { requestAnimationFrame(state); }, { passive: true });
      window.addEventListener("resize", state);
      state();
    });
  }

  function init(root) {
    root = root || document;
    reveal(root);
    words(root);
    slides(root);
    scrollers(root);
  }
  function destroy() { cleanups.splice(0).forEach(function (fn) { try { fn(); } catch (e) { /* ignore */ } }); }
  function refresh() { window.dispatchEvent(new Event("resize")); }

  window.TVVMotion = { init: init, destroy: destroy, refresh: refresh };

  function start() { init(document); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
