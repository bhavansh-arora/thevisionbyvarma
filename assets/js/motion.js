/* ==========================================================================
   The Vision by Varma — motion (GSAP + ScrollTrigger)
   TVVMotion.init(root, mode) builds a page's animations; destroy() tears them
   down so pages can be swapped in place. Reduced motion or a failed script
   load leaves the full static page.
   ========================================================================== */
(function () {
  "use strict";

  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var doc = document.documentElement;

  /* Words are wrapped and animated themselves (no overflow masks: iOS Safari
     leaves slivers of clipped letters, e.g. the dot on an i). */
  function splitWords(el) {
    if (el.dataset.splitDone) return;
    el.dataset.splitDone = "1";
    var out = document.createDocumentFragment();
    function wrap(text, tag, cls) {
      var outer = document.createElement("span");
      outer.className = "split-line";
      var inner = document.createElement("span");
      if (tag) { var w = document.createElement(tag); if (cls) w.className = cls; w.textContent = text; inner.appendChild(w); }
      else inner.textContent = text;
      outer.appendChild(inner);
      return outer;
    }
    (function walk(node, target, tag, cls) {
      Array.prototype.slice.call(node.childNodes).forEach(function (child) {
        if (child.nodeType === 3) {
          child.textContent.split(/(\s+)/).forEach(function (p) {
            if (!p) return;
            if (/^\s+$/.test(p)) target.appendChild(document.createTextNode(" "));
            else target.appendChild(wrap(p, tag, cls));
          });
        } else if (child.nodeType === 1) {
          if (child.tagName === "BR") { target.appendChild(child.cloneNode()); return; }
          if (child.classList.contains("nobr") || child.hasAttribute("data-keep")) { var keep = document.createElement("span"); keep.className = "split-line"; var ki = document.createElement("span"); ki.appendChild(child.cloneNode(true)); keep.appendChild(ki); target.appendChild(keep); return; }
          walk(child, target, child.tagName.toLowerCase(), child.className);
        }
      });
    })(el, out, null, null);
    el.innerHTML = "";
    el.appendChild(out);
  }
  function splitStatement(el) {
    if (el.dataset.wordsDone) return;
    el.dataset.wordsDone = "1";
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (child) {
        if (child.nodeType === 3) {
          var frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach(function (p) {
            if (!p) return;
            if (/^\s+$/.test(p)) frag.appendChild(document.createTextNode(p));
            else { var s = document.createElement("span"); s.className = "w"; s.textContent = p; frag.appendChild(s); }
          });
          node.replaceChild(frag, child);
        } else if (child.nodeType === 1 && child.tagName !== "BR" && !child.classList.contains("w-keep")) walk(child);
        else if (child.nodeType === 1 && child.classList.contains("w-keep")) child.classList.add("w");
      });
    })(el);
  }

  function staticInit(root) {
    root = root || document;
    $$("[data-reveal]", root).concat($$(".site-footer [data-reveal]")).forEach(function (el) { el.classList.add("is-in"); });
    $$(".statement__text .w", root).forEach(function (w) { w.style.opacity = 1; });
    $$("[data-count]", root).forEach(function (el) { el.textContent = el.getAttribute("data-count"); });
  }
  if (!window.gsap || !window.ScrollTrigger || reduced) {
    doc.classList.add("no-motion");
    window.TVVMotion = { init: staticInit, destroy: function () {}, refresh: function () {} };
    staticInit(document.querySelector("main"));
    return;
  }

  var gsap = window.gsap, ST = window.ScrollTrigger;
  gsap.registerPlugin(ST);
  ST.config({ ignoreMobileResize: true });

  var ctx = null, mm = null, kills = [];
  var WORD_FROM = { yPercent: 60, autoAlpha: 0, rotate: 4 };
  function wordsOf(el) { return $$(".split-line > span", el); }

  function init(root, mode) {
    root = root || document.querySelector("main") || document;
    destroy();
    mm = gsap.matchMedia();
    ctx = gsap.context(function () {
      $$("[data-split]", root).forEach(splitWords);

      /* ---------- Hero ---------- */
      var introBits = [];
      var heroSplits = $$("[data-hero-split]", root);
      heroSplits.forEach(splitWords);
      var heroBits = $$("[data-hero]", root);
      var heroMedia = root.querySelector("[data-hero-media]");
      var heroLetters = $$("[data-hero-letters] > span", root);
      if (heroLetters.length) gsap.set(heroLetters, { yPercent: 105, autoAlpha: 0 });
      heroSplits.forEach(function (el) { gsap.set(wordsOf(el), WORD_FROM); });
      if (heroBits.length) gsap.set(heroBits, { autoAlpha: 0, y: 26 });
      if (heroMedia) gsap.set(heroMedia, { scale: 1.12, filter: "blur(14px)" });

      function playHero() {
        var tl = gsap.timeline({ defaults: { ease: "expo.out" } });
        introBits.forEach(function (fn) { fn(tl); });
        if (heroMedia) tl.to(heroMedia, { scale: 1, filter: "blur(0px)", duration: 2.2, ease: "expo.out", clearProps: "filter" }, 0);
        heroSplits.forEach(function (el, i) {
          tl.to(wordsOf(el), { yPercent: 0, autoAlpha: 1, rotate: 0, duration: 1.4, stagger: 0.06 }, 0.15 + i * 0.12);
        });
        if (heroBits.length) tl.to(heroBits, { autoAlpha: 1, y: 0, duration: 1.2, stagger: 0.08 }, 0.55);
        if (heroLetters.length) tl.to(heroLetters, { yPercent: 0, autoAlpha: 1, duration: 1.5, stagger: 0.07, ease: "expo.out" }, 0.1);
      }

      /* Home hero: three frames rise into place, then the wall drifts as you scroll */
      $$("[data-fhero]", root).forEach(function (hero) {
        var media = $$("[data-hero-frame] .frame__media", hero);
        var caps = $$("[data-hero-frame] figcaption", hero);
        var wall = hero.querySelector(".fhero__wall");
        var orn = hero.querySelector(".fhero__orn");
        var foot = hero.querySelector(".fhero__foot");
        if (media.length) gsap.set(media, { yPercent: 18, autoAlpha: 0, scale: 0.94 });
        if (caps.length) gsap.set(caps, { autoAlpha: 0 });
        if (foot) gsap.set(foot, { autoAlpha: 0, y: 16 });
        introBits.push(function (tl) {
          if (media.length) tl.to(media, { yPercent: 0, autoAlpha: 1, scale: 1, duration: 1.9, stagger: { each: 0.14, from: "center" }, ease: "expo.out" }, 0.05);
          if (caps.length) tl.to(caps, { autoAlpha: 1, duration: 1, stagger: 0.1 }, 0.9);
          if (orn) tl.from(orn, { autoAlpha: 0, scale: 0.85, duration: 2.4, ease: "expo.out" }, 0);
          if (foot) tl.to(foot, { autoAlpha: 1, y: 0, duration: 1.2 }, 0.8);
        });
        if (wall) mm.add("(min-width: 760px)", function () {
          gsap.to(wall, { yPercent: -9, ease: "none", scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: true } });
        });
        if (orn) gsap.to(orn, { rotate: 40, ease: "none", scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: true } });
      });

      /* Home cover: each title line rises with its gold outline twin, then the lines part as you scroll */
      $$("[data-cover]", root).forEach(function (cover) {
        var solid = $$(".cover__title:not(.cover__ghost) .cover__line", cover);
        var ghost = $$(".cover__ghost .cover__line", cover);
        var pairs = solid.map(function (l, i) { return [l, ghost[i]].filter(Boolean); });
        var all = solid.concat(ghost);
        var orn = cover.querySelector(".cover__orn");
        if (all.length) gsap.set(all, { yPercent: 38, autoAlpha: 0 });
        introBits.push(function (tl) {
          pairs.forEach(function (pr, i) { tl.to(pr, { yPercent: 0, autoAlpha: 1, duration: 1.7, ease: "expo.out" }, 0.12 + i * 0.16); });
          if (orn) tl.from(orn, { autoAlpha: 0, scale: 0.85, duration: 2.4, ease: "expo.out" }, 0);
        });
        mm.add("(min-width: 760px)", function () {
          var st = { trigger: cover, start: "top top", end: "bottom top", scrub: true };
          if (pairs[0]) gsap.to(pairs[0], { xPercent: -7, ease: "none", scrollTrigger: st });
          if (pairs[1]) gsap.to(pairs[1], { xPercent: 9, ease: "none", scrollTrigger: st });
          $$(".cover__print", cover).forEach(function (pt, i) { gsap.to(pt, { yPercent: i ? -38 : -18, ease: "none", scrollTrigger: st }); });
        });
        if (orn) gsap.to(orn, { rotate: 40, ease: "none", scrollTrigger: { trigger: cover, start: "top top", end: "bottom top", scrub: true } });
      });

      /* Inner page arches drift at different speeds */
      $$(".archrow", root).forEach(function (row) {
        $$(".archrow__a", row).forEach(function (el, i) {
          var sp = el.classList.contains("archrow__a--main") ? -6 : 10 + i * 2;
          gsap.fromTo(el, { yPercent: 0 }, { yPercent: sp, ease: "none", scrollTrigger: { trigger: row, start: "top 80%", end: "bottom top", scrub: true } });
        });
      });

      if (mode === "preloader") document.addEventListener("site:loaded", function () { setTimeout(playHero, 250); }, { once: true });
      else if (mode === "enter") gsap.delayedCall(0.45, playHero);
      else playHero();

      /* ---------- Headings ---------- */
      $$("[data-split]", root).forEach(function (el) {
        if (heroSplits.indexOf(el) > -1) return;
        var words = wordsOf(el);
        gsap.set(words, WORD_FROM);
        ST.create({ trigger: el, start: "top 94%", once: true, onEnter: function () {
          gsap.to(words, { yPercent: 0, autoAlpha: 1, rotate: 0, duration: 1.1, ease: "expo.out", stagger: 0.045 });
        } });
      });

      /* ---------- Footer: re-armed on every page ---------- */
      var foot = document.querySelector(".site-footer");
      var footReveals = foot ? $$("[data-reveal]", foot) : [];
      footReveals.forEach(function (el) { el.classList.toggle("is-in", false); });
      if (foot) $$("[data-split]", foot).forEach(function (el) {
        splitWords(el);
        var words = wordsOf(el);
        gsap.set(words, WORD_FROM);
        ST.create({ trigger: el, start: "top 94%", once: true, onEnter: function () {
          gsap.to(words, { yPercent: 0, autoAlpha: 1, rotate: 0, duration: 1.1, ease: "expo.out", stagger: 0.05 });
        } });
      });

      /* ---------- Generic reveals (fast, tight stagger) ---------- */
      var reveals = $$("[data-reveal]", root).concat(footReveals);
      if (reveals.length) ST.batch(reveals, {
        start: "top 98%", once: true,
        onEnter: function (batch) {
          batch.forEach(function (el, i) {
            var d = parseFloat(el.getAttribute("data-delay") || 0);
            setTimeout(function () { el.classList.add("is-in"); }, (d + i * 0.045) * 1000);
          });
        }
      });

      /* ---------- Image wipes ---------- */
      $$("[data-wipe]", root).forEach(function (el) {
        var img = el.querySelector("img, .ph");
        var dir = el.getAttribute("data-wipe") || "up";
        var from = dir === "left" ? "inset(0% 100% 0% 0%)" : dir === "right" ? "inset(0% 0% 0% 100%)" : "inset(100% 0% 0% 0%)";
        gsap.fromTo(el, { clipPath: from }, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.3, ease: "expo.inOut", scrollTrigger: { trigger: el, start: "top 92%", once: true }, onComplete: function () { el.style.clipPath = "none"; } });
        if (img) gsap.fromTo(img, { scale: 1.2 }, { scale: 1, duration: 1.8, ease: "expo.out", scrollTrigger: { trigger: el, start: "top 92%", once: true } });
      });

      /* ---------- Parallax ---------- */
      $$("[data-speed]", root).forEach(function (el) {
        var sp = parseFloat(el.getAttribute("data-speed"));
        gsap.fromTo(el, { yPercent: -sp * 10 }, { yPercent: sp * 10, ease: "none", scrollTrigger: { trigger: el.parentElement, start: "top bottom", end: "bottom top", scrub: true } });
      });

      /* ---------- Statement lights up word by word, once ---------- */
      $$("[data-words]", root).forEach(function (el) {
        splitStatement(el);
        var ws = $$(".w", el);
        ST.create({ trigger: el, start: "top 80%", once: true, onEnter: function () {
          gsap.to(ws, { opacity: 1, duration: 0.9, ease: "power2.out", stagger: { amount: 1.1 } });
        } });
      });

      /* ---------- Counters ---------- */
      $$("[data-count]", root).forEach(function (el) {
        var end = parseFloat(el.getAttribute("data-count"));
        var pad = (el.getAttribute("data-pad") || "").length;
        var o = { v: 0 };
        el.textContent = pad ? "0".padStart(pad, "0") : "0";
        ST.create({ trigger: el, start: "top 95%", once: true, onEnter: function () {
          gsap.to(o, { v: end, duration: 2, ease: "power3.out", onUpdate: function () { var s = String(Math.round(o.v)); el.textContent = pad ? s.padStart(pad, "0") : s; } });
        } });
      });

      /* ---------- Marquee reacts to scroll speed ---------- */
      $$(".marquee", root).forEach(function (mq) {
        var track = mq.querySelector(".marquee__track");
        if (!track) return;
        var dir = mq.getAttribute("data-dir") === "right" ? 1 : -1;
        var x = 0, boost = 0, alive = true, w = 0;
        function measure() { var g = track.querySelector(".marquee__group"); w = g ? g.offsetWidth : 0; }
        measure();
        var on = false;
        var tick = function () {
          if (!alive || !on) return;
          if (!w) measure();
          x += dir * (0.55 + boost);
          boost *= 0.93;
          if (w) { if (x <= -w) x += w; if (x > 0) x -= w; }
          track.style.transform = "translate3d(" + x + "px,0,0)";
        };
        /* runs only while the marquee is on screen */
        var st = ST.create({ trigger: mq, start: "top bottom", end: "bottom top",
          onToggle: function (self) { on = self.isActive; if (on) gsap.ticker.add(tick); else gsap.ticker.remove(tick); },
          onUpdate: function (self) { boost = Math.min(8, Math.abs(self.getVelocity()) / 220); } });
        window.addEventListener("resize", measure);
        kills.push(function () { alive = false; gsap.ticker.remove(tick); window.removeEventListener("resize", measure); st.kill(); });
      });

      /* ---------- A gold thread joins the steps ---------- */
      $$(".steps__line", root).forEach(function (el) {
        gsap.fromTo(el, { scaleX: 0 }, { scaleX: 1, duration: 1.8, ease: "power2.inOut", scrollTrigger: { trigger: el.parentElement, start: "top 80%", once: true } });
      });

      /* ---------- Kickers open out ---------- */
      $$(".kicker", root).forEach(function (el) {
        if (el.closest("[data-ahero]") || el.hasAttribute("data-hero") || el.hasAttribute("data-reveal")) return;
        gsap.fromTo(el, { autoAlpha: 0, letterSpacing: ".5em" }, { autoAlpha: 1, letterSpacing: ".26em", duration: 1.4, ease: "expo.out", scrollTrigger: { trigger: el, start: "top 95%", once: true } });
      });

      if (window.TVVTools && window.TVVTools.motion) window.TVVTools.motion(root, gsap, ST, mm, kills);
    }, root);

    ST.refresh();
  }

  function destroy() {
    kills.splice(0).forEach(function (k) { try { k(); } catch (e) { /* ignore */ } });
    if (mm) { mm.revert(); mm = null; }
    if (ctx) { ctx.revert(); ctx = null; }
  }

  /* ---------- Footer wordmark: letters rise each time it comes into view ---------- */
  var word = document.querySelector("[data-footer-word]");
  if (word) {
    var letters = $$("span", word);
    gsap.set(letters, { yPercent: 70, autoAlpha: 0 });
    ST.create({
      trigger: word, start: "top 98%",
      onEnter: function () { gsap.to(letters, { yPercent: 0, autoAlpha: 1, duration: 1.3, ease: "expo.out", stagger: 0.06, overwrite: true }); },
      onLeaveBack: function () { gsap.set(letters, { yPercent: 70, autoAlpha: 0, overwrite: true }); }
    });
    if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
      letters.forEach(function (l) {
        l.addEventListener("mouseenter", function () { gsap.to(l, { yPercent: -14, duration: .5, ease: "expo.out" }); });
        l.addEventListener("mouseleave", function () { gsap.to(l, { yPercent: 0, duration: .8, ease: "expo.out" }); });
      });
    }
  }

  window.TVVMotion = { init: init, destroy: destroy, refresh: function () { ST.refresh(); } };

  var firstMode = doc.classList.contains("is-preloading") ? "preloader" : "now";
  function start() { init(document.querySelector("main"), firstMode); }
  if (document.readyState === "complete") start(); else document.addEventListener("DOMContentLoaded", start);

  window.addEventListener("load", function () { ST.refresh(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ST.refresh(); });
  var rt; window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(function () { ST.refresh(); }, 250); });
})();
