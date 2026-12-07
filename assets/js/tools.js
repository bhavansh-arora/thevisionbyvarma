/* ==========================================================================
   Varma Photography — booking tools
   · Date check: is our date free? (reads bookedDates / limitedDates)
   · Booking builder: pick what you're booking (wedding, pre-wedding...)
   · Enquiry: 3 short steps. Answers from the date check and the builder
     travel with it. Sends to formEndpoint, or hands a ready-written message
     to WhatsApp, email or an Instagram DM, so nothing is lost.
   ========================================================================== */
(function () {
  "use strict";

  var CFG = window.SITE_CONFIG || {};
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var TVV = window.TVV || {};
  var store = TVV.store || { get: function () { return null; }, set: function () {} };
  var EVENTS = CFG.events || [];
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

  /* ---------- Where did this visitor come from? (kept for the enquiry) ---------- */
  (function trackSource() {
    if (store.get("tvv_src")) return;
    var p = new URLSearchParams(location.search);
    var src = p.get("utm_source") || p.get("ref") || "";
    if (!src && document.referrer) {
      try {
        var h = new URL(document.referrer).hostname;
        if (h !== location.hostname) src = /google\./.test(h) ? "Google" : /instagram\./.test(h) ? "Instagram" : /facebook\./.test(h) ? "Facebook" : h;
      } catch (e) { /* ignore */ }
    }
    store.set("tvv_src", src || "Direct");
    store.set("tvv_landing", location.pathname.split("/").pop() || "index.html");
  })();

  function readPlan() { try { return JSON.parse(store.get("tvv_plan") || "{}"); } catch (e) { return {}; } }
  function savePlan(patch) { var p = readPlan(); Object.keys(patch).forEach(function (k) { p[k] = patch[k]; }); store.set("tvv_plan", JSON.stringify(p)); return p; }

  function parseISO(v) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || ""); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; }
  function pretty(d) { return DAYS[d.getDay()] + ", " + d.getDate() + " " + MONTHS[d.getMonth()] + " " + d.getFullYear(); }
  function iso(d) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function dateStatus(v) {
    var d = parseISO(v);
    if (!d) return { key: "none" };
    var today = new Date(); today.setHours(0, 0, 0, 0);
    if (d < today) return { key: "past", date: d };
    if ((CFG.bookedDates || []).indexOf(v) > -1) return { key: "booked", date: d };
    if ((CFG.limitedDates || []).indexOf(v) > -1) return { key: "limited", date: d };
    var months = (d - today) / (1000 * 60 * 60 * 24 * 30.4);
    return { key: "open", date: d, months: months };
  }
  var STATUS_TEXT = {
    open: { tag: "Open", text: "Good news: this date is open right now. Popular dates go first, so send your details and ask Varma to hold it." },
    limited: { tag: "Nearly full", text: "This date is nearly full. Send your details today and Varma will confirm personally." },
    booked: { tag: "Taken", text: "This date is already booked. Send your details anyway for an honest answer. Nearby dates are often still free." },
    past: { tag: "Past", text: "That date has passed. Pick your date to check it." }
  };
  function nearbyFree(d) {
    var out = [];
    for (var k = 1; k <= 10 && out.length < 3; k++) {
      [k, -k].forEach(function (off) {
        if (out.length >= 3) return;
        var c = new Date(d); c.setDate(c.getDate() + off);
        if (dateStatus(iso(c)).key === "open") out.push(c);
      });
    }
    return out.sort(function (a, b) { return a - b; });
  }

  /* ==========================================================================
     DATE CHECK — [data-datecheck]
     ========================================================================== */
  function initDateCheck(root) {
    $$("[data-datecheck]", root).forEach(function (box) {
      var input = $("input[type=date]", box);
      var out = $(".dc__result", box);
      var go = $("[data-dc-go]", box);
      if (!input || !out) return;
      var t = new Date(); input.min = iso(t);
      var plan = readPlan();
      if (plan.date && !input.value) input.value = plan.date;
      function show() {
        var st = dateStatus(input.value);
        box.classList.toggle("has-value", !!input.value);
        box.setAttribute("data-status", st.key);
        if (st.key === "none") { out.hidden = true; return; }
        out.hidden = false;
        var s = STATUS_TEXT[st.key];
        var html = '<span class="dc__tag">' + s.tag + '</span><strong>' + pretty(st.date) + '</strong><p>' + s.text + '</p>';
        if (st.key === "booked") {
          var near = nearbyFree(st.date);
          if (near.length) html += '<div class="dc__near"><span class="label">Open nearby</span>' + near.map(function (n) { return '<button type="button" class="chip" data-near="' + iso(n) + '">' + n.getDate() + " " + MONTHS[n.getMonth()].slice(0, 3) + '</button>'; }).join("") + '</div>';
        }
        out.innerHTML = html;
        $$("[data-near]", out).forEach(function (b) { b.addEventListener("click", function () { input.value = b.getAttribute("data-near"); show(); }); });
        if (st.key !== "past") savePlan({ date: input.value, dateStatus: st.key });
        if (go) go.setAttribute("href", "enquire.html?date=" + input.value);
      }
      input.addEventListener("change", show);
      input.addEventListener("input", show);
      if (input.value) show();
    });
  }

  /* ==========================================================================
     BOOKING BUILDER — [data-planner]
     ========================================================================== */
  function initPlanner(root) {
    $$("[data-planner]", root).forEach(function (pl) {
      var list = $(".planner__events", pl);
      var sum = $(".planner__summary", pl);
      if (!list) return;
      var plan = readPlan();
      var chosen = plan.events || ["wedding", "prewedding"];
      list.innerHTML = EVENTS.map(function (ev, i) {
        var on = chosen.indexOf(ev.id) > -1;
        return '<button type="button" class="pev' + (on ? " is-on" : "") + '" data-ev="' + ev.id + '" aria-pressed="' + on + '">' +
          '<span class="pev__n">' + String(i + 1).padStart(2, "0") + '</span><span class="pev__t">' + ev.label + '</span><span class="pev__s">' + (ev.note || "") + '</span><i class="pev__tick" aria-hidden="true"></i></button>';
      }).join("");

      function update() {
        var evs = $$(".pev.is-on", list).map(function (b) { return b.getAttribute("data-ev"); });
        var labels = evs.map(function (id) { var e = EVENTS.filter(function (x) { return x.id === id; })[0]; return e ? e.label : id; });
        savePlan({ events: evs });
        if (!sum) return;
        $(".planner__count", sum).textContent = String(evs.length).padStart(2, "0");
        var hasW = evs.indexOf("wedding") > -1, hasP = evs.indexOf("prewedding") > -1;
        var extra = evs.length - (hasW ? 1 : 0) - (hasP ? 1 : 0);
        var line = !evs.length ? "Tap what you're planning" :
          hasW && hasP ? "The full story: a pre-wedding shoot first, then the day itself" + (extra ? ", plus " + extra + " more" : "") :
          hasW ? "Your wedding day, start to finish" + (extra ? ", plus " + extra + " more" : "") :
          evs.length > 1 ? "A few shoots, one photographer" : labels[0] + ": just you and the camera";
        $(".planner__days", sum).textContent = line;
        $(".planner__list", sum).innerHTML = labels.length ? labels.map(function (l) { return "<li>" + l + "</li>"; }).join("") : "<li class='is-empty'>Nothing picked yet</li>";
        var go = $("[data-plan-go]", sum);
        if (go) go.setAttribute("href", "enquire.html?events=" + evs.join(","));
      }
      list.addEventListener("click", function (e) {
        var b = e.target.closest(".pev"); if (!b) return;
        var on = !b.classList.contains("is-on");
        b.classList.toggle("is-on", on); b.setAttribute("aria-pressed", on);
        update();
      });
      update();
    });
  }

  /* ==========================================================================
     ENQUIRY — [data-enquiry]
     ========================================================================== */
  function copyText(t) {
    try { if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(t); } catch (e) { /* fall through */ }
    var ta = document.createElement("textarea"); ta.value = t; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select(); try { document.execCommand("copy"); } catch (e) { /* ignore */ } ta.remove();
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-copy]"); if (b) copyText(b.getAttribute("data-copy"));
  });

  function initEnquiry(root) {
    var form = $("[data-enquiry]", root);
    if (!form) return;
    var steps = $$(".eq__step", form);
    var bars = $$(".eq__bar i", form);
    var count = $(".eq__count", form);
    var btnNext = $("[data-eq-next]", form);
    var btnBack = $("[data-eq-back]", form);
    var nextLabel = btnNext ? $(".btn__label", btnNext) : null;
    var evWrap = $(".eq__events", form);
    var cur = 0;

    if (evWrap) evWrap.innerHTML = EVENTS.map(function (ev) {
      return '<label class="tick"><input type="checkbox" name="events" value="' + ev.id + '"><span>' + ev.label + '</span></label>';
    }).join("");

    /* Prefill: URL params > earlier answers on this visit */
    var params = new URLSearchParams(location.search);
    var plan = readPlan();
    var pre = {
      date: params.get("date") || plan.date || "",
      events: (params.get("events") || "").split(",").filter(Boolean),
      style: params.get("style") || ""
    };
    if (!pre.events.length && plan.events) pre.events = plan.events;
    var dateInput = form.querySelector('input[name="date"]');
    if (dateInput) { dateInput.min = iso(new Date()); if (pre.date) dateInput.value = pre.date; }
    pre.events.forEach(function (id) { var c = form.querySelector('input[name="events"][value="' + id + '"]'); if (c) c.checked = true; });
    if (pre.style) { var r = form.querySelector('input[name="style"][value="' + pre.style + '"]'); if (r) r.checked = true; }
    var preNote = $("[data-eq-prefilled]", form);
    if (preNote && (pre.date || pre.events.length)) preNote.hidden = false;

    /* Live date status inside the form */
    var dStat = $(".eq__datestatus", form);
    function showDate() {
      if (!dStat || !dateInput) return;
      var st = dateStatus(dateInput.value);
      dStat.setAttribute("data-status", st.key);
      dStat.textContent = st.key === "none" ? "" : STATUS_TEXT[st.key].tag + " · " + (st.key === "open" ? "this date is free right now" : st.key === "limited" ? "only a little room left on this date" : st.key === "booked" ? "already booked, but ask anyway" : "pick a future date");
    }
    if (dateInput) { dateInput.addEventListener("change", showDate); dateInput.addEventListener("input", showDate); showDate(); }

    function showStep(n) {
      steps.forEach(function (s, k) { s.classList.toggle("is-active", k === n); s.setAttribute("aria-hidden", k === n ? "false" : "true"); });
      bars.forEach(function (b, k) { b.classList.toggle("is-done", k <= n); });
      if (count) count.textContent = "Step " + (n + 1) + " of " + steps.length;
      if (btnBack) btnBack.hidden = n === 0;
      if (nextLabel) nextLabel.textContent = n === steps.length - 1 ? "Send my enquiry" : "Continue";
      cur = n;
    }
    function validate(step) {
      var ok = true;
      $$(".field", step).forEach(function (f) { f.classList.remove("has-error"); });
      $$("[required]", step).forEach(function (input) {
        var v = input.value.trim();
        var valid = input.type === "email" ? (!v && !input.required) || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) : input.type === "tel" ? v.replace(/\D/g, "").length >= 8 : v.length > 0;
        if (!valid) { ok = false; var f = input.closest(".field"); if (f) f.classList.add("has-error"); }
      });
      var email = step.querySelector('input[type="email"]');
      if (email && email.value.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) { ok = false; email.closest(".field").classList.add("has-error"); }
      var group = step.querySelector("[data-need-one]");
      if (group && !group.querySelector("input:checked")) {
        ok = false; group.classList.remove("shake"); void group.offsetWidth; group.classList.add("shake");
        var f2 = group.closest(".field"); if (f2) f2.classList.add("has-error");
      }
      if (!ok) { var first = step.querySelector(".has-error input, .has-error textarea"); if (first) first.focus({ preventScroll: false }); }
      return ok;
    }
    function data() {
      var d = {};
      new FormData(form).forEach(function (v, k) { if (d[k]) d[k] = [].concat(d[k], v); else d[k] = v; });
      d.events = [].concat(d.events || []);
      return d;
    }
    function leadTag(d) {
      var st = dateStatus(d.date);
      var score = 0;
      if (st.key === "open" || st.key === "limited") score += 2;
      if (st.months !== undefined && st.months <= 12) score += 1;
      if (d.events.indexOf("wedding") > -1) score += 1;
      if (d.events.length >= 2) score += 1;
      if (d.phone) score += 1;
      return score >= 5 ? "Hot" : score >= 3 ? "Warm" : "Nurture";
    }
    function summary(d) {
      var evLabels = d.events.map(function (id) { var e = EVENTS.filter(function (x) { return x.id === id; })[0]; return e ? e.label : id; });
      var st = dateStatus(d.date);
      return {
        "Name(s)": d.names || "",
        "Date": st.date ? pretty(st.date) + " (" + (STATUS_TEXT[st.key] ? STATUS_TEXT[st.key].tag : "") + ")" : (d.date || "Not fixed yet"),
        "Date flexible": d.flexible ? "Yes" : "No",
        "Booking": evLabels.join(", ") || "Not sure yet",
        "Wedding": d.style || "",
        "Venue / town": d.venue || "",
        "Guests": d.guests || "",
        "WhatsApp / phone": d.phone || "",
        "Email": d.email || "",
        "Found us via": d.heard || store.get("tvv_src") || "",
        "Message": d.message || "",
        "Lead": leadTag(d),
        "Source": (store.get("tvv_src") || "Direct") + " → " + (store.get("tvv_landing") || "")
      };
    }
    function asText(s) {
      return "Hi Varma! I found you through your website and would love to check your availability.\n\n" + Object.keys(s).filter(function (k) { return s[k] && k !== "Lead" && k !== "Source"; }).map(function (k) { return k + ": " + s[k]; }).join("\n");
    }
    function finish(s, mode) {
      form.classList.add("is-sent");
      var done = $(".eq__done", form);
      if (done) {
        var nm = $("[data-sent-name]", done); if (nm) nm.textContent = (s["Name(s)"] || "").split(/[ &,]/)[0] || "you";
        var dl = $(".eq__recap", done);
        if (dl) dl.innerHTML = Object.keys(s).filter(function (k) { return s[k] && k !== "Source"; }).map(function (k) { return "<div><dt>" + k + "</dt><dd>" + String(s[k]).replace(/</g, "&lt;") + "</dd></div>"; }).join("");
        var wa = $("[data-done-wa]", done), href = TVV.waHref ? TVV.waHref(asText(s)) : "";
        if (wa) { if (href) { wa.hidden = false; wa.setAttribute("href", href); } else wa.hidden = true; }
        var msg = $("[data-done-mode]", done);
        if (msg) msg.textContent = mode === "sent" ? "Your enquiry is in. You'll get a personal reply about your date." :
          mode === "handoff" ? "Your message is open and ready. Tap send so it reaches Varma." :
          mode === "dm" ? "Your enquiry is copied. Instagram has opened in a new tab: paste it into the chat with @thevisionby_varma and send." :
          "Preview mode: the form isn't connected yet, so nothing was sent. This is exactly what would arrive, already sorted.";
        var dm = $("[data-done-dm]", done);
        if (dm) { dm.hidden = mode !== "dm"; if (CFG.instagramDM) dm.setAttribute("href", CFG.instagramDM); dm.setAttribute("data-copy", asText(s)); }
      }
      if (TVV.scrollToEl) TVV.scrollToEl(form, -110);
      store.set("tvv_plan", "");
      if (window.gtag) window.gtag("event", "generate_lead", { lead_tag: s.Lead });
      if (window.fbq) window.fbq("track", "Lead");
    }
    function submit() {
      var d = data();
      if (d._gotcha) return;
      var s = summary(d);
      if (CFG.formEndpoint) {
        btnNext.setAttribute("aria-busy", "true");
        fetch(CFG.formEndpoint, { method: "POST", headers: { "Content-Type": "application/json", "Accept": "application/json" }, body: JSON.stringify(Object.assign({ _subject: "Enquiry: " + s["Name(s)"] + " (" + s.Lead + ")" }, s, { page: location.href })) })
          .then(function (r) { if (!r.ok) throw new Error(); finish(s, "sent"); })
          .catch(function () { handoff(s); })
          .then(function () { btnNext.removeAttribute("aria-busy"); });
      } else handoff(s);
    }
    function handoff(s) {
      var wa = TVV.waHref ? TVV.waHref(asText(s)) : "";
      if (wa) { window.open(wa, "_blank", "noopener"); finish(s, "handoff"); return; }
      if (CFG.email) { location.href = "mailto:" + CFG.email + "?subject=" + encodeURIComponent("Enquiry: " + s["Name(s)"]) + "&body=" + encodeURIComponent(asText(s)); finish(s, "handoff"); return; }
      if (CFG.instagramDM) {
        /* Works today with no setup: the message is written for them, they paste it into the DM */
        copyText(asText(s));
        window.open(CFG.instagramDM, "_blank", "noopener");
        finish(s, "dm"); return;
      }
      finish(s, "preview");
    }
    if (btnNext) btnNext.addEventListener("click", function (e) {
      e.preventDefault();
      if (!validate(steps[cur])) return;
      if (cur < steps.length - 1) { showStep(cur + 1); if (TVV.scrollToEl) TVV.scrollToEl(form, -110); } else submit();
    });
    if (btnBack) btnBack.addEventListener("click", function (e) { e.preventDefault(); if (cur > 0) showStep(cur - 1); });
    form.addEventListener("submit", function (e) { e.preventDefault(); if (btnNext) btnNext.click(); });
    showStep(0);
  }

  /* ==========================================================================
     HERO SLIDESHOW — [data-slideshow]
     ========================================================================== */
  function initSlideshow(root) {
    $$("[data-slideshow]", root).forEach(function (hero) {
      var slides = $$(".hero__slide", hero), dots = $$(".hero__dots button", hero);
      var cap = $(".hero__cap", hero), num = $(".hero__num", hero);
      if (slides.length < 2) return;
      var i = 0, DUR = 6000, timer = null;
      var still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      function show(n) {
        slides[i].classList.toggle("is-on", false); if (dots[i]) dots[i].classList.toggle("is-on", false);
        i = (n + slides.length) % slides.length;
        slides[i].classList.add("is-on");
        if (cap) cap.textContent = slides[i].getAttribute("data-cap") || "";
        if (num) num.textContent = String(i + 1).padStart(2, "0");
        if (dots[i]) { dots[i].style.setProperty("--dur", DUR + "ms"); void dots[i].offsetWidth; dots[i].classList.add("is-on"); }
        clearTimeout(timer); if (!still) timer = setTimeout(function () { show(i + 1); }, DUR);
      }
      dots.forEach(function (d, k) { d.addEventListener("click", function () { show(k); }); });
      if (dots[0]) dots[0].style.setProperty("--dur", DUR + "ms");
      if (!still) timer = setTimeout(function () { show(1); }, DUR);
      if (TVV.onCleanup) TVV.onCleanup(function () { clearTimeout(timer); });
    });
  }

  window.TVVTools = {
    init: function (root) { initSlideshow(root); initDateCheck(root); initPlanner(root); initEnquiry(root); },
    dateStatus: dateStatus
  };
})();
