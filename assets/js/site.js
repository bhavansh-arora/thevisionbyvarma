/* ==========================================================================
   The Vision by Varma — interface
   Once: smooth scroll, header, menu, cursor, the aperture loader and
   in-place page changes (the aperture closes, the next page is swapped in
   behind it, the aperture opens). Per page: initPage(root).
   ========================================================================== */
(function () {
  "use strict";

  var CFG = window.SITE_CONFIG || {};
  var doc = document.documentElement;
  var body = document.body;
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  if (reduced) doc.classList.add("reduced");

  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var store = {
    get: function (k) { try { return window.sessionStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { window.sessionStorage.setItem(k, v); } catch (e) { /* unavailable */ } }
  };
  window.TVV = window.TVV || {};
  window.TVV.store = store;
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";

  var cleanups = [];
  function onCleanup(fn) { cleanups.push(fn); }
  function runCleanups() { cleanups.splice(0).forEach(function (fn) { try { fn(); } catch (e) { /* ignore */ } }); }
  window.TVV.onCleanup = onCleanup;

  /* ---------- Smooth scroll ---------- */
  var lenis = null;
  if (!reduced && window.Lenis && finePointer) {
    lenis = new window.Lenis({ duration: 1.1, easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); }, smoothWheel: true });
    window.lenis = lenis;
    if (!window.gsap) { var raf = function (t) { lenis.raf(t); requestAnimationFrame(raf); }; requestAnimationFrame(raf); }
  }
  function scrollToEl(target, offset) {
    var off = offset == null ? -90 : offset;
    if (lenis) lenis.scrollTo(target, { offset: off });
    else window.scrollTo({ top: target.getBoundingClientRect().top + window.scrollY + off, behavior: reduced ? "auto" : "smooth" });
  }
  function jumpTop() { if (lenis) lenis.scrollTo(0, { immediate: true, force: true }); window.scrollTo(0, 0); }
  window.TVV.scrollToEl = scrollToEl;

  /* ---------- WhatsApp / email links ---------- */
  function waHref(text) {
    var n = String(CFG.whatsapp || "").replace(/\D/g, "");
    return n ? "https://wa.me/" + n + (text ? "?text=" + encodeURIComponent(text) : "") : "";
  }
  window.TVV.waHref = waHref;
  function wireContact(root) {
    $$("[data-wa]", root).forEach(function (a) {
      var href = waHref(a.getAttribute("data-wa") || "Hi! We found you through your website and would love to check a date for our wedding.");
      if (href) { a.setAttribute("href", href); a.setAttribute("target", "_blank"); a.setAttribute("rel", "noopener"); }
    });
    if (CFG.email) $$("[data-mail]", root).forEach(function (a) {
      a.hidden = false; a.setAttribute("href", "mailto:" + CFG.email);
      var t = $("[data-mail-text]", a); if (t) t.textContent = CFG.email;
    });
    if (CFG.instagramDM) $$("[data-dm]", root).forEach(function (a) {
      if (a.getAttribute("data-wa") !== null && waHref("x")) return;
      a.setAttribute("href", CFG.instagramDM); a.setAttribute("target", "_blank"); a.setAttribute("rel", "noopener");
    });
    $$("[data-year]", root).forEach(function (el) { el.textContent = new Date().getFullYear(); });
    if (CFG.replyPromise) $$("[data-reply-promise]", root).forEach(function (el) { el.textContent = CFG.replyPromise; });
  }
  wireContact(document);

  /* ---------- Header + mobile bar ---------- */
  var header = $(".site-header");
  var mbar = $(".mbar");
  var lastY = window.scrollY, ticking = false;
  function headerTone() {
    if (!header) return;
    var probe = header.offsetHeight / 2, els = document.elementsFromPoint ? document.elementsFromPoint(24, probe) : [];
    for (var k = 0; k < els.length; k++) {
      var el = els[k];
      if (header.contains(el) || el.closest(".iris, .cursor, .mbar, .menu, .gx__float")) continue;
      header.classList.toggle("on-dark", !!el.closest('[data-theme="dark"], [data-theme="pink"]'));
      return;
    }
  }
  window.TVV.headerTone = headerTone;
  function onScroll() {
    var y = window.scrollY;
    if (header) {
      header.classList.toggle("is-scrolled", y > 30);
      headerTone();
      if (!body.classList.contains("menu-open")) header.classList.toggle("is-hidden", y > lastY + 2 && y > 480);
      if (y < lastY - 2) header.classList.remove("is-hidden");
    }
    if (mbar) mbar.classList.toggle("is-on", y > window.innerHeight * 0.55 && !doc.classList.contains("pt-busy"));
    lastY = y; ticking = false;
  }
  window.addEventListener("scroll", function () { if (!ticking) { requestAnimationFrame(onScroll); ticking = true; } }, { passive: true });
  onScroll();

  /* ---------- Menu ---------- */
  var toggle = $(".menu-toggle"), toggleText = $(".menu-toggle__text"), menu = $(".menu");
  var menuByKey = false;
  function openMenu() {
    body.classList.add("menu-open");
    if (toggle) toggle.setAttribute("aria-expanded", "true");
    if (toggleText) toggleText.textContent = "Close";
    if (lenis) lenis.stop();
    if (menu) { menu.removeAttribute("inert"); if (menuByKey) { var first = $(".menu__list a", menu); if (first) setTimeout(function () { first.focus(); }, 300); } }
  }
  function closeMenu(instant) {
    if (!body.classList.contains("menu-open")) return;
    if (instant && menu) menu.classList.add("no-anim");
    body.classList.remove("menu-open");
    if (toggle) toggle.setAttribute("aria-expanded", "false");
    if (toggleText) toggleText.textContent = "Menu";
    if (lenis) lenis.start();
    if (menu) menu.setAttribute("inert", "");
    if (instant && menu) requestAnimationFrame(function () { requestAnimationFrame(function () { menu.classList.remove("no-anim"); }); });
  }
  if (toggle) {
    toggle.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") menuByKey = true; });
    toggle.addEventListener("pointerdown", function () { menuByKey = false; });
    toggle.addEventListener("click", function () { body.classList.contains("menu-open") ? closeMenu() : openMenu(); if (!body.classList.contains("menu-open") && menuByKey) toggle.focus(); });
  }
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeMenu(); });

  /* ---------- Aperture ---------- */
  var iris = $(".iris");
  var irisTitle = iris ? $(".iris__title", iris) : null;
  var irisNum = iris ? $(".iris__num", iris) : null;
  var OPEN_MS = 1100;

  function openIris(cb) {
    if (!iris) { if (cb) cb(); return; }
    iris.classList.add("is-opening");
    iris.classList.remove("is-closed");
    doc.classList.remove("is-preloading");
    setTimeout(function () {
      iris.classList.remove("is-opening");
      doc.classList.remove("pt-busy");
      onScroll();
      if (cb) cb();
    }, OPEN_MS);
  }
  function closeIris(title) {
    return new Promise(function (resolve) {
      if (irisTitle) irisTitle.innerHTML = title;
      doc.classList.add("pt-busy");
      if (mbar) mbar.classList.remove("is-on");
      iris.classList.add("is-closed");
      setTimeout(resolve, 1050);
    });
  }

  /* First visit: the aperture opens as the wedding count runs */
  if (doc.classList.contains("is-preloading") && iris && !reduced) {
    store.set("tvv_seen", "1");
    var target = parseInt(irisNum && irisNum.getAttribute("data-target"), 10) || 500;
    var start = performance.now(), DUR = 1700;
    var tick = function (now) {
      var p = Math.min(1, (now - start) / DUR);
      var e = 1 - Math.pow(1 - p, 3);
      if (irisNum) irisNum.textContent = String(Math.round(e * target)).padStart(3, "0");
      if (p < 1) requestAnimationFrame(tick);
      else setTimeout(function () {
        openIris();
        document.dispatchEvent(new CustomEvent("site:loaded"));
      }, 260);
    };
    requestAnimationFrame(tick);
  } else {
    doc.classList.remove("is-preloading");
  }

  /* ---------- Cursor ---------- */
  if (finePointer && !reduced) {
    doc.classList.add("has-cursor");
    var cursor = document.createElement("div");
    cursor.className = "cursor"; cursor.setAttribute("aria-hidden", "true");
    cursor.innerHTML = '<div class="cursor__dot"></div><div class="cursor__ring"><span></span></div>';
    body.appendChild(cursor);
    var dot = $(".cursor__dot", cursor), ring = $(".cursor__ring", cursor), label = $("span", ring);
    var mx = -100, my = -100, rx = -100, ry = -100;
    window.addEventListener("mousemove", function (e) { mx = e.clientX; my = e.clientY; }, { passive: true });
    (function loop() {
      rx += (mx - rx) * 0.18; ry += (my - ry) * 0.18;
      dot.style.transform = "translate3d(" + mx + "px," + my + "px,0)";
      ring.style.transform = "translate3d(" + rx + "px," + ry + "px,0)";
      requestAnimationFrame(loop);
    })();
    document.addEventListener("mouseover", function (e) {
      var t = e.target.closest("[data-cursor], a, button, label, .chip, input[type=range]");
      cursor.classList.remove("is-hover", "is-label");
      cursor.classList.toggle("on-dark", !!e.target.closest('[data-theme="dark"], [data-theme="pink"]'));
      if (!t) return;
      var txt = t.getAttribute("data-cursor");
      if (txt) { label.textContent = txt; cursor.classList.add("is-label"); } else cursor.classList.add("is-hover");
    });
    document.addEventListener("mouseleave", function () { cursor.style.opacity = "0"; });
    document.addEventListener("mouseenter", function () { cursor.style.opacity = "1"; });
  }

  /* ==========================================================================
     IN-PLACE PAGE CHANGES
     ========================================================================== */
  var TITLES = {
    "index": "Varma", "": "Varma", "weddings": "Weddings", "pre-weddings": "Pre-weddings",
    "portfolio": "Portfolio", "about": "About", "enquire": "Your date",
    "preview-pack": "Preview", "404": "Lost"
  };
  function titleFor(path) {
    var key = (path.split("/").pop() || "").replace(/\.html$/, "");
    return TITLES[key] || "Varma";
  }
  var pageCache = {};
  function fetchPage(path) {
    if (!pageCache[path]) {
      pageCache[path] = fetch(path, { credentials: "same-origin" }).then(function (r) {
        if (!r.ok && r.status !== 404) throw new Error("HTTP " + r.status);
        return r.text();
      }).catch(function (err) { delete pageCache[path]; throw err; });
    }
    return pageCache[path];
  }
  function isPageLink(url) {
    return url.origin === location.origin && (/\.html$/.test(url.pathname) || /\/$/.test(url.pathname));
  }
  var assetVersion = (function () { var s = $('script[src*="assets/js/site.js"]'); return s ? s.getAttribute("src") : ""; })();

  var navigating = false;
  function navigate(url, push) {
    if (navigating) return;
    navigating = true;
    Promise.all([fetchPage(url.pathname), closeIris(titleFor(url.pathname))]).then(function (res) {
      swapPage(res[0], url, push);
      navigating = false;
    }).catch(function () { location.href = url.href; });
  }

  function swapPage(html, url, push) {
    var next = new DOMParser().parseFromString(html, "text/html");
    var newMain = next.querySelector("main");
    var nextScript = next.querySelector('script[src*="assets/js/site.js"]');
    /* New deploy (different asset version) or odd page: do a real load */
    if (!newMain || (nextScript && nextScript.getAttribute("src") !== assetVersion)) { location.href = url.href; return; }

    if (window.TVVMotion) window.TVVMotion.destroy();
    runCleanups();
    closeMenu(true);

    $("main").replaceWith(document.importNode(newMain, true));
    document.title = next.title;
    [['meta[name="description"]', "content"], ['meta[name="robots"]', "content"], ['link[rel="canonical"]', "href"], ['meta[property="og:title"]', "content"], ['meta[property="og:url"]', "content"]].forEach(function (p) {
      var a = $(p[0]), b = next.querySelector(p[0]);
      if (a && b) a.setAttribute(p[1], b.getAttribute(p[1]));
    });
    body.setAttribute("data-page", next.body.getAttribute("data-page") || "");
    [".site-header .nav", ".menu__list"].forEach(function (sel) {
      var a = $(sel), b = next.querySelector(sel);
      if (a && b) a.innerHTML = b.innerHTML;
    });

    if (push) history.pushState({ tvv: 1 }, "", url.href);
    jumpTop();
    if (header) header.classList.remove("is-hidden");

    var main = $("main");
    initPage(main);
    if (window.TVVMotion) window.TVVMotion.init(main, "enter");
    lastY = 0; onScroll();

    if (url.hash) {
      var t = document.getElementById(url.hash.slice(1));
      if (t) setTimeout(function () { scrollToEl(t); }, 900);
    }
    openIris();
  }

  document.addEventListener("click", function (e) {
    var a = e.target.closest("a[href]");
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    if (a.target && a.target !== "_self") return;
    if (a.hasAttribute("data-lightbox") || a.hasAttribute("download")) return;
    var href = a.getAttribute("href");
    if (!href || /^(mailto:|tel:|javascript:|https?:\/\/wa\.me)/i.test(href)) return;
    if (href.charAt(0) === "#") {
      if (href.length < 2) return;
      var target = document.getElementById(href.slice(1));
      if (!target) return;
      e.preventDefault(); closeMenu(); scrollToEl(target);
      return;
    }
    var url = new URL(a.href, location.href);
    if (!isPageLink(url)) return;
    if (url.pathname === location.pathname && url.search === location.search) {
      e.preventDefault(); closeMenu();
      var t = url.hash ? document.getElementById(url.hash.slice(1)) : null;
      if (t) scrollToEl(t); else scrollToEl(document.body, 0);
      return;
    }
    if (!iris || reduced) return;
    e.preventDefault();
    navigate(url, true);
  });

  if (iris && !reduced) {
    history.replaceState({ tvv: 1 }, "", location.href);
    window.addEventListener("popstate", function () {
      var url = new URL(location.href);
      if (isPageLink(url)) navigate(url, false);
    });
  }
  window.addEventListener("pageshow", function (e) {
    if (e.persisted && iris) { closeMenu(true); iris.classList.add("no-anim"); iris.classList.remove("is-closed", "is-opening"); doc.classList.remove("pt-busy", "is-preloading"); requestAnimationFrame(function () { iris.classList.remove("no-anim"); }); }
  });

  function warmPath(path) { if (path !== location.pathname) fetchPage(path).catch(function () {}); }
  function warm(e) {
    var a = e.target.closest && e.target.closest("a[href]");
    if (!a) return;
    var href = a.getAttribute("href");
    if (!href || href.charAt(0) === "#" || /^(mailto:|tel:|https?:)/i.test(href)) return;
    var u = new URL(a.href, location.href);
    if (isPageLink(u)) warmPath(u.pathname);
  }
  document.addEventListener("touchstart", warm, { passive: true });
  document.addEventListener("mouseover", warm, { passive: true });
  (window.requestIdleCallback || function (f) { return setTimeout(f, 1800); })(function () {
    $$(".site-header .nav a, .menu__list a").forEach(function (a) { var u = new URL(a.href, location.href); if (isPageLink(u)) warmPath(u.pathname); });
  });

  /* ==========================================================================
     LIGHTBOX
     ========================================================================== */
  var lb = $(".lightbox"), lbImg = lb ? $("img", lb) : null, lbCount = lb ? $(".lightbox__count", lb) : null, lbCap = lb ? $(".lightbox__cap", lb) : null;
  var lbItems = [], lbIndex = 0, lbReturn = null;
  function lbShow(i) {
    lbIndex = (i + lbItems.length) % lbItems.length;
    var a = lbItems[lbIndex];
    var img = $("img", a);
    lbImg.classList.add("is-swapping");
    var src = a.getAttribute("href");
    var pre = new Image();
    pre.onload = pre.onerror = function () { lbImg.src = src; lbImg.alt = img ? img.alt : ""; lbImg.classList.remove("is-swapping"); };
    pre.src = src;
    lbCount.textContent = String(lbIndex + 1).padStart(2, "0") + " / " + String(lbItems.length).padStart(2, "0");
    lbCap.textContent = a.getAttribute("data-caption") || (img ? img.alt : "");
  }
  function lbOpen(a) {
    lbItems = $$("main .lb-link").filter(function (x) { return x.offsetParent !== null && x.getAttribute("href") !== "#"; });
    if (!lbItems.length) return;
    lbReturn = a;
    lb.hidden = false; doc.classList.add("lightbox-open"); if (lenis) lenis.stop();
    requestAnimationFrame(function () { lb.classList.add("is-open"); });
    lbShow(Math.max(0, lbItems.indexOf(a)));
    $(".lightbox__close", lb).focus({ preventScroll: true });
  }
  function lbClose() {
    lb.classList.remove("is-open"); doc.classList.remove("lightbox-open"); if (lenis) lenis.start();
    setTimeout(function () { lb.hidden = true; lbImg.removeAttribute("src"); }, 400);
    if (lbReturn) lbReturn.focus({ preventScroll: true });
  }
  if (lb) {
    document.addEventListener("click", function (e) {
      var a = e.target.closest("a[data-lightbox]");
      if (!a) return;
      e.preventDefault();
      if (a.getAttribute("href") === "#") return;
      lbOpen(a);
    });
    $(".lightbox__close", lb).addEventListener("click", lbClose);
    $(".lightbox__prev", lb).addEventListener("click", function () { lbShow(lbIndex - 1); });
    $(".lightbox__next", lb).addEventListener("click", function () { lbShow(lbIndex + 1); });
    lb.addEventListener("click", function (e) { if (e.target === lb || e.target.classList.contains("lightbox__stage")) lbClose(); });
    document.addEventListener("keydown", function (e) {
      if (lb.hidden) return;
      if (e.key === "Escape") lbClose();
      if (e.key === "ArrowLeft") lbShow(lbIndex - 1);
      if (e.key === "ArrowRight") lbShow(lbIndex + 1);
    });
    var sx = 0, sy = 0;
    lb.addEventListener("touchstart", function (e) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
    lb.addEventListener("touchend", function (e) {
      var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) lbShow(lbIndex + (dx < 0 ? 1 : -1));
      else if (dy > 90) lbClose();
    }, { passive: true });
  }

  /* ==========================================================================
     PER-PAGE
     ========================================================================== */
  /* Giant words ([data-fit]) fill the width of their container exactly */
  function fitAll() {
    $$("[data-fit]").forEach(function (el) {
      var box = el.parentElement; if (!box) return;
      var cs = getComputedStyle(box);
      var avail = box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      if (el.classList.contains("footer__word")) avail = el.clientWidth - parseFloat(getComputedStyle(el).paddingLeft) * 2;
      el.style.fontSize = "100px";
      var w0 = el.style.width; el.style.width = "max-content";
      var w = el.getBoundingClientRect().width;
      if (el.classList.contains("footer__word")) w -= parseFloat(getComputedStyle(el).paddingLeft) * 2;
      el.style.width = w0;
      if (w > 0 && avail > 0) el.style.fontSize = (100 * avail / w).toFixed(2) + "px";
    });
  }
  window.TVV.fitAll = fitAll;
  var fitT; window.addEventListener("resize", function () { clearTimeout(fitT); fitT = setTimeout(fitAll, 120); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { fitAll(); if (window.TVVMotion) window.TVVMotion.refresh(); });

  function initTrail(root) {
    if (!finePointer || reduced) return;
    $$("[data-gx]", root).forEach(function (list) {
      var float = document.createElement("div");
      float.className = "gx__float"; float.setAttribute("aria-hidden", "true");
      var rows = $$(".gx__row", list);
      rows.forEach(function (row, k) {
        var pic = $(".gx__thumbs > *", row);
        if (!pic) return;
        var c = pic.cloneNode(true); c.removeAttribute("loading"); c.setAttribute("data-k", k); float.appendChild(c);
      });
      body.appendChild(float);
      var x = 0, y = 0, fx = 0, fy = 0, on = false, alive = true, rot = 0;
      function loop() {
        if (!alive) return;
        var dx = x - fx; fx += dx * 0.14; fy += (y - fy) * 0.14; rot += (Math.max(-12, Math.min(12, dx * 0.12)) - rot) * 0.12;
        float.style.transform = "translate3d(" + fx + "px," + fy + "px,0) translate(-50%,-50%) rotate(" + rot.toFixed(2) + "deg) scale(" + (on ? 1 : 0.6) + ")";
        requestAnimationFrame(loop);
      }
      requestAnimationFrame(loop);
      function move(e) { x = e.clientX; y = e.clientY; }
      list.addEventListener("mousemove", move);
      rows.forEach(function (row, k) {
        row.addEventListener("mouseenter", function (e) {
          if (!on) { fx = e.clientX; fy = e.clientY; }
          on = true; float.classList.add("is-on");
          $$("[data-k]", float).forEach(function (c) { c.classList.toggle("is-on", c.getAttribute("data-k") === String(k)); });
        });
      });
      list.addEventListener("mouseleave", function () { on = false; float.classList.remove("is-on"); });
      onCleanup(function () { alive = false; float.remove(); });
    });
  }

  function initPage(root) {
    wireContact(root);
    fitAll();
    initTrail(root);

    if (finePointer && !reduced) {
      $$("[data-magnetic]", document).forEach(function (el) {
        if (el.dataset.magDone) return; el.dataset.magDone = "1";
        el.addEventListener("mousemove", function (e) {
          var r = el.getBoundingClientRect();
          el.style.transform = "translate(" + (e.clientX - r.left - r.width / 2) * 0.2 + "px," + (e.clientY - r.top - r.height / 2) * 0.28 + "px)";
        });
        el.addEventListener("mouseleave", function () { el.style.transform = ""; });
      });
    }

    $$(".marquee__track", root).forEach(function (track) {
      var group = $(".marquee__group", track);
      if (!group || track.children.length > 1) return;
      var clone = group.cloneNode(true); clone.setAttribute("aria-hidden", "true"); track.appendChild(clone);
    });

    $$(".faq__item", root).forEach(function (item) {
      var q = $(".faq__q", item);
      if (!q) return;
      q.addEventListener("click", function () {
        var open = item.classList.toggle("is-open");
        q.setAttribute("aria-expanded", open ? "true" : "false");
        setTimeout(function () { if (window.ScrollTrigger) window.ScrollTrigger.refresh(); }, 650);
      });
    });

    /* Filters: [data-filters] chips with data-filter, items with data-cat */
    $$("[data-filters]", root).forEach(function (bar) {
      var scope = bar.closest("[data-filter-scope]") || root;
      var chips = $$(".chip", bar);
      var items = $$("[data-cat]", scope);
      chips.forEach(function (chip) {
        var f = chip.getAttribute("data-filter");
        var n = f === "all" ? items.length : items.filter(function (s) { return (" " + s.getAttribute("data-cat") + " ").indexOf(" " + f + " ") > -1; }).length;
        if (!chip.querySelector("sup")) { var sup = document.createElement("sup"); sup.textContent = n; chip.appendChild(sup); }
        if (!n && f !== "all") chip.hidden = true;
        chip.addEventListener("click", function () {
          chips.forEach(function (c) { c.classList.remove("is-active"); c.setAttribute("aria-pressed", "false"); });
          chip.classList.add("is-active"); chip.setAttribute("aria-pressed", "true");
          items.forEach(function (s) {
            var show = f === "all" || (" " + s.getAttribute("data-cat") + " ").indexOf(" " + f + " ") > -1;
            s.classList.toggle("is-hidden", !show);
            if (show) { s.classList.add("is-in"); }
          });
          if (window.ScrollTrigger) window.ScrollTrigger.refresh();
        });
      });
    });

    /* Deep links such as portfolio.html?cat=model open on that filter */
    var want = new URLSearchParams(location.search).get("cat");
    if (want) { var chip = $('[data-filters] .chip[data-filter="' + want.replace(/[^\w-]/g, "") + '"]', root); if (chip) chip.click(); }

    if (window.TVVTools) window.TVVTools.init(root);
    headerTone();
  }
  window.TVV.initPage = initPage;
  window.TVV.closeMenu = closeMenu;

  function boot() { initPage($("main") || document); }
  /* Deferred scripts run before DOMContentLoaded: wait so tools.js is ready */
  if (document.readyState === "complete") boot(); else document.addEventListener("DOMContentLoaded", boot);
})();
