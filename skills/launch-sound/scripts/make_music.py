#!/usr/bin/env python3
"""Make instrumental tracks on this Mac with ACE-Step 1.5. Free, offline, MIT licence.

  python3 make_music.py "warm electronic house, tight punchy drums, round bass, bright plucks, confident, clean" \
      -o tracks/ --bpm 120 --seconds 60 --takes 4

It borrows the music setup inside the user's movie studio and never writes there.
Each take is measured. "beat" says how much of the punch sits on the asked speed: higher is better.
Pick with the numbers, then ask the user to listen. Set ACE_STUDIO if the studio folder moves.
"""
import argparse, json, os, sys, tempfile, time
from pathlib import Path
_here = Path(__file__).with_name(".studio-path")  # optional local note, one line: the studio folder. Not shared.
STUDIO = Path(os.environ.get("ACE_STUDIO") or (_here.read_text().strip() if _here.is_file() else Path.home() / "ace-studio")).expanduser()
p = argparse.ArgumentParser(); p.add_argument("prompt"); p.add_argument("-o", "--out", default="tracks"); p.add_argument("--bpm", type=int, default=120)
p.add_argument("--key", default="", help='such as "A minor"'); p.add_argument("--seconds", type=float, default=60); p.add_argument("--takes", type=int, default=4); p.add_argument("--seed", type=int, default=1); a = p.parse_args()
py, note = STUDIO / ".venv-music/bin/python", STUDIO / "data/music-runtime/setup.json"
if not py.is_file() or not note.is_file(): sys.exit(f"The music setup was not found in {STUDIO}. Set ACE_STUDIO to the right folder.")
if Path(sys.prefix).resolve() != py.parent.parent.resolve():  # run again inside the studio's own Python
    os.execve(str(py), [str(py), "-B", os.path.abspath(__file__), *sys.argv[1:]], {**os.environ, "PYTORCH_ENABLE_MPS_FALLBACK": "1", "PYTHONDONTWRITEBYTECODE": "1"})
if len(a.prompt) > 500 or not 30 <= a.seconds <= 240 or not 1 <= a.takes <= 12: sys.exit("Keep the prompt under 500 letters, 30 to 240 seconds, 1 to 12 takes.")
setup = json.loads(note.read_text())
if not setup.get("ready"): sys.exit("The music setup says it is not ready.")
os.environ.update(ACESTEP_CHECKPOINTS_DIR=setup["model_snapshot"], HF_HUB_OFFLINE="1")
from loguru import logger; logger.remove()
import torch, numpy as np, soundfile as sf
from acestep.handler import AceStepHandler
from acestep.inference import GenerationConfig, GenerationParams, generate_music
out = Path(a.out).resolve(); out.mkdir(parents=True, exist_ok=True); tmp = tempfile.mkdtemp(); h = AceStepHandler()
import contextlib, io
with contextlib.redirect_stdout(io.StringIO()): msg, ok = h.initialize_service(project_root=tmp, config_path="acestep-v15-turbo", device="mps" if torch.backends.mps.is_available() else "cpu", use_mlx_dit=False)
if not ok: sys.exit(msg)
def measure(f):
    y, sr = sf.read(f, dtype="float32", always_2d=True); y = y.mean(1); hop = sr // 100; n = len(y) // hop - 4
    S = np.log1p(50 * np.abs(np.fft.rfft(np.stack([y[i * hop:i * hop + 4 * hop] for i in range(n)]) * np.hanning(4 * hop), axis=1)))
    e = np.maximum(0, np.diff(S, axis=0)).mean(1); e = np.maximum(0, e - np.convolve(e, np.ones(40) / 40, "same")); t = np.arange(len(e)) / 100
    fit = lambda bpm: max(abs((e * np.exp(-2j * np.pi * t * k * bpm / 60)).sum()) / (e.sum() + 1e-9) for k in (1, 2))
    near = np.arange(a.bpm * .94, a.bpm * 1.06, .1)
    r = 20 * np.log10(np.array([np.sqrt((y[int(s * sr):int((s + 1) * sr)] ** 2).mean()) + 1e-6 for s in np.arange(0, len(y) / sr - 1)]))
    return dict(beat=round(float(fit(a.bpm)), 2), closest_bpm=round(float(max(near, key=fit)), 1), music_ends=round(float(np.flatnonzero(np.abs(y) > .01)[-1] / sr), 1), loud_parts=round(float(np.percentile(r, 90)), 1), quiet_parts=round(float(np.percentile(r, 10)), 1), starts=round(float(np.flatnonzero(np.abs(y) > .01)[0] / sr), 2))
rows = []
for seed in range(a.seed, a.seed + a.takes):
    t0 = time.time()
    g = GenerationParams(task_type="text2music", caption=a.prompt, lyrics="[Instrumental]", instrumental=True, bpm=a.bpm, keyscale=a.key, timesignature="4", duration=a.seconds, seed=seed, thinking=False, use_cot_metas=False, use_cot_caption=False, use_cot_language=False, inference_steps=8, shift=3.0)
    r = generate_music(h, None, g, GenerationConfig(batch_size=1, use_random_seed=False, seeds=[seed], audio_format="wav"), save_dir=tmp)
    if not r.success: print(f"take {seed} failed: {r.error or r.status_message}", file=sys.stderr); continue
    f = out / f"take_{seed}.wav"; os.replace(r.audios[0]["path"], f) if os.stat(tmp).st_dev == os.stat(out).st_dev else __import__("shutil").move(r.audios[0]["path"], f)
    rows.append(dict(file=str(f), seed=seed, **measure(str(f)), made_in=round(time.time() - t0, 1)))
__import__("shutil").rmtree(tmp, ignore_errors=True)
if not rows: sys.exit("No take worked.")
rows.sort(key=lambda r: -r["beat"]); (out / "takes.json").write_text(json.dumps(dict(prompt=a.prompt, bpm=a.bpm, key=a.key, seconds=a.seconds, model="ACE-Step 1.5 turbo, MIT", takes=rows), indent=1))
for r in rows: print(json.dumps(r))
