/* Flowing halftone backgrounds: soft drifting tones under a fine dot lattice that bends around the mouse.
   WebGL when the machine has it, one still 2D frame when it does not. */
(function () {
  'use strict';
  var doc = document, root = doc.documentElement;
  var moving = root.classList.contains('fx');
  var phone = matchMedia('(max-width: 899px)').matches;
  var finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ground, light tone, middle tone, densest tone, dot strength, wash strength */
  var THEMES = {
    hero: { bg: '#F6EFE2', a: '#E2A21A', b: '#C57F12', c: '#8F5A07', dot: .52, wash: .44, calm: 1 },
    soft: { bg: '#EDE2CC', a: '#E2A21A', b: '#C57F12', c: '#8F5A07', dot: .24, wash: .14, calm: 0, res: .6, every: 66 },
    dark: { bg: '#050708', a: '#E2A21A', b: '#B86E10', c: '#8F5A07', dot: .34, wash: .11, calm: 0, res: .75, every: 50 }
  };
  function rgb(h) { return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16) / 255; }); }

  var VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  var FS = [
    'precision mediump float;',
    'uniform vec2 res;uniform float ratio,t,dotA,washA,calm;uniform vec3 bg,ca,cb,cc;uniform vec3 trail[8];',
    'float field(vec2 p){',
    '  vec2 q=p/300.;',
    '  q+=.55*vec2(sin(q.y*1.3+t*.31),cos(q.x*1.1-t*.27));',
    '  float v=sin(q.x*1.5+t*.37)*sin(q.y*1.9-t*.29)+.55*sin((q.x+q.y)*.9-t*.23)+.3*sin(q.y*2.4-q.x*.8+t*.41);',
    '  return smoothstep(-.9,.95,v);}',
    'void main(){',
    '  vec2 p=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y)/ratio;vec2 size=res/ratio;',
    '  vec2 w=p;float glow=0.;',
    '  for(int i=0;i<8;i++){vec2 d=p-trail[i].xy;float g=exp(-dot(d,d)/15000.)*trail[i].z;',
    '    w-=d*g*.6;w+=vec2(-d.y,d.x)*g*.34;glow+=g;}',
    '  float v=field(w);',
    '  vec2 e=(p-size*vec2(.5,.52))/(size*vec2(.5,.55));',
    '  float soft=mix(1.,mix(.66,1.,smoothstep(.25,1.05,length(e))),calm);',
    '  v=clamp(v*soft+glow*.32,0.,1.);',
    '  vec2 r=mat2(.99,.139,-.139,.99)*w;float pitch=13.;',
    '  vec2 cell=mod(r,pitch)-pitch*.5;',
    '  float rad=1.05+3.5*v*v;',
    '  float dotm=1.-smoothstep(rad-.8,rad+.8,length(cell));',
    '  float mesh=smoothstep(pitch*.5-1.1,pitch*.5,max(abs(cell.x),abs(cell.y)));',
    '  vec3 tone=mix(ca,cb,smoothstep(.45,.72,v));tone=mix(tone,cc,smoothstep(.76,1.,v));',
    '  vec3 col=mix(bg,mix(ca,cb,smoothstep(.6,1.,v)),washA*v*sqrt(v));',
    '  col=mix(col,tone,mesh*(.07+v*.15));',
    '  col=mix(col,tone,dotm*dotA*(.55+.45*v));',
    '  float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233))+fract(t)*43.)*43758.5453);',
    '  col+=(n-.5)*.035*(.35+v);',
    '  gl_FragColor=vec4(col,1.);}'
  ].join('\n');

  var fields = [], last = 0, lastScroll = 0, looping = false, clock = 7;
  var stats = { frames: 0, ms: 0 };

  function glSetup(f) {
    var gl = f.canvas.getContext('webgl', { antialias: false, alpha: false, depth: false, failIfMajorPerformanceCaveat: true, powerPreference: 'low-power' });
    if (!gl) return false;
    function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }
    var pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return false;
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var a = gl.getAttribLocation(pr, 'p');
    gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    var u = function (n) { return gl.getUniformLocation(pr, n); }, th = f.theme;
    gl.uniform3fv(u('bg'), rgb(th.bg)); gl.uniform3fv(u('ca'), rgb(th.a)); gl.uniform3fv(u('cb'), rgb(th.b)); gl.uniform3fv(u('cc'), rgb(th.c));
    gl.uniform1f(u('dotA'), th.dot); gl.uniform1f(u('washA'), th.wash); gl.uniform1f(u('calm'), th.calm);
    f.gl = gl; f.uRes = u('res'); f.uRatio = u('ratio'); f.uT = u('t'); f.uTrail = u('trail[0]');
    return true;
  }

  /* no WebGL: the same field drawn once with plain dots */
  function still2d(f) {
    var c = f.canvas.getContext('2d'), th = f.theme, W = f.el.clientWidth, H = f.el.clientHeight;
    c.setTransform(f.ratio, 0, 0, f.ratio, 0, 0);
    c.clearRect(0, 0, W, H);
    c.fillStyle = th.a;
    for (var y = 7; y < H; y += 15) for (var x = 7; x < W; x += 15) {
      var q = x / 300, s = y / 300, qx = q + .55 * Math.sin(s * 1.3 + 2), qy = s + .55 * Math.cos(q * 1.1 - 2);
      var v = Math.sin(qx * 1.5 + 2.6) * Math.sin(qy * 1.9 - 2) + .55 * Math.sin((qx + qy) * .9 - 1.6) + .3 * Math.sin(qy * 2.4 - qx * .8 + 2.9);
      v = Math.max(0, Math.min(1, (v + 1.05) / 2.2));
      c.globalAlpha = th.dot * (.35 + .65 * v);
      c.beginPath(); c.arc(x, y, .5 + 3.8 * v * v, 0, 6.2832); c.fill();
    }
  }

  function size(f) {
    var W = f.el.clientWidth, H = f.el.clientHeight;
    if (!W || !H) return false;
    /* faint backgrounds are drawn small and stretched: nobody can tell, slow machines can */
    f.ratio = Math.min(window.devicePixelRatio || 1, phone ? 1 : 1.5) * (f.theme.res || 1);
    var w = Math.round(W * f.ratio), h = Math.round(H * f.ratio);
    if (f.canvas.width !== w || f.canvas.height !== h) { f.canvas.width = w; f.canvas.height = h; f.dirty = true; }
    return true;
  }

  function paint(f) {
    if (!size(f)) return;
    var t0 = performance.now();
    if (!f.gl) { if (f.dirty) still2d(f); }
    else {
      var gl = f.gl, tr = new Float32Array(24);
      for (var i = 0; i < f.trail.length && i < 8; i++) { tr[i * 3] = f.trail[i][0]; tr[i * 3 + 1] = f.trail[i][1]; tr[i * 3 + 2] = f.trail[i][2]; }
      gl.viewport(0, 0, f.canvas.width, f.canvas.height);
      gl.uniform2f(f.uRes, f.canvas.width, f.canvas.height); gl.uniform1f(f.uRatio, f.ratio);
      gl.uniform1f(f.uT, clock); gl.uniform3fv(f.uTrail, tr);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    f.dirty = false;
    stats.frames++; stats.ms += performance.now() - t0;
  }

  /* about 30 frames a second, only for backgrounds on screen, resting while the page scrolls */
  function loop(now) {
    var any = false;
    if (!doc.hidden) {
      var due = now - last >= 32;
      if (due) { clock += Math.min(.1, (now - last) / 1000); last = now; }
      for (var i = 0; i < fields.length; i++) {
        var f = fields[i];
        if (!f.visible || !f.gl) continue;
        any = true;
        if (!due || now - lastScroll < 120 || now - (f.painted || 0) < (f.theme.every || 0)) continue;
        f.painted = now;
        for (var j = f.trail.length - 1; j >= 0; j--) { f.trail[j][2] *= .95; if (f.trail[j][2] < .03) f.trail.splice(j, 1); }
        paint(f);
      }
    }
    looping = any;
    if (any) requestAnimationFrame(loop);
  }
  function wake() { if (moving && !looping) { looping = true; requestAnimationFrame(loop); } }

  function make(el) {
    var canvas = doc.createElement('canvas');
    el.appendChild(canvas);
    var f = { el: el, canvas: canvas, theme: THEMES[el.getAttribute('data-field')] || THEMES.soft, trail: [], visible: false, ratio: 1, dirty: true };
    if (!glSetup(f)) {
      if (f.gl === undefined) { var c2 = doc.createElement('canvas'); el.replaceChild(c2, canvas); f.canvas = c2; }
    }
    el.classList.add('ready');
    fields.push(f);
    paint(f);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { f.visible = es[0].isIntersecting; if (f.visible) { f.dirty = true; paint(f); wake(); } }).observe(el);
    }
    if ('ResizeObserver' in window) new ResizeObserver(function () { f.dirty = true; if (size(f)) paint(f); }).observe(el);

    /* the mouse drags a short wake through the lattice */
    if (moving && finePointer && el.getAttribute('data-field') === 'hero') {
      var host = el.parentNode;
      host.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, head = f.trail[0];
        if (head && Math.abs(head[3] - x) + Math.abs(head[4] - y) < 44) { head[0] = x; head[1] = y; head[2] = Math.min(1, head[2] + .06); }
        else { f.trail.unshift([x, y, .75, x, y]); if (f.trail.length > 8) f.trail.pop(); }
        wake();
      }, { passive: true });
    }
    return f;
  }

  [].forEach.call(doc.querySelectorAll('[data-field]'), make);
  addEventListener('scroll', function () { lastScroll = performance.now(); }, { passive: true });
  doc.addEventListener('visibilitychange', function () { if (!doc.hidden) { last = performance.now(); wake(); } });
  window.knFields = { list: fields, stats: stats };
})();
