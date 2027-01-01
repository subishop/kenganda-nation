/* Kenganda Nation: intro, medallion, header, the line, reveals, tap decks, menu, form */
(function () {
  'use strict';
  window.knReady = true;
  var doc = document, root = doc.documentElement;
  var $ = function (s, c) { return (c || doc).querySelector(s); };
  var $$ = function (s, c) { return [].slice.call((c || doc).querySelectorAll(s)); };
  var fx = root.classList.contains('fx');
  var lite = root.classList.contains('lite');
  var phone = matchMedia('(max-width: 899px)');
  var hasIO = 'IntersectionObserver' in window;
  var medal = $('#medal'), hero = $('#home'), hdr = $('#hdr'), page = $('#page');
  var sections = $$('main > section');
  if (!hasIO) { root.classList.remove('fx', 'lite'); fx = lite = false; }

  /* ---------- numbers and partners from data/site.json ---------- */
  var data = fetch('data/site.json').then(function (r) { return r.json(); }).then(function (d) {
    $$('[data-stat]').forEach(function (el) { var s = d.stats[el.getAttribute('data-stat')]; if (s) el.textContent = s.value; });
    $$('[data-label]').forEach(function (el) { var s = d.stats[el.getAttribute('data-label')]; if (s) el.textContent = s.label; });
    var ul = $('#tiles'), total = Math.max(d.tiles || 0, d.partners.length);
    ul.textContent = '';
    for (var i = 0; i < total; i++) {
      var li = doc.createElement('li');
      li.className = 'tile rv' + (d.partners[i] ? ' real' : '');
      li.style.setProperty('--i', i + 1);
      if (d.partners[i]) li.textContent = d.partners[i]; else li.setAttribute('aria-hidden', 'true');
      ul.appendChild(li);
    }
  }).catch(function () { /* the figures already in the page stay */ });

  /* ---------- count up ---------- */
  function countUp(el) {
    if (el.knDone || !fx) return;
    el.knDone = true;
    var text = el.textContent, m = text.match(/^([\d,]*\.?\d+)(.*)$/);
    if (!m) return;
    var end = parseFloat(m[1].replace(/,/g, '')), dec = (m[1].split('.')[1] || '').length, t0;
    if (!end) return;
    requestAnimationFrame(function step(t) {
      t0 = t0 || t;
      var k = Math.min(1, (t - t0) / 1200), v = end * (1 - Math.pow(1 - k, 4));
      el.textContent = k < 1 ? v.toFixed(dec) + m[2] : text;
      if (k < 1) requestAnimationFrame(step);
    });
  }
  function open(sec) {
    if (sec.classList.contains('open')) return;
    sec.classList.add('open');
    data.then(function () { $$('[data-stat]', sec).forEach(countUp); });
  }

  /* ---------- opening animation, then the swing ---------- */
  function startSwing() {
    if (!fx) return;
    medal.classList.add('swinging');
  }
  function endIntro() {
    if (!root.classList.contains('intro')) return;
    root.classList.remove('intro');
    clearTimeout(introTimer);
    ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(function (e) { removeEventListener(e, endIntro); });
    startSwing();
    data.then(function () { $$('[data-stat]', hero).forEach(countUp); });
  }
  var introTimer;
  if (root.classList.contains('intro')) {
    try { sessionStorage.setItem('kn-intro', '1'); } catch (e) {}
    introTimer = setTimeout(endIntro, 2450);
    ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(function (e) { addEventListener(e, endIntro, { passive: true }); });
  } else {
    startSwing();
    data.then(function () { $$('[data-stat]', hero).forEach(countUp); });
  }

  /* pause what is off screen */
  if (hasIO && fx) {
    var pause = new IntersectionObserver(function (es) {
      es.forEach(function (e) { e.target.classList.toggle('off', !e.isIntersecting); });
    });
    pause.observe(medal); pause.observe($('#about'));
  }

  /* pointer lean, mouse only */
  if (fx && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    var tilt = $('.tilt'), tx = 0, ty = 0, cx = 0, cy = 0, leaning = false;
    var lean = function () {
      cx += (tx - cx) * .08; cy += (ty - cy) * .08;
      tilt.style.transform = 'rotateX(' + cy.toFixed(2) + 'deg) rotateY(' + cx.toFixed(2) + 'deg)';
      leaning = Math.abs(tx - cx) + Math.abs(ty - cy) > .05;
      if (leaning) requestAnimationFrame(lean);
    };
    var aim = function (x, y) { tx = x; ty = y; if (!leaning) { leaning = true; requestAnimationFrame(lean); } };
    hero.addEventListener('pointermove', function (e) {
      aim((e.clientX / innerWidth - .5) * 9, (.5 - e.clientY / innerHeight) * 7);
    }, { passive: true });
    hero.addEventListener('pointerleave', function () { aim(0, 0); });
  }

  /* ---------- the line ---------- */
  var line = $('#line'), track = $('.track', line), draw = $('.draw', line), tip = $('#tip');
  var samples = [], length = 0, cur = 0, marks = [], endY = 0;

  function build() {
    if (phone.matches) { samples = []; length = 0; return; }
    var W = page.clientWidth, H = page.offsetHeight, base = page.getBoundingClientRect();
    var gutter = Math.max(28, (W - 1180) / 4 + 14);
    var pts = $$('.mk', page).map(function (m) {
      var side = m.getAttribute('data-x');
      return { x: side === 'l' ? gutter : side === 'r' ? W - gutter : W / 2, y: m.getBoundingClientRect().top - base.top };
    });
    var x = pts[0].x, d = 'M' + x + ' ' + pts[0].y;
    pts.slice(1).forEach(function (p) {
      var dir = p.x > x ? 1 : p.x < x ? -1 : 0;
      if (dir) {
        var r = Math.min(26, Math.abs(p.x - x) / 2);
        d += ' V' + (p.y - r) + ' Q' + x + ' ' + p.y + ' ' + (x + dir * r) + ' ' + p.y +
             ' H' + (p.x - dir * r) + ' Q' + p.x + ' ' + p.y + ' ' + p.x + ' ' + (p.y + r);
        x = p.x;
      } else d += ' V' + p.y;
    });
    line.setAttribute('width', W); line.setAttribute('height', H);
    line.style.height = H + 'px'; line.style.width = W + 'px';
    track.setAttribute('d', d); draw.setAttribute('d', d);
    endY = pts[pts.length - 1].y;
    marks = sections.map(function (s) { return s.offsetTop + 38; });
    if (!fx) return;
    length = draw.getTotalLength();
    samples = [];
    for (var l = 0; l <= length; l += 12) samples.push([l, draw.getPointAtLength(l).y]);
    samples.push([length, endY]);
    wake();
  }

  /* how far along the path the tip should be for a given height on the page */
  function lengthAt(y) {
    var lo = 0, hi = samples.length - 1;
    while (lo < hi) { var mid = (lo + hi + 1) >> 1; if (samples[mid][1] <= y) lo = mid; else hi = mid - 1; }
    return samples[lo][0];
  }

  var running = false;
  function frame() {
    var running2 = false;
    if (length) {
      var atEnd = innerHeight + scrollY >= root.scrollHeight - 4;
      var goal = lengthAt(atEnd ? endY : scrollY + innerHeight * .72);
      cur += (goal - cur) * .14;
      if (Math.abs(goal - cur) < .6) cur = goal; else running2 = true;
      draw.style.strokeDashoffset = (1 - cur / length).toFixed(5);
      var p = draw.getPointAtLength(cur);
      tip.style.opacity = cur > 2 ? 1 : 0;
      tip.style.transform = 'translate(' + p.x.toFixed(1) + 'px,' + p.y.toFixed(1) + 'px)';
      for (var i = 1; i < sections.length; i++) if (p.y >= marks[i] - 2) open(sections[i]);
    }
    running = running2;
    if (running2) requestAnimationFrame(frame);
  }
  function wake() { if (!running) { running = true; requestAnimationFrame(frame); } }

  /* ---------- scroll: header, map drift, phone rail ---------- */
  var map = $('.map img'), rail = $('.rail'), railI = $('.rail i'), railB = $('.rail b'), ticking = false;
  function onScroll() {
    ticking = false;
    var y = scrollY;
    hdr.classList.toggle('bar', y > 40);
    if (fx && y < innerHeight * 1.5) map.style.transform = 'translate3d(0,' + (y * .35).toFixed(1) + 'px,0)';
    if (phone.matches && !lite) {
      var k = Math.max(0, Math.min(1, y / Math.max(1, root.scrollHeight - innerHeight)));
      railI.style.transform = 'scaleY(' + k.toFixed(4) + ')';
      railB.style.transform = 'translateY(' + (k * rail.clientHeight).toFixed(1) + 'px)';
    }
    if (length) {
      /* a section already well up the screen must never stay closed */
      sections.forEach(function (s) { if (s.getBoundingClientRect().top < innerHeight * .4) open(s); });
      wake();
    }
  }
  addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });

  /* ---------- reveals without the line (phones, weak devices) ---------- */
  var seen;
  function watchSections() {
    if (!hasIO || (!fx && !lite)) return;
    open(hero);
    if (seen) seen.disconnect();
    if (phone.matches || lite) {
      seen = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { open(e.target); seen.unobserve(e.target); } });
      }, { rootMargin: '0px 0px -18% 0px' });
      sections.forEach(function (s) { seen.observe(s); });
    }
  }

  /* current section in the menu */
  if (hasIO) {
    var links = $$('.nav a');
    var spy = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        var id = e.target.id === 'reach' ? 'work' : e.target.id;
        links.forEach(function (a) { a.setAttribute('aria-current', a.getAttribute('href') === '#' + id); });
      });
    }, { rootMargin: '-45% 0px -54% 0px' });
    sections.forEach(function (s) { spy.observe(s); });
  }

  /* ---------- tap decks (phones) ---------- */
  var decks = [];
  function makeDeck(list) {
    var items = [].slice.call(list.children), per = +list.getAttribute('data-per') || 1;
    /* partners: two pages of four on a phone, more only if the names need them */
    var named = $$('.real', list).length;
    var pages = per > 1 ? Math.max(Math.ceil(named / per), Math.min(2, Math.ceil(items.length / per))) : items.length;
    var name = list.getAttribute('data-deck'), at = 0;
    var nav = doc.createElement('div');
    nav.className = 'deck-nav';
    nav.setAttribute('role', 'group');
    nav.setAttribute('aria-label', name + ', cards');
    function button(cls, text, fn) {
      var b = doc.createElement('button');
      b.type = 'button'; b.className = cls; b.textContent = text; b.addEventListener('click', fn);
      return b;
    }
    var back = button('btn out back', 'Back', function () { go(at - 1); });
    var next = button('btn next', 'Next', function () { go(at + 1); });
    var dots = doc.createElement('div'); dots.className = 'dots';
    var dot = [];
    for (var i = 0; i < pages; i++) (function (n) {
      var b = button('', '', function () { go(n); });
      b.setAttribute('aria-label', name + ': card ' + (n + 1) + ' of ' + pages);
      dot.push(b); dots.appendChild(b);
    })(i);
    nav.appendChild(back); nav.appendChild(dots); nav.appendChild(next);
    function go(n) {
      at = Math.max(0, Math.min(pages - 1, n));
      items.forEach(function (li, i) { li.classList.toggle('cur', Math.floor(i / per) === at); });
      dot.forEach(function (b, i) { b.setAttribute('aria-current', i === at); });
      /* keep keyboard focus on a button that still works */
      var had = doc.activeElement;
      back.disabled = at === 0; next.disabled = at === pages - 1;
      if (had === back && back.disabled) next.focus(); else if (had === next && next.disabled) back.focus();
      if (list.closest('section').classList.contains('open')) {
        items.forEach(function (li) { if (li.classList.contains('cur')) $$('[data-stat]', li).forEach(countUp); });
      }
    }
    var sx = null, sy = 0;
    function down(e) { sx = e.clientX; sy = e.clientY; }
    function up(e) {
      if (sx === null) return;
      var dx = e.clientX - sx;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(e.clientY - sy)) go(at + (dx < 0 ? 1 : -1));
      sx = null;
    }
    list.addEventListener('pointerdown', down);
    list.addEventListener('pointerup', up);
    list.classList.add('on');
    list.after(nav);
    go(0);
    return function () {
      list.classList.remove('on');
      items.forEach(function (li) { li.classList.remove('cur'); });
      list.removeEventListener('pointerdown', down);
      list.removeEventListener('pointerup', up);
      nav.remove();
    };
  }
  function setDecks() {
    var want = phone.matches && (fx || lite);
    if (want && !decks.length) decks = $$('.deck').map(makeDeck);
    else if (!want && decks.length) { decks.forEach(function (off) { off(); }); decks = []; }
  }

  /* ---------- menu ---------- */
  var menu = $('#menu'), menuBtn = $('.menu-btn');
  var behind = [hdr, page, $('.pbar')];
  function setMenu(openIt, refocus) {
    menu.hidden = !openIt;
    menuBtn.setAttribute('aria-expanded', openIt);
    root.style.overflow = openIt ? 'hidden' : '';
    behind.forEach(function (el) { el.inert = openIt; });
    if (openIt) $('.menu-close').focus(); else if (refocus) menuBtn.focus();
  }
  menuBtn.addEventListener('click', function () { setMenu(true); });
  $('.menu-close').addEventListener('click', function () { setMenu(false, true); });
  $$('a', menu).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape' && !menu.hidden) setMenu(false, true); });

  /* ---------- contact form: opens the visitor's email app ---------- */
  $('#form').addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target;
    if (f.website.value) return;
    var who = f.elements.name.value.trim();
    var body = f.elements.message.value.trim() + '\n\n' + who + '\n' + f.elements.email.value.trim();
    location.href = 'mailto:info@kengandanation.com?subject=' + encodeURIComponent('Website enquiry from ' + who) +
      '&body=' + encodeURIComponent(body);
    $('#form-note').textContent = 'Your email app should now be open. If it is not, write to info@kengandanation.com.';
  });

  /* ---------- start and resize ---------- */
  var rt;
  function layout() { setDecks(); build(); onScroll(); }
  data.then(function () {
    layout();
    watchSections();
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(build);
    if ('ResizeObserver' in window) {
      new ResizeObserver(function () { clearTimeout(rt); rt = setTimeout(build, 150); }).observe($('#main'));
    }
  });
  addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(layout, 150); });
  if (phone.addEventListener) phone.addEventListener('change', function () { setDecks(); watchSections(); });
  onScroll();
})();
