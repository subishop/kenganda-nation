"""Rebuilds the opening's flag to map morph in css/site.css. The page never loads this file.

It samples the Kenya and Uganda map outlines from the logo in index.html, builds a flag
rectangle with the same number of points, and writes the keyframes between the two
between the "intro shapes" markers in css/site.css. Needs Playwright and Edge.

    python make-intro-shapes.py
"""
import math
import os
import re
from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
N = 160                      # points in each outline
OUT = 6                      # logo units the map outline is pushed outwards, so nothing is shaved off
VW, VH = 850, 794            # the logo's viewBox
FW, FH = 404, 404 * 2 / 3    # flag size in logo units
FY = 397 - FH / 2
CORNER = 7

# per country: flag left edge, emblem centre in the finished logo, emblem scale inside the
# 300x200 flag drawing (must match the transforms in index.html)
FLAGS = {
    'kenya': {'x': 6, 'emblem': (168.5, 499), 'art': 1.03},
    'uganda': {'x': 440, 'emblem': (673, 489.1), 'art': 36 / 32.9},
}


def outline_of(page, html, name):
    d = re.search(r'<g id="map-%s"><path fill="#050708" d="([^"]+)"' % name, html).group(1)
    first = re.split('[zZ]', d)[0] + 'z'
    page.set_content('<svg viewBox="0 0 850 794"><path id="p" d="%s"/></svg>' % first)
    pts = page.evaluate("""()=>{var p=document.getElementById('p'),L=p.getTotalLength(),a=[];
        for(var i=0;i<2000;i++){var q=p.getPointAtLength(L*i/2000);a.push([q.x,q.y])}return a}""")
    # the artwork has a hair thin line sticking out along the banner edge: leave it out
    pts = [(x, y) for x, y in pts if not (563.5 < y < 568.5 and (x < 54 if name == 'kenya' else x > 801))]
    if name == 'uganda':     # the corner of the logo's yellow stripe stands proud of the map: take it in
        pts = [(x, 394) if 578 <= x < 665 and 394 < y < 440 else (x, y) for x, y in pts]
    return pts


def area(pts):
    return sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(pts, pts[1:] + pts[:1])) / 2


def resample(pts, n):
    seg = [math.dist(a, b) for a, b in zip(pts, pts[1:] + pts[:1])]
    step, out, i, run = sum(seg) / n, [], 0, 0.0
    for k in range(n):
        want = k * step
        while run + seg[i] < want:
            run += seg[i]
            i += 1
        a, b = pts[i], pts[(i + 1) % len(pts)]
        t = (want - run) / seg[i] if seg[i] else 0
        out.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))
    return out


def rounded_rect(x, y, w, h, r):
    pts = []
    for cx, cy, a0 in ((x + w - r, y + r, -90), (x + w - r, y + h - r, 0), (x + r, y + h - r, 90), (x + r, y + r, 180)):
        pts += [(cx + r * math.cos(math.radians(a0 + i * 15)), cy + r * math.sin(math.radians(a0 + i * 15))) for i in range(7)]
    return pts


def from_top_left(pts):
    x0, y0 = min(p[0] for p in pts), min(p[1] for p in pts)
    i = min(range(len(pts)), key=lambda k: math.dist(pts[k], (x0, y0)))
    return pts[i:] + pts[:i]


def push_out(pts, d):
    out = []
    for i, (x, y) in enumerate(pts):
        a, b = pts[i - 1], pts[(i + 1) % len(pts)]
        tx, ty = b[0] - a[0], b[1] - a[1]
        length = math.hypot(tx, ty) or 1
        out.append((x + d * ty / length, y - d * tx / length))
    return out


def poly(pts):
    return 'polygon(%s)' % ','.join('%.2f%% %.2f%%' % (x / VW * 100, y / VH * 100) for x, y in pts)


def main():
    html = open(os.path.join(HERE, 'index.html'), encoding='utf-8').read()
    css_path = os.path.join(HERE, 'css', 'site.css')
    css = open(css_path, encoding='utf-8', newline='').read()
    rules = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel='msedge')
        try:
            page = browser.new_page()
            for name, f in FLAGS.items():
                shape = outline_of(page, html, name)
                if area(shape) < 0:      # both outlines run clockwise on screen
                    shape.reverse()
                target = push_out(from_top_left(resample(shape, N)), OUT)
                rect = from_top_left(resample(rounded_rect(f['x'], FY, FW, FH, CORNER), N))
                s = 1 / (f['art'] * FW / 300)        # lands the emblem at the logo's own size
                tx = (f['emblem'][0] - s * FW / 2 - f['x']) / FW * 100
                ty = (f['emblem'][1] - s * FH / 2 - FY) / FH * 100
                rules += [
                    '.if-%s .art{left:%.3f%%;top:%.3f%%;width:%.3f%%;height:%.3f%%}' % (name, f['x'] / VW * 100, FY / VH * 100, FW / VW * 100, FH / VH * 100),
                    '.if-%s .shape{clip-path:%s}' % (name, poly(rect)),
                    '.intro .if-%s .shape{animation-name:shape-%s}' % (name, name),
                    '.intro .if-%s .art{animation-name:art-%s}' % (name, name),
                    '@keyframes shape-%s{0%%{clip-path:%s;background-color:#050708}70%%{background-color:#050708}100%%{clip-path:%s;background-color:transparent}}'
                    % (name, poly(rect), poly(target)),
                    '@keyframes art-%s{0%%{transform:none;opacity:1}70%%{opacity:1}100%%{transform:translate(%.2f%%,%.2f%%) scale(%.4f);opacity:0}}'
                    % (name, tx, ty, s),
                ]
        finally:
            browser.close()
    block = '/* intro shapes: start (written by make-intro-shapes.py) */\n' + '\n'.join(rules) + '\n/* intro shapes: end */'
    css, count = re.subn(r'/\* intro shapes: start.*?intro shapes: end \*/', lambda m: block, css, flags=re.S)
    assert count == 1, 'markers not found in css/site.css'
    open(css_path, 'w', encoding='utf-8', newline='').write(css)
    print('written', len(block), 'bytes')


if __name__ == '__main__':
    main()
