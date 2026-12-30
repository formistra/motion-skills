# /// script
# requires-python = ">=3.10,<3.14"
# dependencies = ["numpy<2.3", "scipy", "opencv-python-headless", "soundfile", "pyloudnorm"]
# ///
"""Measure a finished launch film against the 12 studied films, and make sheets to look at.

  uv run check_film.py film.mp4 -o review/ [--reveal 6.0] [--calm] [--cuts 2,4,6.5]

--cuts makes cuts.jpg: one row per time, 2 frames before and 4 from the cut on.

A WARN is a question, not a fault: fix it, or say why it is on purpose.
"""
import argparse, os, subprocess, sys, json, numpy as np, cv2, soundfile as sf, pyloudnorm
p = argparse.ArgumentParser(); p.add_argument("film"); p.add_argument("-o", "--out", default="review"); p.add_argument("--reveal", type=float); p.add_argument("--cuts", default=""); p.add_argument("--calm", action="store_true", help="slow, quiet film on purpose"); a = p.parse_args()
os.makedirs(a.out, exist_ok=True); cap = cv2.VideoCapture(a.film); fps = cap.get(5) or 30
want = {round(float(c) * fps) + k: (r, k + 2) for r, c in enumerate(x for x in a.cuts.split(',') if x) for k in range(-2, 4)}; strip = np.full((max(1, len([x for x in a.cuts.split(',') if x])) * 184, 6 * 324, 3), 128, np.uint8)
prev = None; diff = []; tiles = []; n = 0; step = max(1, round(fps / 3))
while True:
    ok, f = cap.read()
    if not ok: break
    s = cv2.cvtColor(cv2.resize(f, (320, 180), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2GRAY).astype("f"); diff.append(0 if prev is None else float(np.abs(s - prev).mean())); prev = s
    if n in want: r, c = want[n]; strip[r * 184:r * 184 + 180, c * 324:c * 324 + 320] = cv2.resize(f, (320, 180), interpolation=cv2.INTER_AREA)
    if n == 0 : first = float(s.std())
    if n % step == 0: t = cv2.resize(f, (480, int(480 * f.shape[0] / f.shape[1])), interpolation=cv2.INTER_AREA); cv2.rectangle(t, (0, 0), (74, 18), (0, 0, 0), -1); cv2.putText(t, f"{n/fps:.2f}s", (4, 14), 0, .45, (0, 255, 255), 1, cv2.LINE_AA); tiles.append(t)
    n += 1
if not n: sys.exit("Cannot read the film")
dur = n / fps; diff = np.array(diff)
if want: cv2.imwrite(f"{a.out}/cuts.jpg", strip, [1, 92])
for k in range(0, len(tiles), 20):
    q = tiles[k:k + 20]; h, w = q[0].shape[:2]; g = np.full((-(-len(q) // 4) * (h + 4), 4 * (w + 4), 3), 128, np.uint8)
    for i, t in enumerate(q): g[(i // 4) * (h + 4):(i // 4) * (h + 4) + h, (i % 4) * (w + 4):(i % 4) * (w + 4) + w] = t
    cv2.imwrite(f"{a.out}/sheet_{k//20:02d}.jpg", g, [1, 88])
rows = []; add = lambda ok, what, got, want: rows.append(("ok  " if ok else "WARN", what, got, want))
still = diff < .02; run = best = bs = 0
for i, v in enumerate(still):
    run = run + 1 if v else 0
    if run > best and i / fps < dur - 3.5: best, bs = run, (i - run + 1) / fps
add(best / fps <= (2.5 if a.calm else 1.2), "longest frozen stretch before the ending", f"{best/fps:.1f}s at {bs:.1f}s", "under 1.2s; most holds keep a slow drift")
sm = np.convolve(diff, np.ones(max(3, int(fps * .2))) / max(3, int(fps * .2)), "same"); pk = [i for i in range(1, n - 1) if sm[i] == sm[max(0, i - int(fps * .35)):i + int(fps * .35)].max() and sm[i] > max(.25, np.median(sm) * 1.5)]
ev = [0] + [i / fps for i in pk] + [dur]; add(len(pk) and dur / len(pk) <= (4.5 if a.calm else 2.8), "time between big visible changes", f"{dur/max(1,len(pk)):.1f}s on average", "1.1 to 2.8s (studied films, same measure: 1.1 to 1.9)")
gaps = np.diff(ev[:-1]) if len(ev) > 2 else np.array([dur]); j = int(np.argmax(gaps)); add(gaps.max() <= (9 if a.calm else 6), "longest stretch with no big change", f"{gaps.max():.1f}s from {ev[j]:.1f}s", "under 6s")
b = [float(diff[int(t * fps):int((t + 2) * fps)].mean()) for t in np.arange(0, max(1, dur - 2), 1)]; add(max(b) > 4 * (np.percentile(b, 20) + .02), "contrast between busy and calm parts", f"{max(b)/(np.percentile(b,20)+.02):.1f}x", f"over 4x (all 12 studied films pass). Busiest near {int(np.argmax(b))}s, calmest near {int(np.argmin(b[:max(1, len(b) - 3)]))}s. To raise it, add a calm 2s")
end = 0
for v in diff[::-1]:
    if v > .6: break
    end += 1
add(1.5 <= end / fps <= 5, "calm time on the end card", f"{end/fps:.1f}s", "2 to 4s"); add(first > 2, "first frame has something on it", f"spread {first:.1f}", "not an empty page (it is the thumbnail)")
wav = f"{a.out}/_a.wav"; r = subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", a.film, "-vn", "-ac", "2", "-ar", "48000", wav], capture_output=True, stdin=subprocess.DEVNULL)
if r.returncode or not os.path.exists(wav): add(False, "sound", "none found", "music and effects")
else:
    y, sr = sf.read(wav); os.remove(wav); pkdb = 20 * np.log10(np.abs(y).max() + 1e-9); L = pyloudnorm.Meter(sr).integrated_loudness(y) if len(y) > sr else -99
    add(-16.5 <= L <= -12.5, "overall loudness", f"{L:.1f} LUFS", "about -14 (studied films: -10 to -20, middle -14)"); add(pkdb <= -.9, "loudest peak", f"{pkdb:.1f} dB", "-1 dB or lower")
    m = y.mean(1); db = lambda s, e: 20 * np.log10(np.sqrt((m[int(max(0, s) * sr):int(e * sr)] ** 2).mean()) + 1e-3) if e > s and int(e * sr) > int(max(0, s) * sr) else -99
    if a.reveal:
        q = min(db(t, t + .1) for t in np.arange(max(0, a.reveal - 1.5), max(.11, a.reveal - .08), .03)); h = db(a.reveal, a.reveal + .4); before = db(max(0, a.reveal - 5), a.reveal - .6); after = db(a.reveal, a.reveal + 3)
        add(h - q >= 10, "quiet gap just before the reveal", f"{h-q:.0f} dB jump" + (" (full silence)" if q < -58 else ""), "10 dB or more for a big reveal (clear in 6 of 12 studied films; a calm film can skip it)"); add(after - before >= 4, "film gets fuller after the reveal", f"{after-before:+.1f} dB", "+5 to +11 dB if music opens the film")
    w = [db(t, t + 1) for t in np.arange(0, dur - 1, .5)]; add(np.percentile(w, 95) - np.percentile(w, 10) >= 6, "sound has highs and lows", f"{np.percentile(w,95)-np.percentile(w,10):.0f} dB range", "6 dB or more")
W = max(len(r[1]) for r in rows); print(f"{a.film}: {dur:.1f}s, {fps:.2f} fps, sheets in {a.out}/")
for r in rows: print(f"{r[0]}  {r[1]:<{W}}  {r[2]:<22}  aim: {r[3]}")
print("Now open every sheet and look. Also read all on-screen words for spelling: 5 of the 12 studied films had mistakes.")
