/* Section transitions: hub, partner cluster, reach wave, halftone elephant, footer, and the scroll scenes */
(function () {
  'use strict';
  var doc = document, root = doc.documentElement, KN = window.KN = window.KN || {};
  var $ = function (s, c) { return (c || doc).querySelector(s); };
  var $$ = function (s, c) { return [].slice.call((c || doc).querySelectorAll(s)); };
  var fx = root.classList.contains('fx'), lite = root.classList.contains('lite');
  var phone = matchMedia('(max-width: 899px)');
  var page = $('#page');
  var clamp = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
  var out = function (v) { return 1 - Math.pow(1 - clamp(v), 3); };

  /* position inside the page that transforms cannot disturb */
  function box(el) {
    var x = 0, y = 0, n = el;
    while (n && n !== page) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
    return { x: x, y: y, w: el.offsetWidth, h: el.offsetHeight };
  }
  KN.box = box;

  /* ==================== what we do: the hub ==================== */
  var about = $('#about'), hub = $('.hub'), cols = $('.cols'), spokes = $('.spokes'), hubbed = false;
  function setHub() {
    var want = !phone.matches && (fx || lite);
    if (want === hubbed) { if (want) drawSpokes(); return; }
    hubbed = want;
    root.classList.toggle('hubbed', want);
    $$('li', cols).forEach(function (li) {
      var h = $('h3', li);
      if (want) {
        var b = doc.createElement('button');
        b.type = 'button'; b.textContent = h.textContent; b.setAttribute('aria-expanded', 'false');
        b.addEventListener('click', function () {
          var show = !li.classList.contains('show');
          $$('li', cols).forEach(function (o) { o.classList.remove('show'); var ob = $('button', o); if (ob) ob.setAttribute('aria-expanded', 'false'); });
          li.classList.toggle('show', show); b.setAttribute('aria-expanded', show);
        });
        b.addEventListener('keydown', function (e) { if (e.key === 'Escape') { li.classList.remove('show'); b.setAttribute('aria-expanded', 'false'); } });
        h.textContent = ''; h.appendChild(b);
      } else { h.textContent = h.textContent; li.classList.remove('show'); li.style.cssText = ''; }
    });
    drawSpokes();
  }
  function drawSpokes() {
    spokes.textContent = '';
    if (!hubbed) return;
    var cx = hub.clientWidth / 2, cy = hub.clientHeight / 2;
    $$('li', cols).forEach(function (li, i) {
      var n = $('.node', li);
      var dx = cols.offsetLeft + li.offsetLeft + li.offsetWidth / 2 - cx, dy = cols.offsetTop + li.offsetTop + n.offsetHeight / 2 - cy;
      var s = doc.createElement('i');
      s.style.cssText = 'left:' + cx + 'px;top:' + cy + 'px;width:' + Math.sqrt(dx * dx + dy * dy).toFixed(0) + 'px;transform:rotate(' + Math.atan2(dy, dx).toFixed(4) + 'rad)';
      s.innerHTML = '<b></b><u style="animation-delay:' + (i * .9) + 's"><s></s></u>';
      spokes.appendChild(s);
    });
  }

  /* ==================== who we have worked with: the cluster ==================== */
  var wrapC = $('#cluster'), list = $('.cluster', wrapC), partners = [{ name: 'Raymond Kahuma', line: '' }], circles = 12;
  var nodes = [], cpage = 0, cnav = null, swapTimer = 0, clusterSeen = false;
  function rng(seed) { return function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; }

  function pack(items, W, H, fx0) {
    for (var shrink = 1; shrink > .4; shrink *= .93) {
      var rnd = rng(11), placed = [], ok = true;
      for (var i = 0; i < items.length && ok; i++) {
        var d = items[i].d * shrink, found = false;
        var a0 = i * 2.4 + rnd(), far = H * (.3 + .22 * rnd()) * shrink;
        for (var t = 0; t < 900 && !found; t++) {
          var r = i ? far + t * .6 : 0, a = a0 + t * .33;
          var x = W * (i ? .5 : fx0) + Math.cos(a) * r * (W / H), y = H * .5 + Math.sin(a) * r;
          if (x - d / 2 < 14 || x + d / 2 > W - 14 || y - d / 2 < 16 || y + d / 2 > H - 16) continue;
          found = placed.every(function (p) { var g = (p.d + d) / 2 + 22 * shrink; return (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y) >= g * g; });
          if (found) placed.push({ x: x, y: y, d: d, item: items[i] });
        }
        ok = found;
      }
      if (ok) return placed;
    }
    return [];
  }

  function layCluster() {
    var small = phone.matches, W = small ? 360 : 1100, H = small ? 420 : 500;
    var perPage = small ? 6 : 1000, pages = Math.max(1, Math.ceil(partners.length / perPage));
    cpage = Math.min(cpage, pages - 1);
    var names = partners.slice(cpage * perPage, (cpage + 1) * perPage);
    var featured = cpage === 0;
    var others = names.length - (featured ? 1 : 0);
    var nd = Math.max(small ? 80 : 96, Math.min(small ? 100 : 140, Math.sqrt((small ? 45000 : 260000) / Math.max(1, others))));
    var items = names.map(function (p, i) { return { p: p, d: featured && i === 0 ? (small ? 168 : 232) : nd }; });
    var rings = Math.max(small ? 3 : 4, (small ? 8 : circles) - names.length);
    var tiers = small ? [72, 54, 38] : [136, 96, 60];
    for (var k = 0; k < rings; k++) items.push({ d: tiers[k % 3], tier: k % 3 });
    var placed = pack(items, W, H, small ? .5 : .43);

    wrapC.classList.add('laid');
    wrapC.style.aspectRatio = W + ' / ' + H;
    list.textContent = '';
    nodes = placed.map(function (n, i) {
      var li = doc.createElement('li'), p = n.item.p;
      li.className = 'c ' + (p ? (featured && i === 0 ? 'named feat' : 'named') : 'ring t' + n.item.tier);
      li.style.cssText = 'left:' + ((n.x - n.d / 2) / W * 100) + '%;top:' + ((n.y - n.d / 2) / H * 100) + '%;width:' + (n.d / W * 100) + '%;--i:' + i;
      if (p) {
        var b = doc.createElement('button'), s = doc.createElement('b');
        b.type = 'button'; s.textContent = p.name; b.appendChild(s);
        if (p.line) { var l = doc.createElement('small'); l.textContent = p.line; b.appendChild(l); }
        b.setAttribute('aria-pressed', 'false');
        b.addEventListener('click', function () {
          var big = !li.classList.contains('big');
          nodes.forEach(function (o) { o.el.classList.remove('big'); var ob = $('button', o.el); if (ob) ob.setAttribute('aria-pressed', 'false'); });
          li.classList.toggle('big', big); b.setAttribute('aria-pressed', big);
        });
        li.appendChild(b);
      } else { li.setAttribute('aria-hidden', 'true'); li.appendChild(doc.createElement('i')); }
      list.appendChild(li);
      return { el: li, x: n.x, y: n.y, d: n.d, depth: (i % 2 ? 1 : -1) * (6 + (i * 5) % 11), ring: !p, tier: n.item.tier, dist: Math.abs(n.x - W / 2) / W };
    });

    if (cnav) { cnav.remove(); cnav = null; }
    if (pages > 1) {
      cnav = doc.createElement('div'); cnav.className = 'deck-nav';
      [['btn out back', 'Back', -1], ['btn next', 'Next', 1]].forEach(function (d, i) {
        var b = doc.createElement('button');
        b.type = 'button'; b.className = d[0]; b.textContent = d[1];
        b.disabled = i === 0 ? cpage === 0 : cpage === pages - 1;
        b.addEventListener('click', function () { cpage += d[2]; layCluster(); var nb = $('.btn:not(:disabled)', cnav); if (nb) nb.focus(); });
        cnav.appendChild(b);
        if (i === 0) { var c = doc.createElement('span'); c.className = 'count'; c.textContent = (cpage + 1) + ' of ' + pages; cnav.appendChild(c); }
      });
      wrapC.after(cnav);
    }
  }

  /* every few seconds one quiet ring pulses, or two of the same size trade places */
  var beat = 0;
  function cycle() {
    var rings = nodes.filter(function (n) { return n.ring; });
    if (!rings.length || doc.hidden) return;
    var a = rings[(beat * 5 + 1) % rings.length];
    var same = rings.filter(function (n) { return n !== a && n.tier === a.tier; });
    if (beat % 2 && same.length) {
      var b = same[beat % same.length], unit = wrapC.clientWidth / (phone.matches ? 360 : 1100);
      var ax = a.el.style.left, ay = a.el.style.top;
      a.el.style.left = b.el.style.left; a.el.style.top = b.el.style.top; b.el.style.left = ax; b.el.style.top = ay;
      [[a, b], [b, a]].forEach(function (pair) {
        var n = pair[0], o = pair[1], i = n.el.firstChild;
        i.style.transition = 'none';
        i.style.transform = 'translate(' + ((n.x - o.x) * unit) + 'px,' + ((n.y - o.y) * unit) + 'px)';
        i.getBoundingClientRect();
        i.style.transition = ''; i.style.transform = '';
      });
      var x = a.x, y = a.y; a.x = b.x; a.y = b.y; b.x = x; b.y = y;
    } else {
      a.el.classList.remove('pulse'); a.el.getBoundingClientRect(); a.el.classList.add('pulse');
    }
    beat++;
  }

  /* ==================== contact: the halftone elephant ==================== */
  var art = $('#art'), dots = null, canvas = null, ctx = null, artOn = false, artGo = false, artStart = null, frozen = null, artRaf = 0, px = -999, py = -999;
  var COLORS = [];
  function loadDots() {
    if (dots || !fx) return Promise.resolve();
    dots = [];
    return fetch('img/elephant-dots.svg').then(function (r) { if (!r.ok) throw r.status; return r.text(); }).then(function (t) {
      var re = /stroke="(#\w+)" stroke-width="([\d.]+)" d="([^"]+)"/g, m;
      while ((m = re.exec(t))) {
        var ci = COLORS.indexOf(m[1]); if (ci < 0) ci = COLORS.push(m[1]) - 1;
        var pts = m[3].match(/M[\d.]+ [\d.]+/g) || [];
        for (var i = 0; i < pts.length; i++) {
          var xy = pts[i].slice(1).split(' '), x = +xy[0] - 115, y = +xy[1] - 144;
          dots.push({ x: x / 640, y: y / 640, r: m[2] / 2 / 640, c: ci, d: Math.sqrt((x - 320) * (x - 320) + (y - 250) * (y - 250)) / 460, ph: (x * .031 + y * .047), ox: 0, oy: 0 });
        }
      }
      dots.sort(function (a, b) { return a.c - b.c; });
      canvas = doc.createElement('canvas'); ctx = canvas.getContext('2d'); art.appendChild(canvas);
      startArt();
    }).catch(function () { dots = null; art.classList.remove('live'); });
  }
  function drawArt(t) {
    if (!canvas) return;
    var W = art.clientWidth, dpr = Math.min(window.devicePixelRatio || 1, 1.5), w = Math.round(W * dpr);
    var h = Math.round(w * 470 / 640);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, W * 470 / 640);
    var last = -1;
    for (var i = 0; i < dots.length; i++) {
      var d = dots[i], k = clamp((t - d.d * 1.5) / .55);
      if (!k) continue;
      if (d.c !== last) { if (last >= 0) ctx.fill(); ctx.beginPath(); ctx.fillStyle = COLORS[d.c]; last = d.c; }
      var e = 1 - Math.pow(1 - k, 3);
      var x = (.5 + (d.x - .5) * e) * W, y = (.36 + (d.y - .36) * e) * W;
      var ddx = x - px, ddy = y - py, q = ddx * ddx + ddy * ddy, tx = 0, ty = 0;
      if (q < 4900 && q > .01) { var f = (1 - q / 4900) * 20 / Math.sqrt(q); tx = ddx * f; ty = ddy * f; }
      d.ox += (tx - d.ox) * .18; d.oy += (ty - d.oy) * .18;
      var r = d.r * W * e * (1 + .13 * Math.sin(t * 2.2 + d.ph));
      ctx.moveTo(x + d.ox + r, y + d.oy);
      ctx.arc(x + d.ox, y + d.oy, r, 0, 6.2832);
    }
    if (last >= 0) ctx.fill();
    art.classList.add('live');
  }
  var lastArt = 0;
  function artLoop(now) {
    artRaf = 0;
    if (!artOn || !artGo || frozen !== null) return;
    if (artStart === null) artStart = now;
    var t = (now - artStart) / 1000;
    if (now - lastArt >= 32) { lastArt = now; drawArt(t); }
    if (!(phone.matches && t > 5)) artRaf = requestAnimationFrame(artLoop);   /* phones settle, to spare the battery */
  }
  function startArt() { if (canvas && artOn && artGo && !artRaf) artRaf = requestAnimationFrame(artLoop); }
  /* once it is wholly off screen it is wiped, so that the next visit builds it again */
  function resetArt() {
    cancelAnimationFrame(artRaf); artRaf = 0;
    artGo = false; artStart = null; px = py = -999;
    if (!canvas) return;
    dots.forEach(function (d) { d.ox = d.oy = 0; });
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }
  window.knDots = { seek: function (t) { frozen = t; if (t !== null) drawArt(t); else startArt(); } };
  if (fx && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    art.addEventListener('pointermove', function (e) { var r = art.getBoundingClientRect(); px = e.clientX - r.left; py = e.clientY - r.top; }, { passive: true });
    art.addEventListener('pointerleave', function () { px = py = -999; });
  }

  /* ==================== the reach section ==================== */
  var reach = $('#reach'), pin = $('.pin', reach), night = $('.night', reach), goldw = $('.goldwave', reach), reachTxt = $('.wrap', reach);
  function countSeq() {
    if (reach.classList.contains('go')) return;
    reach.classList.add('go');
    $$('.reach>li', reach).forEach(function (li, i) {
      setTimeout(function () { li.classList.add('lit'); if (KN.countUp) $$('[data-stat]', li).forEach(KN.countUp); }, 250 + i * 380);
    });
  }

  /* ==================== scroll scenes (desktop, full motion) ==================== */
  var scenes = [], scrubbing = false;
  var hero = $('#home'), medal = $('#medal'), sides = $$('.side', hero), copy = $('.hero-copy', hero), hfield = $('.field', hero), edge = $('.sunedge');
  var cards = $('.cards'), card = $$('.card', cards), imgs = $$('.card .ph>*', cards);
  var giantBox = $('.giant-box'), giant = $('.giant'), glow = $('.glow');
  var VH = 900, M = {}, lis = $$('li', cols), spokeLines = [];
  function remember() {
    M.heroH = box(hero).h; M.reachTop = box(reach).y; M.pinH = pin.offsetHeight; M.pinW = pin.offsetWidth;
    M.hubW = hub.clientWidth; M.hubH = hub.clientHeight;
    M.li = lis.map(function (li) { return { x: li.offsetLeft + li.offsetWidth / 2, y: li.offsetTop + li.offsetHeight / 2 }; });
    spokeLines = $$('b', spokes);
  }

  function scene(name, el, start, end, render) {
    scenes.push({ name: name, el: el, start: start, end: end, render: render, last: -1, s: 0, e: 1 });
  }
  scene('hero', hero, function () { return 0; }, function () { return box(hero).h * .75; }, function (p, y) {
    var d = p * M.heroH * .75;
    /* medal, numbers and headline lag together, so nothing ever covers the headline */
    medal.style.transform = 'translateY(' + (d * .3) + 'px) scale(' + (1 - .16 * p) + ')';
    sides.forEach(function (s) { s.style.transform = 'translateY(' + (d * .22) + 'px)'; });
    copy.style.transform = 'translateY(' + (d * .3) + 'px)';
    copy.style.opacity = 1 - .55 * clamp((p - .45) / .55);
    hfield.style.transform = 'translate3d(0,' + (d * .5) + 'px,0)';
    edge.style.transform = 'scaleY(' + (.28 + .92 * p) + ')';
  });
  scene('hub', hub, function () { return box(hub).y - VH * .86; }, function () { return box(hub).y - VH * .24; }, function (p) {
    lis.forEach(function (li, i) {
      if (!M.li[i]) return;
      var dx = M.hubW / 2 - M.li[i].x, dy = M.hubH / 2 - M.li[i].y;
      var q = out((p - .22 - i * .07) / .55);
      li.style.transform = 'translate(' + (dx * .3 * (1 - q)) + 'px,' + (dy * .3 * (1 - q)) + 'px)';
      li.style.opacity = q;
    });
    spokeLines.forEach(function (b) { b.style.transform = 'scaleX(' + out(p / .6) + ')'; });
  });
  scene('shows', cards, function () { return box(cards).y - VH * .98; }, function () { return box(cards).y - VH * .3; }, function (p) {
    var a = out(p), b = out(Math.pow(p, 1.7));
    card[0].style.transform = 'translateX(' + (-240 * (1 - a)) + 'px)';
    card[1].style.transform = 'translateX(' + (330 * (1 - b)) + 'px)';
    card[0].style.opacity = clamp(p * 2.2); card[1].style.opacity = clamp(p * 1.7);
  });
  scene('frames', cards, function () { return box(cards).y - VH; }, function () { return box(cards).y + box(cards).h; }, function (p) {
    imgs.forEach(function (im, i) { im.style.transform = 'translateY(' + ((p - .5) * (i ? 44 : 70)) + 'px)'; });
  });
  scene('cluster', wrapC, function () { return box(wrapC).y - VH * .92; }, function () { return box(wrapC).y + box(wrapC).h * .6; }, function (p) {
    nodes.forEach(function (n) {
      var q = out((p - n.dist * .35) / .34);
      n.el.style.transform = 'translateY(' + ((.5 - p) * n.depth * 2.2) + 'px) scale(' + (.55 + .45 * q) + ')';
      n.el.style.opacity = q;
    });
  });
  scene('reach', reach, function () { return box(reach).y - VH * .75; }, function () { return box(reach).y + Math.max(0, reach.offsetHeight - VH); }, function (p, y) {
    var top = M.reachTop, h = M.pinH, w = M.pinW;
    var cy = Math.max(0, Math.min(h, y + VH - top));
    var full = Math.sqrt(w * w / 4 + h * h) + 40;
    /* the dome grows inside the stage until the stage reaches the top, then fills the corners */
    var pin0 = VH * .75 / Math.max(1, this.e - this.s);
    var k = clamp((p - pin0) / .14);
    var r = Math.max(0, Math.pow(clamp(p / pin0), 1.15) * (Math.min(cy, h) - 30));
    r += (full - r) * out(k) * (p >= pin0 ? 1 : 0);
    var done = k >= 1;
    var at = 'px at 50% ' + Math.round(cy) + 'px)';
    night.style.clipPath = done ? 'none' : 'circle(' + r.toFixed(0) + at;
    goldw.style.clipPath = 'circle(' + (p > 0 ? r + 26 : 0).toFixed(0) + at;
    goldw.style.visibility = done ? 'hidden' : 'visible';
    var t = clamp((p - pin0 - .04) / .12);
    reachTxt.style.opacity = t;
    reachTxt.style.transform = 'translateY(' + (40 * (1 - out(t))) + 'px)';
    if (p > pin0 + .13) countSeq();
  });
  scene('footer', giantBox, function () { return root.scrollHeight - VH - Math.min(460, VH * .55); }, function () { return root.scrollHeight - VH - 4; }, function (p) {
    giant.style.transform = 'translateY(' + (8 + 82 * (1 - p * p)) + '%)';
    glow.style.transform = 'translateX(-50%) scale(' + (.55 + .45 * out(p)) + ')';
    glow.style.opacity = clamp(p * 1.4);
  });

  function clearScenes() {
    [medal, copy, hfield, edge, night, goldw, reachTxt, giant, glow].concat(sides, card, imgs).forEach(function (el) {
      el.style.transform = el.style.opacity = el.style.clipPath = el.style.visibility = '';
    });
    nodes.forEach(function (n) { n.el.style.transform = n.el.style.opacity = ''; });
    $$('li', cols).forEach(function (li) { li.style.transform = li.style.opacity = ''; });
  }

  KN.measure = function () {
    VH = innerHeight;
    var want = fx && !phone.matches;
    if (want !== scrubbing) { scrubbing = want; root.classList.toggle('scrub', want); if (!want) clearScenes(); }
    reach.classList.toggle('pinned', want && VH >= 600);
    if (!want) return;
    remember();
    scenes.forEach(function (s) { s.s = s.start(); s.e = Math.max(s.s + 1, s.end()); s.last = -1; });
    KN.scroll(scrollY);
  };
  KN.scroll = function (y) {
    if (!scrubbing || root.classList.contains('intro')) return;
    for (var i = 0; i < scenes.length; i++) {
      var s = scenes[i], p = clamp((y - s.s) / (s.e - s.s));
      /* reach also follows the screen edge while it is pinned */
      if (p === s.last && !(s.name === 'reach' && p > 0 && p < .7)) continue;
      s.last = p; s.render.call(s, p, y);
    }
  };
  window.knScenes = scenes;

  /* ==================== where the line goes ==================== */
  KN.route = function (W, gutter) {
    var pts = [], add = function (x, y) { pts.push({ x: x, y: y }); };
    var X = { l: gutter, r: W - gutter, c: W / 2 };
    $$('main > section').forEach(function (sec) {
      var m = $('.mk', sec), top = box(sec).y;
      var y = sec.id === 'home' ? top + sec.offsetHeight - 52 : top + 38;
      add(X[m.getAttribute('data-x')], y);
      if (sec === about && hubbed) { var h = box(hub); add(X.l, h.y + h.h / 2); add(X.r, h.y + h.h / 2); }
      if (sec.id === 'contact') { var a = box(art); add(X.l, a.y + a.h * .5); add(a.x + a.w / 2, a.y + a.h * .5); }
    });
    return pts;
  };

  /* ==================== start ==================== */
  var arrive = function (sec) {
    if (sec.id === 'contact') loadDots();
    if (sec.id === 'reach' && !scrubbing) countSeq();
  };
  KN.onOpen = arrive;

  KN.init = function (d) {
    if (d && d.partners) partners = d.partners.map(function (p) { return typeof p === 'string' ? { name: p, line: '' } : p; });
    if (d && d.circles) circles = d.circles;
    setHub(); layCluster();
    if ('IntersectionObserver' in window) {
      var near = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { loadDots(); near.disconnect(); } }, { rootMargin: '900px' });
      near.observe(art);
      /* the canvas stands in for the picture from the start, so the finished elephant never flashes up first */
      if (fx) art.classList.add('live');
      new IntersectionObserver(function (es) {
        artOn = es[es.length - 1].isIntersecting;
        if (artOn) startArt(); else resetArt();
      }).observe(art);
      /* the build waits until a third of it can be seen, clear of the header and the phone bar */
      new IntersectionObserver(function (es) {
        var e = es[es.length - 1];
        if (e.isIntersecting && e.intersectionRatio >= .33) { artOn = artGo = true; loadDots(); startArt(); }
      }, { threshold: .33, rootMargin: '-64px 0px -68px 0px' }).observe(art);
      new IntersectionObserver(function (es) {
        var on = es[0].isIntersecting;
        clearInterval(swapTimer);
        if (on && fx) swapTimer = setInterval(cycle, 3400);
      }).observe(wrapC);
      var pause = new IntersectionObserver(function (es) { es.forEach(function (e) { e.target.classList.toggle('off', !e.isIntersecting); }); });
      pause.observe(about);
    }
  };
  var wasPhone = phone.matches;
  KN.relayout = function () {
    setHub();
    if (phone.matches !== wasPhone) { wasPhone = phone.matches; layCluster(); }
    KN.measure();
  };
})();
