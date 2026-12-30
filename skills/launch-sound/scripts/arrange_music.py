# /// script
# requires-python = ">=3.10,<3.14"
# dependencies = ["numpy<2.3", "scipy", "soundfile", "pyloudnorm"]
# ///
"""Arrange and polish one track for a film. Use it when shape_music.py is too plain.

  uv run arrange_music.py plan.json -o music.wav

plan.json: {"track": "take.wav", "bpm": 120, "drop": 16.0, "reveal": 6.0, "end": 30,
            "parts": [[0,"intro"], [5.55,"gap"], [6,"full"], [18,"thin"], [20,"full"], [22,"soft"], [26,"full"], [28,"ring"]]}
  drop  = second in the track where the full music starts. The script fine-tunes it to the real beat.
  intro = the track's own quiet opening. Pick a track that has one as long as the time before the reveal
  gap   = the music stops, its echo dies away        full = everything
  thin  = no kick or bass, a little quieter          soft = as thin, but warmer
  ring  = one last hit, then only the echo
It never lets the music vanish by accident: each part is set to a level under "full".
Tone and width move most of the way to the middle of 18 studied films. Bass stays in the centre.
"""
import argparse, json, sys
from pathlib import Path
import numpy as np, soundfile as sf, pyloudnorm
from scipy.signal import butter, sosfiltfilt, sosfilt, fftconvolve, resample_poly, firwin2
SR = 48000
BANDS = [(30, 60), (60, 120), (120, 250), (250, 500), (500, 1000), (1000, 2000), (2000, 4000), (4000, 8000), (8000, 16000)]
AIM = np.array([-6.3, -5.9, -8.0, -10.5, -12.3, -13.9, -16.2, -18.4, -20.7]); WIDE = .33
LEVEL = dict(full=0, thin=-6, soft=-5, intro=-8)      # each part against full, in loudness
hp = lambda x, f, o=2: sosfiltfilt(butter(o, f, "high", fs=SR, output="sos"), x, axis=0)
lp = lambda x, f, o=2: sosfiltfilt(butter(o, f, "low", fs=SR, output="sos"), x, axis=0)
def tone(x):
    m = x.mean(1); n = len(m) // 4096; P = (np.abs(np.fft.rfft(m[:n * 4096].reshape(n, -1) * np.hanning(4096), axis=1)) ** 2).mean(0); q = np.fft.rfftfreq(4096, 1 / SR)
    return np.array([10 * np.log10(P[(q >= a) & (q < b)].sum() / P.sum() + 1e-9) for a, b in BANDS])
def width(x): return float(np.sqrt((((x[:, 0] - x[:, 1]) / 2) ** 2).mean() / (x.mean(1) ** 2).mean()))
def loud(x):
    try: return pyloudnorm.Meter(SR, block_size=min(.4, len(x) / SR * .9)).integrated_loudness(x)
    except ValueError: return -70.
def main():
    p = argparse.ArgumentParser(); p.add_argument("plan"); p.add_argument("-o", default="music.wav"); a = p.parse_args()
    c = json.load(open(a.plan)); base = Path(a.plan).resolve().parent; y, sr = sf.read(base / c["track"], always_2d=True); y = resample_poly(y, SR, sr, axis=0) if sr != SR else y; y = np.repeat(y, 2, 1) if y.shape[1] == 1 else y[:, :2]
    beat, end, rev, drop = 60 / c["bpm"], c["end"], c["reveal"], c["drop"]; N = int(end * SR); need = end - rev
    # find the exact beat from the drums and claps, folded over every beat. The bass is often early or late, so it gets no vote
    h = 240; per = int(round(beat * SR / h)); fold = np.zeros(per); a0 = int(drop * SR)
    for lo, hi in ((300, 3000), (5000, 14000)):
        z = sosfilt(butter(2, [lo, hi], "band", fs=SR, output="sos"), y.mean(1))[a0:a0 + int(need * SR)]; e = np.sqrt((z[:len(z) // h * h].reshape(-1, h) ** 2).mean(1)); r = np.maximum(0, np.diff(e, prepend=e[:1])); at = (np.arange(r.size) * h / SR / beat % 1 * per).astype(int) % per; q = np.bincount(at, r, per); fold += q / (q.max() + 1e-9)
    near = np.where(np.minimum(np.arange(per), per - np.arange(per)) <= .3 * per, fold, 0); k = int(near.argmax()); off = (k if k <= per / 2 else k - per) * h / SR; sure = float(fold[k] / (np.median(fold) + 1e-9)); drop += off
    if drop < rev: sys.exit(f"The track has only {drop:.1f}s before the drop. The film needs {rev}s.")
    if drop + need > len(y) / SR: sys.exit("The track ends before the film does.")
    x = y[int((drop - rev) * SR):][:N]; R = int(rev * SR)
    # tone: smooth filter, 80% of the way to the target, never more than 9 dB, measured on the full part only
    t0 = tone(x[R:]); g = np.clip((AIM - t0) * .8, -6, 9); g -= g[1:4].mean(); f = [np.sqrt(l * u) for l, u in BANDS]; q = np.r_[0, 22, np.geomspace(30, 20000, 60), SR / 2]
    fir = firwin2(4097, q / (SR / 2), 10 ** (np.interp(np.log(np.maximum(q, 1)), np.log(f), g) / 20) * np.r_[0, .3, np.ones(60), 0]); x = np.stack([fftconvolve(x[:, k], fir, "same") for k in (0, 1)], 1)
    # width: open up everything above the bass, centre the bass
    m, s = x.mean(1), (x[:, 0] - x[:, 1]) / 2; s = hp(s, 180)
    if width(x[R:]) < .2: rng = np.random.default_rng(3); d = np.zeros(int(.03 * SR)); d[rng.integers(200, d.size, 24)] = rng.choice([-1, 1], 24) / 24 ** .5; s = s + .35 * hp(fftconvolve(m, d)[:N], 500)
    w0 = np.sqrt((s[R:] ** 2).mean() / (m[R:] ** 2).mean()); s *= min(2.5, max(1, WIDE / (w0 + 1e-9))); x = np.stack([m + s, m - s], 1)
    ref = loud(x[R:R + int(8 * SR)])
    # parts, each with its own level, joined by short blends
    parts = c["parts"]; dry = np.zeros((N, 2)); send = np.zeros((N, 2))
    for k, (t, kind) in enumerate(parts):
        i, j = int(t * SR), int((parts[k + 1][0] if k + 1 < len(parts) else end) * SR)
        if kind == "gap": continue
        if kind == "ring": j = min(j, i + int(beat * .9 * SR))
        a0 = max(0, i - int(.012 * SR)); seg = x[a0:j].copy()
        if kind in ("thin", "soft"): full = x[max(0, i - SR):min(N, j + SR)]; z = hp(full, 230 if kind == "thin" else 150); z = lp(z, 5000) if kind == "soft" else z; o = a0 - max(0, i - SR); seg = z[o:o + j - a0]
        if kind in LEVEL: seg = seg * 10 ** (np.clip(ref + LEVEL[kind] - loud(seg), -18 if kind != "full" else 0, 14 if kind != "full" else 0) / 20)
        n = len(seg); w = np.ones(n); u = min(n // 4, int((.8 if t == 0 else .012) * SR)); w[:u] = np.sin(np.linspace(0, np.pi / 2, u)); nxt = parts[k + 1][1] if k + 1 < len(parts) else ""; d = min(n // 3, int((.12 if nxt == "gap" or kind == "ring" else .012) * SR)); w[-d:] = np.cos(np.linspace(0, np.pi / 2, d)); seg = seg * w[:, None]; dry[a0:a0 + n] += seg
        send[a0:a0 + n] += seg * (3. if kind == "ring" else 1. if kind in ("thin", "soft") or nxt == "gap" else .35)
    rng = np.random.default_rng(7); T = 2.4; tt = np.arange(int(T * SR)) / SR; ir = rng.standard_normal((tt.size, 2)); ir = lp(hp(ir, 220), 5500) * np.exp(-tt / (T / 6.9))[:, None]; ir /= np.sqrt((ir ** 2).sum(0)); wet = np.stack([fftconvolve(send[:, k], ir[:, k])[:N] for k in (0, 1)], 1)
    for t, kind in parts:  # the echo must be nearly gone when the reveal lands
        if kind == "gap": i = int(t * SR); n = R - i if R > i else int(.4 * SR); wet[i:i + n] *= np.exp(-np.linspace(0, 3.2, n))[:, None]
    out = dry + wet * .16
    mm, ss = out.mean(1), (out[:, 0] - out[:, 1]) / 2; avg = lambda v: np.sqrt(np.convolve(v ** 2, np.ones(SR // 4) / (SR // 4), "same") + 1e-12)  # no moment may get so wide that a phone (one speaker) loses it
    w = avg(ss) / (avg(mm) + 1e-6); k = np.minimum(1, .55 / (w + 1e-9)); up = np.minimum(1.4, np.sqrt((1 + w * w) / (1 + (w * k) ** 2))); out = np.stack([(mm + ss * k) * up, (mm - ss * k) * up], 1)
    n = int(.6 * SR); out[-n:] *= np.cos(np.linspace(0, np.pi / 2, n))[:, None]; pk = np.abs(out).max(); out *= 10 ** (-3 / 20) / pk; sf.write(a.o, out, SR, subtype="PCM_24")
    print(f"beat found {off*1000:+.0f} ms from the asked drop, {sure:.0f}x clearer than the rest of the beat (want 5 or more)\ntone low to high, before {' '.join(f'{b:.0f}' for b in t0)}\n                  after  {' '.join(f'{b:.0f}' for b in tone(out[R:]))}\n                  aim    {' '.join(f'{b:.0f}' for b in AIM)}\nwidth {width(y):.2f} -> {width(out):.2f} (aim {WIDE})")
    L = loud(out[R:R + 8 * SR]); print("level each second against full:", " ".join(f"{loud(out[i*SR:(i+1)*SR]) - L:.0f}" for i in range(int(end))))
if __name__ == "__main__": main()
