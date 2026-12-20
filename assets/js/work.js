/* Hamza's Official: work filter + viewer (images and muted video).
   Every card is a plain link to the full-size file, so the page works without JS.
   - [data-pf-set]  a group of cards that the viewer steps through together
   - [data-filter-bar] button[data-filter]  shows only items whose data-cat matches ("all" shows all)
*/
(function () {
  'use strict';
  var CARD = '.pf-card, .wk-card';
  var cards = document.querySelectorAll('[data-pf-set] ' + CARD.split(', ').join(', [data-pf-set] '));
  if (!cards.length) return;

  /* ---------- Filter ---------- */
  var bar = document.querySelector('[data-filter-bar]');
  if (bar) {
    var buttons = bar.querySelectorAll('button[data-filter]');
    var items = document.querySelectorAll('[data-filter-scope] [data-cat]');
    var status = bar.querySelector('[data-filter-status]');
    var apply = function (cat, btn) {
      buttons.forEach(function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
      items.forEach(function (el) { el.hidden = !(cat === 'all' || el.getAttribute('data-cat') === cat); });
      if (status) status.textContent = btn.getAttribute('data-label') || '';
    };
    /* "See all in the archive" links narrow the archive, then jump to it */
    document.querySelectorAll('[data-show]').forEach(function (link) {
      link.addEventListener('click', function () {
        var btn = bar.querySelector('button[data-filter="' + link.getAttribute('data-show') + '"]');
        if (btn) apply(btn.getAttribute('data-filter'), btn);
      });
    });
    buttons.forEach(function (b) {
      b.addEventListener('click', function () {
        apply(b.getAttribute('data-filter'), b);
        var target = document.querySelector('[data-filter-scope]');
        var top = target.getBoundingClientRect().top + window.scrollY - 150;
        if (Math.abs(window.scrollY - top) > 60) {
          window.hxLenis ? window.hxLenis.scrollTo(top, { duration: .9 }) : window.scrollTo({ top: top, behavior: 'smooth' });
        }
      });
    });
  }

  /* ---------- Viewer ---------- */
  var box = document.createElement('div');
  box.className = 'pf-lightbox';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  box.setAttribute('aria-label', 'Work viewer');
  box.innerHTML =
    '<div class="pf-lightbox__stage"></div>' +
    '<button type="button" class="pf-lightbox__close" aria-label="Close viewer">×</button>' +
    '<button type="button" class="pf-lightbox__prev" aria-label="Previous piece">‹</button>' +
    '<button type="button" class="pf-lightbox__next" aria-label="Next piece">›</button>' +
    '<span class="pf-lightbox__count" aria-live="polite"></span>';
  document.body.appendChild(box);
  var stage = box.querySelector('.pf-lightbox__stage');
  var count = box.querySelector('.pf-lightbox__count');
  var list = [], index = 0, opener = null;

  function shown(el) {
    for (var n = el; n && n !== document.body; n = n.parentElement) { if (n.hidden) return false; }
    return true;
  }
  function show(i) {
    index = (i + list.length) % list.length;
    var card = list[index];
    var href = card.getAttribute('href');
    var alt = (card.querySelector('img') || {}).alt || '';
    stage.innerHTML = '';
    if (card.hasAttribute('data-video')) {
      var v = document.createElement('video');
      v.src = href; v.controls = true; v.muted = true; v.playsInline = true; v.autoplay = true; // never starts with sound
      v.poster = card.getAttribute('data-poster') || '';
      v.setAttribute('aria-label', alt);
      stage.appendChild(v);
    } else {
      var img = document.createElement('img');
      img.src = href; img.alt = alt;
      stage.appendChild(img);
    }
    count.textContent = (index + 1) + ' / ' + list.length;
  }
  function open(card) {
    var set = card.closest('[data-pf-set]');
    list = Array.prototype.filter.call(set.querySelectorAll(CARD), shown);
    opener = card;
    box.classList.add('is-open');
    document.documentElement.style.overflow = 'hidden';
    if (window.hxLenis) window.hxLenis.stop();
    show(Math.max(0, list.indexOf(card)));
    box.querySelector('.pf-lightbox__close').focus();
  }
  function close() {
    box.classList.remove('is-open');
    stage.innerHTML = '';
    document.documentElement.style.overflow = '';
    if (window.hxLenis) window.hxLenis.start();
    if (opener) opener.focus();
  }
  cards.forEach(function (c) {
    c.addEventListener('click', function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;
      e.preventDefault();
      open(c);
    });
  });
  box.querySelector('.pf-lightbox__close').addEventListener('click', close);
  box.querySelector('.pf-lightbox__prev').addEventListener('click', function () { show(index - 1); });
  box.querySelector('.pf-lightbox__next').addEventListener('click', function () { show(index + 1); });
  box.addEventListener('click', function (e) { if (e.target === box) close(); });
  document.addEventListener('keydown', function (e) {
    if (!box.classList.contains('is-open')) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowRight') show(index + 1);
    else if (e.key === 'ArrowLeft') show(index - 1);
    else if (e.key === 'Tab') {
      var f = box.querySelectorAll('button, video');
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
})();
