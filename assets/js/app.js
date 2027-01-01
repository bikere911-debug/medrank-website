/* MedRank AI marketing site — interactions (vanilla JS, no dependencies) */
(function () {
  "use strict";

  var CFG = Object.assign({
    email: "rudradevthacker@gmail.com",
    bookingUrl: "",
    tallyUrl: "",
    formEndpoint: "",
    whatsapp: "",
    linkedin: "",
    filmUrl: "assets/video/film.mp4",
    posterUrl: "assets/img/poster.jpg",
    privacyUrl: "privacy.html"
  }, window.MEDRANK_CONFIG || {});

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------------- mobile nav ---------------- */
  var navToggle = $(".nav-toggle");
  var mobileMenu = $("#mobileMenu");
  function closeMenu() {
    if (!mobileMenu) return;
    mobileMenu.classList.remove("open");
    if (navToggle) navToggle.setAttribute("aria-expanded", "false");
  }
  if (navToggle && mobileMenu) {
    navToggle.addEventListener("click", function () {
      var open = mobileMenu.classList.toggle("open");
      navToggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    $$("a, button", mobileMenu).forEach(function (el) {
      el.addEventListener("click", closeMenu);
    });
  }

  /* ---------------- reveal on scroll ---------------- */
  var reveals = $$(".reveal");
  function revealAll() { reveals.forEach(function (el) { el.classList.add("in"); }); }
  if (reduced || !("IntersectionObserver" in window)) {
    revealAll();
  } else {
    var ro = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add("in");
          ro.unobserve(en.target);
        }
      });
    }, { threshold: 0.08, rootMargin: "0px 0px -8% 0px" });
    reveals.forEach(function (el) { ro.observe(el); });
  }

  /* ---------------- animated count-up ---------------- */
  var counters = $$("[data-count]");
  function runCounter(el) {
    var target = parseFloat(el.getAttribute("data-count"));
    var suffix = el.getAttribute("data-suffix") || "";
    if (!isFinite(target) || reduced) { el.textContent = target + suffix; return; }
    var start = performance.now();
    var dur = 950;
    function frame(now) {
      var p = Math.min(1, (now - start) / dur);
      var e = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(target * e) + suffix;
      if (p < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }
  if (counters.length) {
    if (!("IntersectionObserver" in window) || reduced) {
      counters.forEach(function (el) {
        el.textContent = el.getAttribute("data-count") + (el.getAttribute("data-suffix") || "");
      });
    } else {
      var co = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { runCounter(en.target); co.unobserve(en.target); }
        });
      }, { threshold: 0.4 });
      counters.forEach(function (el) { co.observe(el); });
    }
  }

  /* ---------------- voice conversation mock animation ---------------- */
  var voiceMsgs = $$("#voiceChat .msg");
  if (voiceMsgs.length) {
    if (reduced || !("IntersectionObserver" in window)) {
      voiceMsgs.forEach(function (m) { m.classList.add("in"); });
    } else {
      var played = false;
      var vo = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting || played) return;
          played = true;
          vo.disconnect();
          voiceMsgs.forEach(function (m, i) {
            setTimeout(function () { m.classList.add("in"); }, 320 + i * 680);
          });
        });
      }, { threshold: 0.25 });
      var chat = $("#voiceChat");
      if (chat) vo.observe(chat);
    }
  }

  /* ---------------- ROI calculator ---------------- */
  var roiIds = ["recruiters", "cost", "manualH", "aiM", "price", "days"];
  var roiEls = roiIds.map(function (id) { return document.getElementById(id); });
  function gbp(n) { return "£" + Math.round(n).toLocaleString("en-GB"); }
  function gbp2(n) { return "£" + n.toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function numVal(el, def) {
    if (!el) return def;
    var v = parseFloat(el.value);
    return isFinite(v) && v > 0 ? v : def;
  }
  function calcROI() {
    if (roiEls.some(function (e) { return !e; })) return;
    var N = Math.max(1, numVal(roiEls[0], 16));
    var C = numVal(roiEls[1], 3000);
    var mH = numVal(roiEls[2], 8), aM = numVal(roiEls[3], 30), P = numVal(roiEls[4], 3999), D = numVal(roiEls[5], 21);
    var mult = Math.min(100, (mH * 60) / aM);
    var manRoles = (8 * 60 / (mH * 60)) * D, aiRoles = (8 * 60 / aM) * D;
    var manPer = manRoles > 0 ? C / manRoles : 0;
    var aiPer = aiRoles > 0 ? (C + P) / aiRoles : 0;
    var needed = Math.max(1, N / mult);
    var oldCost = N * C, newCost = needed * C + P;
    var save = Math.max(0, oldCost - newCost);
    var roi = P > 0 ? ((oldCost - needed * C) / P) : 0;
    var s8 = Math.max(0, (Math.min(mult, 8) - 1) * C - P);
    var s5 = Math.max(0, (Math.min(mult, 5) - 1) * C - P);
    var set = function (id, text) { var el = document.getElementById(id); if (el) el.textContent = text; };
    set("kMult", (Math.round(mult * 10) / 10) + "×");
    set("kMultSub", "1 recruiter does the work of " + (Math.round(mult * 10) / 10));
    set("kYear", gbp(save * 12));
    set("kMonth", gbp(save) + " / month");
    set("kRole", gbp2(manPer) + " → " + gbp2(aiPer));
    set("kRoi", roi >= 10 ? (Math.round(roi * 10) / 10) + "×" : (Math.round(roi * 100) / 100) + "×");
    set("k8", gbp(s8 * 12) + "/yr");
    set("k5", gbp(s5 * 12) + "/yr");
    var pct = oldCost > 0 ? Math.min(100, Math.round(save / oldCost * 100)) : 0;
    var bar = document.getElementById("barSave");
    if (bar) bar.style.width = pct + "%";
    set("barNote", "Share of your current screening payroll saved: " + pct + "% · roles/month: " + Math.round(N * manRoles) + " manual → " + Math.round(N * aiRoles) + " with MedRank");
  }
  roiEls.forEach(function (el) { if (el) el.addEventListener("input", calcROI); });
  calcROI();

  /* ---------------- email links ---------------- */
  var mailtoHome = "mailto:" + CFG.email + "?subject=" + encodeURIComponent("MedRank AI — demo request");
  $$("[data-email-link], #directEmailBtn").forEach(function (a) {
    a.setAttribute("href", mailtoHome);
    if (a.hasAttribute("data-email-link")) a.textContent = CFG.email;
  });

  /* ---------------- UTM capture ---------------- */
  function captureUtm() {
    var q = new URLSearchParams(window.location.search);
    var src = q.get("utm_source") || "", med = q.get("utm_medium") || "", camp = q.get("utm_campaign") || "";
    if (!src && document.referrer) {
      try { src = new URL(document.referrer).hostname.replace(/^www\./, ""); } catch (e) { src = ""; }
    }
    var setv = function (id, v) { var el = document.getElementById(id); if (el) el.value = v; };
    setv("hUtmSource", src);
    setv("hUtmMedium", med);
    setv("hUtmCampaign", camp);
    setv("hReferrer", document.referrer || "");
  }
  captureUtm();

  /* ---------------- dialogs: demo + video ---------------- */
  var demoModal = $("#demoModal");
  var videoModal = $("#videoModal");
  var modalVideo = $("#modalVideo");
  var videoTitle = $("#videoTitle");
  var videoSub = $("#videoSub");

  function openDialog(dlg) {
    if (!dlg) return;
    if (typeof dlg.showModal === "function") dlg.showModal(); else dlg.setAttribute("open", "");
  }
  function closeDialog(dlg) {
    if (!dlg) return;
    if (typeof dlg.close === "function") dlg.close(); else dlg.removeAttribute("open");
  }
  function stopVideo() {
    if (!modalVideo) return;
    try { modalVideo.pause(); } catch (e) {}
  }

  $$("[data-close-modal]").forEach(function (b) {
    b.addEventListener("click", function () {
      var dlg = b.closest("dialog");
      stopVideo();
      closeDialog(dlg);
    });
  });
  [demoModal, videoModal].forEach(function (dlg) {
    if (!dlg) return;
    dlg.addEventListener("click", function (e) {
      if (e.target === dlg) { stopVideo(); closeDialog(dlg); }
    });
    dlg.addEventListener("close", function () { if (dlg === videoModal) stopVideo(); });
  });

  /* demo modal */
  var demoForm = $("#demoForm");
  var formStatus = $("#formStatus");
  var mailtoFallback = $("#mailtoFallback");
  var mailtoText = $("#mailtoText");
  var copyMailtoBtn = $("#copyMailtoBtn");
  var bookingLinkBtn = $("#bookingLinkBtn");

  function openDemo(plan) {
    if (formStatus) { formStatus.classList.add("hidden"); formStatus.textContent = ""; }
    if (mailtoFallback) mailtoFallback.classList.add("hidden");
    if (demoForm) demoForm.classList.remove("hidden");
    if (plan && $("#fPlan")) {
      var opts = $$("#fPlan option");
      for (var i = 0; i < opts.length; i++) {
        if (opts[i].value.toLowerCase().indexOf(plan.toLowerCase()) !== -1 || opts[i].textContent.toLowerCase().indexOf(plan.toLowerCase()) !== -1) {
          $("#fPlan").value = opts[i].value;
          break;
        }
      }
    }
    var booking = CFG.bookingUrl || CFG.tallyUrl;
    if (bookingLinkBtn) {
      if (booking) {
        bookingLinkBtn.href = booking;
        bookingLinkBtn.classList.remove("hidden");
        bookingLinkBtn.textContent = CFG.tallyUrl && !CFG.bookingUrl ? "Open form instead ↗" : "Pick a time instead ↗";
      } else {
        bookingLinkBtn.classList.add("hidden");
      }
    }
    openDialog(demoModal);
    var first = $("#fName");
    if (first && typeof first.focus === "function") setTimeout(function () { try { first.focus(); } catch (e) {} }, 60);
  }

  function buildMailto(payload) {
    var lines = [
      "Name: " + (payload.name || ""),
      "Email: " + (payload.email || ""),
      "Agency / organisation: " + (payload.agency || ""),
      "Role: " + (payload.role || "—"),
      "Interested in: " + (payload.interest || "—"),
      "Team size: " + (payload.size || "—"),
      "Message: " + (payload.message || "—"),
      "",
      "Source: " + (payload.utm_source || "direct") + " / " + (payload.utm_medium || "-") + " / " + (payload.utm_campaign || "-")
    ];
    var subject = "MedRank AI — demo request from " + (payload.agency || payload.name || "website");
    return { subject: subject, body: lines.join("\r\n") };
  }

  if (demoForm) {
    demoForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var status = formStatus;
      var showStatus = function (msg, isErr) {
        if (!status) return;
        status.textContent = msg;
        status.classList.remove("hidden");
        status.classList.toggle("err", !!isErr);
      };
      if (!demoForm.checkValidity()) {
        demoForm.reportValidity();
        showStatus("Please complete the required fields (name, work email, agency and consent).", true);
        return;
      }
      var payload = {};
      new FormData(demoForm).forEach(function (v, k) { payload[k] = String(v || "").trim(); });
      // ensure a fresh UTM snapshot
      var setHidden = function (id, key) { var el = document.getElementById(id); if (el) payload[key] = el.value; };
      setHidden("hUtmSource", "utm_source"); setHidden("hUtmMedium", "utm_medium"); setHidden("hUtmCampaign", "utm_campaign"); setHidden("hReferrer", "referrer");

      var endpoint = (CFG.formEndpoint || "").trim();
      if (endpoint) {
        showStatus("Sending your request…");
        var body = Object.assign({}, payload);
        body._subject = "MedRank AI — website demo request";
        fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json", "Accept": "application/json" },
          body: JSON.stringify(body)
        }).then(function (r) {
          if (!r.ok) throw new Error("HTTP " + r.status);
          return r.json().catch(function () { return {}; });
        }).then(function () {
          demoForm.classList.add("hidden");
          showStatus("Thanks — your demo request is in. We'll reply within one business day at " + (payload.email || CFG.email) + ".");
        }).catch(function () {
          sendFallback(payload, showStatus);
        });
      } else {
        sendFallback(payload, showStatus);
      }
    });
  }

  function sendFallback(payload, showStatus) {
    var m = buildMailto(payload);
    var href = "mailto:" + CFG.email + "?subject=" + encodeURIComponent(m.subject) + "&body=" + encodeURIComponent(m.body);
    if (mailtoText) mailtoText.textContent = "To: " + CFG.email + " · Subject: " + m.subject;
    if (mailtoFallback) {
      mailtoFallback.classList.remove("hidden");
      if (copyMailtoBtn) copyMailtoBtn.setAttribute("data-copy", "To: " + CFG.email + "\nSubject: " + m.subject + "\n\n" + m.body);
    }
    showStatus("Opening your email app with a pre-filled demo request…");
    try { window.location.href = href; } catch (e) {}
  }
  if (copyMailtoBtn) {
    copyMailtoBtn.addEventListener("click", function () {
      var txt = copyMailtoBtn.getAttribute("data-copy") || "";
      var done = function () { var old = copyMailtoBtn.textContent; copyMailtoBtn.textContent = "Copied ✓"; setTimeout(function () { copyMailtoBtn.textContent = old; }, 1600); };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(done).catch(function () {
          var ta = document.createElement("textarea"); ta.value = txt; document.body.appendChild(ta); ta.select();
          try { document.execCommand("copy"); } catch (e) {}
          document.body.removeChild(ta); done();
        });
      } else {
        var ta2 = document.createElement("textarea"); ta2.value = txt; document.body.appendChild(ta2); ta2.select();
        try { document.execCommand("copy"); } catch (e) {}
        document.body.removeChild(ta2); done();
      }
    });
  }

  /* video modal */
  function setVideo(src, title, sub, poster, startAt) {
    if (!modalVideo) return;
    if (videoTitle) videoTitle.textContent = title || "MedRank AI film";
    if (videoSub) videoSub.textContent = sub || "";
    if (poster) modalVideo.setAttribute("poster", poster);
    modalVideo.setAttribute("src", src);
    modalVideo.load();
    var onReady = function () {
      try {
        if (startAt && isFinite(startAt) && startAt > 0) modalVideo.currentTime = startAt;
      } catch (e) {}
      var p = modalVideo.play();
      if (p && typeof p.catch === "function") p.catch(function () {});
    };
    modalVideo.addEventListener("loadedmetadata", onReady, { once: true });
    // fallback if metadata is already loaded synchronously
    setTimeout(function () { if (modalVideo.readyState >= 1 && modalVideo.paused) onReady(); }, 250);
  }
  function openFilm(startTime) {
    var poster = CFG.posterUrl || "assets/img/poster.jpg";
    setVideo(CFG.filmUrl || "assets/video/film.mp4", "MedRank AI — product film",
      "1,000 CVs → Top 10 · real product recordings · 5:11", poster, startTime || 0);
    openDialog(videoModal);
  }

  document.addEventListener("click", function (e) {
    var t = e.target.closest ? e.target.closest("[data-open-demo],[data-open-film],[data-open-video]") : null;
    if (!t) return;
    if (t.hasAttribute("data-open-demo")) {
      e.preventDefault();
      openDemo(t.getAttribute("data-plan") || "");
    } else if (t.hasAttribute("data-open-film")) {
      e.preventDefault();
      openFilm(parseFloat(t.getAttribute("data-time") || "0") || 0);
    } else if (t.hasAttribute("data-open-video")) {
      e.preventDefault();
      var src = t.getAttribute("data-open-video");
      var title = t.getAttribute("data-title") || "MedRank AI clip";
      var poster = t.getAttribute("data-poster") || "";
      setVideo(src, title, "Real product recording · voice-only adaptive interview", poster, 0);
      openDialog(videoModal);
    }
  });

  /* keyboard: close mobile menu on Escape */
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closeMenu();
  });

  /* year fallback (static footer already 2026) */
})();
