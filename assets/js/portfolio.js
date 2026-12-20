/* Hamza's Official: portfolio filter + lightbox (images and videos).
   Cards are plain links to the full-size file, so everything still works without JS. */
(function () {
  'use strict';
  var root = document.querySelector('[data-pf]');
  if (!root) return;

  /* ---------- Filter ---------- */
  var buttons = root.querySelectorAll('.pf-filter button');
  var groups = root.querySelectorAll('.pf-group');
  var cards = root.querySelectorAll('.pf-card');
  function applyFilter(cat) {
    buttons.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-filter') === cat)); });
    if (groups.length) {
      groups.forEach(function (g) { g.hidden = !(cat === 'all' || g.getAttribute('data-cat') === cat); });
    } else {
      cards.forEach(function (c) { c.hidden = !(cat === 'all' || c.getAttribute('data-cat') === cat); });
    }
  }
  buttons.forEach(function (b) {
    b.addEventListener('click', function () {
      applyFilter(b.getAttribute('data-filter'));
      var top = root.querySelector('.pf-filter').getBoundingClientRect().top + window.scrollY - 120;
      if (window.scrollY > top + 40) {
        window.hxLenis ? window.hxLenis.scrollTo(top, { duration: .9 }) : window.scrollTo({ top: top, behavior: 'smooth' });
      }
    });
  });

  /* ---------- Lightbox ---------- */
  var box = document.createElement('div');
  box.className = 'pf-lightbox';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  box.setAttribute('aria-label', 'Portfolio viewer');
  box.innerHTML =
    '<div class="pf-lightbox__stage"></div>' +
    '<button type="button" class="pf-lightbox__close" aria-label="Close viewer">×</button>' +
    '<button type="button" class="pf-lightbox__prev" aria-label="Previous work">‹</button>' +
    '<button type="button" class="pf-lightbox__next" aria-label="Next work">›</button>' +
    '<span class="pf-lightbox__count" aria-live="polite"></span>';
  document.body.appendChild(box);
  var stage = box.querySelector('.pf-lightbox__stage');
  var count = box.querySelector('.pf-lightbox__count');
  var list = [], index = 0, opener = null;

  function visibleCards() {
    return Array.prototype.filter.call(cards, function (c) { return !c.hidden && !(c.closest('.pf-group') || {}).hidden; });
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
    list = visibleCards();
    opener = card;
    box.classList.add('is-open');
    document.documentElement.style.overflow = 'hidden';
    if (window.hxLenis) window.hxLenis.stop();
    show(list.indexOf(card));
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
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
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
