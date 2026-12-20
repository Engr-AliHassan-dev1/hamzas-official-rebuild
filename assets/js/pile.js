/* Hamza's Official: the copper panel of services on the home page.
   The tags drop into a heap when the panel comes into view and can be dragged (mouse/trackpad).
   Without JavaScript, or with reduced motion, they sit as a still heap made in CSS. */
(function () {
  'use strict';
  var pile = document.querySelector('[data-pile]');
  if (!pile || !('IntersectionObserver' in window) || !pile.animate) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var tags = [].slice.call(pile.querySelectorAll('.lx-tag'));

  /* Touch screens: no dragging, so the tags drop into the tidy CSS arrangement where every word stays readable. */
  if (!finePointer) {
    tags.forEach(function (el) { el.style.transform = 'translateY(' + -(el.offsetTop + el.offsetHeight + 30) + 'px)'; });
    var tio = new IntersectionObserver(function (en) {
      if (!en[0].isIntersecting) return;
      tio.disconnect();
      tags.forEach(function (el, i) {
        var from = el.style.transform; el.style.transform = '';
        el.animate([{ transform: from }, { transform: 'none' }], { duration: 650 + Math.random() * 300, delay: i * 45, easing: 'cubic-bezier(.5, 0, .75, 1)', fill: 'backwards' });
      });
    }, { threshold: 0.35 });
    tio.observe(pile);
    return;
  }
  var items = [], W = 0, H = 0, dropped = false, z = 1;

  function put(s) { s.el.style.transform = 'translate(' + s.x + 'px,' + s.y + 'px) rotate(' + s.r + 'deg)'; }

  /* A heap: each tag lands where the heap is lowest among a few tries, resting a little into the ones below. */
  function heap() {
    W = pile.clientWidth; H = pile.clientHeight;
    var step = 6, cols = new Array(Math.ceil(W / step) + 1).fill(H);
    var order = items.slice().sort(function () { return Math.random() - 0.5; });
    order.forEach(function (s) {
      var best = null;
      for (var t = 0; t < 7; t++) {
        var x = Math.random() * Math.max(1, W - s.w), top = H;
        for (var c = Math.floor((x + s.w * 0.12) / step); c <= Math.floor((x + s.w * 0.88) / step); c++) top = Math.min(top, cols[c]);
        if (!best || top > best.top) best = { x: x, top: top };
      }
      var sink = best.top >= H ? 0 : s.h * 0.2;
      s.x = best.x; s.y = Math.max(4, best.top - s.h + sink);
      s.r = (Math.random() - 0.5) * (best.top >= H ? 14 : 30);
      for (var c2 = Math.floor((s.x + s.w * 0.1) / step); c2 <= Math.floor((s.x + s.w * 0.9) / step); c2++) cols[c2] = Math.min(cols[c2], s.y);
    });
  }

  function measure() {
    pile.classList.add('is-live');
    items = tags.map(function (el) { return { el: el, w: el.offsetWidth, h: el.offsetHeight, x: 0, y: 0, r: 0 }; });
  }

  function hideAbove() { items.forEach(function (s) { s.el.style.transform = 'translate(' + (Math.random() * (W - s.w)) + 'px,' + (-s.h - 30) + 'px)'; }); }

  function drop() {
    dropped = true;
    items.forEach(function (s, i) {
      var fromY = -s.h - 40 - Math.random() * H * 0.5;
      var dur = 620 + Math.sqrt(s.y - fromY) * 14;
      put(s);
      s.anim = s.el.animate([
        { transform: 'translate(' + s.x + 'px,' + fromY + 'px) rotate(' + (s.r * 0.3) + 'deg)' },
        { transform: 'translate(' + s.x + 'px,' + s.y + 'px) rotate(' + s.r + 'deg)' }
      ], { duration: dur, delay: i * 55, easing: 'cubic-bezier(.5, 0, .75, 1)', fill: 'backwards' });
    });
  }

  measure(); W = pile.clientWidth; H = pile.clientHeight; heap(); hideAbove();

  var io = new IntersectionObserver(function (en) {
    if (en[0].isIntersecting) { io.disconnect(); heap(); drop(); }
  }, { threshold: 0.35 });
  io.observe(pile);

  var rt;
  window.addEventListener('resize', function () {
    clearTimeout(rt);
    rt = setTimeout(function () {
      if (pile.clientWidth === W) return;
      measure(); heap();
      if (dropped) items.forEach(put); else hideAbove();
    }, 200);
  });

  /* Dragging: pick a tag up, let it go, it falls onto whatever is below it. */
  if (!finePointer) return;
  pile.classList.add('is-drag-ready');
  items.forEach(function (s) {
    s.el.addEventListener('pointerdown', function (e) {
      if (!dropped || e.button !== 0) return;
      var s2 = items.filter(function (o) { return o.el === s.el; })[0] || s;
      if (s2.anim && s2.anim.playState === 'running') return;
      e.preventDefault();
      s2.el.setPointerCapture(e.pointerId);
      s2.el.classList.add('is-drag'); s2.el.style.zIndex = ++z;
      var sx = e.clientX, sy = e.clientY, ox = s2.x, oy = s2.y;
      function move(ev) {
        s2.x = Math.min(W - s2.w, Math.max(0, ox + ev.clientX - sx));
        s2.y = Math.min(H - s2.h, Math.max(0, oy + ev.clientY - sy));
        put(s2);
      }
      function up() {
        s2.el.removeEventListener('pointermove', move);
        s2.el.removeEventListener('pointerup', up);
        s2.el.removeEventListener('pointercancel', up);
        s2.el.classList.remove('is-drag');
        var rest = H - s2.h;
        items.forEach(function (o) {
          if (o === s2) return;
          var overlap = o.x < s2.x + s2.w * 0.8 && o.x + o.w > s2.x + s2.w * 0.2;
          if (overlap && o.y >= s2.y + s2.h * 0.3) rest = Math.min(rest, o.y - s2.h + o.h * 0.2);
        });
        if (rest <= s2.y + 1) return;
        var from = s2.y; s2.y = rest; put(s2);
        s2.anim = s2.el.animate([
          { transform: 'translate(' + s2.x + 'px,' + from + 'px) rotate(' + s2.r + 'deg)' },
          { transform: 'translate(' + s2.x + 'px,' + rest + 'px) rotate(' + s2.r + 'deg)' }
        ], { duration: 180 + Math.sqrt(rest - from) * 22, easing: 'cubic-bezier(.5, 0, .75, 1)' });
      }
      s2.el.addEventListener('pointermove', move);
      s2.el.addEventListener('pointerup', up);
      s2.el.addEventListener('pointercancel', up);
    });
  });
})();
