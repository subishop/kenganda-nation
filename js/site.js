/* Kenganda Nation: intro, medallion, header, the line, reveals, tap decks, menu, form */
(function () {
  'use strict';
  window.knReady = true;
  var doc = document, root = doc.documentElement, KN = window.KN = window.KN || {};
  var $ = function (s, c) { return (c || doc).querySelector(s); };
  var $$ = function (s, c) { return [].slice.call((c || doc).querySelectorAll(s)); };
  var fx = root.classList.contains('fx');
  var lite = root.classList.contains('lite');
  var phone = matchMedia('(max-width: 899px)');
  var hasIO = 'IntersectionObserver' in window;
  var medal = $('#medal'), hero = $('#home'), hdr = $('#hdr'), page = $('#page');
  var sections = $$('main > section'), footer = $('.foot-sec');
  if (!hasIO) { root.classList.remove('fx', 'lite', 'intro'); fx = lite = false; }

  /* ---------- numbers and partners from data/site.json ---------- */
  var info = null;
  var data = fetch('data/site.json').then(function (r) { return r.json(); }).then(function (d) {
    info = d;
    $$('[data-stat]').forEach(function (el) { var s = d.stats[el.getAttribute('data-stat')]; if (s) el.textContent = s.value; });
    $$('[data-label]').forEach(function (el) { var s = d.stats[el.getAttribute('data-label')]; if (s) el.textContent = s.label; });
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
  KN.countUp = countUp;
  function open(sec) {
    if (sec.classList.contains('open')) return;
    sec.classList.add('open');
    if (sec.id !== 'reach') data.then(function () { $$('[data-stat]', sec).forEach(countUp); });
    if (KN.onOpen) KN.onOpen(sec);
  }

  /* ---------- opening animation, then the swing ---------- */
  function startSwing() { if (fx) medal.classList.add('swinging'); }
  function heroNumbers() { data.then(function () { $$('[data-stat]', hero).forEach(countUp); }); }
  var timers = [], SKIP = ['pointerdown', 'keydown', 'wheel', 'touchstart'];
  function endIntro() {
    if (!root.classList.contains('intro')) return;
    root.classList.remove('intro', 'play');
    timers.forEach(clearTimeout);
    SKIP.forEach(function (e) { removeEventListener(e, endIntro); });
    startSwing(); heroNumbers();
    if (KN.measure) KN.measure();
  }
  function playIntro() {
    if (!root.classList.contains('intro')) return;
    root.classList.add('play');
    timers.push(setTimeout(startSwing, 3150), setTimeout(heroNumbers, 3200), setTimeout(endIntro, 3850));
  }
  if (root.classList.contains('intro')) {
    SKIP.forEach(function (e) { addEventListener(e, endIntro, { passive: true }); });
    /* wait for the fonts and for someone to be looking, then give the first paint two frames */
    var fontsIn = Promise.race([doc.fonts ? doc.fonts.ready : Promise.resolve(), new Promise(function (r) { setTimeout(r, 2500); })]);
    var seenTab = new Promise(function (r) {
      if (doc.visibilityState === 'visible') return r();
      doc.addEventListener('visibilitychange', function v() { if (doc.visibilityState === 'visible') { doc.removeEventListener('visibilitychange', v); r(); } });
    });
    Promise.all([fontsIn, seenTab]).then(function () { requestAnimationFrame(function () { requestAnimationFrame(playIntro); }); });
  } else { startSwing(); heroNumbers(); }

  /* pause what is off screen */
  if (hasIO && fx) {
    new IntersectionObserver(function (es) { medal.classList.toggle('off', !es[0].isIntersecting); }).observe(medal);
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
      aim((e.clientX / innerWidth - .5) * 10, (.5 - e.clientY / innerHeight) * 8);
    }, { passive: true });
    hero.addEventListener('pointerleave', function () { aim(0, 0); });
  }

  /* ---------- the line ---------- */
  var line = $('#line'), track = $('.track', line), draw = $('.draw', line), tip = $('#tip');
  var samples = [], length = 0, cur = 0, marks = [], endY = 0, lastD = '';
  var tops = [], footTop = 0, docH = 0;

  /* straight runs with rounded corners; each leg goes down first, then across */
  function path(pts) {
    var v = [pts[0]];
    pts.slice(1).forEach(function (p) {
      var a = v[v.length - 1];
      if (a.x !== p.x && a.y !== p.y) v.push({ x: a.x, y: p.y });
      v.push(p);
    });
    var d = 'M' + v[0].x + ' ' + v[0].y;
    for (var i = 1; i < v.length - 1; i++) {
      var a = v[i - 1], b = v[i], c = v[i + 1];
      var l1 = Math.hypot(b.x - a.x, b.y - a.y), l2 = Math.hypot(c.x - b.x, c.y - b.y);
      if (!l1 || !l2) continue;
      var r = Math.min(26, l1 / 2, l2 / 2);
      d += ' L' + (b.x - (b.x - a.x) / l1 * r) + ' ' + (b.y - (b.y - a.y) / l1 * r) +
        ' Q' + b.x + ' ' + b.y + ' ' + (b.x + (c.x - b.x) / l2 * r) + ' ' + (b.y + (c.y - b.y) / l2 * r);
    }
    return d + ' L' + v[v.length - 1].x + ' ' + v[v.length - 1].y;
  }

  /* page measurements, read once per layout so that scrolling never has to */
  function remember() {
    tops = sections.map(function (s) { return KN.box(s).y; });
    footTop = footer.offsetTop; docH = root.scrollHeight;
  }

  function build() {
    if (KN.measure) KN.measure();
    remember();
    if (phone.matches) { samples = []; length = 0; return; }
    var W = page.clientWidth, H = page.offsetHeight;
    var gutter = Math.max(28, (W - 1180) / 4 + 14);
    var pts = KN.route(W, gutter), d = path(pts);
    endY = pts[pts.length - 1].y;
    marks = sections.map(function (s) { return KN.box(s).y + 38; });
    line.setAttribute('width', W); line.setAttribute('height', H);
    line.style.height = H + 'px'; line.style.width = W + 'px';
    if (d === lastD) { if (length) wake(); return; }
    lastD = d;
    track.setAttribute('d', d); draw.setAttribute('d', d);
    if (!fx) return;
    length = draw.getTotalLength();
    samples = [];
    for (var l = 0; l <= length; l += 12) { var q = draw.getPointAtLength(l); samples.push([l, q.y, q.x]); }
    var z = draw.getPointAtLength(length);
    samples.push([length, endY, z.x]);
    cur = Math.min(cur, length);
    wake();
  }

  /* how far along the path the tip should be for a given height on the page */
  function lengthAt(y) {
    var lo = 0, hi = samples.length - 1;
    while (lo < hi) { var mid = (lo + hi + 1) >> 1; if (samples[mid][1] <= y) lo = mid; else hi = mid - 1; }
    return samples[lo][0];
  }

  /* where the tip is, read from the samples rather than asked of the path each frame */
  function pointAt(l) {
    var i = Math.min(samples.length - 2, Math.floor(l / 12)), a = samples[i], b = samples[i + 1];
    var k = b[0] > a[0] ? Math.max(0, Math.min(1, (l - a[0]) / (b[0] - a[0]))) : 0;
    return { x: a[2] + (b[2] - a[2]) * k, y: a[1] + (b[1] - a[1]) * k };
  }

  var running = false, beat = 0;
  function frame() {
    var again = false;
    if (length) {
      var atEnd = innerHeight + scrollY >= docH - 4;
      var goal = lengthAt(atEnd ? endY : scrollY + innerHeight * .72);
      cur += (goal - cur) * .14;
      if (Math.abs(goal - cur) < .6) cur = goal; else again = true;
      var p = pointAt(cur);
      /* redrawing the line repaints a very tall picture, so it is done every other frame */
      if (!again || (beat ^= 1)) {
        draw.style.strokeDashoffset = (1 - cur / length).toFixed(5);
        tip.style.opacity = cur > 2 ? 1 : 0;
        tip.style.transform = 'translate(' + p.x.toFixed(1) + 'px,' + p.y.toFixed(1) + 'px)';
      }
      for (var i = 1; i < sections.length; i++) if (p.y >= marks[i] - 2) open(sections[i]);
    }
    running = again;
    if (again) requestAnimationFrame(frame);
  }
  function wake() { if (!running) { running = true; requestAnimationFrame(frame); } }

  /* ---------- scroll: header, scenes, phone rail ---------- */
  var rail = $('.rail'), railI = $('.rail i'), railB = $('.rail b'), ticking = false;
  var barred = false;
  function onScroll() {
    ticking = false;
    var y = scrollY;
    if ((y > 40) !== barred) { barred = y > 40; hdr.classList.toggle('bar', barred); }
    if (KN.scroll) KN.scroll(y);
    if (phone.matches && !lite) {
      var k = Math.max(0, Math.min(1, y / Math.max(1, docH - innerHeight)));
      railI.style.transform = 'scaleY(' + k.toFixed(4) + ')';
      railB.style.transform = 'translateY(' + (k * (innerHeight - 174)).toFixed(1) + 'px)';
    }
    if (length) {
      /* a section already well up the screen must never stay closed */
      for (var i = 0; i < sections.length; i++) if (tops[i] - y < innerHeight * .4) open(sections[i]);
      if (y + innerHeight > footTop + 200) open(footer);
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
      seen.observe($('.giant-box'));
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
    var items = [].slice.call(list.children), pages = items.length;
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
      items.forEach(function (li, i) { li.classList.toggle('cur', i === at); });
      dot.forEach(function (b, i) { b.setAttribute('aria-current', i === at); });
      /* keep keyboard focus on a button that still works */
      var had = doc.activeElement;
      back.disabled = at === 0; next.disabled = at === pages - 1;
      if (had === back && back.disabled) next.focus(); else if (had === next && next.disabled) back.focus();
      var sec = list.closest('section');
      if (sec.classList.contains('open')) {
        if (sec.id === 'reach') items[at].classList.add('lit');
        $$('[data-stat]', items[at]).forEach(countUp);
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
    var url = 'mailto:info@kengandanation.com?subject=' + encodeURIComponent('Website enquiry from ' + who) +
      '&body=' + encodeURIComponent(body);
    /* automated tests set knSend so that nothing really opens an email app */
    (window.knSend || function (u) { location.href = u; })(url);
    $('#form-note').textContent = 'Your email app should now be open. If it is not, write to info@kengandanation.com.';
  });

  /* ---------- start and resize ---------- */
  var rt;
  data.then(function () {
    KN.init(info);
    setDecks();
    build();
    onScroll();
    watchSections();
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(build);
    if ('ResizeObserver' in window) {
      new ResizeObserver(function () { clearTimeout(rt); rt = setTimeout(build, 150); }).observe($('#main'));
    }
  });
  function relayout() { setDecks(); KN.relayout(); build(); onScroll(); }
  addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(relayout, 150); });
  if (phone.addEventListener) phone.addEventListener('change', function () { relayout(); watchSections(); });
  onScroll();
})();
