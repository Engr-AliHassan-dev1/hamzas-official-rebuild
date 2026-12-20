/* Hamza's Official, luxury edition: smooth scroll, header, menu, hero wall,
   heading and image reveals, service preview. Everything rests under reduced motion. */
(function () {
  'use strict';
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  /* ---------- Smooth scroll ---------- */
  var lenis = null;
  if (!reduce && window.Lenis) {
    lenis = new window.Lenis({ duration: 1.25, easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); }, anchors: { offset: -80 } });
    window.hxLenis = lenis;
    (function raf(t) { lenis.raf(t); requestAnimationFrame(raf); })(performance.now());
  }

  /* ---------- Header: solid after the hero starts, hides on the way down ---------- */
  var header = document.querySelector('[data-header]');
  var lastY = 0;
  function onScroll() {
    var y = window.scrollY;
    header.classList.toggle('is-scrolled', y > 40);
    var drawerOpen = btn && btn.getAttribute('aria-expanded') === 'true';
    header.classList.toggle('is-hidden', !drawerOpen && y > 600 && y > lastY + 4);
    if (y < lastY - 4 || y < 600) header.classList.remove('is-hidden');
    lastY = y;
  }

  /* ---------- Mobile menu ---------- */
  var btn = document.querySelector('[data-menu-btn]');
  var drawer = document.querySelector('[data-drawer]');
  function setMenu(open) {
    btn.setAttribute('aria-expanded', String(open));
    btn.querySelector('.lx-menu-btn__label').textContent = open ? 'Close' : 'Menu';
    if (open) { drawer.hidden = false; requestAnimationFrame(function () { drawer.classList.add('is-open'); }); }
    else { drawer.classList.remove('is-open'); drawer.hidden = true; }
    root.style.overflow = open ? 'hidden' : '';
    if (lenis) open ? lenis.stop() : lenis.start();
    header.classList.remove('is-hidden');
    header.classList.toggle('is-scrolled', open || window.scrollY > 40);
  }
  if (btn && drawer) {
    btn.addEventListener('click', function () { setMenu(btn.getAttribute('aria-expanded') !== 'true'); });
    drawer.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') { setMenu(false); btn.focus(); } });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Hero entrance (once, on load) ---------- */
  var hero = document.querySelector('.lx-hero');

  /* ---------- Reveals: headings rise, images unmask, once ---------- */
  var revealables = document.querySelectorAll('[data-rise], .lx-piece, .lx-person, .svc-work__grid .wk-card, .pg-hero__figure .wk-card');
  if (reduce || !('IntersectionObserver' in window)) {
    revealables.forEach(function (el) { el.classList.add('is-in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -12% 0px' });
    revealables.forEach(function (el) { io.observe(el); });
  }

  /* ---------- Services: a picture of the work follows the pointer ---------- */
  var preview = document.querySelector('[data-preview-box]');
  var list = document.querySelector('[data-preview-list]');
  if (preview && list && finePointer && !reduce) {
    var pimg = preview.querySelector('img');
    var px = 0, py = 0, tx = 0, ty = 0, on = false, raf = 0;
    var follow = function () {
      px += (tx - px) * 0.14; py += (ty - py) * 0.14;
      preview.style.transform = 'translate3d(' + px + 'px,' + py + 'px,0) translate(-50%,-50%) scale(' + (on ? 1 : .9) + ')';
      if (on || Math.abs(tx - px) > .5) raf = requestAnimationFrame(follow); else raf = 0;
    };
    list.querySelectorAll('a[data-preview]').forEach(function (a) {
      var src = a.getAttribute('data-preview');
      a.addEventListener('pointerenter', function (e) {
        if (pimg.getAttribute('src') !== src) pimg.src = src;
        if (!on) { px = tx = e.clientX + 60; py = ty = e.clientY; }
        on = true; preview.classList.add('is-on');
        if (!raf) raf = requestAnimationFrame(follow);
      });
    });
    var warmed = false;
    list.addEventListener('pointerenter', function () {
      if (warmed) return; warmed = true;
      list.querySelectorAll('a[data-preview]').forEach(function (a) { var im = new Image(); im.src = a.getAttribute('data-preview'); });
    });
    list.addEventListener('pointermove', function (e) { tx = e.clientX + 190; ty = e.clientY; });
    list.addEventListener('pointerleave', function () { on = false; preview.classList.remove('is-on'); });
  }

  /* ---------- Hero wall of real work (Canvas 2D) ---------- */
  var canvas = document.querySelector('.lx-hero__wall');
  var paused = false, wall = null;
  if (hero && canvas && canvas.getContext) wall = heroWall(hero, canvas);

  /* ---------- Pause motion (WCAG 2.2.2): stops the wall and the platforms strip ---------- */
  var pauseBtn = document.querySelector('[data-pause]');
  if (pauseBtn) {
    pauseBtn.addEventListener('click', function () {
      paused = !paused;
      pauseBtn.setAttribute('aria-pressed', String(paused));
      pauseBtn.querySelector('[data-pause-label]').textContent = paused ? 'Play motion' : 'Pause motion';
      document.body.classList.toggle('is-paused', paused);
      if (wall) paused ? wall.stop() : wall.start();
    });
  }

  /* ---------- Main buttons lean a few pixels toward the pointer (desktop only) ---------- */
  if (finePointer && !reduce) {
    document.querySelectorAll('.lx-btn--solid').forEach(function (b) {
      b.addEventListener('pointermove', function (e) {
        var r = b.getBoundingClientRect();
        var x = ((e.clientX - r.left) / r.width - 0.5) * 8;
        var y = ((e.clientY - r.top) / r.height - 0.5) * 6;
        b.style.translate = x.toFixed(1) + 'px ' + y.toFixed(1) + 'px';
      });
      b.addEventListener('pointerleave', function () { b.style.translate = ''; });
    });
  }

  function heroWall(hero, canvas) {
    var ctx = canvas.getContext('2d');
    var count = parseInt(canvas.getAttribute('data-count'), 10) || 18;
    var base = canvas.getAttribute('data-path') || 'assets/img/wall/';
    var COLS = 12, ROWS = 5, MID = 2, SPEED = [], DEPTH = [], SIZE = [], ALPHA = [], ORDER = [];
    var W = 0, H = 0, dpr = 1, cw = 200, ch = 142, gap = 40, span = 0;
    var cards = [], offset = [], loaded = 0;
    var vel = 0, dragging = false, lastX = 0;
    var mouse = { x: 0, y: 0 }, cam = { x: 0, y: 0 };
    var t = 0, last = 0, running = false, visible = true;

    for (var i = 0; i < count; i++) loadCard(i);
    function loadCard(i) {
      cards[i] = null;
      var img = new Image();
      img.decoding = 'async';
      img.onload = function () {
        cards[i] = makeCard(img);
        if (++loaded >= Math.min(8, count)) canvas.classList.add('is-ready');
        if (!running) draw();
      };
      img.src = base + (i < 9 ? '0' : '') + (i + 1) + '.jpg';
    }
    // Quiet, nearly monochrome cards with a hairline edge
    function makeCard(img) {
      var c = document.createElement('canvas');
      c.width = 480; c.height = 340;
      var g = c.getContext('2d');
      if ('filter' in g) g.filter = 'grayscale(0.75) contrast(1.05) brightness(0.8)';
      g.drawImage(img, 0, 0, 480, 340);
      g.filter = 'none';
      g.fillStyle = 'rgba(12, 24, 53,0.24)';
      g.fillRect(0, 0, 480, 340);
      g.lineWidth = 2;
      g.strokeStyle = 'rgba(228, 122, 50,0.20)';
      g.strokeRect(1, 1, 478, 338);
      return c;
    }
    function resize() {
      var r = hero.getBoundingClientRect();
      W = r.width; H = r.height;
      dpr = Math.min(window.devicePixelRatio || 1, W < 768 ? 1 : 1.5);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      cw = clamp(W * 0.15, 120, 250);
      ch = cw * (340 / 480);
      gap = cw * 0.24;
      span = COLS * (cw + gap);
      var rows = Math.max(5, Math.ceil(H / (ch * 1.3)) + 2);
      if (rows % 2 === 0) rows++;
      ROWS = rows; MID = (rows - 1) / 2;
      SPEED = []; DEPTH = []; SIZE = []; ALPHA = []; ORDER = [];
      for (var k = 0; k < rows; k++) {
        var far = Math.abs(k - MID);
        DEPTH[k] = Math.max(0.45, 1 - 0.18 * far);
        SPEED[k] = 0.28 * DEPTH[k];
        SIZE[k] = Math.max(0.78, 1 - 0.07 * far);
        ALPHA[k] = Math.max(0.45, 1 - 0.2 * far);
        if (offset[k] === undefined) offset[k] = k * 137;
        ORDER.push(k);
      }
      ORDER.sort(function (a, b) { return Math.abs(b - MID) - Math.abs(a - MID); });
      draw();
    }
    function draw() {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      var rowStep = ch * 1.3;
      for (var o = 0; o < ROWS; o++) {
        var r = ORDER[o], d = DEPTH[r], rowY = (r - MID) * rowStep;
        for (var c = 0; c < COLS; c++) {
          var bx = c * (cw + gap) + (r % 2 ? (cw + gap) / 2 : 0) + offset[r];
          var x = ((bx % span) + span) % span - span / 2;
          var y = rowY + Math.sin(t * 0.2 + r * 7.3 + c * 2.9) * ch * 0.04;
          var sx = x - cam.x * 50 * d, sy = y - cam.y * 24 * d;
          var nx = sx / (W * 0.62), ny = sy / (H * 0.66), r2 = nx * nx + ny * ny;
          var k = Math.max(0.42, 1 - 0.3 * r2), s = SIZE[r] * k;
          var w = cw * s, h = ch * s, px = W / 2 + sx * k, py = H / 2 + sy * k;
          if (px + w / 2 < 0 || px - w / 2 > W || py + h / 2 < 0 || py - h / 2 > H) continue;
          ctx.globalAlpha = clamp(1 - 0.5 * r2, 0.12, 1) * ALPHA[r];
          var card = cards[(r * 5 + c) % count];
          if (card) ctx.drawImage(card, px - w / 2, py - h / 2, w, h);
        }
      }
      ctx.globalAlpha = 1;
    }
    function frame(now) {
      if (!running) return;
      var dt = last ? Math.min(2.5, (now - last) / 16.67) : 1;
      last = now; t += 0.016 * dt;
      if (!dragging) vel *= Math.pow(0.95, dt);
      for (var r = 0; r < ROWS; r++) {
        offset[r] += vel * DEPTH[r] * dt;
        if (!dragging && Math.abs(vel) < 0.3) offset[r] -= SPEED[r] * dt;
      }
      cam.x += (mouse.x - cam.x) * 0.03 * dt;
      cam.y += (mouse.y - cam.y) * 0.03 * dt;
      draw();
      requestAnimationFrame(frame);
    }
    function start() { if (running || reduce || paused || !visible || document.hidden) return; running = true; last = 0; requestAnimationFrame(frame); }
    function stop() { running = false; }

    canvas.addEventListener('pointerdown', function (e) {
      dragging = true; lastX = e.clientX; vel = 0; canvas.classList.add('is-grabbing');
      try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
    });
    canvas.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      var dx = e.clientX - lastX; lastX = e.clientX;
      vel = 0.6 * vel + dx * 0.9;
      if (reduce) { for (var r = 0; r < ROWS; r++) offset[r] += dx * DEPTH[r]; draw(); }
    });
    var release = function () { dragging = false; canvas.classList.remove('is-grabbing'); };
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (ev) { canvas.addEventListener(ev, release); });
    if (finePointer) {
      window.addEventListener('pointermove', function (e) {
        mouse.x = (e.clientX / window.innerWidth - 0.5) * 2;
        mouse.y = (e.clientY / window.innerHeight - 0.5) * 2;
      }, { passive: true });
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { visible = en[0].isIntersecting; visible ? start() : stop(); }).observe(hero);
    }
    document.addEventListener('visibilitychange', function () { document.hidden ? stop() : start(); });
    var rt;
    window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(resize, 120); });
    resize();
    start();
    return { start: start, stop: stop };
  }
})();

/* Chat widget skin: the Elfsight chatbot draws inside open shadow roots.
   Hide its pop-up greeting bubbles (the chat still opens from the button, and
   the same greeting and quick replies show inside the chat window) and recolour
   the yellow launcher to the site's copper. The widget itself is not changed. */
(function () {
  var css =
    '.es-floating-panel-container[class*="widget-welcome-window"]{display:none!important}' +
    '.es-button-base-container[aria-label="Open chatbot window"],.es-button-base-container[aria-label="Close chatbot window"]{background:#c4521b!important;box-shadow:0 14px 30px -12px rgba(0,0,0,.7),0 0 0 1px rgba(244, 238, 223,.14)!important;transition:transform .5s cubic-bezier(.22,1,.36,1),background .3s!important}' +
    '.es-button-base-container[aria-label="Open chatbot window"]:hover{background:#e47a32!important;transform:translateY(-2px)}' +
    '.es-button-base-container[aria-label="Open chatbot window"]:active{transform:scale(.96)}' +
    '[class*="bubble-badge__Container"]{background:#f4eedf!important;color:#070c1a!important}' +
    '.es-quick-reply-button{background:#c4521b!important;color:#fff!important}' +
    '.es-quick-reply-button:hover{background:#a8441a!important}' +
    '.es-interaction-field-container{border-color:#c4521b!important}';
  var done = 0, tries = 0;
  function skin() {
    var hosts = document.querySelectorAll('[class*="elfsight-app"], [class*="ElfsightPortalNest"] > *');
    for (var i = 0; i < hosts.length; i++) {
      var r = hosts[i].shadowRoot;
      if (!r || r.__hxSkin) continue;
      var s = document.createElement('style');
      s.textContent = css;
      r.appendChild(s);
      r.__hxSkin = true;
      done++;
    }
    if (++tries < 120) setTimeout(skin, done < 3 ? 250 : 1000);
  }
  if (document.querySelector('[class*="elfsight-app"]')) skin();
})();

/* Contact form: friendly messages under each field, and a sending state.
   The form still posts straight to Netlify Forms (no script needed to send). */
(function () {
  var form = document.getElementById('contact-form');
  if (!form) return;
  form.setAttribute('novalidate', '');
  var msgs = {
    name: 'Please tell us your name.',
    email: 'Please enter an email address we can reply to, like name@example.com.',
    service: 'Please choose the service you need.',
    subject: 'Please add a short subject.',
    message: 'Please write a little about your project (at least 10 characters).'
  };
  function note(field, text) {
    var id = field.id + '-err', el = document.getElementById(id);
    if (!text) { if (el) el.remove(); field.removeAttribute('aria-invalid'); field.removeAttribute('aria-describedby'); return; }
    if (!el) { el = document.createElement('p'); el.id = id; el.className = 'hx-field-err'; field.insertAdjacentElement('afterend', el); }
    el.textContent = text; field.setAttribute('aria-invalid', 'true'); field.setAttribute('aria-describedby', id);
  }
  function check(field) { note(field, field.checkValidity() ? '' : (msgs[field.name] || field.validationMessage)); return field.checkValidity(); }
  var fields = form.querySelectorAll('input:not([type=hidden]):not([name=bot-field]), select, textarea');
  fields.forEach(function (f) {
    f.addEventListener('blur', function () { if (f.value) check(f); });
    f.addEventListener('input', function () { if (f.getAttribute('aria-invalid')) check(f); });
    f.addEventListener('change', function () { if (f.getAttribute('aria-invalid')) check(f); });
  });
  form.addEventListener('submit', function (e) {
    var first = null;
    fields.forEach(function (f) { if (!check(f) && !first) first = f; });
    if (first) { e.preventDefault(); first.focus(); return; }
    var btn = form.querySelector('[type=submit]');
    if (btn) { btn.disabled = true; btn.classList.add('is-sending'); btn.setAttribute('aria-busy', 'true'); var t = btn.querySelector('.hx-roll') || btn; t.dataset.label = t.textContent; t.textContent = 'Sending…'; }
  });
  addEventListener('pageshow', function () { var btn = form.querySelector('[type=submit]'); if (btn && btn.disabled) { btn.disabled = false; btn.classList.remove('is-sending'); btn.removeAttribute('aria-busy'); var t = btn.querySelector('.hx-roll') || btn; if (t.dataset.label) t.textContent = t.dataset.label; } });
})();
