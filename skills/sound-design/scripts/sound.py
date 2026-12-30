# /// script
# requires-python = ">=3.10,<3.14"
# dependencies = ["numpy<2.3", "scipy", "soundfile", "pyloudnorm", "opencv-python-headless"]
# ///
"""Make sound effects and lay them on a film.

  uv run sound.py make pop -o pop.wav [--seed 2] [--size .4] [--len 1.2]    one sound
  uv run sound.py kit -o kit/                                              every sound, best of 10 takes
  uv run sound.py mix cues.json -o mix.wav [--film in.mp4 --out out.mp4]    place, balance, check, join
  uv run sound.py moves film.mp4                                           when does the picture move?
  uv run sound.py listen a.wav b.wav                                       what does it sound like? (Mac only)

cues.json: {"end": 20, "music": "music.wav", "voice": null, "key": "D major",
            "cues": [{"t": 4.0, "sound": "impact", "size": 0.8}, {"t": 9.5, "sound": "click"}]}
t is the moment on the picture. The part of the sound that should hit lands there by itself.
Optional per cue: size 0-1, len (seconds), side -1..1 (travel), pan -1..1, db (louder or softer), seed, pitch, up, rate.
To use a sound file you already have, add "file": "x.wav" and keep "sound" as the kind it is. Its silence is skipped.
"""
import argparse, json, os, subprocess, sys, tempfile
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
sys.dont_write_bytecode = True; HERE = Path(__file__).resolve().parent; sys.path.insert(0, str(HERE))
import numpy as np, soundfile as sf, pyloudnorm, sounds
from sounds import SR, ALL, make, pan
from scipy.signal import resample_poly, stft
# how loud each sound sits against the music at that moment, in dB
LIFT = dict(click=-1, tap=-3, tick=-7, key=-7, typing=-7, pop=-1, pops=-6, climb=-5, switch=-2, whoosh=-1, swipe=-5, riser=-3, suck=-3, impact=6, thud=0, boom=6, fall=1, success=-3, ding=-4, error=-3, shimmer=-7, shutter=0, paper=-3, glitch=-3)
# what the listener should hear. Any one of these words counts
HEAR = dict(click="click typing", tap="knock tap hammer drum chopping_food click", tick="click tick clock", key="click typing", typing="typing typing_computer_keyboard", pop="hiccup click liquid_dripping", switch="click", pops="hiccup click liquid_dripping", climb="click tick typing", whoosh="whoosh_swoosh_swish", swipe="whoosh_swoosh_swish", riser="whoosh_swoosh_swish", suck="whoosh_swoosh_swish", impact="drum timpani boom thump_thud door_slam", thud="door_slam knock thump_thud drum", boom="drum timpani boom thump_thud door_slam", fall="synthesizer drum timpani bass_guitar", success="mallet_percussion marimba_xylophone glockenspiel bell door_bell chime", ding="bell door_bell tuning_fork chime singing_bowl glass_clink", error="drum percussion mallet_percussion", shimmer="chime wind_chime bell", shutter="camera click typewriter typing", paper="crumpling_crinkling tearing camera wood_cracking", glitch="beep synthesizer disc_scratching")
WRONG = "telephone telephone_bell_ringing ringtone smoke_detector alarm_clock siren insect coyote_howl whistling".split()
ED = np.geomspace(180, 14000, 10)
# takes the listener liked most, best first. The mixer walks through them so repeats differ
BEST = dict(click=[6, 10, 5, 1, 3], tap=[9, 8, 7, 2, 4], tick=[2, 5, 1, 3, 4], key=[8, 9, 4, 1, 7], typing=[8, 2, 1, 3, 9], pop=[4, 7, 10, 3, 2], pops=[10, 6, 7, 9, 1], climb=[4, 1, 6, 3, 5], switch=[7, 4, 9, 3, 5], shutter=[9, 8, 6, 2, 5], paper=[2, 3, 9, 1, 6], glitch=[2, 8, 3, 9, 10], whoosh=[1, 9, 10, 4, 5], swipe=[10, 3, 6, 7, 4], riser=[3, 6, 2, 8, 10], suck=[10, 2, 7, 1, 3], impact=[6, 8, 3, 1, 4], thud=[6, 9, 8, 3, 10], boom=[4, 2, 10, 3, 7], fall=[9, 5, 10, 3, 6], success=[5, 1, 4, 8, 2], ding=[6, 3, 8, 9, 1], error=[5, 1, 6, 2, 9], shimmer=[2, 7, 8, 1, 9])
STEP = dict(C=0, D=2, E=4, F=5, G=7, A=9, B=11)
def scale(key):
    k = (key or "C major").split(); n = STEP[k[0][0].upper()] + (("#" in k[0]) - ("b" in k[0][1:])); st = [0, 3, 5, 7, 10] if "min" in key.lower() else [0, 2, 4, 7, 9]; return [261.63 * 2 ** ((n + s + 12 * o) / 12) for o in (0, 1) for s in st]
def load(f):
    y, sr = sf.read(f, dtype="float64", always_2d=True); y = y[:, :2] if y.shape[1] > 1 else np.repeat(y, 2, 1); return y if sr == SR else resample_poly(y, SR, sr, axis=0)
def own(f, hit, n):  # a sound file from elsewhere: skip its silence, find the part that should land
    x = load(f); e = np.sqrt(np.convolve((x ** 2).mean(1), np.ones(96) / 96, "same")); a = int(np.argmax(e > e.max() * .02)); air = n in ("whoosh", "swipe", "riser", "suck"); h = int(hit * SR) if hit is not None else int(e.argmax()) if air else int(np.argmax(e > e.max() * .5))
    a = min(a, h); return x[a:] / np.abs(x).max() * .89, (h - a) / SR
METER = pyloudnorm.Meter(SR)
def kw(x):
    for f in METER._filters.values(): x = f.apply_filter(x)
    return x
def ears(files, win):
    if sys.platform != "darwin": return {}
    b = Path.home() / ".cache/sound-design/ear"; src = HERE / "ear.swift"
    if not b.exists() or b.stat().st_mtime < src.stat().st_mtime:
        b.parent.mkdir(parents=True, exist_ok=True)
        if subprocess.run(["swiftc", "-O", str(src), "-o", str(b)], capture_output=True).returncode: return {}
    o = subprocess.run([str(b), "--win", str(win), *files], capture_output=True, text=True).stdout; return {l.split()[0]: {k.split("=")[0]: float(k.split("=")[1]) for k in l.split()[1:]} for l in o.splitlines() if "=" in l}
def judge(items):  # items: (name, audio). gives a score and what was heard
    with tempfile.TemporaryDirectory() as d:
        fs = []
        for i, (n, x) in enumerate(items): p = np.zeros((int(max(4.2, len(x) / SR + 2) * SR), 2)); p[SR:SR + len(x)] = x * .8; f = f"{d}/{i}.wav"; sf.write(f, p, SR); fs.append(f)
        ears(fs[:1], 1)
        with ThreadPoolExecutor(6) as ex: ch = [fs[i::2] for i in range(2)]; r = list(ex.map(lambda a: ears(a[1], a[0]), [(w, c) for w in (.5, 1, 3) for c in ch if c]))
        k = sum(1 for c in ch if c); h = [{a: b for q in r[i * k:i * k + k] for a, b in q.items()} for i in range(3)]
    out = []
    for i, (n, x) in enumerate(items):
        k = [q.get(f"{i}.wav", {}) for q in h]; g = [max([q.get(w, 0) for w in HEAR[n].split()] + [0]) for q in k]; bad = np.mean([max(q.get(w, 0) for w in WRONG) for q in k]); out.append((max(g) * .5 + float(np.mean(g)) * .5 - .5 * bad, max(k, key=lambda q: max([q.get(w, 0) for w in HEAR[n].split()] + [0]))))
    return out
def opts(c, key):
    o = {k: c[k] for k in ("size", "len", "side", "pitch", "up", "rate", "bright", "at", "note") if k in c}; key = key or "C major"; s = scale(key); n = c["sound"]
    near = lambda f, lo: f * 2 ** np.ceil(np.log2(lo / f))  # same note, moved to a height where it sounds right
    if n == "success": a = near(s[0], 560); o["notes"] = (a, a * 1.5)
    if n == "error": a = near(s[0], 175); o["notes"] = (a * 1.335, a)
    if n == "ding": o.setdefault("note", near(s[0], 1000))
    if n in ("riser",): o.setdefault("note", s[0] / 2)
    if n in ("impact", "boom"): f = s[0] / 8; o.setdefault("note", f if 38 <= f <= 66 else (f * 2 if f < 38 else f / 2))
    return o
def main():
    p = argparse.ArgumentParser(); s = p.add_subparsers(dest="do", required=True); a = s.add_parser("make"); a.add_argument("name", choices=list(ALL)); a.add_argument("-o", default=None); a.add_argument("--seed", type=int); a.add_argument("--down", action="store_true"); a.add_argument("--key")
    for k in ("size", "len", "side", "pitch", "rate", "bright", "at"): a.add_argument("--" + k, type=float)
    a = s.add_parser("kit"); a.add_argument("-o", default="kit"); a.add_argument("--key", default="C major"); a.add_argument("--takes", type=int, default=10); a.add_argument("--keep", type=int, default=3); a.add_argument("--only", nargs="*", choices=list(ALL))
    a = s.add_parser("moves"); a.add_argument("film"); a = s.add_parser("listen"); a.add_argument("files", nargs="+"); a = s.add_parser("mix"); a.add_argument("cues"); a.add_argument("-o", default="mix.wav"); a.add_argument("--film"); a.add_argument("--out"); a.add_argument("--lufs", type=float, default=-14); q = p.parse_args()
    if q.do == "make":
        x, h = make(q.name, q.seed or BEST[q.name][0], **{**opts(dict(sound=q.name), q.key), **({"up": False} if q.down else {})}, **{k: v for k in ("size", "len", "side", "pitch", "rate", "bright", "at") if (v := getattr(q, k)) is not None}); f = q.o or q.name + ".wav"; sf.write(f, x, SR); print(f"{f}: hits at {h:.3f}s"); return
    if q.do == "moves":
        import cv2; v = cv2.VideoCapture(q.film); fps = v.get(5); pr = None; d = []
        while True:
            ok, im = v.read()
            if not ok: break
            g = cv2.resize(im, (320, 180), interpolation=cv2.INTER_AREA).astype("f"); d.append(0 if pr is None else float(np.abs(g - pr).mean())); pr = g
        d = np.array(d); on = d > max(.12, np.median(d) * 2.5); i = 0; print("starts  fastest  ends    size")
        while i < len(d):
            if not on[i]: i += 1; continue
            j = i
            while j + 1 < len(d) and on[j + 1:j + 4].any(): j += 1
            k = i + int(d[i:j + 1].argmax()); print(f"{i/fps:6.2f}  {k/fps:6.2f}  {j/fps:6.2f}  {'cut or huge' if d[k] > 20 else 'big' if d[k] > 5 else 'medium' if d[k] > 1 else 'small'}"); i = j + 1
        return
    if q.do == "listen":
        for f in q.files:
            x = load(f); pd = np.zeros((int(max(4.2, len(x) / SR + 2) * SR), 2)); pd[SR:SR + len(x)] = x
            with tempfile.TemporaryDirectory() as d: g = f"{d}/a.wav"; sf.write(g, pd, SR); r = [ears([g], w).get("a.wav", {}) for w in (.5, 1, 3)]
            print(os.path.basename(f), "|", " | ".join(", ".join(f"{k} {v:.2f}" for k, v in list(z.items())[:4]) for z in r) or "no listener on this machine")
        return
    if q.do == "kit":
        os.makedirs(q.o, exist_ok=True); names = q.only or list(ALL); it = [(n, *make(n, i, **opts(dict(sound=n), q.key)), i) for n in names for i in range(1, q.takes + 1)]; sc = judge([(n, x) for n, x, _, _ in it]); info = {}
        for n in names:
            r = sorted([(sc[i][0], it[i]) for i in range(len(it)) if it[i][0] == n], key=lambda z: -z[0])[:q.keep]
            for j, (v, (_, x, h, sd)) in enumerate(r): sf.write(f"{q.o}/{n}_{j+1}.wav", x, SR); info[f"{n}_{j+1}"] = dict(hit=round(h, 4), seed=sd, sure=round(v, 2))
            print(f"{n:<9} sure {r[0][0]:.2f}  best seeds {[z[1][3] for z in r]}")
        json.dump(info, open(f"{q.o}/kit.json", "w"), indent=1); return
    c = json.load(open(q.cues)); base = Path(q.cues).resolve().parent; N = int(c["end"] * SR); path = lambda f: str(next((p for p in (base / f, Path(f)) if p.exists()), None) or sys.exit(f"Can't find {f}. Looked in {base} and in the folder you are in."))
    if q.film: path(q.film)
    fit = lambda y: np.pad(y[:N], ((0, max(0, N - len(y))), (0, 0))); music = fit(load(path(c["music"]))) if c.get("music") else np.zeros((N, 2)); voice = fit(load(path(c["voice"]))) if c.get("voice") else None
    if c.get("music_db"): music *= 10 ** (c["music_db"] / 20)
    if voice is not None: ref = METER.integrated_loudness(voice); e = np.sqrt(np.convolve((voice ** 2).mean(1), np.ones(4800) / 4800, "same")); on = np.convolve((e > e.max() * .06).astype(float), np.ones(14400) / 14400, "same").clip(0, 1); music = music * 10 ** ((ref + 0 - METER.integrated_loudness(music)) / 20) if music.any() else music; music *= 10 ** ((-3 - 8 * on) / 20)[:, None]
    mk = (kw(music) ** 2).mean(1); hop = 480; mr = np.sqrt(np.add.reduceat(mk, np.arange(0, N, hop)) / hop); loud = np.percentile(mr, 80) if mr.max() > 0 else .05
    fx = np.zeros((N + 6 * SR, 2)); duck = np.zeros(N); rows = []; last = {}; seen = {}; top_music = float(np.percentile(np.abs(music).max(1), 99.5)) if music.any() else .3; cues = sorted(c["cues"], key=lambda z: z["t"]); F, _, Mz = stft(music.mean(1), SR, nperseg=2048, noverlap=1536)
    cam = pic = None
    if q.film:
        import cv2; v = cv2.VideoCapture(path(q.film)); fps = v.get(5); pr = None; pic = []
        while True:
            ok, im = v.read()
            if not ok: break
            g = cv2.resize(im, (320, 180), interpolation=cv2.INTER_AREA).astype("f"); pic.append(0 if pr is None else float(np.abs(g - pr).mean())); pr = g
        pic = np.array(pic)
    for z in cues:
        n, t = z["sound"], z["t"]
        if n not in ALL: sys.exit(f"No sound called {n}. Use: {' '.join(ALL)}")
        run = last.get(n, (-9, 0, 0)); again = run[1] + 1 if t - run[0] < 2.5 else 0; turn = run[2]; sd = z.get("seed", BEST[n][turn % len(BEST[n])] if n in BEST else turn + 1); last[n] = (t, again, turn + 1); x, h = own(path(z["file"]), z.get("hit"), n) if z.get("file") else make(n, sd, **opts(z, c.get("key")))
        if "pan" in z: x = pan(x, z["pan"])
        i = int(round((t - h) * SR)); x = x[max(0, -i):]; i = max(0, i); k = int(t * SR); near = mr[max(0, k // hop - 40):k // hop + 40]; m = max(float(np.sqrt((near ** 2).mean())) if near.size else 0, loud * .28)
        if n in seen and t - seen[n][0] < 2.5: m = max(m, seen[n][1] * .85)  # twin moves stay close in loudness, even if the music dips
        seen[n] = (t, m); w = min(len(x), 4800); e = np.sqrt(np.convolve((kw(np.pad(x, ((0, 4800), (0, 0)))) ** 2).mean(1), np.ones(4800) / 4800, "same").max()); vo = voice is not None and on[min(N - 1, k)] > .3
        g = m / (e + 1e-9) * 10 ** ((LIFT[n] + ((z.get("size", .5) - .75) * 14 if n in ("whoosh", "swipe") else 0) + z.get("db", 0) - min(4.5, 1.5 * again) - (4 if vo else 0)) / 20)
        def clear_by(y):  # in the tones that make up this sound (above 180 Hz, so phones count), how far over the music is it?
            _, _, X = stft(np.pad(y.mean(1), (0, 4096)), SR, nperseg=2048, noverlap=1536); a = i // 512; Q = np.abs(Mz[:, a:a + X.shape[1]]); X = np.abs(X[:, :max(1, Q.shape[1])]); r = []
            if not Q.shape[1]: return 99.
            for lo, hi in zip(ED, ED[1:]): b = (F >= lo) & (F < hi); w = np.sqrt((X[b] ** 2).sum(0)); u = int(w.argmax()); r.append((w[u], np.sqrt((Q[b][:, max(0, u - 6):u + 7] ** 2).sum(0).mean())))
            top = max(a for a, _ in r); return min(40., max(20 * np.log10(a / max(b, 3e-5)) for a, b in r if a > top * .32))
        cap = top_music * 10 ** ((LIFT[n] - 1 + min(0, z.get("db", 0))) / 20) / (np.abs(x).max() + 1e-9); g = min(g, cap) if "db" not in z or z["db"] <= 0 else g  # a small sound never jumps over the music's own peaks
        for _ in range(5):
            clear = clear_by(x * g)
            if clear >= 4 or "db" in z or g * 1.19 > cap: break
            g *= 10 ** (1.5 / 20)
        fx[i:i + len(x)] += (x * g)[:len(fx) - i]
        if z.get("duck"): d0, d1 = max(0, k - int(.03 * SR)), min(N, k + int(1.2 * SR)); u = (np.arange(d0, d1) - k) / SR; duck[d0:d1] = np.minimum(duck[d0:d1], -abs(z["duck"]) * np.where(u < 0, 1 + u / .03, np.where(u < .12, 1, np.exp(-(u - .12) / .22))))  # the music steps back for this moment
        if n in ("impact", "boom"): a1, r1 = k, np.arange(N - k) / SR; duck[k:] = np.minimum(duck[k:], -4 * np.exp(-r1 / .16))
        off = None
        if pic is not None and pic.size: a1 = int(round(t * fps)); lo = max(0, a1 - 4); wn = pic[lo:a1 + 5]; off = (lo + int(wn.argmax()) - a1) if wn.size and wn.max() > .3 else None
        rows.append((t, n, sd, clear, off, vo, 20 * np.log10(e * g + 1e-9)))
    if c.get("space"): dr = sounds.filt(fx, "high", 250); fx = fx + (sounds.room(dr, np.random.default_rng(5), .5, 1., 5500)[:len(fx)] - dr) * float(c["space"])  # one shared room, no bass in it
    fx = fx[:N]; f = int(.03 * SR); fx[-f:] *= np.linspace(1, 0, f)[:, None]; mix = music * 10 ** (duck / 20)[:, None] + fx + (voice if voice is not None else 0)
    L = METER.integrated_loudness(mix); mix *= 10 ** ((q.lufs - L) / 20)
    from scipy.ndimage import maximum_filter1d, uniform_filter1d
    top = np.abs(resample_poly(mix, 4, 1, axis=0)).max(1).reshape(-1, 4).max(1); red = np.minimum(1, 10 ** (-2.1 / 20) / (maximum_filter1d(top, 480) + 1e-9)); red = uniform_filter1d(-maximum_filter1d(-red, 480), 480); mix *= np.minimum(1, red)[:, None]
    sf.write(q.o, mix, SR, subtype="PCM_24"); sf.write(str(Path(q.o).with_suffix("")) + "_fx.wav", fx, SR, subtype="PCM_24")
    boss = max([r[6] for r in rows] or [0]); lines = []
    def out(*a): t0 = " ".join(map(str, a)); lines.append(t0); sys.stdout.write(t0 + "\n")
    out("time   sound     take   loud   clear of music  picture moves most"); [out(f"{t:6.2f} {n:<9} {sd:>3}  {pk0 - boss:+6.1f}   {'plenty' if cl >= 12 else 'yes' if cl >= 4 else 'just' if cl >= 2 else 'WARN hidden':<14}  " + (("nothing moves here" if pic is not None else "-") if o is None else "same frame" if o == 0 else f"{abs(o)} frame{'s' if abs(o) > 1 else ''} {'later' if o > 0 else 'earlier'}") + ("   over the voice" if vo else "")) for t, n, sd, cl, o, vo, pk0 in rows]; out("loud = against the loudest effect in the film, in dB, over a tenth of a second")
    ev = [r for k, r in enumerate(rows) if not (k and rows[k - 1][1] == r[1] and r[0] - rows[k - 1][0] < .6)]; ts = np.array([r[0] for r in ev])  # a run of the same sound counts as one
    busy = [(s0, int(((ts >= s0) & (ts < s0 + 4)).sum())) for s0 in np.arange(0, max(1, c["end"] - 3), 1)]; worst = max(busy, key=lambda b: b[1]); names = [r[1] for r in rows]; big = names.count("impact") + names.count("boom")
    rest = float(np.diff(np.r_[0, ts, c["end"]]).max()) if ts.size else c["end"]
    def say(ok, a1, b1): out(("ok   " if ok else "WARN ") + a1 + ": " + b1)
    say(len(ts) / c["end"] * 10 <= 8, "sounds per 10 s", f"{len(ts)/c['end']*10:.1f} (the studied films: 4 to 8)"); say(worst[1] <= 5, "busiest 4 s", f"{worst[1]} sounds from {worst[0]:.0f}s"); say(rest >= 1.5, "longest rest", f"{rest:.1f}s (want one of 1.5 s or more)"); say(big <= 3, "big hits", f"{big} (aim 1 to 2)")
    hits = [r[6] for r in rows if r[1] in ("impact", "boom")]; loudies = sorted({f"{r[1]} at {r[0]:.2f}" for r in rows if r[1] not in ("impact", "boom", "fall")and hits and r[6] > max(hits) - 3}); say(not loudies, "small sounds stay under the big hit", ", ".join(loudies) or "yes")
    say(-1.5 + q.lufs <= METER.integrated_loudness(mix) <= 1 + q.lufs, "loudness", f"{METER.integrated_loudness(mix):.1f} LUFS"); pk = 20 * np.log10(np.abs(resample_poly(mix, 4, 1, axis=0)).max()); say(pk <= -.9, "loudest peak", f"{pk:.1f} dB")
    mono = mix.mean(1); say(np.sqrt((mono ** 2).mean()) > .6 * np.sqrt((mix ** 2).mean()), "phone speaker (one channel)", "keeps its strength" if np.sqrt((mono ** 2).mean()) > .6 * np.sqrt((mix ** 2).mean()) else "left and right cancel out")
    if q.film: o = q.out or "with_sound.mp4"; subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", path(q.film), "-i", q.o, "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "256k", "-shortest", o], check=True, stdin=subprocess.DEVNULL); out("film:", o)
    Path(q.o).with_suffix(".txt").write_text("\n".join(lines) + "\n")
if __name__ == "__main__": main()
