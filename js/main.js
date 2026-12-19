/* ==========================================================================
   Kamal Sahu — Portfolio · main.js
   Vanilla JS, no dependencies. Matches index.html hooks and css/style.css
   state classes (see HANDOFF.md sections 5, 6 and 7).
   ========================================================================== */
(function () {
  "use strict";

  var doc = document;
  var root = doc.documentElement;

  // Turn on the .js scope as early as possible: reveal hidden-states in the
  // CSS only apply under .js, so no-JS visitors still see everything.
  root.classList.add("js");

  // Everything below needs <body>; wait for it if the script was loaded without defer.
  function boot() {
  var body = doc.body;

  var motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  var reduced = motionQuery.matches;
  motionQuery.addEventListener && motionQuery.addEventListener("change", function (e) {
    reduced = e.matches;
  });

  var $ = function (sel, ctx) { return (ctx || doc).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel)); };

  /* ------------------------------------------------------------------------
     1. Footer year
     ---------------------------------------------------------------------- */
  $$("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* ------------------------------------------------------------------------
     2. Prepare reveal markup (runs immediately, before first paint)
        - Section titles are plain text: wrap them in .line > .line__inner.
        - Hero elements get a stagger index (--i) in reading order.
     ---------------------------------------------------------------------- */
  $$("[data-reveal-line]").forEach(function (el) {
    if (el.classList.contains("line") || $(".line__inner", el)) return;
    var line = doc.createElement("span");
    var inner = doc.createElement("span");
    line.className = "line";
    inner.className = "line__inner";
    while (el.firstChild) inner.appendChild(el.firstChild);
    line.appendChild(inner);
    el.appendChild(line);
    // The CSS targets `[data-reveal-line] .line__inner`; the h2 itself is the
    // observed element, so this wrapper keeps the same contract.
  });

  var hero = $("#home");
  if (hero) {
    $$("[data-reveal], [data-reveal-line]", hero).forEach(function (el, i) {
      el.style.setProperty("--i", i);
    });
  }

  /* ------------------------------------------------------------------------
     3. Reveal on scroll (started after the loader finishes)
     ---------------------------------------------------------------------- */
  var revealStarted = false;

  function startReveals() {
    if (revealStarted) return;
    revealStarted = true;

    var targets = $$("[data-reveal], [data-reveal-line]");

    if (reduced || !("IntersectionObserver" in window)) {
      targets.forEach(function (el) { el.classList.add("is-visible"); });
      return;
    }

    var observer = new IntersectionObserver(function (entries) {
      var batch = 0;
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        // Outside the hero, stagger elements that appear in the same frame.
        if (!hero || !hero.contains(el)) el.style.setProperty("--i", Math.min(batch++, 4));
        el.classList.add("is-visible");
        observer.unobserve(el);
      });
    }, { threshold: 0.15, rootMargin: "0px 0px -4% 0px" });

    targets.forEach(function (el) { observer.observe(el); });
  }

  /* ------------------------------------------------------------------------
     4. Loader (once per session, minimum ~700ms)
     ---------------------------------------------------------------------- */
  (function loader() {
    var el = $("[data-loader]");
    if (!el) { startReveals(); return; }

    var seen = false;
    try { seen = sessionStorage.getItem("ks-loaded") === "1"; } catch (e) {}

    function finish() {
      el.remove();
      startReveals();
    }

    if (seen) { finish(); return; }

    var minTime = reduced ? 200 : 700;
    var startedAt = Date.now();
    var closed = false;

    function close() {
      if (closed) return;
      closed = true;
      try { sessionStorage.setItem("ks-loaded", "1"); } catch (e) {}
      el.classList.add("is-done");
      var removed = false;
      function remove() { if (removed) return; removed = true; finish(); }
      el.addEventListener("transitionend", function (e) {
        if (e.propertyName === "transform" || e.propertyName === "opacity") remove();
      });
      // Safety net: transitionend can be skipped (reduced motion, hidden tab).
      setTimeout(remove, reduced ? 150 : 1100);
    }

    function whenReady() {
      var wait = Math.max(0, minTime - (Date.now() - startedAt));
      setTimeout(close, wait);
    }

    if (doc.readyState === "complete") whenReady();
    else window.addEventListener("load", whenReady);
    // Never hold the visitor behind the loader for slow fonts or images.
    setTimeout(close, reduced ? 600 : 1800);
  })();

  /* ------------------------------------------------------------------------
     5. Hero parallax (transform only, rAF, disabled on small / reduced motion)
     ---------------------------------------------------------------------- */
  var parallaxEls = $$("[data-parallax]").map(function (el) {
    return { el: el, speed: parseFloat(el.getAttribute("data-parallax")) || 0 };
  });

  function parallaxEnabled() { return !reduced && window.innerWidth >= 700; }

  function applyParallax() {
    var on = parallaxEnabled();
    var y = window.scrollY;
    parallaxEls.forEach(function (p) {
      if (!on || y > window.innerHeight * 1.5) {
        if (!on) p.el.style.transform = "";
        return;
      }
      p.el.style.transform = "translate3d(0," + (y * p.speed).toFixed(1) + "px,0)";
    });
  }

  /* ------------------------------------------------------------------------
     6. Header: scrolled / hidden state and theme sync (one rAF-throttled handler)
     ---------------------------------------------------------------------- */
  var header = $("[data-header]");
  var sections = $$("main > section");
  var lastY = window.scrollY;
  var ticking = false;
  var navOpen = false;

  function updateHeader() {
    if (!header) return;
    var y = window.scrollY;
    var delta = y - lastY;

    header.classList.toggle("is-scrolled", y > 10);

    if (!navOpen) {
      if (y > 240 && delta > 6) header.classList.add("is-hidden");
      else if (delta < -6 || y <= 240) header.classList.remove("is-hidden");
    }
    lastY = y;

    // Theme of the section currently under the header.
    var probe = header.offsetHeight / 2;
    for (var i = 0; i < sections.length; i++) {
      var r = sections[i].getBoundingClientRect();
      if (r.top <= probe && r.bottom > probe) {
        header.setAttribute("data-header-theme", sections[i].getAttribute("data-theme") || "light");
        break;
      }
    }
  }

  function onScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(function () {
      updateHeader();
      applyParallax();
      ticking = false;
    });
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll, { passive: true });
  updateHeader();
  applyParallax();

  /* ------------------------------------------------------------------------
     7. Mobile navigation
     ---------------------------------------------------------------------- */
  var toggle = $("[data-nav-toggle]");
  var nav = $("[data-nav]");
  var toggleLabel = toggle ? $(".nav-toggle__label", toggle) : null;
  var inertTargets = [$("main"), $(".site-footer")].filter(Boolean);

  function setNav(open, returnFocus) {
    if (!toggle || !nav) return;
    navOpen = open;
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
    nav.classList.toggle("is-open", open);
    body.classList.toggle("is-locked", open);
    if (toggleLabel) toggleLabel.textContent = open ? "Close" : "Menu";
    inertTargets.forEach(function (el) { el.inert = open; });
    if (open) header.classList.remove("is-hidden");
    else if (returnFocus) toggle.focus();
  }

  if (toggle && nav) {
    toggle.addEventListener("click", function () { setNav(!navOpen, true); });

    doc.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && navOpen) setNav(false, true);
      // Keep Tab inside the open overlay (toggle + links).
      if (e.key === "Tab" && navOpen) {
        var items = [toggle].concat($$("[data-nav-link]", nav));
        var first = items[0], last = items[items.length - 1];
        if (e.shiftKey && doc.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && doc.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });

    window.addEventListener("resize", function () {
      if (navOpen && window.innerWidth >= 860) setNav(false, false);
    });
  }

  /* ------------------------------------------------------------------------
     8. Active nav link
     ---------------------------------------------------------------------- */
  var navLinks = $$("[data-nav-link]");

  function setActive(id) {
    navLinks.forEach(function (a) {
      var match = a.getAttribute("href") === "#" + id;
      a.classList.toggle("is-active", match);
      if (match) a.setAttribute("aria-current", "true");
      else a.removeAttribute("aria-current");
    });
  }

  if ("IntersectionObserver" in window && sections.length) {
    var activeObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) setActive(entry.target.id);
      });
    }, { rootMargin: "-40% 0px -55% 0px" });
    sections.forEach(function (s) { activeObserver.observe(s); });
  }

  /* ------------------------------------------------------------------------
     9. In-page anchors: smooth scroll, soft page transition, focus management
     ---------------------------------------------------------------------- */
  doc.addEventListener("click", function (e) {
    var link = e.target.closest && e.target.closest('a[href^="#"]');
    if (!link) return;
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button > 0) return;

    var hash = link.getAttribute("href");
    if (!hash || hash.length < 2) return;
    var target = doc.getElementById(hash.slice(1));
    if (!target) return;

    e.preventDefault();
    if (navOpen) setNav(false, false);

    var behavior = reduced ? "auto" : "smooth";
    if (!reduced) {
      body.classList.add("is-leaving");
      var done = function () { body.classList.remove("is-leaving"); };
      if ("onscrollend" in window) window.addEventListener("scrollend", done, { once: true });
      setTimeout(done, 1100);
    }

    target.scrollIntoView({ behavior: behavior, block: "start" });

    try { history.pushState(null, "", hash); } catch (err) { /* file:// or sandbox */ }

    // Move keyboard / screen-reader focus to the section without a second jump.
    if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
    target.focus({ preventScroll: true });
  });

  /* ------------------------------------------------------------------------
     10. Custom cursor (fine pointers only, never replaces the native cursor)
     ---------------------------------------------------------------------- */
  (function cursor() {
    var el = $("[data-cursor]");
    if (!el) return;
    if (reduced || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    var x = 0, y = 0, tx = 0, ty = 0, running = false, placed = false;
    var interactive = "a, button, input, textarea, [data-nav-link]";

    function frame() {
      x += (tx - x) * 0.2;
      y += (ty - y) * 0.2;
      el.style.transform = "translate3d(" + x.toFixed(1) + "px," + y.toFixed(1) + "px,0)";
      if (Math.abs(tx - x) > 0.1 || Math.abs(ty - y) > 0.1) {
        window.requestAnimationFrame(frame);
      } else {
        running = false;
      }
    }

    doc.addEventListener("mousemove", function (e) {
      tx = e.clientX; ty = e.clientY;
      if (!placed) { x = tx; y = ty; placed = true; }
      el.classList.add("is-active");
      if (!running) { running = true; window.requestAnimationFrame(frame); }
    }, { passive: true });

    doc.addEventListener("mouseover", function (e) {
      el.classList.toggle("is-hover", !!(e.target.closest && e.target.closest(interactive)));
    });
    doc.documentElement.addEventListener("mouseleave", function () { el.classList.remove("is-active"); });
    doc.documentElement.addEventListener("mouseenter", function () { if (placed) el.classList.add("is-active"); });
  })();

  /* ------------------------------------------------------------------------
     11. Placeholder links (GitHub / LinkedIn until real URLs are added)
     ---------------------------------------------------------------------- */
  (function placeholders() {
    var links = $$("a[data-placeholder]");
    if (!links.length) return;

    var toast = doc.createElement("div");
    toast.className = "toast";
    toast.setAttribute("role", "status");
    toast.setAttribute("aria-live", "polite");
    body.appendChild(toast);
    var timer;

    function show(msg) {
      toast.textContent = msg;
      toast.classList.add("is-visible");
      clearTimeout(timer);
      timer = setTimeout(function () { toast.classList.remove("is-visible"); }, 2400);
    }

    links.forEach(function (a) {
      a.setAttribute("aria-disabled", "true");
      a.addEventListener("click", function (e) {
        e.preventDefault();
        show("Link coming soon");
      });
    });
  })();

  /* ------------------------------------------------------------------------
     12. Projects empty state
     ---------------------------------------------------------------------- */
  (function projects() {
    var list = $("[data-projects-list]");
    var empty = $("[data-projects-empty]");
    if (!list || !empty) return;
    function sync() { empty.hidden = !list.querySelector(":scope > li"); }
    sync();
    if ("MutationObserver" in window) new MutationObserver(sync).observe(list, { childList: true });
  })();

  /* ------------------------------------------------------------------------
     13. Contact form (Formspree) with validation and honest feedback
     ---------------------------------------------------------------------- */
  (function contactForm() {
    var form = $("[data-form]");
    if (!form) return;

    var submit = $("[data-submit]", form);
    var status = $("[data-status]", form);
    var fields = ["name", "email", "subject", "message"].map(function (n) { return form.elements[n]; });
    var touched = {};
    var EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

    function check(field) {
      var v = field.value.trim();
      switch (field.name) {
        case "name":    return v.length >= 2  ? "" : "Please enter your name (at least 2 characters).";
        case "email":   return EMAIL.test(v)  ? "" : "Please enter a valid email address.";
        case "subject": return v.length >= 3  ? "" : "Please add a subject (at least 3 characters).";
        case "message": return v.length >= 10 ? "" : "Please write a message (at least 10 characters).";
      }
      return "";
    }

    function showError(field, msg) {
      var out = $('[data-error-for="' + field.name + '"]', form);
      if (out) out.textContent = msg;
      if (msg) field.setAttribute("aria-invalid", "true");
      else field.removeAttribute("aria-invalid");
    }

    function validate(field) {
      var msg = check(field);
      showError(field, msg);
      return !msg;
    }

    function setStatus(type, text) {
      status.classList.remove("is-success", "is-error");
      status.textContent = text || "";
      if (type) status.classList.add("is-" + type);
    }

    fields.forEach(function (f) {
      f.addEventListener("blur", function () { touched[f.name] = true; validate(f); });
      f.addEventListener("input", function () { if (touched[f.name]) validate(f); });
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      setStatus(null, "");

      var firstInvalid = null;
      fields.forEach(function (f) {
        touched[f.name] = true;
        if (!validate(f) && !firstInvalid) firstInvalid = f;
      });
      if (firstInvalid) { firstInvalid.focus(); return; }

      // Honeypot: bots fill it, people never see it. Stop without feedback.
      var trap = form.elements["_gotcha"];
      if (trap && trap.value) return;

      // Never pretend to send when the form is not connected yet.
      if (/YOUR_FORM_ID/.test(form.getAttribute("action") || "")) {
        setStatus("error", "The contact form isn't connected yet. Please email kamalsahu2687@gmail.com.");
        return;
      }

      submit.disabled = true;
      submit.classList.add("is-loading");
      form.setAttribute("aria-busy", "true");

      fetch(form.action, {
        method: "POST",
        body: new FormData(form),
        headers: { Accept: "application/json" }
      }).then(function (res) {
        if (res.ok) {
          form.reset();
          touched = {};
          fields.forEach(function (f) { showError(f, ""); });
          setStatus("success", "Message sent. I'll reply by email soon.");
        } else {
          setStatus("error", "Message not sent. Please try again or email me directly.");
        }
      }).catch(function () {
        setStatus("error", "Message not sent. Please try again or email me directly.");
      }).then(function () {
        submit.disabled = false;
        submit.classList.remove("is-loading");
        form.removeAttribute("aria-busy");
      });
    });
  })();
  }

  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
