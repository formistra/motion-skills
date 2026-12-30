/* morph-kit.js - one thing turns into the next. Measured from 18 launch films.
   Load after gsap. Needs no other kit. Times are in seconds.
   Every frame is worked out from timeline time only, so any frame can be drawn alone. */
(function () {
  const g = window.gsap, F = 1 / 30, NS = "http://www.w3.org/2000/svg";
  const el = (x) => (typeof x === "string" ? document.querySelector(x) : x);
  const all = (x) => [...(typeof x === "string" ? document.querySelectorAll(x) : x)];
  const cl = (v) => (v < 0 ? 0 : v > 1 ? 1 : v), mix = (a, b, p) => a + (b - a) * p;
  const part = (p, a, b) => cl((p - a) / (b - a)), soft = (p) => p * p * (3 - 2 * p);
  function bez(x1, y1, x2, y2) {
    const c = (a, b, t) => 3 * a * (1 - t) * (1 - t) * t + 3 * b * (1 - t) * t * t + t * t * t;
    return (p) => { if (p <= 0) return 0; if (p >= 1) return 1; let lo = 0, hi = 1, t = p; for (let i = 0; i < 40; i++) { t = (lo + hi) / 2; c(x1, x2, t) < p ? (lo = t) : (hi = t); } return c(y1, y2, t); };
  }
  const ease = {
    morph: bez(0.5, 0, 0.1, 1),   // most morphs: quick start, long soft landing
    snap: bez(0.2, 0.6, 0.1, 1),  // already moving when we see it
    open: bez(0.7, 0, 0.2, 1),    // a window opening to the full frame
    gulp: bez(0.5, 0, 0.9, 0.6),  // being pulled in: ends at top speed
  };
  const fn = (e) => (typeof e === "function" ? e : g.parseEase(e));

  // Runs draw(p) for p 0..1. A setter is used, not onUpdate, so jumping to any time still draws.
  function run(tl, t, dur, draw) {
    const o = { _p: 0, get p() { return this._p; }, set p(v) { this._p = v; draw(v); } };
    tl.fromTo(o, { p: 0 }, { p: 1, duration: dur, ease: "none", immediateRender: false }, t);
    return t + dur;
  }

  /* ---------- 1. BOX: dot, pill, circle, card, window, line, full frame ---------- */
  // state: {x,y,w,h,r,bg,shadow,line} x,y = centre in px. show = which child is visible
  function box(target, s) {
    const E = el(target), kids = [...E.children];
    E.style.position = "absolute"; E.style.overflow = "hidden"; E.style.left = E.style.top = "0px";
    kids.forEach((k) => { k.style.position = "absolute"; k.style.left = k.style.top = "50%"; k.style.opacity = 0; });
    const edges = (v) => [v.x - v.w / 2, v.x + v.w / 2, v.y - v.h / 2, v.y + v.h / 2];
    const paint = (L, R, T, B, r, bg, sh, ln) => {
      E.style.transform = `translate(${L}px,${T}px)`; E.style.width = Math.max(0, R - L) + "px"; E.style.height = Math.max(0, B - T) + "px";
      E.style.borderRadius = Math.min(r, (R - L) / 2, (B - T) / 2) + "px"; E.style.background = bg; E.style.boxShadow = sh; if (ln) E.style.border = ln;
    };
    const kid = (k, o, sc, b) => { if (!k) return; k.style.opacity = o; k.style.transform = `translate(-50%,-50%) scale(${sc})`; k.style.filter = b > 0.05 ? `blur(${b}px)` : "none"; };
    const none = "0px 0px 0px 0px rgba(0,0,0,0)";
    let now = { r: 40, bg: "#ffffff", shadow: none, ...s };
    const find = (q) => (q ? E.querySelector(q) : null);
    paint(...edges(now), now.r, now.bg, now.shadow, now.line); kid(find(now.show), 1, 1, 0);

    // o.lead: "left|right|up|down" that edge goes first and the far edge catches up (stretch)
    // o.squeeze: dips a little first, o.out / o.in: when the old and new contents swap (share of the move)
    function to(tl, next, t, dur = 14 * F, o = {}) {
      const a = now, b = { ...now, show: null, ...next }, ea = edges(a), eb = edges(b), e = fn(o.ease || ease.morph), lag = o.lag ?? 0.3;
      const early = (p) => e(part(p, 0, 1 - lag)), late = (p) => e(part(p, lag, 1)), L = o.lead;
      const w = [L === "left" ? early : L === "right" ? late : e, L === "right" ? early : L === "left" ? late : e, L === "up" ? early : L === "down" ? late : e, L === "down" ? early : L === "up" ? late : e];
      const bg = g.utils.interpolate(a.bg, b.bg), sh = g.utils.interpolate(a.shadow, b.shadow), out = o.out || [0, 0.18], inn = o.in || [0.4, 0.75];
      const ka = find(a.show), kb = find(b.show), same = ka && ka === kb; let ks = 1;
      if (o.squeeze) { // small dip so the opening feels like a push
        const q = o.squeeze === true ? 0.07 : o.squeeze, d = 6 * F, m = { ...a };
        run(tl, t - d, d, (p) => { const k = 1 - q * soft(p), v = { ...m, w: m.w * k, h: m.h * k }; paint(...edges(v), m.r, m.bg, m.shadow, m.line); if (ka) kid(ka, 1, k, 0); });
        ea.splice(0, 4, ...edges({ ...a, w: a.w * (1 - q), h: a.h * (1 - q) })); ks = 1 - q;
      }
      run(tl, t, dur, (p) => {
        const v = w.map((f, i) => mix(ea[i], eb[i], f(p))), k = e(p);
        paint(...v, mix(Math.min(a.r, a.w / 2, a.h / 2), Math.min(b.r, b.w / 2, b.h / 2), k), bg(k), sh(k), p > 0.5 ? b.line : a.line);
        if (same) return kid(ka, 1, mix(ks, 1, k), 0);
        const x = part(p, ...out), y = part(p, ...inn);
        kid(ka, 1 - x, ks * (1 - 0.06 * x), 8 * x); kid(kb, soft(y), 0.94 + 0.06 * soft(y), 8 * (1 - y));
      });
      now = b; return t + dur;
    }
    const api = { el: E, to, get now() { return now; }, hide(tl, t) { tl.set(E, { autoAlpha: 0 }, t); return api; }, showAt(tl, t) { tl.set(E, { autoAlpha: 0 }, 0).set(E, { autoAlpha: 1 }, t); return api; } };
    return api;
  }

  /* ---------- 2. FORM: any outline to any other outline ---------- */
  // unit shapes: centred on 0,0 and about 100 across
  const P = (r) => (n, f) => Array.from({ length: n }, (_, i) => f((i / n) * Math.PI * 2 - Math.PI / 2, r));
  const poly = (pts) => "M" + pts.map((p) => p.map((v) => v.toFixed(3)).join(",")).join("L") + "Z";
  const shapes = {
    circle: () => "M0,-50A50,50 0 1 1 0,50A50,50 0 1 1 0,-50Z",
    square: (r = 0) => shapes.rect(100, 100, r),
    rect: (w = 160, h = 90, r = 12) => { const x = w / 2, y = h / 2; r = Math.min(r, x, y); return `M0,${-y}H${x - r}A${r},${r} 0 0 1 ${x},${-y + r}V${y - r}A${r},${r} 0 0 1 ${x - r},${y}H${-x + r}A${r},${r} 0 0 1 ${-x},${y - r}V${-y + r}A${r},${r} 0 0 1 ${-x + r},${-y}Z`; },
    pill: (w = 200, h = 60) => shapes.rect(w, h, h / 2),
    // soft four-point star. pinch 0.05 thin .. 0.4 fat
    star: (pinch = 0.16) => { const k = 50 * pinch; return `M0,-50Q${k},${-k} 50,0Q${k},${k} 0,50Q${-k},${k} -50,0Q${-k},${-k} 0,-50Z`; },
    flower: (n = 6, dip = 0.2) => poly(P(50)(360, (a, r) => { const q = r * (1 - dip + dip * Math.pow(Math.abs(Math.cos((n * (a + Math.PI / 2)) / 2)), 0.75)); return [Math.cos(a) * q, Math.sin(a) * q]; })),
    heart: () => "M0,-28C-10,-48 -50,-48 -50,-14C-50,14 -18,32 0,48C18,32 50,14 50,-14C50,-48 10,-48 0,-28Z",
    drop: () => "M0,-55C10,-30 38,-10 38,15A38,38 0 1 1 -38,15C-38,-10 -10,-30 0,-55Z",
    bubble: () => "M0,-40H30A20,20 0 0 1 50,-20V8A20,20 0 0 1 30,28H-8L-26,46V28H-30A20,20 0 0 1 -50,8V-20A20,20 0 0 1 -30,-40Z",
    play: () => "M-30,-44Q-30,-54 -20,-49L42,-8Q52,0 42,8L-20,49Q-30,54 -30,44Z",
    tick: () => "M-46,4L-32,-10L-12,10L32,-34L46,-20L-12,38Z",
  };
  const N = 360, cache = new Map();
  const area = (p) => { let s = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) s += (p[j][0] - p[i][0]) * (p[j][1] + p[i][1]); return s / 2; };
  const mid = (p) => p.reduce((a, q) => [a[0] + q[0] / p.length, a[1] + q[1] / p.length], [0, 0]);
  // turns a path into evenly spaced points, one list for each separate piece
  function pieces(d) {
    if (cache.has(d)) return cache.get(d);
    const e = document.createElementNS(NS, "path"), out = [];
    // pieces are cut by length, so "m" drawn from the last point still works
    e.setAttribute("d", d); const abs = d.match(/M[^Mm]*(?:m[^Mm]*)*/g) || [d];
    abs.forEach((s) => { if (/m/.test(s.slice(1))) throw Error("morph-kit: use capital M for every piece of the path"); e.setAttribute("d", s); const len = e.getTotalLength(); if (len < 0.01) return; const p = []; for (let i = 0; i < N; i++) { const q = e.getPointAtLength((len * i) / N); p.push([q.x, q.y]); } out.push(p); });
    out.sort((a, b) => Math.abs(area(b)) - Math.abs(area(a))); cache.set(d, out); return out;
  }
  // same direction round, and the start point that makes points travel least
  function align(a, b) {
    if (area(a) * area(b) < 0) b = [...b].reverse();
    let best = 1 / 0, at = 0; const ca = mid(a), cb = mid(b);
    for (let s = 0; s < N; s += 3) { let c = 0; for (let i = 0; i < N; i += 6) { const q = b[(i + s) % N]; c += (a[i][0] - ca[0] - q[0] + cb[0]) ** 2 + (a[i][1] - ca[1] - q[1] + cb[1]) ** 2; } if (c < best) { best = c; at = s; } }
    return b.map((_, i) => b[(i + at) % N]);
  }
  // extra pieces (holes, dots, more letters) grow out of, or shrink into, the nearest piece
  function pair(da, db) {
    const A = [...pieces(da)], B = [...pieces(db)], out = [], n = Math.max(A.length, B.length);
    const seed = (p, big) => { const c = mid(p), near = big.reduce((m, q) => { const k = mid(q); const d = (k[0] - c[0]) ** 2 + (k[1] - c[1]) ** 2; return d < m[0] ? [d, k] : m; }, [1 / 0, c])[1]; return p.map((q) => [near[0] + (q[0] - c[0]) * 0.001, near[1] + (q[1] - c[1]) * 0.001]); };
    for (let i = 0; i < n; i++) { const a = A[i] || seed(B[i], A), b = B[i] || seed(A[i], B); out.push([a, align(a, b)]); }
    return out;
  }
  const place = (pts, v) => { const c = Math.cos((v.rot * Math.PI) / 180) * (v.s / 100), s = Math.sin((v.rot * Math.PI) / 180) * (v.s / 100); return "M" + pts.map((q) => (v.x + q[0] * c - q[1] * s).toFixed(2) + "," + (v.y + q[0] * s + q[1] * c).toFixed(2)).join("L") + "Z"; };

  // target: an svg <path> gets the outline and fill. Any other element is seen THROUGH the shape, like a window.
  // state: {shape, x, y, s, rot, fill}. s: size, where 100 draws the shape at its own size (most are 100 px across)
  function form(target, s) {
    const E = el(target), svg = E instanceof SVGElement && E.tagName === "path";
    let now = { shape: shapes.circle(), x: 960, y: 540, s: 100, rot: 0, fill: "#000000", ...s };
    const put = (d, fill, open) => { if (svg) { E.setAttribute("d", d); E.setAttribute("fill", fill); E.setAttribute("fill-rule", "evenodd"); } else E.style.clipPath = open ? "none" : `path(evenodd,"${d}")`; };
    const still = (v) => put(pieces(v.shape).map((p) => place(p, v)).join(""), v.fill);
    still(now);
    // o.turn: extra spin in degrees, left on at the end: use 90 for star or circle, 60 for flower, 360 for anything else.
    // o.full: the window ends fully open, o.lag: outline changes after the move (0..0.5)
    function to(tl, next, t, dur = 14 * F, o = {}) {
      const a = { ...now, rot: now.rot % 360 }, b = { ...now, rot: next.shape ? 0 : now.rot % 360, ...next }, pr = pair(a.shape, b.shape), e = fn(o.ease || ease.morph), sh = fn(o.shapeEase || o.ease || ease.morph), col = g.utils.interpolate(a.fill, b.fill), turn = o.turn || 0, lag = o.lag || 0;
      const lo = Math.max(a.s, 0.5), hi = Math.max(b.s, 0.5);
      run(tl, t, dur, (p) => {
        const k = e(p), m = sh(part(p, lag, 1)), v = { x: mix(a.x, b.x, k), y: mix(a.y, b.y, k), s: p >= 1 ? b.s : p <= 0 ? a.s : lo * Math.pow(hi / lo, k), rot: mix(a.rot, b.rot + turn, k) };
        put(pr.map(([A, B]) => place(A.map((q, i) => [mix(q[0], B[i][0], m), mix(q[1], B[i][1], m)]), v)).join(""), col(k), o.full && p >= 1);
      });
      now = { ...b, rot: b.rot + turn }; return t + dur;
    }
    return { el: E, to, get now() { return now; } };
  }

  /* ---------- 3. SHEET: a small tile stretches open like cloth and fills the frame ---------- */
  // scene is seen through the sheet. a and b are {x,y,w,h,r}. dir: which way it is pulled
  function sheet(tl, scene, a, b, t, dur = 18 * F, o = {}) {
    const E = el(scene), dir = o.dir || "up", side = dir === "left" || dir === "right", flip = dir === "down" || dir === "right", e = fn(o.ease || ease.morph), lag = o.lag ?? 0.3;
    const R = (v) => { const c = side ? { x: v.y, y: v.x, w: v.h, h: v.w } : v, y = flip ? -c.y : c.y; return { L: c.x - c.w / 2, R: c.x + c.w / 2, T: y - c.h / 2, B: y + c.h / 2, r: v.r || 0 }; };
    const A = R(a), B = R(b), pt = (x, y) => { if (flip) y = -y; return side ? `${y.toFixed(1)},${x.toFixed(1)}` : `${x.toFixed(1)},${y.toFixed(1)}`; };
    const draw = (p) => {
      if (p >= 1 && o.full !== false) return void (E.style.clipPath = "none");
      const f = e(part(p, 0, 1 - lag)), n = e(part(p, lag, 1)); // f = front edge, n = near edge
      const tl_ = mix(A.L, B.L, f), tr = mix(A.R, B.R, f), y0 = mix(A.T, B.T, f), bl = mix(A.L, B.L, n), br = mix(A.R, B.R, n), y1 = mix(A.B, B.B, n), h = y1 - y0, r = mix(A.r, B.r, f);
      E.style.clipPath = `path("M${pt(tl_, y0 + r)}Q${pt(tl_, y0)} ${pt(tl_ + r, y0)}L${pt(tr - r, y0)}Q${pt(tr, y0)} ${pt(tr, y0 + r)}` +
        `C${pt(mix(tr, br, 0.62), y0 + h * 0.3)} ${pt(br, y0 + h * 0.55)} ${pt(br, y1 - r)}Q${pt(br, y1)} ${pt(br - r, y1)}L${pt(bl + r, y1)}Q${pt(bl, y1)} ${pt(bl, y1 - r)}` +
        `C${pt(bl, y0 + h * 0.55)} ${pt(mix(tl_, bl, 0.62), y0 + h * 0.3)} ${pt(tl_, y0 + r)}Z")`;
    };
    tl.set(E, { autoAlpha: 0 }, 0).set(E, { autoAlpha: 1 }, t); draw(0);
    return run(tl, t, dur, draw);
  }

  /* ---------- 4. SPLIT and JOIN: one card becomes many, or many become one ---------- */
  // cards sit at their final places. Each starts as its own slice of the one card.
  const rect = (x) => { const e = el(x), r = e.getBoundingClientRect(), h = (document.querySelector("[data-composition-id]") || document.body).getBoundingClientRect(); return { L: r.left - h.left, T: r.top - h.top, w: r.width, h: r.height }; };
  const asRect = (v) => (v.w && v.x !== undefined && !v.nodeType ? { L: v.x - v.w / 2, T: v.y - v.h / 2, w: v.w, h: v.h } : rect(v));
  function split(tl, one, cards, t, dur = 16 * F, o = {}) {
    // where each card lives is read once, so split then join on the same cards works
    const C = all(cards), O = asRect(one.now || one); C.forEach((c) => (c._mo = c._mo || { r: rect(c), x: c.offsetLeft, y: c.offsetTop, rad: parseFloat(getComputedStyle(c).borderTopLeftRadius) || 0 })); const rs = C.map((c) => c._mo.r), L = Math.min(...rs.map((r) => r.L)), T = Math.min(...rs.map((r) => r.T)), W = Math.max(...rs.map((r) => r.L + r.w)) - L, H = Math.max(...rs.map((r) => r.T + r.h)) - T, back = o.back;
    const e = fn(o.ease || ease.morph), gap = o.stagger ?? 0;
    C.forEach((c, i) => {
      const r = rs[i], rad = c._mo.rad, kids = [...c.children], ox = c._mo.x, oy = c._mo.y; c.style.left = c.style.top = "0px"; c.style.right = c.style.bottom = "auto"; c.style.margin = 0; c.style.position = "absolute"; c.style.overflow = "hidden";
      const R0 = o.r ?? 40; // corner of the one card
      // slices grow to meet each other: neighbours share a line, so no gaps show at the start
      const n = (v, lo, size, all_) => { const m = all_.filter((q) => q > v + 1).sort((x, y) => x - y)[0]; return m; };
      const s0 = O.L + ((r.L - L) / W) * O.w, nx = n(r.L, 0, 0, rs.filter((q) => q.T < r.T + r.h - 2 && q.T + q.h > r.T + 2).map((q) => q.L)), s1 = nx === undefined ? O.L + O.w : O.L + ((nx - L) / W) * O.w;
      const v0 = O.T + ((r.T - T) / H) * O.h, ny = n(r.T, 0, 0, rs.filter((q) => q.L < r.L + r.w - 2 && q.L + q.w > r.L + 2).map((q) => q.T)), v1 = ny === undefined ? O.T + O.h : O.T + ((ny - T) / H) * O.h;
      const dx = r.L - ox, dy = r.T - oy; // where the card's own parent sits
      const draw = (q) => { const p = back ? 1 - q : q, k = back ? 1 - e(q) : e(p), x0 = mix(s0, r.L, k), y0 = mix(v0, r.T, k), w0 = mix(s1 - s0 + (nx === undefined ? 0 : 1), r.w, k), h0 = mix(v1 - v0 + (ny === undefined ? 0 : 1), r.h, k);
        c.style.transform = `translate(${x0 - dx}px,${y0 - dy}px)`; c.style.width = w0 + "px"; c.style.height = h0 + "px";
        c.style.borderRadius = rad * k + "px";
        // every slice is cut by the outline of the whole group, so uneven slices still make a clean circle or card
        const gl = mix(O.L, L, k), gt = mix(O.T, T, k), gr = mix(O.L + O.w, L + W, k), gb = mix(O.T + O.h, T + H, k);
        c.style.clipPath = k > 0.985 ? "none" : `inset(${gt - y0}px ${x0 + w0 - gr}px ${y0 + h0 - gb}px ${gl - x0}px round ${mix(Math.min(R0, O.w / 2, O.h / 2), rad, k)}px)`; kids.forEach((x) => (x.style.opacity = back ? part(p, 0.8, 1) : soft(part(p, 0.4, 0.8)))); };
      if (back) { draw(0); run(tl, t + i * gap, dur, draw); } else { draw(0); tl.set(c, { autoAlpha: 0 }, 0).set(c, { autoAlpha: 1 }, t); run(tl, t + i * gap, dur, draw); }
    });
    return t + dur + (C.length - 1) * gap;
  }
  // many cards close up into one. After it ends, hide the cards and show the one
  const join = (tl, cards, one, t, dur = 14 * F, o = {}) => split(tl, one, cards, t, dur, { ...o, back: true });

  /* ---------- 5. GOO: shapes that touch flow together like drops ---------- */
  let nth = 0;
  function filter(id, blur, gain, cut) {
    let host = document.getElementById("mo-defs"); if (!host) { host = document.createElementNS(NS, "svg"); host.id = "mo-defs"; host.setAttribute("style", "position:absolute;width:0;height:0"); document.body.appendChild(host); }
    host.insertAdjacentHTML("beforeend", `<filter id="${id}" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB"><feGaussianBlur in="SourceGraphic" stdDeviation="${blur}"/><feColorMatrix values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 ${gain} ${cut}"/></filter>`);
    return `url(#${id})`;
  }
  // plain shapes only: text inside goo melts. on..off = when the effect runs, so still shapes stay crisp
  function goo(tl, wrap, on, off, strength = 18) { const f = filter("mo-goo-" + ++nth, strength, 22, -9), E = el(wrap); tl.set(E, { filter: "none" }, 0).set(E, { filter: f }, on).set(E, { filter: "none" }, off); }
  // many small things are pulled into one point. Returns a list of landing times, first to last
  function gather(tl, items, to, t, dur = 14 * F, o = {}) {
    const I = all(items), r = rand(o.seed || 3), lands = [];
    I.forEach((x, i) => { const q = rect(x), dx = to.x - q.L - q.w / 2, dy = to.y - q.T - q.h / 2, at = t + (o.spread ?? 5 * F) * r(), e = ease.gulp, bend = (o.bend ?? 0.25) * (i % 2 ? 1 : -1); lands.push(at + dur);
      run(tl, at, dur, (p) => { const k = e(p), b = Math.sin(k * Math.PI) * bend; x.style.transform = `translate(${dx * k - dy * b}px,${dy * k + dx * b}px) scale(${mix(1, o.small ?? 0.55, k)})`; x.style.opacity = 1 - part(p, 0.9, 1); }); });
    return lands.sort((a, b) => a - b);
  }
  const rand = (seed) => { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };

  /* ---------- 6. MELT: a word or logo flows into another word or logo ---------- */
  // wrap holds a and b, one on top of the other, same colour, big and bold
  function melt(tl, wrap, a, b, t, dur = 16 * F, o = {}) {
    const W = el(wrap), A = el(a), B = el(b), f = filter("mo-melt-" + ++nth, 1.5, 30, -10), m = o.blur ?? 20; B.style.opacity = 0;
    return run(tl, t, dur, (p) => {
      const end = p <= 0 || p >= 1, x = part(p, 0, 0.75), y = part(p, 0.25, 1); W.style.filter = end ? "none" : f;
      A.style.filter = end ? "none" : `blur(${m * x}px)`; B.style.filter = end ? "none" : `blur(${m * (1 - y)}px)`;
      A.style.opacity = p <= 0 ? 1 : p >= 1 ? 0 : Math.pow(1 - x, 0.60); B.style.opacity = p <= 0 ? 0 : p >= 1 ? 1 : Math.pow(y, 0.60);
    });
  }

  /* ---------- 7. DUST: a word breaks into bits that fly and build the next word ---------- */
  // reads the pixels of a text element. For a logo, pass o.inkA / o.inkB = (ctx) => draw it yourself in frame px
  function ink(x, W, H, draw) {
    const c = document.createElement("canvas"); c.width = W; c.height = H; const q = c.getContext("2d", { willReadFrequently: true });
    if (draw) draw(q); else { // every bit of text is drawn where it sits, so split words work too
      const w = document.createTreeWalker(el(x), NodeFilter.SHOW_TEXT), k = document.createRange(), h = (document.querySelector("[data-composition-id]") || document.body).getBoundingClientRect();
      for (let m; (m = w.nextNode()); ) { if (!m.data.trim()) continue; const s = getComputedStyle(m.parentElement); k.selectNodeContents(m); const b = k.getBoundingClientRect(); q.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`; q.letterSpacing = s.letterSpacing === "normal" ? "0px" : s.letterSpacing; q.textBaseline = "middle"; q.fillText(m.data, b.left - h.left, b.top - h.top + b.height / 2); }
    }
    return q.getImageData(0, 0, W, H).data;
  }
  function dust(tl, canvas, a, b, t, dur = 48 * F, o = {}) {
    const C = el(canvas), W = (C.width = o.w || 1920), H = (C.height = o.h || 1080), q = C.getContext("2d"), n = o.n || 2600, r = rand(o.seed || 11), A = el(a), B = el(b), cols = o.colors || ["#4b6bff", "#ff5a7a", "#a86bff"];
    const pick = (d) => { const all_ = []; for (let y = 0; y < H; y += 3) for (let x = 0; x < W; x += 3) if (d[(y * W + x) * 4 + 3] > 120) all_.push([x, y]); if (!all_.length) throw Error("morph-kit dust: found no ink. Is the font loaded and the text in the frame?"); return Array.from({ length: n }, () => all_[(r() * all_.length) | 0]); };
    const byX = (l) => l.sort((u, v) => u[0] - v[0]), S = byX(pick(ink(a, W, H, o.inkA))), E = byX(pick(ink(b, W, H, o.inkB))), ra = rect(a), rb = rect(b), up = o.lift ?? 260;
    const D = S.map((s, i) => { const e = E[i], u = i / n; return { s, e, at: u * 0.34 + r() * 0.05, dx: (r() - 0.35) * 900, dy: -up * (1.9 * r() - 0.6 + 0.35 * Math.sin(u * 5)), z: 0.6 + r() * r() * 3.4, c: cols[(r() * cols.length) | 0] }; });
    B.style.opacity = 0; const wipe = (e, p, show) => { const v = `linear-gradient(90deg,${show ? "#000" : "transparent"} ${p * 116 - 16}%,${show ? "transparent" : "#000"} ${p * 116}%)`; e.style.webkitMaskImage = v; e.style.maskImage = v; };
    const clear = (e) => { e.style.webkitMaskImage = "none"; e.style.maskImage = "none"; };
    return run(tl, t, dur, (p) => {
      q.clearRect(0, 0, W, H); const x = part(p, 0, 0.42), y = part(p, 0.6, 0.98);
      if (p <= 0) { A.style.opacity = 1; B.style.opacity = 0; clear(A); return; } if (p >= 1) { A.style.opacity = 0; B.style.opacity = 1; clear(B); return; }
      A.style.opacity = x < 1 ? 1 : 0; wipe(A, x, false); B.style.opacity = y > 0 ? 1 : 0; wipe(B, y, true);
      const pos = (d, k) => { const h = Math.sin(k * Math.PI); return [mix(d.s[0], d.e[0], k) + d.dx * h, mix(d.s[1], d.e[1], k) + d.dy * h]; };
      for (const d of D) { const k0 = part(p, d.at, d.at + 0.6); if (k0 <= 0 || k0 >= 1) continue; const k = soft(k0), [x1, y1] = pos(d, k), [x0, y0] = pos(d, soft(cl(k0 - 0.02))), len = Math.hypot(x1 - x0, y1 - y0), h = Math.sin(k0 * Math.PI), w = 3 + 5 * h * d.z;
        q.globalAlpha = Math.min(1, k0 * 12, (1 - k0) * 9); q.strokeStyle = d.c; q.lineWidth = w; q.lineCap = "round"; q.beginPath(); q.moveTo(x0, y0); q.lineTo(x1 + (len < 0.5 ? 0.5 : 0), y1); q.stroke(); }
      q.globalAlpha = 1;
    });
  }

  /* ---------- 8. GAP: words part and a thing grows between them ---------- */
  // row is a centred flex line: word, thing, word. The words move by themselves as the thing grows
  function gap(tl, thing, t, dur = 12 * F, o = {}) {
    const E = el(thing), w = (E._moW = E._moW || E.offsetWidth), m = o.margin ?? 28, e = fn(o.ease || ease.morph); E.style.overflow = "hidden"; E.style.flex = "none";
    const draw = (q) => { const k = o.close ? 1 - e(q) : e(q); E.style.width = w * k + "px"; E.style.marginLeft = E.style.marginRight = m * k + "px"; E.style.opacity = cl(k / 0.1); [...E.children].forEach((c) => (c.style.opacity = soft(part(k, 0.6, 0.95)))); };
    if (!o.close) draw(0); return run(tl, t, dur, draw);
  }

  /* ---------- 9. DRAW: a line draws itself into a ring or logo ---------- */
  function draw(tl, path, t, dur = 14 * F, o = {}) {
    const E = el(path), L = E.getTotalLength(), e = fn(o.ease || ease.morph); E.style.strokeDasharray = `${L} ${L}`;
    const d = (p) => { const k = o.out ? 1 - e(p) : e(p); E.style.strokeDashoffset = L * (1 - k); E.style.opacity = k > 0.002 ? 1 : 0; }; if (!o.out) d(0); return run(tl, t, dur, d);
  }

  window.MO = { F, ease, bez, run, box, form, shapes, sheet, split, join, goo, gather, melt, dust, gap, draw };
})();
