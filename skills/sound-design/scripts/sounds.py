"""Sound effects built from their real parts. Every function gives (stereo array, hit).
hit = the second inside the sound that must land on the picture. Same seed, same sound; new seed, a new take."""
import numpy as np
from scipy.signal import butter, sosfilt, sosfiltfilt, fftconvolve, istft, stft
SR = 48000
T = lambda s: np.arange(int(s * SR)) / SR
def filt(x, kind, hz, order=2): return sosfilt(butter(order, hz, kind, fs=SR, output="sos"), x, axis=0)
def curve(points, n): x, y = zip(*points); return np.interp(np.linspace(0, 1, n), x, y)
def glide(f0, f1, s, tau): return f1 + (f0 - f1) * np.exp(-T(s) / tau)                      # pitch that falls or climbs fast, then settles
def tone(f): return np.sin(2 * np.pi * np.cumsum(f) / SR)
def ring(freqs, decays, amps, s): t = T(s); return sum(a * np.sin(2 * np.pi * f * t) * np.exp(-t / d) for f, d, a in zip(freqs, decays, amps))  # a struck solid thing
def both(x): return np.stack([x, x], 1)
def drive(x, k): return np.tanh(x * k) / np.tanh(k)
def edge(x, a=.0005, b=.004):
    x = x.copy(); i, j = max(1, int(a * SR)), max(1, int(b * SR)); w = np.linspace(0, 1, i); v = np.linspace(1, 0, j)
    x[:i] = (x[:i].T * w).T; x[-j:] = (x[-j:].T * v).T; return x
def add(*parts):  # parts: (start seconds, stereo or mono, gain)
    parts = [(int(t * SR), both(x) if x.ndim == 1 else x, g) for t, x, g in parts]; o = np.zeros((max(i + len(x) for i, x, _ in parts), 2))
    for i, x, g in parts: o[i:i + len(x)] += x * g
    return o
def shaped_noise(r, s, layers, wide=.6):
    """noise pushed through moving bands. layer = (centre points, width in octaves, loudness points); points are (0..1, value)"""
    n = int(s * SR); N, H = 1024, 256; common = r.standard_normal(n + N); out = []
    for ch in range(2):
        _, _, Z = stft(common * (1 - wide) ** .5 + r.standard_normal(n + N) * wide ** .5, SR, nperseg=N, noverlap=N - H); f = np.maximum(20, np.fft.rfftfreq(N, 1 / SR))[:, None]; G = 0
        for c, w, a in layers: k = Z.shape[1]; lf = np.interp(np.linspace(0, 1, k), [p[0] for p in c], np.log2([p[1] for p in c])); G = G + np.exp(-.5 * ((np.log2(f) - lf) / w) ** 2) * curve(a, k)
        _, x = istft(Z * G, SR, nperseg=N, noverlap=N - H); out.append(x[:n])
    return np.stack(out, 1)
def flutter(r, s, hz, depth): k = max(4, int(s * hz * 2)); return 1 + depth * np.interp(np.linspace(0, 1, int(s * SR)), np.linspace(0, 1, k), r.uniform(-1, 1, k))
def pan(x, a, b=None):  # equal power, a to b
    p = (np.linspace(a, a if b is None else b, len(x)) + 1) * np.pi / 4; return np.stack([x[:, 0] * np.cos(p), x[:, 1] * np.sin(p)], 1) * 2 ** .5
def room(x, r, size=.35, wet=.15, dark=5000, pre=.008):
    """a real-feeling space: early bounces, then a tail that loses its highs first"""
    s = .15 + size * 2.4; t = T(s); n = r.standard_normal((len(t), 2)); lo = filt(n, "low", 900) * np.exp(-t / (s / 5))[:, None]; hi = filt(filt(n, "high", 900), "low", dark) * np.exp(-t / (s / 9))[:, None]; ir = np.concatenate([np.zeros((int(pre * SR), 2)), lo * .8 + hi])
    for _ in range(7): i = int(r.uniform(.004, .03 + .05 * size) * SR); ir[i, r.integers(2)] += r.uniform(3, 9) * r.choice([-1, 1])
    ir = filt(ir, "high", 180); ir /= np.sqrt((ir ** 2).sum(0)) + 1e-9
    w = np.stack([fftconvolve(x[:, c], ir[:, c]) for c in range(2)], 1); w[:len(x)] += x / max(wet, 1e-6); return w * wet

# ---- small touches. Real objects are mostly short noise with a hint of body. Clean ringing tones sound like beeps
def contact(r, tau, lo, hi, tilt=0., body=None, s=None):
    """two hard things touch: a burst of noise between lo and hi Hz that dies in tau seconds. body = (Hz, seconds, loudness)"""
    s = s or max(.03, tau * 9); t = T(s); n = r.standard_normal((t.size, 2)) * .35 + r.standard_normal((t.size, 1)) * .94
    x = filt(filt(n, "high", lo), "low", min(hi, 20000)); x = x + tilt * filt(n, "high", 6000); env = np.exp(-t / tau) + .1 * np.exp(-t / (tau * 4)); x = x * env[:, None]; x /= np.abs(x).max() + 1e-9
    for k in range(5): h = np.exp(r.uniform(np.log(lo * 1.5), np.log(min(hi, 9000)))); x += both(np.sin(2 * np.pi * h * t + r.uniform(0, 6)) * np.exp(-t / (tau * r.uniform(.6, 1.8)))) * r.uniform(.05, .16)
    if body: x += both(np.sin(2 * np.pi * body[0] * t * (1 + .25 * np.exp(-t / .004))) * np.exp(-t / body[1])) * body[2]
    return x
def click(r, size=.5, **k):
    """mouse: press (two tiny contacts), then a lighter release (two more)"""
    b = 2 ** (.5 - size); g = r.uniform(.016, .022); up = r.uniform(.078, .096); c = lambda a, lo, hi, t: contact(r, t, lo * b, hi * b, .25, (150 * b, .008, .12))
    x, h = add((0, c(1, 700, 11000, .0026), 1), (g, c(1, 900, 14000, .003), .95), (up, c(1, 900, 13000, .0024), .6), (up + r.uniform(.011, .017), c(1, 800, 12000, .0026), .55)), .001
    return room(x, r, .04, .05, 7000, .002), h
def tap(r, size=.5, **k):
    """soft fingertip on glass or a button: felt more than heard"""
    b = 2 ** (.5 - size); return room(add((0, edge(contact(r, .005, 220 * b, 2300 * b, 0, (170 * b, .012, .5)), .0016), 1), (.003, contact(r, .002, 1800, 6000), .1)), r, .06, .07, 4000, .003), .002
def tick(r, size=.3, pitch=1., **k): return contact(r, .0011, 1900 * pitch * 2 ** (.3 - size), 12000, .1, (1250 * pitch * 2 ** (.3 - size), .0025, .35)), .0005
def key(r, size=.5, **k):
    """one keyboard key: cap touched, bottom hit, spring back"""
    b = 2 ** ((.5 - size) * .5) * r.uniform(.93, 1.07); d = r.uniform(.007, .013); up = d + r.uniform(.055, .09)
    return room(add((0, contact(r, .0012, 2500 * b, 12000), .25), (d, contact(r, .003, 620 * b, 7500 * b, .02, (150 * b, .021, .06)), 1), (up, contact(r, .0018, 1000 * b, 11000, .1, (225 * b, .006, .08)), .15)), r, .04, .08, 6000, .002), d
def typing(r, len=1.5, rate=9.5, **k):
    """human rhythm: small bursts, uneven gaps, some keys deeper"""
    t, p = .0, []
    while t < len - .12:
        big = r.random() < .14; x, _ = key(r, 1.1 if big else r.uniform(.2, .75)); p.append((t, pan(x, r.uniform(-.22, .22)), (1.1 if big else r.uniform(.45, 1)))); t += (1 / rate) * float(np.clip(r.lognormal(-.08, .38), .5, 2.6)) * (1.7 if big else 1)
    return add(*p), .01
def pop(r, size=.4, pitch=1., up=True, **k):
    """up: a bubble, the tone jumps up as it bursts. down: a cork, the tone drops. Gone in 40 ms either way"""
    f = 430 * pitch * 2 ** ((.4 - size) * 1.5) * r.uniform(.96, 1.04); s = .11; t = T(s); d = .0085 + .01 * size; bend = f * (1 + .85 * (1 - np.exp(-t / .009))) if up else f * (.62 + 1.5 * np.exp(-t / .007))
    env = np.minimum(1, t / .0022) * np.exp(-np.maximum(0, t - .006) / d); x = drive(tone(bend) * env, 1.3); return room(edge(both(x) + .5 * (contact(r, .0012, 700, 6500, s=s) * .35)), r, .07, .08, 5000, .003), .003
def pops(r, len=.6, rate=17, size=.15, **k):
    """a ripple of small pops, for letters or many little things arriving. It need not match them one to one"""
    n = max(2, int(len * rate)); return add(*[(i / rate + r.uniform(0, .006), pan(pop(r, size, 2 ** (r.uniform(-1, 1) / 12 + .25 * i / n))[0], r.uniform(-.35, .35)), r.uniform(.6, 1)) for i in range(n)]), .003
def climb(r, len=.6, rate=26, **k):
    """progress: quick ticks in two rows, each a step higher. Ends just before the thing is done"""
    n = max(4, int(len * rate)); return add(*[(i / rate, pan(contact(r, .0016, 2200, 13000, .2, None, .04) + both(ring([(1150 if i % 2 else 800) * 2 ** (.55 * i / n)], [.0035], [.36], .04)), (-.3, .3)[i % 2]), .6 + .4 * i / n) for i in range(n)]), .001
def switch(r, on=True, **k): return room(add((0, contact(r, .0022, 700, 6000, 0, (240, .007, .4)), .8), (.034, contact(r, .0018, 1500 if on else 600, 11000 if on else 5000, .1, (420 if on else 190, .006, .35)), 1)), r, .04, .05), .034
# ---- air
def whoosh(r, size=.5, len=None, at=.55, bright=.5, side=0., **k):
    """something flies past: brighter as it nears, darker as it goes. at = where the loudest point sits, 0 to 1"""
    s = len or .28 + .7 * size; top = 2 ** (1.4 * (bright - .5)); c = lambda a, b, d: [(0, a), (at * .8, b * .75), (at, b), (min(1, at + .2), b * .6), (1, d)]
    bell = lambda g, p: [(x, g * (x / at) ** p if x <= at else g * max(0, 1 - (x - at) / (1 - at)) ** (p * .8)) for x in np.linspace(0, 1, 40)]
    x = shaped_noise(r, s, [(c(260, 1500 * top, 330), .85, bell(1, 2.4)), (c(110, 420 - 200 * size, 90), .7, bell(.5 + 1.3 * size, 1.9)), (c(2200, 6200 * top, 2400), .6, bell(.55, 3.6))])
    n = np.arange(x.shape[0]); d = 24 + 190 * np.abs(np.linspace(0, 1, n.size) - at) ** 1.1 * 1.6; x = x + .45 * np.stack([np.interp(n - d * (1 + .12 * c2), n, x[:, c2]) for c2 in (0, 1)], 1)  # the moving echo off the ground
    x *= flutter(r, s, 16, .22)[:, None]; w = side if side else 0; return edge(pan(x, -.75 * w, .75 * w), .01, .03), max(.02, s * at - (.03 + .04 * size))  # lands a moment after the picture, as in the films
def swipe(r, size=.2, side=.6, **k): return whoosh(r, .05 + size * .4, k.get("len") or .2 + .1 * size, .42, .75, side)
def riser(r, len=2.0, size=.5, note=110., **k):
    """wind that climbs and brightens, then stops dead on the hit. Only a hint of tone, or it howls"""
    s = len; t = T(s); u = t / s; top = 2600 + 2200 * size; ramp = [(a, a ** 1.6) for a in np.linspace(0, 1, 20)]; x = shaped_noise(r, s, [([(0, 135), (.5, (135 * top) ** .5), (1, top)], .46, ramp), ([(0, 80), (1, 400)], .7, [(0, .05), (1, .55)]), ([(0, 2000), (1, 9000)], .7, [(0, 0), (.6, .03), (1, .22)])], .75)
    f = note * 2 ** (u ** 1.8 * 2); pad = sum(np.sin(2 * np.pi * np.cumsum(f * m * h) / SR) / h ** 1.4 for m in (.994, 1, 1.006) for h in (1, 2, 3)) / 4 * u ** 2.4
    return edge(room(x * flutter(r, s, 7, .18)[:, None] + both(pad) * .06, r, .3, .1)[:t.size], .05, .006), s
def suck(r, len=.7, size=.5, **k):
    """backwards tail that pulls into a cut"""
    x, _ = impact(r, size, wet=.6); x = x[:int(len * SR)][::-1]; t = np.linspace(0, 1, x.shape[0]); return edge(x * (t ** 1.4)[:, None] + .5 * shaped_noise(r, x.shape[0] / SR, [([(0, 400), (1, 5000)], .8, [(0, 0), (.6, .2), (1, 1)])], .8)[:x.shape[0]], .02, .004), x.shape[0] / SR
# ---- weight
def impact(r, size=.7, wet=None, note=None, **k):
    """crack, body and a deep drop together, then the room. The room makes it big, not a long bass note"""
    s = .6 + .8 * size; t = T(s); lo = note or 56 - 18 * size; sub = drive(tone(glide(lo * 3.6, lo, s, .022 + .022 * size)) * np.exp(-t / (.11 + .13 * size)), 2)
    return room(edge(add((0, sub, 1), (0, contact(r, .02 + .012 * size, 110, 1400, 0, None, s), 1.0), (0, contact(r, .014, 900, 9000, 0, None, s), .16)), .0008, .05), r, .25 + .55 * size, wet or .16 + .16 * size, 4200), .004
def thud(r, size=.4, **k):
    """a card or box set down: short, round, felt"""
    s = .3; t = T(s); f = 72 * 2 ** ((.4 - size) * .9); x = both(drive(tone(glide(f * 2.6, f, s, .010)) * np.exp(-t / (.03 + .045 * size)), 1.8)) + .5 * contact(r, .011, 60, 900, 0, None, s) + .16 * contact(r, .004, 500, 3500, 0, None, s); return room(edge(x), r, .14, .14, 2500), .003
def boom(r, size=.9, **k): return impact(r, max(size, .8), .4, k.get("note"))
def fall(r, len=2.4, size=.6, **k):
    """a long bass note that slides down and opens a new scene. A soft copy one step higher keeps it alive on a phone"""
    t = T(len); f = 27 + 68 * np.exp(-t / (len * .36)); e = np.minimum(1, t / .012) * np.exp(-np.maximum(0, t - .3) / (len * .34)); x = drive(tone(f) * e, 1.8) + .22 * drive(tone(f * 2) * e ** 1.5, 2.5) + .07 * drive(tone(f * 4) * e ** 2, 3)
    return edge(both(x) + .10 * shaped_noise(r, len, [([(0, 700), (.3, 260), (1, 120)], .9, [(0, 1), (.3, .4), (1, 0)])], .9), .004, .15), .006
# ---- notes. freqs come from the film's key
def struck(r, f, s, dec, m2, a2, m3, a3, att=.001, soft=.02):
    """something solid struck: one note, two odd higher notes that die first, a soft touch of noise. Even higher notes would sound like a phone"""
    t = T(s); return both(ring([f, f * m2, f * m3], [dec, dec * .35, dec * .12], [1, a2, a3], s) * np.minimum(1, t / att)) + soft * contact(r, .004, 300, 3500, 0, None, s)
def success(r, notes=(740., 1109.), **k):
    """two quick notes going up"""
    one = lambda f: struck(r, f, 1.1, .175, 3.4, .08, 6.6, .1, .001, .012); return room(add((0, one(notes[0]), .8), (r.uniform(.078, .1), one(notes[1]), 1)), r, .3, .2, 6000), .002
def ding(r, note=1318.5, **k): return room(struck(r, note, 1.6, .26, 2.4, .27, 5., .03, .0012, .06), r, .35, .09, 7000), .002
def error(r, notes=(277.2, 220.), **k):
    """two soft low knocks going down"""
    one = lambda f: struck(r, f, .6, .078, 2.4, .04, 6.1, .05, .0007, .012); return room(add((0, one(notes[0]), 1), (r.uniform(.125, .145), one(notes[1]), .95)), r, .12, .33, 2500), .002
def shimmer(r, len=.6, size=.5, up=True, **k):
    """a row of tiny metal rods brushed once. One sweep, never the same note twice, or it turns into a phone"""
    n = int(40 * len) + 6; p = []; s = 1.6
    for i in range(n):
        u = i / n; f = 1800 * 2 ** (.7 * (u if up else 1 - u)) * r.uniform(.99, 1.01); d = .5 + .5 * size; m = np.array([1, 2.76, 5.4]) * f; p.append((len * u ** .9 + r.uniform(0, .01), pan(both(ring(m, [d, d * .6, d * .3], [1, .5, .2], s) * np.minimum(1, T(s) / .001)), -.7 + 1.4 * u), r.uniform(.4, 1)))
    air = shaped_noise(r, len + .6, [([(0, 5000), (1, 11000)], .45, [(0, 0), (.4, .4), (1, 0)])], .9); return room(add(*p, (0, air, .35)), r, .6, .42, 11000), len * .5
# ---- things
def shutter(r, **k):
    """camera: mirror up, curtain, mirror down"""
    p = [(0, contact(r, .005, 500, 9000, .2, (190, .012, .3)), .8), (.009, contact(r, .003, 1200, 13000, .3), .7)]; p += [(.02 + i * .0065 + r.uniform(0, .002), contact(r, .0014, 1800, 12000), r.uniform(.1, .25)) for i in range(6)]
    return room(add(*p, (.068, contact(r, .006, 400, 8000, .2, (160, .014, .35)), 1), (.079, contact(r, .003, 1000, 12000, .3), .55)), r, .08, .09, 6000), .001
def paper(r, len=.35, **k):
    """many small creases, not smooth hiss"""
    n = int(len * SR); x = np.zeros((n + 2400, 2)); t = 0.
    while t < len:
        s = r.uniform(.002, .014); g = filt(r.standard_normal(int(s * SR) + 8), "band", sorted([r.uniform(900, 2600), r.uniform(4200, 11000)])) * np.hanning(int(s * SR) + 8); i = int(t * SR); a = r.pareto(2.2) * .4 + .15; x[i:i + g.size] += pan(both(g), r.uniform(-.5, .5)) * min(a, 2.2) * np.sin(np.pi * min(1, t / len + .08)); t += r.exponential(.006)
    return edge(x, .002, .02), len * .35
def glitch(r, len=.3, **k):
    p, t = [], 0.
    while t < len: s = float(r.choice([.012, .02, .035, .05])); f = r.choice([180, 420, 900, 2400, 5200]); x = np.sign(np.sin(2 * np.pi * f * T(s))) * .4 if r.random() < .5 else np.repeat(r.standard_normal(int(s * SR) // 12 + 1), 12)[:int(s * SR)] * .5; p.append((t, pan(both(edge(x, .0004, .0008)), r.uniform(-.9, .9)), r.uniform(.4, 1))); t += s * r.choice([1, 1, 1.6])
    return add(*p), .001
ALL = dict(click=click, tap=tap, tick=tick, key=key, typing=typing, pop=pop, pops=pops, climb=climb, switch=switch, whoosh=whoosh, swipe=swipe, riser=riser, suck=suck, impact=impact, thud=thud, boom=boom, fall=fall, success=success, ding=ding, error=error, shimmer=shimmer, shutter=shutter, paper=paper, glitch=glitch)
def make(name, seed=1, **o):
    x, hit = ALL[name](np.random.default_rng(seed * 7919 + sum(map(ord, name))), **o); x = filt(x, "high", 25); return x / (np.abs(x).max() + 1e-9) * .89, hit
