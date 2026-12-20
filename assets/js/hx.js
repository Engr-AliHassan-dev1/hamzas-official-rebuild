/* Hamza's Official: premium pass 3. Preloader, rolling button labels, word lighting, counters,
   rotating work cards, liquid profile reveal, moments gallery, parallax, reveals.
   Everything is skipped or shown still under reduced motion. */
(function () {
  'use strict';
  var d = document, de = d.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var G = window.gsap, ST = window.ScrollTrigger;
  var useG = !!(G && ST) && !reduce;
  if (useG) {
    G.registerPlugin(ST);
    if (window.hxLenis) window.hxLenis.on('scroll', ST.update);
  }

  /* ---------- Preloader (first visit in this tab; the CSS animation also ends it on its own) ---------- */
  if (de.classList.contains('is-loading')) {
    try { sessionStorage.setItem('hx-intro', '1'); } catch (e) { /* private mode */ }
    var cnt = d.querySelector('[data-loader-count]'), t0 = performance.now();
    (function tick(t) {
      var p = Math.min(1, (t - t0) / 1550);
      if (cnt) cnt.textContent = String(Math.round(p * 100)).padStart(3, '0');
      if (p < 1) requestAnimationFrame(tick);
    })(t0);
    if (window.hxLenis) window.hxLenis.stop();
    setTimeout(function () { de.classList.add('is-revealing'); }, 2250);
    setTimeout(function () {
      de.classList.remove('is-loading', 'is-revealing');
      if (window.hxLenis) window.hxLenis.start();
      if (ST) ST.refresh();
    }, 3000);
  }

  /* ---------- Buttons: the label rolls up on hover ---------- */
  d.querySelectorAll('.lx-btn').forEach(function (b) {
    if (b.querySelector('.hx-roll')) return;
    var tn = [].filter.call(b.childNodes, function (n) { return n.nodeType === 3 && n.textContent.trim(); })[0];
    if (!tn) return;
    var txt = tn.textContent.trim(), r = d.createElement('span');
    r.className = 'hx-roll';
    r.innerHTML = '<span></span><span aria-hidden="true"></span>';
    r.children[0].textContent = txt; r.children[1].textContent = txt;
    b.replaceChild(r, tn);
  });

  /* ---------- Reveals for the new blocks (once) ---------- */
  var rev = d.querySelectorAll('.hx-rev, .hx-ch__photo, .hx-ch__proof');
  if (reduce || !('IntersectionObserver' in window)) rev.forEach(function (el) { el.classList.add('is-in'); });
  else {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -15% 0px' });
    rev.forEach(function (el) { io.observe(el); });
  }

  /* ---------- Counters count up when they come into view ---------- */
  var counters = d.querySelectorAll('[data-count-to]');
  if ('IntersectionObserver' in window) {
    var cio = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        cio.unobserve(e.target);
        var el = e.target, raw = el.getAttribute('data-count-to'), to = parseFloat(raw);
        var dec = (raw.split('.')[1] || '').length, pad = raw.split('.')[0].length, s = performance.now();
        (function step(t) {
          var p = Math.min(1, (t - s) / 1600), v = to * (1 - Math.pow(1 - p, 4));
          var out = v.toFixed(dec); if (!dec) out = out.padStart(pad, '0');
          el.textContent = out;
          if (p < 1) requestAnimationFrame(step); else el.textContent = raw;
        })(s);
      });
    }, { threshold: 0.6 });
    counters.forEach(function (el) { el.textContent = dec0(el.getAttribute('data-count-to')); cio.observe(el); });
  }
  function dec0(raw) { var p = raw.split('.'); return p[1] ? (0).toFixed(p[1].length) : '0'.padStart(p[0].length, '0'); }

  /* ---------- What we do: the lead sentence lights up word by word as it scrolls through ---------- */
  var lead = d.querySelector('[data-words]');
  if (lead && useG) {
    lead.innerHTML = lead.textContent.trim().split(/\s+/).map(function (w) { return '<span class="w">' + w + '</span>'; }).join(' ');
    G.fromTo(lead.querySelectorAll('.w'), { opacity: 0.16 }, { opacity: 1, stagger: 0.08, ease: 'none',
      scrollTrigger: { trigger: lead, start: 'top 82%', end: 'bottom 48%', scrub: 0.6 } });
  }

  /* ---------- Latest Works: rotating 3D card stack ---------- */
  d.querySelectorAll('[data-flow]').forEach(function (flow) {
    var stage = flow.querySelector('[data-flow-stage]');
    var cards = [].slice.call(flow.querySelectorAll('.hx-flow__card')), n = cards.length, cur = 0;
    var numEl = flow.querySelector('[data-flow-num]'), catEl = flow.querySelector('[data-flow-cat]');
    var layout = function () {
      var narrow = window.innerWidth < 700, tight = flow.classList.contains('hx-flow--cs');
      cards.forEach(function (c, i) {
        var o = i - cur; if (o > n / 2) o -= n; if (o < -n / 2) o += n;
        var a = Math.abs(o);
        c.style.transform = 'translateX(' + (o * (narrow ? 64 : tight ? 24 : 44)) + '%) translateZ(' + (-a * (narrow ? 150 : 230)) + 'px) rotateY(' + (-o * (narrow ? 16 : tight ? 30 : 24)) + 'deg)';
        c.style.opacity = a > 3 ? 0 : 1 - a * 0.16;
        c.style.zIndex = 50 - a;
        c.style.pointerEvents = a > 2 ? 'none' : '';
        c.classList.toggle('is-active', a === 0); c.classList.toggle('is-far', a > 3);
        c.tabIndex = a === 0 ? 0 : -1;
      });
      numEl.textContent = String(cur + 1).padStart(2, '0');
      catEl.textContent = cards[cur].getAttribute('data-label');
    };
    var go = function (k) { cur = ((k % n) + n) % n; layout(); };
    flow.querySelector('[data-flow-prev]').addEventListener('click', function () { go(cur - 1); });
    flow.querySelector('[data-flow-next]').addEventListener('click', function () { go(cur + 1); });
    flow.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { go(cur + 1); e.preventDefault(); }
      if (e.key === 'ArrowLeft') { go(cur - 1); e.preventDefault(); }
    });
    // drag / swipe
    var sx = null, moved = 0;
    stage.addEventListener('pointerdown', function (e) { sx = e.clientX; moved = 0; });
    window.addEventListener('pointermove', function (e) { if (sx !== null) { moved = e.clientX - sx; if (Math.abs(moved) > 8) stage.classList.add('is-drag'); } });
    window.addEventListener('pointerup', function () {
      if (sx === null) return;
      if (Math.abs(moved) > 40) go(cur + (moved < 0 ? 1 : -1) * Math.max(1, Math.round(Math.abs(moved) / 220)));
      sx = null; setTimeout(function () { stage.classList.remove('is-drag'); }, 0);
    });
    // a side card comes to the front first; the front card opens the viewer
    stage.addEventListener('click', function (e) {
      var c = e.target.closest('.hx-flow__card'); if (!c) return;
      if (Math.abs(moved) > 8 || !c.classList.contains('is-active')) {
        e.preventDefault(); e.stopImmediatePropagation();
        if (Math.abs(moved) <= 8) go(cards.indexOf(c));
      }
    }, true);
    // slow autoplay while in view, never while the visitor is using it
    var hold = false, inView = false;
    flow.addEventListener('pointerenter', function () { hold = true; });
    flow.addEventListener('pointerleave', function () { hold = false; });
    flow.addEventListener('focusin', function () { hold = true; });
    flow.addEventListener('focusout', function () { hold = false; });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { inView = es[0].isIntersecting; }, { threshold: 0.3 }).observe(flow);
    if (!reduce) setInterval(function () {
      if (inView && !hold && !d.hidden && !d.body.classList.contains('is-paused') && !d.querySelector('.pf-lightbox.is-open, .pf-lightbox[open]')) go(cur + 1);
    }, 4200);
    window.addEventListener('resize', layout);
    layout();
  });

  /* ---------- Profile: liquid reveal of the natural photo under the pointer ---------- */
  var lq = d.querySelector('[data-liquid]');
  if (lq && fine && !reduce) {
    var img = lq.querySelector('img'), cv = lq.querySelector('canvas'), ctx = cv.getContext('2d');
    var mk = d.createElement('canvas'), mx = mk.getContext('2d', { willReadFrequently: true });
    var th = d.createElement('canvas'), tx = th.getContext('2d');
    var S = 0.25, W = 0, H = 0, blobs = [], running = false, last = null, energy = 0;
    lq.classList.add('is-liquid');
    var size = function () {
      var r = lq.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
      W = r.width; H = r.height;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      mk.width = th.width = Math.max(1, Math.round(W * S)); mk.height = th.height = Math.max(1, Math.round(H * S));
    };
    var cover = function () {
      var iw = img.naturalWidth, ih = img.naturalHeight; if (!iw) return;
      var sc = Math.max(W / iw, H / ih), dw = iw * sc, dh = ih * sc;
      ctx.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);
    };
    var frame = function () {
      // fade the old trail, add the new blobs (they add up like metaballs)
      mx.globalCompositeOperation = 'destination-out'; mx.fillStyle = 'rgba(0,0,0,0.07)'; mx.fillRect(0, 0, mk.width, mk.height);
      mx.globalCompositeOperation = 'lighter';
      blobs.forEach(function (b) {
        var g = mx.createRadialGradient(b.x * S, b.y * S, 0, b.x * S, b.y * S, b.r * S);
        g.addColorStop(0, 'rgba(255,255,255,' + (0.55 * b.life) + ')'); g.addColorStop(1, 'rgba(255,255,255,0)');
        mx.fillStyle = g; mx.beginPath(); mx.arc(b.x * S, b.y * S, b.r * S, 0, 6.2832); mx.fill();
        b.life -= 0.045; b.r *= 1.012;
      });
      blobs = blobs.filter(function (b) { return b.life > 0; });
      // threshold: soft-edged liquid shape
      var src = mx.getImageData(0, 0, mk.width, mk.height), out = tx.createImageData(mk.width, mk.height), a, sum = 0;
      for (var i = 3; i < src.data.length; i += 4) {
        a = src.data[i]; sum += a;
        var v = a < 70 ? 0 : a > 110 ? 255 : (a - 70) * 6.375;
        out.data[i - 3] = out.data[i - 2] = out.data[i - 1] = 255; out.data[i] = v;
      }
      tx.putImageData(out, 0, 0);
      ctx.globalCompositeOperation = 'source-over'; ctx.clearRect(0, 0, W, H); cover();
      ctx.globalCompositeOperation = 'destination-in'; ctx.imageSmoothingEnabled = true; ctx.drawImage(th, 0, 0, W, H);
      ctx.globalCompositeOperation = 'source-over';
      energy = sum;
      if (blobs.length || energy > 2000) requestAnimationFrame(frame); else { running = false; ctx.clearRect(0, 0, W, H); }
    };
    var kick = function () { if (!running) { running = true; requestAnimationFrame(frame); } };
    lq.addEventListener('pointermove', function (e) {
      var r = lq.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      if (last) {
        var dx = x - last.x, dy = y - last.y, dist = Math.sqrt(dx * dx + dy * dy), steps = Math.min(8, Math.ceil(dist / 14));
        for (var k = 1; k <= steps; k++) blobs.push({ x: last.x + dx * k / steps, y: last.y + dy * k / steps, r: 70 + Math.random() * 40, life: 1 });
      } else blobs.push({ x: x, y: y, r: 90, life: 1 });
      last = { x: x, y: y }; kick();
    });
    lq.addEventListener('pointerleave', function () { last = null; });
    window.addEventListener('resize', size);
    size();
  }

  /* ---------- Conversations & Collaborations: the gallery moves sideways while the page scrolls ---------- */
  var hs = d.querySelector('[data-hscroll]');
  if (hs && useG && window.innerWidth >= 1024) {
    var track = hs.querySelector('[data-hscroll-track]');
    hs.classList.add('is-pinned');
    var dist = function () { return Math.max(0, track.scrollWidth - window.innerWidth); };
    var tw = G.to(track, { x: function () { return -dist(); }, ease: 'none',
      scrollTrigger: { trigger: hs, start: 'top top', end: function () { return '+=' + dist(); }, pin: true, scrub: 0.7, invalidateOnRefresh: true } });
    track.querySelectorAll('.hx-hs__img img').forEach(function (im) {
      G.fromTo(im, { xPercent: -5 }, { xPercent: 5, ease: 'none', scrollTrigger: { trigger: im.parentNode, containerAnimation: tw, start: 'left right', end: 'right left', scrub: true } });
    });
  }

  /* ---------- Gentle parallax on large photos ---------- */
  if (useG) {
    d.querySelectorAll('[data-parallax] img').forEach(function (im) {
      G.fromTo(im, { yPercent: -7 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: im.parentNode, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
    var prof = d.querySelector('.lx-profile');
    if (prof) G.fromTo(prof, { yPercent: 4 }, { yPercent: -4, ease: 'none', scrollTrigger: { trigger: prof, start: 'top bottom', end: 'bottom top', scrub: true } });
    window.addEventListener('load', function () { ST.refresh(); });
  }
})();

/* Pass 4: staggered card reveals and page-to-page transitions */
(function () {
  var d = document, de = d.documentElement;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* cards rise in as their group scrolls into view (never the 3D stacks, which move on their own) */
  var groups = '.hx-rev__cards, .hx-counts__grid, .hx-counts, .cs__story, .wk-grid, .svc-incl, .lx-list, .hx-jump, .lx-people__grid, .lx-contact-list';
  if (!reduce && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        var el = e.target; el.classList.add('is-in'); io.unobserve(el);
        setTimeout(function () { el.classList.add('is-done'); }, 1400);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    d.querySelectorAll(groups).forEach(function (g) {
      if (g.closest('[data-flow]') || g.closest('[data-rise]')) return;
      var kids = Array.prototype.filter.call(g.children, function (k) { return !/^(SCRIPT|STYLE|TEMPLATE)$/.test(k.tagName) && !k.classList.contains('hx-up'); });
      kids.forEach(function (k, i) {
        if (k.getBoundingClientRect().top < innerHeight * 0.9) return; /* already on screen: leave it be */
        k.classList.add('hx-up'); k.style.setProperty('--d', Math.min(i, 6) * 70 + 'ms'); io.observe(k);
      });
    });
  }

  /* page transitions: native in Chrome/Edge/Safari via CSS; a copper wipe elsewhere */
  if (reduce || 'onpagereveal' in window) return;
  var wipe = d.createElement('div'); wipe.className = 'hx-wipe'; wipe.setAttribute('aria-hidden', 'true'); d.body.appendChild(wipe);
  try { if (sessionStorage.getItem('hx-wipe')) { sessionStorage.removeItem('hx-wipe'); de.classList.add('is-arriving'); setTimeout(function () { de.classList.remove('is-arriving'); }, 800); } } catch (e) {}
  d.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || a.target || a.hasAttribute('download')) return;
    var u = new URL(a.href, location.href);
    if (u.origin !== location.origin || !/(\.html|\/)$/.test(u.pathname) || (u.pathname === location.pathname && u.hash)) return;
    e.preventDefault();
    try { sessionStorage.setItem('hx-wipe', '1'); } catch (err) {}
    de.classList.add('is-leaving');
    setTimeout(function () { location.href = u.href; }, 400);
  });
  addEventListener('pageshow', function (e) { if (e.persisted) de.classList.remove('is-leaving'); });
})();

/* Reviews as endless strips; Latest Works stack tilts into place on scroll */
(function () {
  var d = document, reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  d.querySelectorAll('.hx-rev__cards').forEach(function (box) {
    var cards = Array.prototype.slice.call(box.querySelectorAll('.hx-rev__card'));
    if (cards.length < 2) return;
    cards.forEach(function (c) { c.classList.remove('hx-up'); c.classList.add('is-in'); });
    var marq = d.createElement('div'); marq.className = 'hx-marq';
    function row(order, rev) {
      var r = d.createElement('div'); r.className = 'hx-marq__row' + (rev ? ' hx-marq__row--rev' : '');
      var t = d.createElement('div'); t.className = 'hx-marq__track';
      var set = order.map(function (i) { return cards[i]; });
      /* fill one set to at least ~6 cards, then double it for the seamless loop */
      var base = []; while (base.length < 6) base = base.concat(set);
      base.concat(base).forEach(function (c, k) {
        var el = (!rev && k < cards.length && c === cards[k]) ? c : c.cloneNode(true);
        if (el !== c) { el.setAttribute('aria-hidden', 'true'); el.setAttribute('inert', ''); }
        t.appendChild(el);
      });
      r.appendChild(t); return r;
    }
    var idx = cards.map(function (_, i) { return i; });
    marq.appendChild(row(idx, false));
    marq.appendChild(row(idx.slice().reverse(), true));
    box.replaceWith(marq);
    if (reduce) return;
    /* only move while on screen */
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { es.forEach(function (e) { marq.classList.toggle('is-paused', !e.isIntersecting); }); }).observe(marq);
  });

  if (reduce || !window.gsap || !window.ScrollTrigger) return;
  d.querySelectorAll('.hx-flow__stage').forEach(function (stage) {
    gsap.fromTo(stage, { rotateX: 24, y: 90, scale: 0.86 }, {
      rotateX: 0, y: 0, scale: 1, ease: 'none', force3D: true,
      scrollTrigger: { trigger: stage, start: 'top 98%', end: 'top 38%', scrub: 0.7 }
    });
  });
})();

/* Home hero video: plays muted on a loop while on screen; follows the Pause motion button;
   reduced motion or data saver shows the still poster only */
(function () {
  var v = document.querySelector('[data-hero-video]'); if (!v) return;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var save = navigator.connection && navigator.connection.saveData;
  v.muted = true;
  function ready() { v.classList.add('is-ready'); }
  if (reduce || save) { v.removeAttribute('preload'); v.querySelectorAll('source').forEach(function (s) { s.remove(); }); v.load(); ready(); return; }
  v.preload = 'auto';
  var onScreen = true;
  function sync() {
    var stop = !onScreen || document.hidden || document.body.classList.contains('is-paused');
    if (stop) v.pause(); else { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
  }
  v.addEventListener('playing', ready, { once: true });
  v.addEventListener('loadeddata', ready, { once: true });
  if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { onScreen = es[0].isIntersecting; sync(); }).observe(v);
  document.addEventListener('visibilitychange', sync);
  new MutationObserver(sync).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  sync();
})();

/* Contact tiles: ripple from the tap point plus an expanding ring */
(function () {
  document.querySelectorAll('.hx-ct').forEach(function (a) {
    a.addEventListener('pointerdown', function (e) {
      var r = a.getBoundingClientRect(), s = Math.max(r.width, r.height);
      var dot = document.createElement('span'); dot.className = 'hx-ct__ripple';
      dot.style.width = dot.style.height = s + 'px';
      dot.style.left = (e.clientX - r.left - s / 2) + 'px'; dot.style.top = (e.clientY - r.top - s / 2) + 'px';
      var fx = a.querySelector('.hx-ct__fx'); if (!fx) { fx = document.createElement('span'); fx.className = 'hx-ct__fx'; a.appendChild(fx); }
      fx.appendChild(dot); setTimeout(function () { dot.remove(); }, 650);
      a.classList.remove('is-pressed'); void a.offsetWidth; a.classList.add('is-pressed');
      setTimeout(function () { a.classList.remove('is-pressed'); }, 700);
    });
  });
})();
