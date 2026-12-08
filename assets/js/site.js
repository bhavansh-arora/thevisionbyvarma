/* ==========================================================================
   The Vision by Varma — interface
   Once: smooth scroll, header, menu, cursor, the first-visit loader (the
   gold ornament draws itself while the wedding count runs) and in-place
   page changes (an ivory veil rises, the next page is swapped in behind
   it, the veil lifts away). Per page: initPage(root).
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

  /* ---------- Scrolling: the browser's own (no smooth-scroll hijack, so it never lags behind the wheel or finger) ---------- */
  function scrollToEl(target, offset) {
    var off = offset == null ? -90 : offset;
    window.scrollTo({ top: target.getBoundingClientRect().top + window.scrollY + off, behavior: reduced ? "auto" : "smooth" });
  }
  function jumpTop() { window.scrollTo(0, 0); }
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
  /* Booking tools on screen are tracked by an observer, not measured on every scroll frame */
  var toolsOn = 0, toolIO = null;
  function watchTools(root) {
    if (toolIO) toolIO.disconnect();
    toolsOn = 0;
    if (!("IntersectionObserver" in window)) return;
    var seen = new Set();
    toolIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) seen.add(en.target); else seen.delete(en.target); });
      toolsOn = seen.size;
      onScroll();
    });
    $$("[data-gradplan], [data-planner], [data-datecheck]", root).forEach(function (el) { toolIO.observe(el); });
  }
  function headerTone() {
    if (!header) return;
    var probe = header.offsetHeight / 2, els = document.elementsFromPoint ? document.elementsFromPoint(24, probe) : [];
    for (var k = 0; k < els.length; k++) {
      var el = els[k];
      if (header.contains(el) || el.closest(".veil, .cursor, .mbar, .menu")) continue;
      header.classList.toggle("on-dark", !!el.closest('[data-theme="dark"], [data-theme="wine"]'));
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
    if (mbar) {
      /* The quick-enquiry bar steps aside on the enquiry page and while a booking tool is on screen */
      mbar.classList.toggle("is-on", y > window.innerHeight * 0.55 && !doc.classList.contains("pt-busy") && body.getAttribute("data-page") !== "enquire" && !toolsOn);
    }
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
    if (menu) { menu.removeAttribute("inert"); if (menuByKey) { var first = $(".menu__list a", menu); if (first) setTimeout(function () { first.focus(); }, 300); } }
  }
  function closeMenu(instant) {
    if (!body.classList.contains("menu-open")) return;
    if (instant && menu) menu.classList.add("no-anim");
    body.classList.remove("menu-open");
    if (toggle) toggle.setAttribute("aria-expanded", "false");
    if (toggleText) toggleText.textContent = "Menu";
    if (menu) menu.setAttribute("inert", "");
    if (instant && menu) requestAnimationFrame(function () { requestAnimationFrame(function () { menu.classList.remove("no-anim"); }); });
  }
  if (toggle) {
    toggle.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") menuByKey = true; });
    toggle.addEventListener("pointerdown", function () { menuByKey = false; });
    toggle.addEventListener("click", function () { body.classList.contains("menu-open") ? closeMenu() : openMenu(); if (!body.classList.contains("menu-open") && menuByKey) toggle.focus(); });
  }
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeMenu(); });

  /* ---------- Veil ---------- */
  var veil = $(".veil");
  var veilTitle = veil ? $(".veil__title", veil) : null;
  var veilNum = veil ? $(".veil__num", veil) : null;
  var OPEN_MS = 700;

  function openVeil(cb) {
    if (!veil) { if (cb) cb(); return; }
    veil.classList.add("is-opening");
    veil.classList.remove("is-closed");
    doc.classList.remove("is-preloading");
    setTimeout(function () {
      veil.classList.remove("is-opening", "is-first", "is-wide");
      doc.classList.remove("pt-busy");
      onScroll();
      if (cb) cb();
    }, OPEN_MS);
  }
  function closeVeil(title) {
    return new Promise(function (resolve) {
      if (veilTitle) veilTitle.textContent = title;
      doc.classList.add("pt-busy");
      if (mbar) mbar.classList.remove("is-on");
      veil.classList.add("is-closed");
      setTimeout(resolve, 560);
    });
  }

  /* First visit: the ornament draws itself while the wedding count runs */
  if (doc.classList.contains("is-preloading") && veil && !reduced) {
    store.set("tvv_seen", "1");
    veil.classList.add("is-first");
    var target = parseInt(veilNum && veilNum.getAttribute("data-target"), 10) || 500;
    var start = performance.now() + 120, DUR = 1050;
    var tick = function (now) {
      var p = Math.max(0, Math.min(1, (now - start) / DUR));
      var e = 1 - Math.pow(1 - p, 3);
      if (veilNum) veilNum.textContent = String(Math.round(e * target));
      if (p < 1) requestAnimationFrame(tick);
      else {
        veil.classList.add("is-wide");
        setTimeout(function () {
          openVeil();
          document.dispatchEvent(new CustomEvent("site:loaded"));
        }, 380);
      }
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
    var looping = true;
    function loop() {
      rx += (mx - rx) * 0.2; ry += (my - ry) * 0.2;
      dot.style.transform = "translate3d(" + mx + "px," + my + "px,0)";
      ring.style.transform = "translate3d(" + rx + "px," + ry + "px,0)";
      if (Math.abs(mx - rx) + Math.abs(my - ry) > 0.3) requestAnimationFrame(loop); else looping = false;
    }
    loop(); /* parks the cursor off screen until the mouse moves */
    window.addEventListener("mousemove", function (e) {
      mx = e.clientX; my = e.clientY;
      if (!looping) { looping = true; requestAnimationFrame(loop); }
    }, { passive: true });
    document.addEventListener("mouseover", function (e) {
      var t = e.target.closest("[data-cursor], a, button, label, .chip, input[type=range]");
      cursor.classList.remove("is-hover", "is-label");
      cursor.classList.toggle("on-dark", !!e.target.closest('[data-theme="dark"], [data-theme="wine"]'));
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
    "index": "Varma", "": "Varma", "weddings": "Weddings", "pre-weddings": "Pre-weddings", "graduations": "Graduations",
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
    Promise.all([fetchPage(url.pathname), closeVeil(titleFor(url.pathname))]).then(function (res) {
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
    openVeil();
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
    if (!veil || reduced) return;
    e.preventDefault();
    navigate(url, true);
  });

  if (veil && !reduced) {
    history.replaceState({ tvv: 1 }, "", location.href);
    window.addEventListener("popstate", function () {
      var url = new URL(location.href);
      if (isPageLink(url)) navigate(url, false);
    });
  }
  window.addEventListener("pageshow", function (e) {
    if (e.persisted && veil) { closeMenu(true); veil.classList.add("no-anim"); veil.classList.remove("is-closed", "is-opening", "is-first"); doc.classList.remove("pt-busy", "is-preloading"); requestAnimationFrame(function () { veil.classList.remove("no-anim"); }); }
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
    lb.hidden = false; doc.classList.add("lightbox-open");
    requestAnimationFrame(function () { lb.classList.add("is-open"); });
    lbShow(Math.max(0, lbItems.indexOf(a)));
    $(".lightbox__close", lb).focus({ preventScroll: true });
  }
  function lbClose() {
    lb.classList.remove("is-open"); doc.classList.remove("lightbox-open");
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

  /* Home hero: the arch starts just under the headline, whatever the screen */
  function fitArch(root) {
    $$("[data-ahero]", root).forEach(function (hero) {
      var head = $(".ahero__head", hero);
      if (!head) return;
      var set = function () {
        var top = head.offsetTop + head.offsetHeight + Math.max(18, window.innerHeight * 0.035);
        hero.style.setProperty("--at0", Math.round(Math.min(top, hero.offsetHeight * 0.62)) + "px");
      };
      set();
      window.addEventListener("resize", set);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(set);
      onCleanup(function () { window.removeEventListener("resize", set); });
    });
  }

  /* Endless decorative animations (spinning ornaments, seals, the hero's slow zoom) only run while their section is on screen */
  var offIO = null;
  function pauseOffscreen(root) {
    if (offIO) offIO.disconnect();
    if (!("IntersectionObserver" in window)) return;
    offIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { en.target.classList.toggle("is-off", !en.isIntersecting); });
    }, { rootMargin: "120px 0px" });
    $$("section, .marquee", root).concat($$(".site-footer")).forEach(function (el) { offIO.observe(el); });
  }

  /* Collections index: a photo follows the pointer over the list (fine pointers only) */
  function initIndex(root) {
    $$("[data-idx]", root).forEach(function (list) {
      if (list.dataset.idxDone || !finePointer || reduced) return;
      list.dataset.idxDone = "1";
      var sec = list.closest("section"), fl = sec && $(".idx__float", sec), img = fl && $("img", fl);
      if (!img) return;
      var tx = 0, ty = 0, x = 0, y = 0, on = false, raf = 0;
      function step() {
        x += (tx - x) * 0.16; y += (ty - y) * 0.16;
        fl.style.transform = "translate3d(" + x.toFixed(1) + "px," + y.toFixed(1) + "px,0) rotate(" + Math.max(-8, Math.min(8, (tx - x) * 0.05)).toFixed(2) + "deg)";
        if (on || Math.abs(tx - x) > 0.4 || Math.abs(ty - y) > 0.4) raf = requestAnimationFrame(step); else raf = 0;
      }
      list.addEventListener("pointermove", function (e) { tx = e.clientX; ty = e.clientY; if (!raf) raf = requestAnimationFrame(step); });
      list.addEventListener("pointerover", function (e) {
        var row = e.target.closest(".idx__row"); if (!row) return;
        var src = row.getAttribute("data-idx-img");
        if (src && img.getAttribute("src") !== src) img.setAttribute("src", src);
        if (!on) { x = tx = e.clientX; y = ty = e.clientY; }
        on = true; fl.classList.add("is-on");
        if (!raf) raf = requestAnimationFrame(step);
      });
      list.addEventListener("pointerleave", function () { on = false; fl.classList.remove("is-on"); });
    });
  }

  function initPage(root) {
    wireContact(root);
    fitAll();
    fitArch(root);
    initIndex(root);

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

    /* Collections strip: a native sideways scroller (swipe, trackpad, arrows, or drag with the mouse) */
    $$("[data-rail]", root).forEach(function (rail) {
      var vp = $(".coll__viewport", rail), bar = $(".coll__progress i", rail);
      var prev = $("[data-rail-prev]", rail), next = $("[data-rail-next]", rail);
      if (!vp) return;
      var queued = false;
      function sync() {
        queued = false;
        var max = vp.scrollWidth - vp.clientWidth, p = max > 0 ? vp.scrollLeft / max : 1;
        if (bar) bar.style.transform = "scaleX(" + (0.18 + 0.82 * p).toFixed(3) + ")";
        if (prev) prev.disabled = vp.scrollLeft < 4;
        if (next) next.disabled = vp.scrollLeft > max - 4;
      }
      vp.addEventListener("scroll", function () { if (!queued) { queued = true; requestAnimationFrame(sync); } }, { passive: true });
      window.addEventListener("resize", sync);
      onCleanup(function () { window.removeEventListener("resize", sync); });
      function step(dir) {
        var card = $(".ccard", vp), gap = parseFloat(getComputedStyle($(".coll__track", vp)).columnGap) || 24;
        var w = card ? card.getBoundingClientRect().width + gap : vp.clientWidth * 0.8;
        vp.scrollBy({ left: dir * Math.max(w, Math.floor(vp.clientWidth / w) * w * 0.999), behavior: reduced ? "auto" : "smooth" });
      }
      if (prev) prev.addEventListener("click", function () { step(-1); });
      if (next) next.addEventListener("click", function () { step(1); });
      if (finePointer) {
        var down = false, moved = 0, sx = 0, sl = 0;
        vp.addEventListener("pointerdown", function (e) { if (e.pointerType !== "mouse" || e.button !== 0) return; down = true; moved = 0; sx = e.clientX; sl = vp.scrollLeft; });
        window.addEventListener("pointermove", function (e) {
          if (!down) return;
          var dx = e.clientX - sx; moved = Math.max(moved, Math.abs(dx));
          if (moved > 6) { vp.classList.add("is-drag"); vp.scrollLeft = sl - dx; }
        });
        var up = function () { if (!down) return; down = false; setTimeout(function () { vp.classList.remove("is-drag"); }, 0); };
        window.addEventListener("pointerup", up);
        vp.addEventListener("click", function (e) { if (moved > 6) { e.preventDefault(); e.stopPropagation(); } }, true);
        vp.addEventListener("dragstart", function (e) { e.preventDefault(); });
      }
      sync();
    });

    /* Deep links such as portfolio.html?cat=model open on that filter */
    var want = new URLSearchParams(location.search).get("cat");
    if (want) { var chip = $('[data-filters] .chip[data-filter="' + want.replace(/[^\w-]/g, "") + '"]', root); if (chip) chip.click(); }

    if (window.TVVTools) window.TVVTools.init(root);
    watchTools(root);
    pauseOffscreen(root);
    headerTone();
  }
  window.TVV.initPage = initPage;
  window.TVV.closeMenu = closeMenu;

  function boot() { initPage($("main") || document); }
  /* Deferred scripts run before DOMContentLoaded: wait so tools.js is ready */
  if (document.readyState === "complete") boot(); else document.addEventListener("DOMContentLoaded", boot);
})();
