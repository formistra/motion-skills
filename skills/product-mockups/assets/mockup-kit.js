/* Mockup kit: browser, app window, laptop, phone, tablet, tiled walls and photo screens, in real 3D.
   Needs gsap. Everything runs from the one paused timeline, so any frame can be drawn on its own.

   Words used here
   - stage: the box that gives depth. One per shot.
   - pose: where a thing sits. x,y,z in px from the middle of the stage. s = size.
     lean: + lays the top away from us (55 = lying on the floor). turn: + sends the right side away.
     spin: turns the thing flat on its own surface. roll: tips the whole picture of it.
   Draw every screen at its full size (laptop 1920x1200) and let the pose shrink it. That keeps text sharp. */
(function () {
  const MK = (window.MK = {});
  const css = `
.mk-stage{position:absolute;inset:0;overflow:hidden}
.mk-world,.mk-obj,.mk-spin,.mk-3d{position:absolute;left:0;top:0;width:0;height:0;transform-style:preserve-3d}
.mk-world{left:50%;top:50%}
.mk-obj,.mk-world{--x:0;--y:0;--z:0;--s:1;--lean:0;--turn:0;--spin:0;--roll:0;transform:translate3d(calc(var(--x)*1px),calc(var(--y)*1px),calc(var(--z)*1px)) rotateZ(calc(var(--roll)*1deg)) rotateY(calc(var(--turn)*1deg)) rotateX(calc(var(--lean)*1deg)) rotateZ(calc(var(--spin)*1deg)) scale3d(var(--s),var(--s),var(--s))}
.mk-face{position:absolute;overflow:hidden;box-sizing:border-box}
.mk-face *{box-sizing:border-box}
.mk-layer,.mk-shadow{position:absolute;pointer-events:none}
.mk-body{position:absolute;overflow:hidden}
.mk-bar{position:absolute;left:0;right:0;top:0;display:flex;align-items:center;font-family:Inter,sans-serif;letter-spacing:0}
.mk-dots{display:flex}.mk-dots i{display:block;border-radius:50%}
.mk-url{flex:1;display:flex;align-items:center;justify-content:center;border-radius:99px;white-space:nowrap}
.mk-far{position:absolute;inset:0;pointer-events:none}
.mk-glare{position:absolute;inset:0;pointer-events:none}`;
  document.head.appendChild(Object.assign(document.createElement("style"), { textContent: css }));

  const E = (c, parent, st, html) => {
    const e = document.createElement("div");
    e.className = c;
    if (st) Object.assign(e.style, st);
    if (html != null) e.innerHTML = html;
    if (parent) parent.appendChild(e);
    return e;
  };
  const el = (x) => (typeof x === "string" ? document.querySelector(x) : x);
  const px = (n) => n + "px";
  const box = (x, y, w, h) => ({ left: px(x), top: px(y), width: px(w), height: px(h) });

  /* Ready-made places to put a thing. Numbers come from the 12 films. */
  MK.POSES = {
    front: { lean: 0, turn: 0, spin: 0, roll: 0 },
    left: { lean: 8, turn: 26, spin: 0, roll: 0 },     // left side near us, right side far
    right: { lean: 8, turn: -26, spin: 0, roll: 0 },   // right side near us
    peek: { lean: 18, turn: 32, spin: -2, roll: 0 },   // strong turn, for lifting a part off
    floor: { lean: 55, turn: 0, spin: 0, roll: 0 },    // lying on the floor, seen from its front edge
    slant: { lean: 50, turn: 0, spin: -32, roll: 0 },  // lying on the floor, turned like a dropped sheet
    wall: { lean: 14, turn: 18, spin: -8, roll: 0 },   // tiled wall leaning away
    // laptop on a table, seen from a little above. The whole laptop fits the frame
    desk: { lean: -16, turn: 28, spin: 0, roll: 0, s: 0.47, x: -120, y: -125 },
    deskRight: { lean: -16, turn: -28, spin: 0, roll: 0, s: 0.47, x: 120, y: -125 },
  };
  const KEYS = ["x", "y", "z", "s", "lean", "turn", "spin", "roll"];
  const read = (p) => {
    p = p || {};
    const base = typeof p === "string" ? MK.POSES[p] : p.pose ? { ...MK.POSES[p.pose], ...p } : p;
    if (!base) throw new Error("mockup-kit: no pose called " + p);
    return base;
  };

  /* depth 2600 = calm lens. 1400 = strong, close lens. */
  MK.stage = (parent, o = {}) => {
    const st = E("mk-stage", el(parent), { perspective: px(o.depth || 2600) });
    st.setAttribute("data-layout-allow-overflow", "");
    st.setAttribute("data-layout-allow-overlap", "");
    // shadows and table light live in their own layer underneath, so they can never spill over a screen
    const g = E("mk-world", st), w = E("mk-world", st);
    w.ground = g;
    w.stage = st;
    w.depth = o.depth || 2600;
    w.now = { x: 0, y: 0, z: 0, s: 1, lean: 0, turn: 0, spin: 0, roll: 0 };
    return w;
  };

  const make = (world, kind, pose) => {
    const obj = E("mk-obj", world), spin = E("mk-spin", obj);
    obj.kind = kind;
    obj.inner = spin;
    obj.world = world;
    obj.now = { x: 0, y: 0, z: 0, s: 1, lean: 0, turn: 0, spin: 0, roll: 0 };
    MK.set(obj, pose || "front");
    return obj;
  };
  const vars = (p) => { const r = {}; KEYS.forEach((k) => (r["--" + k] = p[k])); return r; };

  /* Put a thing somewhere at once, before the film starts. */
  MK.set = (obj, pose) => {
    Object.assign(obj.now, pick(read(pose)));
    pair(obj).forEach((e) => KEYS.forEach((k) => e.style.setProperty("--" + k, obj.now[k])));
    return obj;
  };
  const pair = (o) => (o.ground ? [o, o.ground] : [o]);
  const pick = (p) => { const r = {}; KEYS.forEach((k) => { if (p[k] != null) r[k] = p[k]; }); return r; };

  /* Move a thing to a new pose. Anything you leave out stays as it was.
     then: seconds of slow drift after it lands, so it never freezes. */
  MK.to = (tl, obj, pose, at, dur = 0.9, ease = "expo.out", then = 0) => {
    const a = { ...obj.now }, b = { ...a, ...pick(read(pose)) };
    obj.now = b;
    tl.fromTo(pair(obj), vars(a), { ...vars(b), duration: dur, ease, immediateRender: false }, at);
    if (then) MK.drift(tl, obj, at + dur, then);
    return at + dur;
  };
  /* Slow, steady movement. Default turns it a little and brings it closer. */
  MK.drift = (tl, obj, at, dur, by) => {
    const n = obj.now, d = by || { turn: (n.turn < 0 ? 1 : -1) * dur * 1.2, s: n.s * 0.012 * dur }, b = {};
    Object.keys(d).forEach((k) => (b[k] = n[k] + d[k]));
    return MK.to(tl, obj, b, at, dur, "none");
  };

  /* Solid edge: thin copies stacked behind the face. Works with round corners. */
  const edge = (parent, x, y, w, h, r, deep, col, from = 0) => {
    const n = Math.max(2, Math.round(deep / 2.5));
    for (let i = 0; i <= n; i++) {
      const f = i / n;
      E("mk-layer", parent, { ...box(x, y, w, h), borderRadius: px(r), background: i === n || i === 0 ? col[1] : col[0],
        transform: `translateZ(${from - f * deep}px)` });
    }
  };
  /* Soft shadow on the surface behind or below. gap = how far it floats above that surface. */
  const shade = (parent, x, y, w, h, r, z, o) => {
    const c = o.shadow == null ? 0.28 : o.shadow, gap = o.gap == null ? 60 : o.gap;
    if (!c) return null;
    return E("mk-shadow", parent, { ...box(x + w * 0.02, y + h * 0.03 + gap * 0.4, w * 0.96, h * 0.97), borderRadius: px(r),
      background: `rgba(${o.shadowColor || "12,16,34"},${c})`, filter: `blur(${18 + gap * 0.45}px)`, transform: `translateZ(${z - gap}px)` });
  };
  /* far: "right" | "left" | "top" | "bottom". Softens the far side, like a real lens.
     fade: same words. Melts that side into the background. */
  const FLIP = { right: "to right", left: "to left", top: "to top", bottom: "to bottom" };
  const finish = (face, o) => {
    if (o.far) {
      const m = `linear-gradient(${FLIP[o.far]},transparent 45%,#000 92%)`;
      E("mk-far", face, { backdropFilter: `blur(${o.farBlur || 9}px)`, maskImage: m, webkitMaskImage: m });
    }
    if (o.glare) E("mk-glare", face, { background: `linear-gradient(115deg,rgba(255,255,255,${o.glare}) 0%,rgba(255,255,255,${o.glare * 0.35}) 28%,transparent 28.4%)` });
    if (o.fade) { const m = `linear-gradient(${FLIP[o.fade]},#000 ${o.fadeFrom || 45}%,transparent 98%)`; face.style.maskImage = face.style.webkitMaskImage = m; }
  };
  const fill = (body, html) => { if (html == null) return; if (typeof html === "string") body.innerHTML = html; else body.appendChild(html); };

  /* Plain app window or card with a solid edge. */
  MK.slab = (world, html, o = {}) => {
    const { w = 1600, h = 1000, r = 28, deep = 14 } = o, obj = make(world, "slab", o.pose), s = obj.inner;
    obj.shadow = shade(s, -w / 2, -h / 2, w, h, r, -deep, o);
    if (deep && !o.fade) edge(s, -w / 2, -h / 2, w, h, r, deep, o.edge || ["#cfd3dd", "#e9ebf1"], -0.5);
    const f = (obj.face = E("mk-face", s, { ...box(-w / 2, -h / 2, w, h), borderRadius: px(r), background: o.bg || "#fff",
      border: o.line === 0 ? "" : `${o.line || 2}px solid ${o.lineColor || "rgba(20,24,40,.10)"}` }));
    obj.body = E("mk-body", f, { inset: 0 });
    fill(obj.body, html);
    finish(f, o);
    Object.assign(obj, { w, h, front: 0 });
    return obj;
  };

  /* Browser window. Our own plain design, not a copy of a real one. */
  MK.browser = (world, html, o = {}) => {
    const { w = 1600, h = 1000, bar = 74, dark = false } = o;
    const obj = MK.slab(world, null, { r: 26, ...o, w, h, bg: o.bg || "#fff", edge: o.edge || (dark ? ["#15171d", "#2a2d36"] : undefined) });
    const ink = dark ? "#c9cdd8" : "#5b6170";
    const b = E("mk-bar", obj.face, { height: px(bar), padding: `0 ${bar * 0.4}px`, gap: px(bar * 0.4), background: dark ? "#1d2028" : "#eef0f4", color: ink, fontSize: px(bar * 0.34), fontWeight: 500 });
    b.innerHTML = `<div class="mk-dots" style="gap:${bar * 0.15}px">${["#ff6b5e", "#f7bd45", "#4fc75f"].map((c) => `<i style="width:${bar * 0.22}px;height:${bar * 0.22}px;background:${o.plainDots ? (dark ? "#444956" : "#cdd1da") : c}"></i>`).join("")}</div>
<div class="mk-url" style="height:${bar * 0.6}px;background:${dark ? "#2b2f3a" : "#fff"};max-width:58%;margin:0 auto">${o.url || ""}</div><div style="width:${bar * 0.96}px"></div>`;
    obj.bar = b;
    Object.assign(obj.body.style, { inset: "auto", ...box(0, bar, w, h - bar) });
    fill(obj.body, html);
    if (o.far || o.glare) obj.face.querySelectorAll(".mk-far,.mk-glare").forEach((e) => obj.face.appendChild(e));
    return obj;
  };

  const METAL = {
    dark: { top: "#2b2d33", side: "#1c1d22", rim: "#4a4d56", key: "#111216", keyInk: "#24262c", deck: "linear-gradient(180deg,#26282e,#33363d)" },
    light: { top: "#d5d8de", side: "#a9adb6", rim: "#eef0f3", key: "#24262c", keyInk: "#33363d", deck: "linear-gradient(180deg,#c3c7cf,#dfe2e7)" },
  };
  const keyboard = (w, h, m) => {
    const rows = [[14, "f"], [14], [14], [13], [12], [8]], gap = w * 0.006, rh = (h - gap * 7) / 5.55;
    let y = gap, out = "";
    rows.forEach(([n, f], ri) => {
      const hh = f ? rh * 0.55 : rh, ws = Array(n).fill(1);
      if (ri === 1) ws[13] = 1.5; if (ri === 2) ws[0] = 1.5; if (ri === 3) { ws[0] = 1.8; ws[12] = 1.8; } if (ri === 4) { ws[0] = 2.3; ws[11] = 2.3; } if (ri === 5) ws.splice(0, 8, 1, 1, 1, 1.25, 5.4, 1.25, 1, 2.2);
      const t = ws.reduce((a, b) => a + b, 0), u = (w - gap * (ws.length + 1)) / t;
      let x = gap;
      ws.forEach((k) => { out += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${(u * k).toFixed(1)}" height="${hh.toFixed(1)}" rx="${(w * 0.005).toFixed(1)}" fill="${m.key}" stroke="${m.keyInk}" stroke-width="1.5"/>`; x += u * k + gap; });
      y += hh + gap;
    });
    return `<svg width="${w}" height="${h}" style="display:block">${out}</svg>`;
  };

  /* Laptop with a real hinge. The middle of the thing is the middle of its open screen.
     open: hinge angle. 0 = shut, 104 = normal use. glow: screen light on the table, as "r,g,b". */
  MK.laptop = (world, html, o = {}) => {
    const { w = 1920, h = 1200, open = 104, metal = "dark" } = o, m = typeof metal === "string" ? METAL[metal] : metal;
    const bez = w * 0.014, chin = w * 0.02, W = w + bez * 2, H = h + bez + chin, lidT = w * 0.008, baseT = w * 0.017, D = W * 0.68, r = w * 0.018;
    const obj = make(world, "laptop", o.pose), s = obj.inner;
    const at0 = { transform: `translate3d(0,${h / 2 + chin}px,0)` }, hinge = E("mk-3d", s, at0);
    obj.ground = E("mk-obj", world.ground);
    const table = E("mk-3d", obj.ground, at0);
    MK.set(obj, obj.now);
    // table shadow and screen light
    const floorY = baseT + 6;
    const down = (y, st, c = "mk-shadow") => E(c, table, { ...st, transformOrigin: "50% 0", transform: `translate3d(0,${y}px,0) rotateX(90deg)` });
    const sh = o.shadow == null ? 0.5 : o.shadow;
    if (sh) {
      obj.shadow = down(floorY + (o.gap || 0), { ...box(-W * 0.54, -D * 0.04, W * 1.08, D * 1.12), borderRadius: px(60), background: `rgba(${o.shadowColor || "4,6,14"},${sh})`, filter: `blur(${w * 0.022 + (o.gap || 0) * 0.3}px)` });
      if (!o.gap) down(floorY - 2, { ...box(-W * 0.5, 0, W, D * 1.01), borderRadius: px(r), background: `rgba(${o.shadowColor || "4,6,14"},${Math.min(1, sh * 1.3)})`, filter: `blur(${w * 0.006}px)` });
    }
    if (o.glow) obj.glow = down(floorY - 1, { ...box(-W * 0.85, -D * 0.5, W * 1.7, D * 2.6), background: `radial-gradient(closest-side,rgba(${o.glow},.38),rgba(${o.glow},.12) 55%,transparent)` });
    // base: a stack lying flat, plus a front and two side walls for low views
    const base = E("mk-3d", hinge, { transform: "rotateX(90deg)" });
    // after this turn: x stays, y runs from the hinge toward us, z points up
    const n = 7;
    for (let i = n; i >= 1; i--) { const f = i / n, inset = f > 0.6 ? (f - 0.6) * baseT * 1.4 : 0; E("mk-layer", base, { ...box(-W / 2 + inset, inset, W - inset * 2, D - inset * 2), borderRadius: px(r), background: i === 1 ? m.rim : m.side, transform: `translateZ(${-f * baseT}px)` }); }
    E("mk-layer", base, { ...box(-W / 2 + r, D, W - r * 2, baseT * 0.7), transformOrigin: "50% 0", transform: "rotateX(-90deg)", background: `linear-gradient(180deg,${m.rim},${m.side} 35%)` });
    const deck = E("mk-face", base, { ...box(-W / 2, 0, W, D), borderRadius: px(r), background: m.deck });
    deck.style.boxShadow = `inset 0 0 0 2px ${m.rim}`;
    const kw = W * 0.8, kh = D * 0.46;
    E("", deck, { position: "absolute", ...box((W - kw) / 2, D * 0.09, kw, kh), background: "rgba(0,0,0,.28)", borderRadius: px(10) }, keyboard(kw, kh, m));
    E("", deck, { position: "absolute", ...box(W * 0.31, D * 0.6, W * 0.38, D * 0.35), borderRadius: px(16), background: metal === "light" ? "rgba(255,255,255,.28)" : "rgba(255,255,255,.035)", boxShadow: `inset 0 0 0 2px ${metal === "light" ? "rgba(0,0,0,.12)" : "rgba(0,0,0,.35)"}` });
    obj.deckLight = E("", deck, { position: "absolute", inset: 0, background: o.glow ? `linear-gradient(180deg,rgba(${o.glow},.34),transparent 62%)` : "none" });
    deck.style.transform = "translateZ(0.6px)";
    // lid
    const lid = (obj.lid = E("mk-3d", hinge));
    edge(lid, -W / 2, -H, W, H, r, lidT, [m.side, m.rim], -0.5);
    E("mk-face", lid, { ...box(-W / 2, -H, W, H), borderRadius: px(r), background: `linear-gradient(200deg,${m.rim},${m.top} 45%,${m.side})`, transform: `translateZ(${-lidT - 1.2}px) rotateY(180deg)`, display: "flex", alignItems: "center", justifyContent: "center", backfaceVisibility: "hidden" }, o.mark || "");
    const bezel = E("mk-face", lid, { ...box(-W / 2, -H, W, H), borderRadius: px(r), background: "#07080b", backfaceVisibility: "hidden", boxShadow: `inset 0 0 0 2px ${m.rim}` });
    const f = (obj.face = E("mk-face", bezel, { ...box(bez, bez, w, h), borderRadius: px(r * 0.45), background: o.bg || "#fff" }));
    obj.body = E("mk-body", f, { inset: 0 });
    fill(obj.body, html);
    obj.off = E("", f, { position: "absolute", inset: 0, background: "#050609", opacity: 0 });
    finish(f, o);
    obj.angle = open;
    gsap.set(lid, { rotationX: open - 90 });
    Object.assign(obj, { w, h, W, H, D, hinge });
    return obj;
  };
  /* Open or shut the lid. Also wakes the screen while it opens. */
  MK.lid = (tl, lap, to, at, dur = 1.1, ease = "power3.inOut") => {
    const a = lap.angle;
    lap.angle = to;
    tl.fromTo(lap.lid, { rotationX: a - 90 }, { rotationX: to - 90, duration: dur, ease, immediateRender: false }, at);
    const wake = to > a;
    tl.fromTo([lap.off], { opacity: wake ? 1 : 0 }, { opacity: wake ? 0 : 1, duration: dur * 0.4, ease: "power1.inOut", immediateRender: false }, at + (wake ? dur * 0.45 : 0));
    const lights = [lap.glow, lap.deckLight].filter(Boolean);
    if (lights.length) tl.fromTo(lights, { opacity: wake ? 0 : 1 }, { opacity: wake ? 1 : 0, duration: dur * 0.6, ease: "power1.inOut", immediateRender: false }, at + (wake ? dur * 0.4 : 0));
    return at + dur;
  };
  /* Start with the lid shut. Call once, before MK.lid. */
  MK.shut = (lap) => {
    lap.angle = 0;
    gsap.set(lap.lid, { rotationX: -90 });
    gsap.set(lap.off, { opacity: 1 });
    gsap.set([lap.glow, lap.deckLight].filter(Boolean), { opacity: 0 });
    return lap;
  };

  /* Phone and tablet. deep = thickness. */
  const handheld = (world, html, o, d) => {
    const { w = d.w, h = d.h } = o, bez = w * d.bez, W = w + bez * 2, H = h + bez * 2, r = w * d.r, deep = o.deep || w * d.deep;
    const m = METAL[o.metal || "dark"], obj = make(world, d.kind, o.pose), s = obj.inner;
    obj.shadow = shade(s, -W / 2, -H / 2, W, H, r, -deep, { gap: 90, shadow: 0.34, ...o });
    edge(s, -W / 2, -H / 2, W, H, r, deep, [m.side, m.rim], -0.5);
    E("mk-face", s, { ...box(-W / 2, -H / 2, W, H), borderRadius: px(r), background: `linear-gradient(200deg,${m.rim},${m.top} 45%,${m.side})`, transform: `translateZ(${-deep - 1.2}px) rotateY(180deg)`, backfaceVisibility: "hidden", display: "flex", alignItems: "center", justifyContent: "center" }, o.mark || "");
    const b = E("mk-face", s, { ...box(-W / 2, -H / 2, W, H), borderRadius: px(r), background: "#07080b", boxShadow: `inset 0 0 0 ${Math.max(3, bez * 0.2)}px ${m.rim}`, backfaceVisibility: "hidden" });
    const f = (obj.face = E("mk-face", b, { ...box(bez, bez, w, h), borderRadius: px(r - bez), background: o.bg || "#fff" }));
    obj.body = E("mk-body", f, { inset: 0 });
    fill(obj.body, html);
    if (d.pill && o.pill !== false) E("", f, { position: "absolute", ...box(w * 0.36, w * 0.028, w * 0.28, w * 0.075), borderRadius: "99px", background: "#07080b" });
    finish(f, o);
    Object.assign(obj, { w, h, W, H });
    return obj;
  };
  MK.phone = (world, html, o = {}) => handheld(world, html, o, { kind: "phone", w: 860, h: 1840, bez: 0.028, r: 0.15, deep: 0.085, pill: true });
  MK.tablet = (world, html, o = {}) => handheld(world, html, o, { kind: "tablet", w: 1600, h: 1160, bez: 0.027, r: 0.045, deep: 0.022 });

  /* The pose in which the screen exactly covers a 1920x1080 frame, flat to us.
     Use it to pull out of a full screen, or to dive into one.
     A laptop screen is a bit taller than the frame, so the bottom is cut. edge: "middle" cuts both ends. */
  MK.full = (obj, edge = "top", fw = 1920, fh = 1080) => {
    const lean = obj.kind === "laptop" ? -(obj.angle - 90) : 0, a = ((obj.angle || 90) - 90) * Math.PI / 180;
    const s = Math.max(fw / obj.w, (fh / obj.h)) * 1.012; // a touch over, so round corners stay out of frame
    // a leaning lid swings round its hinge, so its middle is not the middle of the thing
    let y = 0, z = 0;
    if (obj.kind === "laptop") {
      const c = obj.h / 2 + obj.w * 0.02, my = c - c * Math.cos(a), mz = -c * Math.sin(a), b = -a;
      y = -(my * Math.cos(b) - mz * Math.sin(b)) * s;
      z = -(my * Math.sin(b) + mz * Math.cos(b)) * s;
    }
    if (edge === "top") y += (obj.h * s - fh) / 2 - 9;
    return { x: 0, y, z, s, lean, turn: 0, spin: 0, roll: 0 };
  };

  /* Lift one part off a screen so it floats above it. part: a selector inside the screen.
     up: how high. grow: how much bigger. Returns the floating copy.
     Call after the fonts have loaded, or the copy will be the wrong size. */
  MK.lift = (tl, obj, part, at, o = {}) => {
    const { dur = 0.8, up = 170, grow = 1.12, x = 0, y = 0, ease = "expo.out", r = 24, back, shadow = 0.24, shadowColor = "12,16,34", rim, bg } = o;
    const p = obj.face.querySelector(part);
    if (!p) throw new Error("mockup-kit: nothing called " + part + " on that screen");
    let L = 0, T = 0, e = p;
    while (e && e !== obj.face) { L += e.offsetLeft; T += e.offsetTop; e = e.offsetParent; }
    const holder = obj.kind === "laptop" ? obj.lid : obj.inner, W = p.offsetWidth, H = p.offsetHeight;
    const ox = -obj.w / 2 + L, oy = obj.kind === "laptop" ? -obj.h - obj.w * 0.02 + T : -obj.h / 2 + T;
    const wrap = E("mk-3d", holder);
    const sh = E("mk-shadow", wrap, { ...box(ox, oy, W, H), borderRadius: px(r), background: `rgba(${shadowColor},${shadow})`, filter: "blur(38px)" });
    const c = p.cloneNode(true);
    c.removeAttribute("id");
    c.querySelectorAll("[id]").forEach((n) => n.removeAttribute("id"));
    Object.assign(c.style, { position: "absolute", margin: 0, ...box(ox, oy, W, H), borderRadius: px(r) });
    // carry the text look over, because the copy now lives outside the screen
    const cs = getComputedStyle(p);
    ["fontFamily", "fontSize", "fontWeight", "color", "letterSpacing", "lineHeight"].forEach((k) => (c.style[k] = cs[k]));
    if (cs.backgroundColor === "rgba(0, 0, 0, 0)" && cs.backgroundImage === "none") c.style.background = getComputedStyle(obj.face).backgroundColor;
    if (bg) c.style.background = bg;
    if (rim) c.style.boxShadow = `inset 0 0 0 2px ${rim}`; // a light edge, so it stands off a dark screen
    wrap.appendChild(c);
    gsap.set([sh, c], { opacity: 0 });
    tl.set(p, { opacity: 0.001 }, at).set([sh, c], { opacity: 1 }, at);
    tl.fromTo(c, { x: 0, y: 0, z: 2, scale: 1 }, { x, y, z: up, scale: grow, duration: dur, ease, immediateRender: false }, at);
    tl.fromTo(sh, { z: 1, y: 0, x: 0, scale: 0.98 }, { z: 1, x: x * 0.85, y: y + up * 0.16, scale: grow * 0.98, duration: dur, ease, immediateRender: false }, at);
    if (back != null) {
      tl.to(c, { x: 0, y: 0, z: 2, scale: 1, duration: dur * 0.8, ease: "power3.inOut" }, back);
      tl.to(sh, { x: 0, y: 0, scale: 0.98, duration: dur * 0.8, ease: "power3.inOut" }, back);
      tl.set(p, { opacity: 1 }, back + dur * 0.8).set([sh, c], { opacity: 0 }, back + dur * 0.8);
    }
    return c;
  };

  /* Tiled wall of screens. tiles: list of HTML. Columns can sit at different heights.
     Tilt it with "wall", "slant" or "floor". It must be bigger than the frame: check the corners. */
  MK.wall = (world, tiles, o = {}) => {
    const { cols = 4, rows = 4, w = 760, h = 500, gap = 44, r = 26, shift = 0.35 } = o, obj = make(world, "wall", o.pose || "wall"), s = obj.inner;
    const TW = cols * w + (cols - 1) * gap, TH = rows * h + (rows - 1) * gap;
    s.setAttribute("data-layout-ignore", ""); // a wall is texture, so the checker need not read it
    obj.cols = [];
    obj.tiles = [];
    for (let c = 0; c < cols; c++) {
      const col = E("mk-3d", s, { left: px(-TW / 2 + c * (w + gap)), top: px(-TH / 2 + (c % 2 ? -shift : 0) * (h + gap)) });
      obj.cols.push(col);
      for (let i = 0; i < rows; i++) {
        const y = i * (h + gap), k = (c * 3 + i * 2 + (o.start || 0)) % tiles.length;
        if (o.shadow !== 0) E("mk-shadow", col, { ...box(w * 0.03, y + 26, w * 0.94, h), borderRadius: px(r), background: `rgba(${o.shadowColor || "12,16,34"},${o.shadow || 0.2})`, filter: "blur(26px)", transform: "translateZ(-26px)" });
        const t = E("mk-face", col, { ...box(0, y, w, h), borderRadius: px(r), background: o.bg || "#fff" }, tiles[k]);
        t.kind = k;
        obj.tiles.push(t);
      }
    }
    Object.assign(obj, { w: TW, h: TH, tw: w, th: h, gap });
    return obj;
  };
  /* Slide the columns past each other, up and down in turn. */
  MK.slide = (tl, wall, at, dur, by = 260, ease = "none") => {
    wall.cols.forEach((c, i) => tl.fromTo(c, { y: i % 2 ? -by / 2 : by / 2 }, { y: i % 2 ? by / 2 : -by / 2, duration: dur, ease, immediateRender: i === 0 || at === 0 }, at));
  };
  /* Tiles land one after another, from the middle out. */
  MK.land = (tl, wall, at, o = {}) => {
    const { dur = 0.7, each = 0.04, from = 700 } = o, n = wall.cols.length, m = wall.tiles.length / n;
    wall.tiles.forEach((t, i) => {
      const c = Math.floor(i / m), r = i % m, d = Math.hypot(c - (n - 1) / 2, r - (m - 1) / 2);
      tl.fromTo(t, { z: from, opacity: 0 }, { z: 0, opacity: 1, duration: dur, ease: "expo.out" }, at + d * each * 2);
    });
  };

  /* Put a live screen into a photo. corners: the photo's screen corners in frame px,
     in this order: top left, top right, bottom right, bottom left. w,h: size the screen was drawn at. */
  MK.pin = (parent, html, corners, w = 1920, h = 1200, o = {}) => {
    const d = E("mk-face", el(parent), { ...box(0, 0, w, h), transformOrigin: "0 0", borderRadius: px(o.r || 0), background: "#fff" }, html);
    const [a, b, c, e] = corners, A = [], B = [];
    [[0, 0, a], [w, 0, b], [w, h, c], [0, h, e]].forEach(([x, y, [X, Y]]) => {
      A.push([x, y, 1, 0, 0, 0, -X * x, -X * y]); B.push(X);
      A.push([0, 0, 0, x, y, 1, -Y * x, -Y * y]); B.push(Y);
    });
    for (let i = 0; i < 8; i++) {
      let p = i;
      for (let k = i + 1; k < 8; k++) if (Math.abs(A[k][i]) > Math.abs(A[p][i])) p = k;
      [A[i], A[p]] = [A[p], A[i]]; [B[i], B[p]] = [B[p], B[i]];
      for (let k = 0; k < 8; k++) if (k !== i) { const f = A[k][i] / A[i][i]; for (let j = i; j < 8; j++) A[k][j] -= f * A[i][j]; B[k] -= f * B[i]; }
    }
    const q = B.map((v, i) => v / A[i][i]);
    d.style.transform = `matrix3d(${[q[0], q[3], 0, q[6], q[1], q[4], 0, q[7], 0, 0, 1, 0, q[2], q[5], 0, 1].join(",")})`;
    return d;
  };
})();
