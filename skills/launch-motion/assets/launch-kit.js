/* launch-kit.js - ready-made moves measured from 12 launch films.
   Load after gsap. Every move is worked out from timeline time only, so any frame can be drawn alone.
   Times are in seconds. "cut" times are the first frame of the NEW thing. */
(function () {
  const g = window.gsap, F = 1 / 30;
  const el = (x) => (typeof x === "string" ? document.querySelector(x) : x);

  // cubic-bezier as a plain function, no plugin needed
  function bez(x1, y1, x2, y2) {
    const c = (a, b, t) => 3 * a * (1 - t) * (1 - t) * t + 3 * b * (1 - t) * t * t + t * t * t;
    return (p) => {
      if (p <= 0) return 0;
      if (p >= 1) return 1;
      let lo = 0, hi = 1, t = p;
      for (let i = 0; i < 40; i++) { t = (lo + hi) / 2; c(x1, x2, t) < p ? (lo = t) : (hi = t); }
      return c(y1, y2, t);
    };
  }
  const ease = {
    land: bez(0.2, 0, 0.1, 0.8),      // small word landing
    slam: "expo.out",                 // big thing arriving
    leave: "power3.in",               // speeding up into a cut
    house: "expo.inOut",              // slide or swap in place
    throw: bez(0.93, 0.08, 0.18, 1),  // creep, throw, long settle
    whip: bez(0.5, 0.2, 0, 1),        // camera push: half way by a third of the time
    pull: bez(0.8, 0.1, 0, 0.8),      // camera pull back
    step: bez(0.6, 0.2, 0.1, 0.9),    // card row
    // creep, jump, settle: pre = share before the jump, post = share after, at = when it jumps
    snap: (pre = 0.05, post = 0.11, at = 0.5) => (p) =>
      p <= 0 ? 0 : p >= 1 ? 1 : p < at ? pre * Math.pow(p / at, 4) : 1 - post * Math.pow(1 - (p - at) / (1 - at), 3.5),
  };
  const fn = (e) => (typeof e === "function" ? e : g.parseEase(e));
  // zooms must feel even: move the size by ratio, not by amount
  function zoomEase(from, to, e) {
    const f = fn(e);
    return Math.abs(to - from) < 1e-6 ? f : (p) => (from * Math.pow(to / from, f(p)) - from) / (to - from);
  }
  function zoom(tl, x, from, to, t, dur, e, extra) {
    return tl.fromTo(el(x), { scale: from }, { scale: to, duration: dur, ease: zoomEase(from, to, e || ease.whip), immediateRender: false, ...extra }, t);
  }

  // same "random" numbers every time
  function rand(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

  // put a hidden thing at its starting spot 2 frames early, or motion blur smears the jump into a double image
  const ready = (tl, x, at, cut) => cut > 0 && tl.set(el(x), at, Math.max(0, cut - 2 * F));

  // beat grid. beat(n) gives the frame-exact time of beat n
  function grid(bpm, first = 0, fps = 30) {
    const b = 60 / bpm, r = (t) => Math.round(t * fps) / fps;
    return { len: b, beat: (n) => r(first + n * b), near: (t) => r(first + Math.round((t - first) / b) * b), nearHalf: (t) => r(first + Math.round((t - first) / (b / 2)) * (b / 2)) };
  }
  // start times whose gaps shrink from a to b
  function speedUp(t, n, a, b) { const o = [t]; for (let i = 1; i < n; i++) o.push((t += a * Math.pow(b / a, (i - 1) / Math.max(1, n - 2)))); return o; }

  function split(x, by = "word") {
    const e = el(x); if (e._lk) return e._lk;
    const txt = e.textContent.trim(), parts = by === "word" ? txt.split(/\s+/) : [...txt];
    e.setAttribute("aria-label", txt); e.textContent = "";
    const out = parts.map((w, i) => {
      const s = document.createElement("span"); s.textContent = w === " " ? "\u00a0" : w; s.style.display = "inline-block"; s.setAttribute("aria-hidden", "true");
      if (by === "word" && i) s.style.marginLeft = "0.26em";
      e.appendChild(s); return s;
    });
    return (e._lk = out);
  }

  // words arrive: rise (solid, no fade) | fall | tint (brand colour then ink) | side
  function words(tl, x, t, o = {}) {
    const w = split(x, o.by), k = o.kind || "rise", st = o.stagger ?? (o.by === "letter" ? 1.5 * F : 5 * F), fs = parseFloat(getComputedStyle(el(x)).fontSize);
    w.forEach((s, i) => {
      const at = t + i * st;
      if (k === "rise") { tl.set(s, { opacity: 0 }, 0); ready(tl, s, { y: fs * 0.28 }, at); tl.set(s, { opacity: 1 }, at).fromTo(s, { y: fs * 0.28 }, { y: 0, duration: 8 * F, ease: ease.land, immediateRender: false }, at); }
      if (k === "fall") tl.fromTo(s, { y: -fs * 0.4, opacity: 0 }, { y: 0, opacity: 1, duration: 17 * F, ease: "expo.out" }, at);
      if (k === "side") tl.fromTo(s, { x: fs * 1.1, opacity: 0 }, { x: 0, opacity: 1, duration: 18 * F, ease: "expo.out" }, at);
      if (k === "tint") tl.fromTo(s, { x: fs * 0.35, opacity: 0, filter: "blur(9px)", color: o.tint || "#4b6bff" }, { x: 0, opacity: 1, filter: "blur(0px)", duration: 10 * F, ease: "power3.out" }, at)
        .to(s, { color: o.ink || getComputedStyle(el(x)).color, duration: 8 * F, ease: "sine.inOut" }, at + 6 * F);
    });
    return t + (w.length - 1) * st + 10 * F; // when the full line is readable
  }

  // hold that never freezes: a slow, even change that carries on from the landing.
  // gives back the size it ends at: pass that as `now` to the next cut
  function drift(tl, x, t, dur, o = {}) {
    const a = o.from ?? 1, r = o.rate ?? -0.015; // share per second
    tl.fromTo(el(x), { scale: a }, { scale: a * (1 + r * dur), duration: dur, ease: "none", immediateRender: false }, t);
    return a * (1 + r * dur);
  }

  // old shrinks faster and faster, cut, new starts too big and lands
  function swap(tl, a, b, cut, o = {}) {
    const A = el(a), B = el(b), out = o.out ?? 8 * F, inn = o.in ?? 13 * F, now = o.now ?? 1;
    zoom(tl, A, now, now * (o.small ?? 0.72), cut - out, out, ease.leave);
    tl.set(A, { opacity: 0 }, cut).set(B, { opacity: 0 }, 0).set(B, { opacity: 1 }, cut);
    ready(tl, B, { scale: o.big ?? 2 }, cut); zoom(tl, B, o.big ?? 2, 1, cut, inn, ease.slam);
    return cut + inn;
  }

  // leave at top speed, enter already moving the same way.
  // a and b are the things in the scene, not their backgrounds: a moving background shows a bare edge
  function pushCut(tl, a, b, cut, o = {}) {
    const A = el(a), B = el(b), d = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[o.dir || "left"], n = o.px ?? 120;
    tl.fromTo(A, { x: 0, y: 0 }, { x: d[0] * n, y: d[1] * n, duration: o.out ?? 12 * F, ease: "power4.in", immediateRender: false }, cut - (o.out ?? 12 * F));
    tl.set(A, { opacity: 0 }, cut).set(B, { opacity: 0 }, 0).set(B, { opacity: 1 }, cut);
    ready(tl, B, { x: -d[0] * n * 1.3, y: -d[1] * n * 1.3 }, cut);
    tl.fromTo(B, { x: -d[0] * n * 1.3, y: -d[1] * n * 1.3 }, { x: 0, y: 0, duration: o.in ?? 18 * F, ease: "power3.out", immediateRender: false }, cut);
  }

  // zoom in, cut at the fastest frame, settle
  function zoomCut(tl, a, b, cut, o = {}) {
    const A = el(a), B = el(b), k = o.k ?? 1.2, now = o.now ?? 1; // now: size of a after its drift
    zoom(tl, A, now, now * k, cut - 10 * F, 10 * F, "expo.in", { transformOrigin: o.at || "50% 50%" });
    tl.set(A, { opacity: 0 }, cut).set(B, { opacity: 0 }, 0).set(B, { opacity: 1 }, cut);
    ready(tl, B, { scale: (o.from ?? 0.94) * (o.to ?? 1) }, cut);
    zoom(tl, B, (o.from ?? 0.94) * (o.to ?? 1), o.to ?? 1, cut, 16 * F, "expo.out");
  }

  // hand cursor comes in on a curve, waits, presses. Returns the exact press time given.
  function click(tl, cursor, target, press, o = {}) {
    const c = el(cursor), b = el(target), from = o.from || { x: 500, y: 420 }, go = o.go ?? 18 * F, wait = 4 * F;
    tl.set(c, { opacity: 0 }, 0).set(c, { opacity: 1 }, press - go - wait - 2 * F);
    tl.fromTo(c, { x: from.x }, { x: 0, duration: go, ease: "power2.out", immediateRender: false }, press - go - wait - 2 * F);
    tl.fromTo(c, { y: from.y }, { y: 0, duration: go, ease: "power3.out", immediateRender: false }, press - go - wait - 2 * F);
    tl.to(c, { scale: 0.82, duration: 2 * F, ease: "power2.in" }, press - 2 * F).to(c, { scale: 1, duration: 5 * F, ease: "power2.out" }, press + F);
    tl.fromTo(b, { scale: 1 }, { scale: 0.94, duration: 2 * F, ease: "power2.in", immediateRender: false }, press - 2 * F)
      .to(b, { scale: 1.03, duration: 5 * F, ease: "power2.out" }, press + F).to(b, { scale: 1, duration: 8 * F, ease: "sine.inOut" }, press + 6 * F);
    if (o.leave !== false) tl.to(c, { y: 700, duration: 14 * F, ease: "power3.in" }, press + 10 * F).set(c, { opacity: 0 }, press + 24 * F);
    return press;
  }

  // finger on a phone: a soft see-through dot. Place the dot over the target in the page
  function tap(tl, dot, target, press) {
    const d = el(dot), b = el(target);
    tl.set(d, { opacity: 0, scale: 1.7 }, 0).to(d, { opacity: 0.45, scale: 1, duration: 6 * F, ease: "power2.out" }, press - 8 * F)
      .to(d, { scale: 0.82, duration: 2 * F, ease: "power2.in" }, press - 2 * F).to(d, { scale: 1.5, opacity: 0, duration: 9 * F, ease: "power2.out" }, press + 2 * F);
    if (b) tl.fromTo(b, { scale: 1 }, { scale: 0.92, duration: 2 * F, ease: "power2.in", immediateRender: false }, press - 2 * F).to(b, { scale: 1, duration: 8 * F, ease: "power2.out" }, press + F);
    return press;
  }

  // camera over a scene. a and b say which point of the scene sits in the middle of the frame, and how big:
  // {cx, cy, s} in scene px. Use it on its own wrapper: don't also zoom that wrapper
  function cam(tl, x, a, b, t, dur, e, o = {}) {
    const W = o.w ?? 1920, H = o.h ?? 1080, p = (v) => ({ x: W / 2 - v.cx * v.s, y: H / 2 - v.cy * v.s, scale: v.s }), z = zoomEase(a.s, b.s, e || ease.throw);
    return tl.fromTo(el(x), { transformOrigin: "0 0", ...p(a) }, { ...p(b), duration: dur, ease: z, immediateRender: t === 0 }, t);
  }

  // x starts exactly where another thing sits, at its size, and flies to its own place.
  // Call it before other moves on either one, so both are measured at rest
  function fly(tl, x, from, t, dur = 16 * F, e = "expo.out") {
    const A = el(from).getBoundingClientRect(), B = el(x).getBoundingClientRect(), s = A.height / B.height;
    const st = { x: A.left + A.width / 2 - B.left - B.width / 2, y: A.top + A.height / 2 - B.top - B.height / 2, scale: s };
    tl.set(el(x), { opacity: 0 }, 0); ready(tl, x, st, t); tl.set(el(x), { opacity: 1 }, t).set(el(from), { opacity: 0 }, t);
    return tl.fromTo(el(x), st, { x: 0, y: 0, scale: 1, duration: dur, ease: zoomEase(s, 1, e), immediateRender: false }, t);
  }

  // one box becomes another. Box is full size; only its visible window changes, so corners stay clean.
  // sizes are {w,h,r} in px, centred in the element. Add x,y to move the window away from the centre
  function shape(tl, x, a, b, t, dur, e) {
    const E = el(x), W = E.offsetWidth, H = E.offsetHeight, s = (v) => `inset(${(H - v.h) / 2 + (v.y || 0)}px ${(W - v.w) / 2 - (v.x || 0)}px ${(H - v.h) / 2 - (v.y || 0)}px ${(W - v.w) / 2 + (v.x || 0)}px round ${v.r}px)`;
    return tl.fromTo(E, { clipPath: s(a) }, { clipPath: s(b), duration: dur, ease: e || "expo.out", immediateRender: t === 0 }, t);
  }

  // soft light travels over a, then b travels over the light.
  // order in the page, bottom to top: a, wash, b. b needs its own solid background
  function wash(tl, b, washEl, t, o = {}) {
    const B = el(b), W = el(washEl), up = o.up ?? 7 * F, soft = 28;
    const cover = (E, at, d) => { E.style.setProperty("--p", 0); const v = `linear-gradient(100deg,#000 calc(var(--p)*1% - ${soft}%),transparent calc(var(--p)*1%))`; E.style.webkitMaskImage = v; E.style.maskImage = v; tl.fromTo(E, { "--p": 0 }, { "--p": 100 + soft, duration: d, ease: "power2.inOut" }, at); };
    cover(W, t, up); cover(B, t + up, o.down ?? 8 * F);
  }

  // text shown as if typed. cps = letters a second: 30-35 for texture, about 16 when it must be read
  function type(tl, x, t, cps = 22) { const c = split(x, "letter"); c.forEach((s, i) => tl.set(s, { opacity: 0 }, 0).set(s, { opacity: 1 }, t + i / cps)); return t + c.length / cps; }

  // number rushes, then crawls to its last value
  function count(tl, x, a, b, t, dur = 1.4, fmt = (v) => Math.round(v).toLocaleString("en-US")) {
    const E = el(x), n = Math.round(dur / F), f = fn("power3.out"); E.style.fontVariantNumeric = "tabular-nums";
    for (let i = 0; i <= n; i++) tl.set(E, { textContent: fmt(a + (b - a) * f(i / n)) }, t + i * F);
  }

  // row of cards that keeps rolling. cards sit stacked in the centre
  function row(tl, cards, t, every, o = {}) {
    const C = [...(typeof cards === "string" ? document.querySelectorAll(cards) : cards)], gap = o.gap ?? 680, small = o.small ?? 0.74, d = Math.min(o.dur ?? 23 * F, every);
    const pos = (k) => ({ x: k * gap, scale: k ? small : 1 });
    C.forEach((c, k) => { tl.set(c, { ...pos(k), zIndex: 50 - Math.abs(k) }, 0);
      for (let n = 1; n < C.length; n++) { const at = t + (n - 1) * every; tl.set(c, { zIndex: 50 - Math.abs(k - n) }, at + d * 0.35).fromTo(c, pos(k - n + 1), { ...pos(k - n), duration: d, ease: ease.step, immediateRender: false }, at); } });
  }

  // slow soft light made of big colour blobs plus fine grain
  function light(tl, x, colors, t, dur, o = {}) {
    const E = el(x), r = rand(o.seed ?? 7);
    colors.forEach((c, i) => { const b = document.createElement("div"), s = 60 + r() * 50; b.id = `${E.id || "light"}-blob-${i}`;
      b.style.cssText = `position:absolute;width:${s}%;aspect-ratio:1;left:${r() * 90 - 20}%;top:${r() * 90 - 35}%;border-radius:50%;background:radial-gradient(closest-side,${c},${c}00)`; E.appendChild(b);
      tl.fromTo(b, { xPercent: -8 - r() * 8, yPercent: -6 - r() * 8, scale: 0.92 }, { xPercent: 8 + r() * 10, yPercent: 6 + r() * 8, scale: 1.12, duration: dur, ease: "sine.inOut" }, t); });
    if (o.grain !== 0) { const n = 256, cv = document.createElement("canvas"); cv.width = cv.height = n; const q = cv.getContext("2d"), im = q.createImageData(n, n);
      for (let i = 0; i < n * n; i++) { const v = (r() * 255) | 0; im.data.set([v, v, v, 255], i * 4); } q.putImageData(im, 0, 0);
      const d = document.createElement("div"); d.style.cssText = `position:absolute;inset:0;background:url(${cv.toDataURL()});mix-blend-mode:overlay;opacity:${o.grain ?? 0.12}`; E.appendChild(d); }
  }

  // ---- moves from the third set of films (18 short clips and launch films) ----
  const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  // runs draw(p) for p 0..1. A setter is used, not onUpdate, so jumping to any time still draws
  function run(tl, t, dur, draw) {
    const o = { _p: 0, get p() { return this._p; }, set p(v) { this._p = v; draw(v); } };
    tl.fromTo(o, { p: 0 }, { p: 1, duration: dur, ease: "none", immediateRender: false }, t); draw(0);
    return t + dur;
  }
  // where a thing sits inside the stage of another thing, in stage px
  function spot(x, stage) {
    const pr = stage.getBoundingClientRect(), k = pr.width / stage.offsetWidth || 1;
    if (x && x.x !== undefined && !x.getBoundingClientRect) return { x: x.x, y: x.y, w: x.w || 0, h: x.h || 0 };
    const r = el(x).getBoundingClientRect();
    return { x: (r.left + r.width / 2 - pr.left) / k, y: (r.top + r.height / 2 - pr.top) / k, w: r.width / k, h: r.height / k };
  }

  // GUIDE: one small dot that is never cut. It circles a thing, flies at it and hits it, and the hit is what
  // changes the scene. Give the dot left:0;top:0 in a full-frame stage. The first stop is {t, x, y}. Then:
  //   {t, x, y}                    fly there on a soft curve
  //   {t, hit:"#thing"}            strike its edge at t, at top speed. The thing tips and settles
  //   {t, around:"#thing", turns}  circle it until t. turns 0.5 = half way round, minus = the other way
  // Call it before other moves on the things it hits, so they are measured at rest. Returns {pos, hits}.
  function guide(tl, dot, stops, o = {}) {
    const d = el(dot), P = d.offsetParent || document.body, size = o.size ?? d.offsetWidth, segs = [], hits = [];
    let at = { x: stops[0].x, y: stops[0].y }, t0 = stops[0].t;
    stops.slice(1).forEach((s) => {
      const A = at, a = t0, b = s.t; let f;
      if (s.around) {
        const m = spot(s.around, P), a0 = Math.atan2(A.y - m.y, A.x - m.x), r0 = Math.hypot(A.x - m.x, A.y - m.y);
        const r1 = s.r ?? Math.max(m.w, m.h) * 0.78, e = fn(s.ease || "power2.out"), e2 = fn("power3.out"), n = s.turns ?? 0.5;
        f = (p) => { const q = a0 + Math.PI * 2 * n * e(p), r = r0 + (r1 - r0) * e2(p); return { x: m.x + Math.cos(q) * r, y: m.y + Math.sin(q) * r }; };
      } else {
        let B = { x: s.x, y: s.y }, e = fn(s.ease || "power2.inOut"), bend = s.bend ?? 0.18;
        if (s.hit) {
          const m = spot(s.hit, P); let ux = A.x - m.x, uy = A.y - m.y; const L = Math.hypot(ux, uy) || 1; ux /= L; uy /= L;
          const edge = Math.min(m.w / 2 / Math.max(Math.abs(ux), 1e-3), m.h / 2 / Math.max(Math.abs(uy), 1e-3)) * (s.depth ?? 0.92);
          B = { x: m.x + ux * edge, y: m.y + uy * edge }; e = fn(s.ease || "power3.in"); bend = s.bend ?? 0.3; hits.push(b);
          if (s.tip !== false) {
            const T = el(s.tip || s.hit), rot = (ux >= 0 ? 1 : -1) * (s.deg ?? 12);
            tl.fromTo(T, { rotation: 0, scale: 1 }, { rotation: rot, scale: 0.92, duration: 2 * F, ease: "power2.out", immediateRender: false }, b)
              .to(T, { rotation: 0, scale: 1, duration: 12 * F, ease: "back.out(2.2)" }, b + 2 * F);
          }
        }
        const dx = B.x - A.x, dy = B.y - A.y, C = { x: (A.x + B.x) / 2 - dy * bend, y: (A.y + B.y) / 2 + dx * bend };
        f = (p) => { const q = e(p), i = 1 - q; return { x: i * i * A.x + 2 * i * q * C.x + q * q * B.x, y: i * i * A.y + 2 * i * q * C.y + q * q * B.y }; };
      }
      segs.push({ a, b, f }); at = f(1); t0 = b;
    });
    const end = t0, first = { x: stops[0].x, y: stops[0].y };
    const pos = (t) => { if (!segs.length || t <= segs[0].a) return first; for (const s of segs) if (t <= s.b) return s.f(clamp((t - s.a) / (s.b - s.a || 1e-6))); return at; };
    run(tl, 0, end, (v) => {
      const t = v * end, p = pos(t), q = pos(t - F / 2), r = pos(t + F / 2), vx = r.x - q.x, vy = r.y - q.y;
      const k = Math.min(2.2, Math.hypot(vx, vy) / (size * 1.1)) * (o.stretch ?? 1);   // round when slow, a pill when fast
      g.set(d, { x: p.x - size / 2, y: p.y - size / 2, rotation: k > 0.05 ? (Math.atan2(vy, vx) * 180) / Math.PI : 0, scaleX: 1 + k, scaleY: 1 - 0.12 * k });
    });
    return { pos, hits };
  }

  // WORLD: a new colour world opens as a circle from one spot, usually the thing the guide just hit.
  // The layer is the new scene, full frame, stacked above the old one. o.rim = a round outline to ride the edge
  function world(tl, layer, from, t, dur = 12 * F, o = {}) {
    const L = el(layer), P = L.offsetParent || document.body, c = spot(from, P), W = L.offsetWidth, H = L.offsetHeight;
    const R = Math.hypot(Math.max(c.x, W - c.x), Math.max(c.y, H - c.y)) + 4, e = fn(o.ease || "power2.out"), rim = o.rim && el(o.rim);
    if (rim) g.set(rim, { opacity: 0 });
    let mine = false;   // several worlds may share one rim: only the one that is opening may touch it
    return run(tl, t, dur, (p) => {
      const r = R * e(p), on = p > 0 && p < 1;
      L.style.clipPath = `circle(${r.toFixed(1)}px at ${c.x}px ${c.y}px)`;
      if (rim && (on || mine)) { g.set(rim, { x: c.x - r, y: c.y - r, width: r * 2, height: r * 2, opacity: on ? 0.7 * (1 - p) : 0 }); mine = on; }
    });
  }

  // RING: things sit on a circle round a centre line and turn slowly. Give each item left:0;top:0.
  // c = {x,y} middle of the ring in stage px. Starts small in the middle, opens, turns, closes again
  function ring(tl, items, c, t, dur, o = {}) {
    const E = typeof items === "string" ? [...document.querySelectorAll(items)] : [...items], n = E.length;
    const rx = o.rx ?? 560, ry = o.ry ?? 330, turns = o.turns ?? 0.2, inT = o.in ?? 14 * F, every = o.every ?? 1.5 * F, out = o.out ?? 8 * F;
    const eIn = fn("expo.out"), eOut = fn("power3.in");
    return run(tl, t, dur, (v) => {
      const tt = v * dur, live = v > 0 && v < 1;
      E.forEach((e, i) => {
        const gr = eIn(clamp((tt - i * every) / inT)), lv = o.leave === false ? 0 : eOut(clamp((tt - (dur - out)) / out));
        const a = (i / n) * Math.PI * 2 + (o.start ?? -Math.PI / 2) + Math.PI * 2 * turns * (tt / dur), k = (0.35 + 0.65 * gr) * (1 - 0.55 * lv);
        g.set(e, { xPercent: -50, yPercent: -50, x: c.x + Math.cos(a) * rx * k, y: c.y + Math.sin(a) * ry * k, scale: gr * (1 - lv) * (1 + 0.12 * Math.sin(a)),
          opacity: live || o.leave === false ? Math.min(1, gr * 4) * (1 - lv) : 0, zIndex: Math.round(50 + 40 * Math.sin(a)) });
      });
    });
  }

  // SLOT: one word in a line keeps changing while the rest of the line stays. Put the choices in one holder:
  // <span id="slot"><b>brand</b><b>website</b><b>reality</b></span>. The line closes up or opens to fit each one.
  // t = first frame of the second choice. Returns the first frame of the last choice
  function slot(tl, holder, t, o = {}) {
    const H = el(holder), kids = [...H.children], every = o.every ?? 14 * F, dur = o.dur ?? 7 * F;
    g.set(H, { display: "inline-grid", verticalAlign: "baseline" }); g.set(kids, { gridArea: "1 / 1", justifySelf: "start", whiteSpace: "nowrap", display: "block" });
    const w = kids.map((k) => k.offsetWidth), h = kids[0].offsetHeight * (o.rise ?? 0.4);
    g.set(H, { width: w[0] }); tl.set(kids.slice(1), { opacity: 0 }, 0);
    kids.slice(1).forEach((k, i) => {
      const T = t + i * every, old = kids[i];
      tl.to(old, { y: -h, opacity: 0, duration: 3 * F, ease: "power2.in" }, T - 3 * F);
      ready(tl, k, { y: h }, T); tl.set(k, { opacity: 1 }, T).fromTo(k, { y: h }, { y: 0, duration: dur, ease: "expo.out", immediateRender: false }, T);
      tl.fromTo(H, { width: w[i] }, { width: w[i + 1], duration: dur, ease: ease.house, immediateRender: false }, T - 2 * F);
    });
    return t + (kids.length - 2) * every;
  }

  window.LK = { F, ready, ease, bez, zoomEase, zoom, rand, grid, speedUp, split, words, drift, swap, pushCut, zoomCut, click, tap, cam, fly, shape, wash, type, count, row, light, guide, world, ring, slot };
})();
