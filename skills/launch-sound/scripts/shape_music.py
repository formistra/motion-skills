# /// script
# requires-python = ">=3.10,<3.14"
# dependencies = ["numpy<2.3", "scipy", "librosa", "soundfile"]
# ///
"""Fit a finished track to a launch film's story.

  uv run shape_music.py track.mp3 -o music.wav --reveal 6.0 --end 32 [--gap 0.4] [--reset 19.5:1.0] [--bpm 120] [--start 24.0]

It finds the beat, then lines up a strong bar so it lands exactly on --reveal.
  before the reveal : the same track, dull and quieter (highs above 2.5 kHz removed, 7 dB under the full music)
  just before it    : near silence for --gap seconds
  after it          : full track
  --reset T:D       : D seconds of thin sound before a big moment at T, then full again (can repeat)
  --end             : film length. Fades over the last 1.2 s
It prints the beat times, so cuts can be placed on them. Use music you have the right to use.
"""
import argparse, json, sys, tempfile, subprocess, os
import numpy as np, soundfile as sf, librosa
from scipy.signal import butter, sosfiltfilt

p = argparse.ArgumentParser(); p.add_argument("track"); p.add_argument("-o", "--out", default="music.wav")
p.add_argument("--reveal", type=float, required=True); p.add_argument("--end", type=float, required=True)
p.add_argument("--gap", type=float, default=.4); p.add_argument("--reset", action="append", default=[]); p.add_argument("--bpm", type=float)
p.add_argument("--start", type=float, help="second in the track to use as the drop"); p.add_argument("--fps", type=float, default=30)
p.add_argument("--quiet-db", type=float, default=-7, help="how far the hook sits under the full music"); a = p.parse_args()
if not 0 <= a.reveal < a.end: sys.exit("--reveal must be before --end")
with tempfile.TemporaryDirectory() as d:
    w = os.path.join(d, "t.wav"); subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", a.track, "-ac", "2", "-ar", "48000", w], check=True, stdin=subprocess.DEVNULL); y, sr = sf.read(w)
m = y.mean(1).astype("f"); hop = 512
low = sosfiltfilt(butter(4, 160, "low", fs=sr, output="sos"), m).astype("f")
env = librosa.onset.onset_strength(y=m, sr=sr, hop_length=hop)
tempo, beats = librosa.beat.beat_track(onset_envelope=env, sr=sr, hop_length=hop, units="time", **({"bpm": a.bpm} if a.bpm else {}))
bpm = a.bpm or float(np.atleast_1d(tempo)[0])
if len(beats) < 8: sys.exit("No steady beat found. Give --bpm, or pick a more rhythmic track.")
# fine-tune speed and offset: the tracker can drift, or sit on the off-beat
rise = lambda x, h: np.maximum(0, np.diff(np.log1p(100 * librosa.feature.rms(y=x, frame_length=1024, hop_length=h)[0]), prepend=0))
rl, rm = rise(low, hop), rise(m, hop); rl, rm = rl / (rl.max() + 1e-9), rm / (rm.max() + 1e-9); T = len(m) / sr
def comb(v, b, o):
    i = np.round(np.arange(o, T, 60 / b) * sr / hop).astype(int); i = i[i < len(v) - 1]; return float(np.maximum(np.maximum(v[i], v[i - 1]), v[i + 1]).mean())
mix = 2 * rl + rm; tries = [bpm] if a.bpm else np.arange(bpm * .985, bpm * 1.015, .02)
bpm, off = max(((b, o) for b in tries for o in np.arange(0, 60 / b, .02)), key=lambda q: comb(mix, *q)); bpm, beat = float(bpm), 60 / bpm
beats = np.arange(off, T, beat)
need = a.end - a.reveal
def level(x, t, n): s = x[int(max(0, t) * sr):int((t + n) * sr)]; return float(np.sqrt((s ** 2).mean())) if len(s) else 0.
if a.start is None:  # strongest beat that leaves enough track after it
    ok = [t for t in beats if t + min(need, 12) < len(m) / sr] or list(beats[:1])
    a.start = max(ok, key=lambda t: 3 * level(low, t, .15) + level(m, t, 4 * beat) - .6 * level(m, t - 4 * beat, 4 * beat) - .002 * max(0, t + need - len(m) / sr))
# exact start: many beats vote, so one odd sound can't pull the whole track early or late
h5 = sr // 200; en = np.sqrt(np.maximum(0, np.convolve(m ** 2, np.ones(h5) / h5, "valid")[::h5])); rise5 = np.maximum(0, np.diff(np.log(en + 1e-3), prepend=0)) * en
def late(t): i = int(round((t - .07) * 200)); w = rise5[max(0, i):i + 28]; return (max(0, i) + int(w.argmax())) / 200 - t if len(w) and w.max() > 0 else None
votes = [v for v in (late(a.start + n * beat) for n in range(int(min(need, 40) / beat) + 1)) if v is not None]
drop = max(0, int((a.start + (float(np.median(votes)) if votes else 0)) * sr))
N, R = int(a.end * sr), int(a.reveal * sr); out = np.zeros((N, 2))
body = y[drop:]; bar = int(round(4 * beat * sr))
while len(body) < N - R:  # too short: repeat whole bars, short blend at the join
    bars = (len(y) - drop) // bar
    if bars < 2: sys.exit("The track is too short after the drop. Pick an earlier --start.")
    unit = y[drop:drop + bars * bar]; x = int(.02 * sr); f = np.linspace(0, 1, x)[:, None]; j = (len(body) // bar) * bar; body = body[:j].copy(); nxt = unit.copy(); nxt[:x] = nxt[:x] * f + y[drop + bars * bar:][:x] * (1 - f) if len(y) - drop - bars * bar > x else nxt[:x]; body = np.concatenate([body, nxt])
out[R:] = body[:N - R]
dull = lambda s, hz: sosfiltfilt(butter(4, hz, "low", fs=sr, output="sos"), s, axis=0)
if R > 0:  # hook: same bars, dull and quieter, so the reveal feels like a gift
    src = np.concatenate([y[drop:]] * (R // max(1, len(y) - drop) + 1))[:R] if drop < R else y[drop - R:drop]
    h = dull(src, 2500); rms = lambda v: np.sqrt((v ** 2).mean()) + 1e-6; h *= min(4, rms(out[R:R + 8 * sr]) * 10 ** (a.quiet_db / 20) / rms(h)); g = np.ones(R); s = int(.6 * sr); g[:min(s, R)] *= np.linspace(0, 1, min(s, R)); q = int(a.gap * sr); f = int(.05 * sr)
    if q: g[max(0, R - q):] = .004; e = max(0, R - q - f); g[e:max(0, R - q)] *= np.linspace(1, .004, max(0, R - q) - e)
    out[:R] = h * g[:, None]
for s in a.reset:
    t, dd = (float(v) for v in s.split(":")); i0, i1 = int((t - dd) * sr), int(t * sr)
    if not a.reveal < t - dd < t < a.end: sys.exit(f"--reset {s} must sit between the reveal and the end")
    thin = sosfiltfilt(butter(2, 300, "high", fs=sr, output="sos"), out[i0:i1], axis=0) * 10 ** (-14 / 20); f = int(.03 * sr); w = np.ones(i1 - i0); w[:f] = np.linspace(0, 1, f); out[i0:i1] = thin * w[:, None] + out[i0:i1] * (1 - w)[:, None]
f = int(min(1.2, a.end / 4) * sr); out[-f:] *= np.linspace(1, 0, f)[:, None]
out *= 10 ** (-1.5 / 20) / max(1e-9, np.abs(out).max()); sf.write(a.out, out, sr, subtype="PCM_16")
fr = lambda t: round(round(t * a.fps) / a.fps, 3); n0 = -int(a.reveal // beat)
g = [a.reveal + n * beat for n in range(n0, int((a.end - a.reveal) / beat) + 1)]
print(json.dumps(dict(out=a.out, bpm=round(bpm, 2), track_drop_at=round(drop / sr, 3), reveal=a.reveal, beats=[fr(t) for t in g], bars=[fr(a.reveal + n * 4 * beat) for n in range(int((a.end - a.reveal) / (4 * beat)) + 1)])))
