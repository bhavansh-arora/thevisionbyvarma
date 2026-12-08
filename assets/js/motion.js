/* ==========================================================================
   The Vision by Varma — motion
   One quiet effect: [data-reveal] elements fade up as they come into view
   (an optional --d sets a small delay). No libraries. Reduced motion, or a
   browser without IntersectionObserver, shows the page as it is.
   ========================================================================== */
(function () {
  "use strict";

  var doc = document.documentElement;
  var io = null;

  function init(root) {
    var els = Array.prototype.slice.call((root || document).querySelectorAll("[data-reveal]"));
    if (!doc.classList.contains("motion")) { els.forEach(function (el) { el.classList.add("is-in"); }); return; }
    if (!io) {
      io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); }
        });
      }, { rootMargin: "0px 0px -6% 0px", threshold: 0.06 });
    }
    els.forEach(function (el) { if (!el.classList.contains("is-in")) io.observe(el); });
  }

  window.TVVMotion = { init: init, destroy: function () {}, refresh: function () {} };

  function start() { init(document); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
