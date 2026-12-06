/* Samcruit redesign — GSAP scroll + intro motion.
   Desktop (>960px) gets side-slides + parallax; mobile gets shorter, vertical-only motion.
   Reduced-motion users get none of it (content simply shows). */
(function () {
  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  gsap.defaults({ ease: "power3.out" });

  var Q = function (s, r) { return gsap.utils.toArray(s, r); };
  var header = document.querySelector("header");

  /* ---- split headline into masked words (done once, outside matchMedia) ---- */
  function splitWords(el) {
    if (!el || el.dataset.split) return [];
    el.dataset.split = "1";
    el.setAttribute("aria-label", el.textContent.replace(/\s+/g, " ").trim());
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(" ")); return; }
            var w = document.createElement("span"); w.className = "w"; w.setAttribute("aria-hidden", "true");
            var i = document.createElement("span"); i.className = "wi"; i.textContent = part;
            w.appendChild(i); frag.appendChild(w);
          });
          node.replaceChild(frag, n);
        } else if (n.nodeType === 1) { walk(n); }
      });
    })(el);
    return Q(".wi", el);
  }
  var h1 = document.querySelector(".hero h1, .sub h1");
  var words = splitWords(h1);

  function start() {
    var mm = gsap.matchMedia();
    mm.add(
      {
        d: "(min-width: 961px) and (prefers-reduced-motion: no-preference)",
        m: "(max-width: 960px) and (prefers-reduced-motion: no-preference)"
      },
      function (ctx) {
        var D = ctx.conditions.d;
        var X = D ? 70 : 0;          // horizontal travel (desktop only: avoids mobile overflow)
        var Y = D ? 46 : 26;         // vertical travel
        var dur = D ? 0.95 : 0.7;
        var CLEAR = "transform,opacity,transition";

        /* hide helper: kill CSS transitions while GSAP drives the element */
        var hide = function (t, v) { gsap.set(t, Object.assign({ transition: "none" }, v)); };

        /* one trigger reveals a group of children */
        function reveal(trigger, targets, from, o) {
          o = o || {};
          if (!targets.length) return;
          hide(targets, from);
          ScrollTrigger.create({
            trigger: trigger, start: o.start || "top 88%", once: true,
            onEnter: function () {
              gsap.to(targets, { opacity: 1, x: 0, y: 0, scale: 1, duration: dur, stagger: o.stagger == null ? 0.12 : o.stagger, delay: o.delay || 0, clearProps: CLEAR });
            }
          });
        }
        /* batch: items in the same row come in together, rows cascade */
        function batchIn(sel, from) {
          var els = Q(sel); if (!els.length) return;
          hide(els, from);
          ScrollTrigger.batch(els, {
            start: "top 90%", once: true, interval: 0.1, batchMax: 4,
            onEnter: function (b) { gsap.to(b, { opacity: 1, x: 0, y: 0, scale: 1, duration: dur, stagger: 0.12, overwrite: true, clearProps: CLEAR }); }
          });
        }

        /* ---------- 1. intro (hero / sub-page header) ---------- */
        var tl = gsap.timeline({ delay: 0.1 });
        if (words.length) tl.from(words, { yPercent: 118, duration: D ? 1 : 0.8, stagger: D ? 0.07 : 0.05, ease: "power4.out" });
        var introText = Q(".hero .eyebrow,.sub .eyebrow,.hero .lead,.sub .lead,.hero .cta,.hero .trust");
        if (introText.length) {
          hide(introText, { opacity: 0, y: Y * 0.6 });
          tl.to(introText, { opacity: 1, y: 0, duration: 0.8, stagger: 0.12, clearProps: CLEAR }, words.length ? "-=0.65" : 0);
        }
        var heroVisual = document.querySelector(".hero .visual");
        if (heroVisual) {
          hide(heroVisual, { opacity: 0, y: Y, scale: 0.94 });
          tl.to(heroVisual, { opacity: 1, y: 0, scale: 1, duration: 1.1, clearProps: CLEAR }, 0.15);
          var chips = Q(".hero .chip"); // chips keep their CSS float; only fade them (no transform conflict)
          if (chips.length) tl.from(chips, { opacity: 0, duration: 0.7, stagger: 0.18 }, "-=0.35");
        }

        /* ---------- 2. section heads ---------- */
        Q(".head").forEach(function (h) { reveal(h, Q(".eyebrow, h2, .lead, p", h), { opacity: 0, y: Y * 0.7 }, { stagger: 0.1 }); });
        Q(".dark .why > div:first-child").forEach(function (c) { reveal(c, Array.prototype.slice.call(c.children), { opacity: 0, y: Y * 0.7 }, { stagger: 0.1 }); });
        Q(".two > div:not(.visual)").forEach(function (c) { if (!c.closest(".sub") && !c.closest("form") ) reveal(c, Array.prototype.slice.call(c.children), { opacity: 0, y: Y * 0.7 }, { stagger: 0.1 }); });

        /* ---------- 3. grids & lists ---------- */
        batchIn(".cards .card", { opacity: 0, y: Y });
        batchIn(".steps .step", { opacity: 0, y: Y });
        batchIn(".why li", { opacity: 0, x: X, y: D ? 0 : Y * 0.8 });
        batchIn(".jobs .job", { opacity: 0, x: D ? -30 : 0, y: D ? 12 : Y * 0.8 });
        batchIn(".faq details", { opacity: 0, y: Y * 0.6 });
        batchIn(".filters button", { opacity: 0, y: 14 });
        batchIn(".info > div", { opacity: 0, x: D ? 24 : 0, y: D ? 0 : 20 });

        /* services: visual and copy slide in from opposite sides */
        Q(".svc").forEach(function (s, i) {
          var v = s.querySelector(".visual"), t = s.children[1];
          if (!v || !t) return;
          var side = i % 2 ? 1 : -1;
          hide(v, { opacity: 0, x: X * side, y: D ? 0 : Y, scale: D ? 0.96 : 1 });
          hide(Array.prototype.slice.call(t.children), { opacity: 0, x: -X * side * 0.6, y: D ? 0 : Y * 0.6 });
          ScrollTrigger.create({
            trigger: s, start: "top 82%", once: true,
            onEnter: function () {
              gsap.to(v, { opacity: 1, x: 0, y: 0, scale: 1, duration: dur + 0.15, clearProps: CLEAR });
              gsap.to(Array.prototype.slice.call(t.children), { opacity: 1, x: 0, y: 0, duration: dur, stagger: 0.1, delay: 0.15, clearProps: CLEAR });
            }
          });
        });

        /* standalone visuals (story / blog) + form + states */
        Q(".two > .visual, a.card .visual").forEach(function (v) {
          if (v.closest(".hero") || v.closest(".svc")) return;
          reveal(v, [v], { opacity: 0, x: -X * 0.7, y: D ? 0 : Y, scale: 0.96 });
        });
        Q("form").forEach(function (f) { reveal(f, [f], { opacity: 0, y: Y }); });
        Q(".state").forEach(function (f) { reveal(f, [f], { opacity: 0, y: 20 }); });
        Q("a.card[style*='grid']").forEach(function (c) { reveal(c, [c], { opacity: 0, y: Y }); });

        /* CTA band */
        Q(".band").forEach(function (b) {
          reveal(b, [b], { opacity: 0, y: Y, scale: 0.96 }, { start: "top 92%" });
        });

        /* footer */
        Q("footer .fg > div").forEach(function (c, i, all) {
          if (i === 0) reveal(c.parentNode, all, { opacity: 0, y: 30 }, { start: "top 96%", stagger: 0.1 });
        });

        /* ---------- 4. scrubbed effects ---------- */
        // reading progress bar
        gsap.to("#progress", { scaleX: 1, ease: "none", scrollTrigger: { trigger: document.documentElement, start: "top top", end: "bottom bottom", scrub: 0.2 } });
        // illustration parallax inside its frame (smaller on mobile)
        var P = D ? 5 : 3;
        Q(".visual .art").forEach(function (img) {
          gsap.fromTo(img, { yPercent: -P, scale: 1.1 }, {
            yPercent: P, scale: 1.1, ease: "none",
            scrollTrigger: { trigger: img.parentNode, start: "top bottom", end: "bottom top", scrub: true }
          });
        });
        // desktop-only: hero copy drifts up slower than the page
        if (D) {
          var hc = document.querySelector(".hero .grid > div:first-child");
          if (hc) gsap.to(hc, { yPercent: -8, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
        }

        /* ---------- 5. mobile menu ---------- */
        var menuBtn = document.querySelector(".menu");
        var onMenu = function () {
          var ul = document.getElementById("m");
          if (!ul || !ul.classList.contains("open")) return;
          gsap.fromTo(ul, { opacity: 0, y: -12 }, { opacity: 1, y: 0, duration: 0.3, clearProps: "opacity,transform" });
          gsap.from(ul.children, { opacity: 0, y: -10, stagger: 0.05, duration: 0.35, delay: 0.05, clearProps: "opacity,transform" });
        };
        var onClick = function () { setTimeout(onMenu, 0); };
        if (menuBtn) menuBtn.addEventListener("click", onClick);

        return function () { if (menuBtn) menuBtn.removeEventListener("click", onClick); };
      }
    );

    /* header shadow once scrolled (works for every motion preference) */
    if (header) ScrollTrigger.create({ start: 60, end: "max", onToggle: function (s) { header.classList.toggle("scrolled", s.isActive); } });
    window.addEventListener("load", function () { ScrollTrigger.refresh(); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
  }

  /* wait for the loader to finish so the intro is seen, not hidden behind it */
  if (document.getElementById("loader")) document.addEventListener("sc:loaded", start, { once: true });
  else start();
})();
