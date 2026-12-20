/* =====================================================================
   Hamza's Official: motion layer
   - Lenis smooth scrolling
   - Scroll reveals (fade + rise, once, staggered)
   - Film grain + spring-smoothed scroll progress line
   - Hero: an endless, draggable, curved wall of real work (Canvas 2D)
   - Pinned "Conversations & Collaborations" slideshow (desktop),
     swipe row on phones
   Everything animates transform/opacity only and pauses when off screen.
   ===================================================================== */
(function () {
  'use strict';

  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  root.classList.add('motion-on');

  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };

  /* ---------------- Smooth scroll ---------------- */
  var lenis = null;
  if (!reduce && window.Lenis) {
    lenis = new window.Lenis({ lerp: 0.1, smoothWheel: true, anchors: { offset: -80 } });
    var raf = function (time) { lenis.raf(time); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
    window.hxLenis = lenis;
  }

  /* ---------------- Grain + progress line ---------------- */
  var grain = document.createElement('div');
  grain.className = 'hx-grain';
  grain.setAttribute('aria-hidden', 'true');
  var bar = document.createElement('div');
  bar.className = 'hx-progress';
  bar.setAttribute('aria-hidden', 'true');
  document.body.appendChild(grain);
  document.body.appendChild(bar);

  /* ---------------- Scroll reveals ---------------- */
  var REVEAL = [
    '.section-title', '.portfolio_filter', '.portfolio-grid',
    '.lia-head', '.hx-marquee__label',
    'section h2', 'section h3', 'section h4', 'section p', 'section img', 'section form',
    '.feature_area h2', '.testimonial_area h2', '.contact h1', '.contact h2', '.contact form',
    '.single_footer', '.footer_logo', '.social_profile',
    '.about_area h2', '.about_area p', '.about_area img',
    '.service_area h2', '.service_area h3', '.service_area p', '.service_area img',
    '.single_service', '.single_feature'
  ].join(',');
  var SKIP = '.hx, header, .site-navbar, .site-mobile-menu, .wow, .mix, .lia, [class*="elfsight"], .hx-marquee__row, [data-no-reveal], .visually-hidden, script, style';

  var revealEls = [];
  document.querySelectorAll(REVEAL).forEach(function (el) {
    if (el.closest(SKIP)) return;
    if (el.parentElement && el.parentElement.closest('[data-reveal]')) return;
    if (el.offsetHeight > window.innerHeight * 1.6) return; // huge blocks just show
    if (!el.hasAttribute('data-reveal')) el.setAttribute('data-reveal', '');
    revealEls.push(el);
  });
  // Contact heading grows in, like a closing statement
  document.querySelectorAll('.contact .section-title-white').forEach(function (h) { h.setAttribute('data-reveal', 'scale'); });

  // Stagger siblings that share a parent
  var counts = new Map();
  revealEls.forEach(function (el) {
    var p = el.parentElement;
    var i = counts.get(p) || 0;
    counts.set(p, i + 1);
    el.style.setProperty('--reveal-delay', Math.min(i * 0.07, 0.42) + 's');
  });

  if (reduce || !('IntersectionObserver' in window)) {
    revealEls.forEach(function (el) { el.classList.add('is-in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        // Show if on screen, or if it is already above us (page opened mid-way)
        if (e.isIntersecting || e.boundingClientRect.top < 0) {
          e.target.classList.add('is-in');
          io.unobserve(e.target);
        }
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.08 });
    revealEls.forEach(function (el) { io.observe(el); });
  }

  /* ---------------- Hero: wall of work ---------------- */
  var hero = document.querySelector('.hx');
  if (hero) {
    requestAnimationFrame(function () { hero.classList.add('is-ready'); });
    var canvas = hero.querySelector('.hx__wall');
    if (canvas && canvas.getContext) heroWall(hero, canvas);
  }

  function heroWall(hero, canvas) {
    var ctx = canvas.getContext('2d');
    var count = parseInt(canvas.getAttribute('data-count'), 10) || 18;
    var base = canvas.getAttribute('data-path') || 'assets/img/wall/';
    var COLS = 12;
    // Rows are built in resize(): enough to fill the screen, an odd number so one sits in the middle.
    // Rows further from the middle drift slower, react less and look smaller and dimmer.
    var ROWS = 5, MID = 2, SPEED = [], DEPTH = [], SIZE = [], ALPHA = [], ORDER = [];
    var W = 0, H = 0, dpr = 1, cw = 200, ch = 142, gap = 40, span = 0;
    var cards = [];   // offscreen bitmaps (or null while loading)
    var offset = [];
    var vel = 0, dragging = false, lastX = 0;
    var mouse = { x: 0, y: 0 }, cam = { x: 0, y: 0 };
    var t = 0, last = 0, running = false, visible = true;

    for (var i = 0; i < count; i++) loadCard(i);

    function loadCard(i) {
      cards[i] = null;
      var img = new Image();
      img.decoding = 'async';
      img.onload = function () { cards[i] = makeCard(img); if (!running) draw(); };
      img.src = base + (i < 9 ? '0' : '') + (i + 1) + '.jpg';
    }

    // Pre-render each card once: rounded corners, thin border, gentle shade
    function makeCard(img) {
      var c = document.createElement('canvas');
      c.width = 480; c.height = 340;
      var g = c.getContext('2d');
      roundRect(g, 0, 0, 480, 340, 22);
      g.save(); g.clip();
      g.drawImage(img, 0, 0, 480, 340);
      g.fillStyle = 'rgba(7,11,24,0.18)';
      g.fillRect(0, 0, 480, 340);
      g.restore();
      g.lineWidth = 2;
      g.strokeStyle = 'rgba(255,255,255,0.14)';
      roundRect(g, 1, 1, 478, 338, 21);
      g.stroke();
      return c;
    }

    function roundRect(g, x, y, w, h, r) {
      g.beginPath();
      g.moveTo(x + r, y);
      g.arcTo(x + w, y, x + w, y + h, r);
      g.arcTo(x + w, y + h, x, y + h, r);
      g.arcTo(x, y + h, x, y, r);
      g.arcTo(x, y, x + w, y, r);
      g.closePath();
    }

    function resize() {
      var r = hero.getBoundingClientRect();
      W = r.width; H = r.height;
      dpr = Math.min(window.devicePixelRatio || 1, W < 768 ? 1 : 1.5);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      cw = clamp(W * 0.16, 130, 270);
      ch = cw * (340 / 480);
      gap = cw * 0.2;
      span = COLS * (cw + gap);
      var rows = Math.max(5, Math.ceil(H / (ch * 1.24)) + 2);
      if (rows % 2 === 0) rows++;
      ROWS = rows; MID = (rows - 1) / 2;
      SPEED = []; DEPTH = []; SIZE = []; ALPHA = []; ORDER = [];
      for (var r = 0; r < rows; r++) {
        var far = Math.abs(r - MID);
        DEPTH[r] = Math.max(0.45, 1 - 0.18 * far);
        SPEED[r] = 0.42 * DEPTH[r];
        SIZE[r] = Math.max(0.78, 1 - 0.07 * far);
        ALPHA[r] = Math.max(0.5, 1 - 0.19 * far);
        if (offset[r] === undefined) offset[r] = r * 137;
        ORDER.push(r);
      }
      ORDER.sort(function (a, b) { return Math.abs(b - MID) - Math.abs(a - MID); });
      draw();
    }

    function draw() {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      var rowStep = ch + ch * 0.24;
      for (var o = 0; o < ROWS; o++) {
        var r = ORDER[o];
        var d = DEPTH[r];
        var rowY = (r - MID) * rowStep;
        for (var c = 0; c < COLS; c++) {
          var bx = c * (cw + gap) + (r % 2 ? (cw + gap) / 2 : 0) + offset[r];
          var x = ((bx % span) + span) % span - span / 2;
          var phase = r * 7.3 + c * 2.9;
          var y = rowY + Math.sin(t * 0.25 + phase) * ch * 0.05;
          var sx = x - cam.x * 60 * d;
          var sy = y - cam.y * 30 * d;
          // Barrel "lens" curve: edges shrink and bend toward the centre
          var nx = sx / (W * 0.62), ny = sy / (H * 0.66);
          var r2 = nx * nx + ny * ny;
          var k = Math.max(0.42, 1 - 0.3 * r2);
          var s = SIZE[r] * k;
          var w = cw * s, h = ch * s;
          var px = W / 2 + sx * k, py = H / 2 + sy * k;
          if (px + w / 2 < 0 || px - w / 2 > W || py + h / 2 < 0 || py - h / 2 > H) continue;
          ctx.globalAlpha = clamp(1 - 0.5 * r2, 0.12, 1) * ALPHA[r];
          var card = cards[(r * 5 + c) % count];
          if (card) {
            ctx.drawImage(card, px - w / 2, py - h / 2, w, h);
          } else {
            ctx.fillStyle = '#111a30';
            roundRect(ctx, px - w / 2, py - h / 2, w, h, 12);
            ctx.fill();
          }
        }
      }
      ctx.globalAlpha = 1;
    }

    function frame(now) {
      if (!running) return;
      var dt = last ? Math.min(2.5, (now - last) / 16.67) : 1;
      last = now;
      t += 0.016 * dt;
      if (!dragging) vel *= Math.pow(0.95, dt);
      for (var r = 0; r < ROWS; r++) {
        offset[r] += vel * DEPTH[r] * dt;
        if (!dragging && Math.abs(vel) < 0.3) offset[r] -= SPEED[r] * dt;
      }
      cam.x += (mouse.x - cam.x) * 0.035 * dt;
      cam.y += (mouse.y - cam.y) * 0.035 * dt;
      draw();
      requestAnimationFrame(frame);
    }

    function start() {
      if (running || reduce || !visible || document.hidden) return;
      running = true; last = 0;
      requestAnimationFrame(frame);
    }
    function stop() { running = false; }

    // Drag to throw the wall
    canvas.addEventListener('pointerdown', function (e) {
      dragging = true; lastX = e.clientX; vel = 0;
      canvas.classList.add('is-grabbing');
      try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
    });
    canvas.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      var dx = e.clientX - lastX; lastX = e.clientX;
      vel = 0.6 * vel + dx * 0.9;
      if (reduce) { for (var r = 0; r < ROWS; r++) offset[r] += dx * DEPTH[r]; draw(); }
    });
    var release = function () { dragging = false; canvas.classList.remove('is-grabbing'); };
    canvas.addEventListener('pointerup', release);
    canvas.addEventListener('pointercancel', release);
    canvas.addEventListener('lostpointercapture', release);

    // Camera follows the mouse a little (desktop only)
    if (finePointer) {
      window.addEventListener('pointermove', function (e) {
        mouse.x = (e.clientX / window.innerWidth - 0.5) * 2;
        mouse.y = (e.clientY / window.innerHeight - 0.5) * 2;
      }, { passive: true });
    }

    // Only animate while the hero is on screen and the tab is open
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) {
        visible = en[0].isIntersecting;
        visible ? start() : stop();
      }).observe(hero);
    }
    document.addEventListener('visibilitychange', function () { document.hidden ? stop() : start(); });
    var rt;
    window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(resize, 120); });

    resize();
    start();
  }

  /* ---------------- Pinned event slideshow ---------------- */
  var lia = document.querySelector('.lia');
  var pin = null;
  if (lia) {
    var items = Array.prototype.slice.call(lia.querySelectorAll('.lia-item'));
    var wide = window.matchMedia('(min-width: 992px)').matches;
    if (items.length > 1 && wide && !reduce) {
      pin = setupPinned(lia, items);
    } else {
      lia.classList.add('lia--swipe');
    }
  }

  function setupPinned(section, items) {
    var n = items.length;
    section.classList.add('lia--pinned');
    section.style.height = (100 + (n - 1) * 75) + 'vh';

    var head = section.querySelector('.lia-head');
    var countEl = document.createElement('span');
    countEl.className = 'lia__count';
    head.appendChild(countEl);

    var foot = document.createElement('div');
    foot.className = 'lia__foot';
    var dots = document.createElement('div');
    dots.className = 'lia__dots';
    var track = document.createElement('div');
    track.className = 'lia__bar';
    var fill = document.createElement('i');
    track.appendChild(fill);
    foot.appendChild(dots);
    foot.appendChild(track);
    section.querySelector('.lia-wrap').appendChild(foot);

    items.forEach(function (item, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', 'Show photo ' + (i + 1) + ' of ' + n);
      b.addEventListener('click', function () {
        var top = section.getBoundingClientRect().top + window.scrollY;
        var target = top + ((i + 0.5) / n) * (section.offsetHeight - window.innerHeight);
        lenis ? lenis.scrollTo(target, { duration: 1.1 }) : window.scrollTo({ top: target, behavior: 'smooth' });
      });
      dots.appendChild(b);
    });
    var dotEls = dots.children;
    var active = -1;
    var pad = function (v) { return (v < 10 ? '0' : '') + v; };

    function update() {
      var r = section.getBoundingClientRect();
      var total = section.offsetHeight - window.innerHeight;
      var p = clamp(-r.top / total, 0, 1);
      var idx = Math.min(n - 1, Math.floor(p * n));
      fill.style.transform = 'scaleX(' + p.toFixed(4) + ')';
      if (idx !== active) {
        active = idx;
        items.forEach(function (it, i) {
          it.classList.toggle('is-active', i === idx);
          it.classList.toggle('is-past', i < idx);
        });
        for (var i = 0; i < dotEls.length; i++) dotEls[i].classList.toggle('is-active', i === idx);
        countEl.innerHTML = '<b>' + pad(idx + 1) + '</b> / ' + pad(n);
      }
    }
    update();
    return { update: update };
  }

  /* ---------------- One scroll loop for progress + pin ---------------- */
  var target = 0, shown = 0, ticking = false;
  function measure() {
    var max = document.documentElement.scrollHeight - window.innerHeight;
    target = max > 0 ? window.scrollY / max : 0;
  }
  function tick() {
    // Spring-like smoothing so the line trails the scroll softly
    shown += (target - shown) * (reduce ? 1 : 0.14);
    bar.style.transform = 'scaleX(' + shown.toFixed(4) + ')';
    if (pin) pin.update();
    if (Math.abs(target - shown) > 0.0005) requestAnimationFrame(tick);
    else ticking = false;
  }
  function onScroll() {
    measure();
    if (pin) pin.update();
    if (!ticking) { ticking = true; requestAnimationFrame(tick); }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();
})();
