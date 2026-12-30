#!/usr/bin/env python3
"""Give a film real camera blur, 3D things included.

HyperFrames' own speed blur skips anything drawn in 3D, so fast mockup moves look jumpy.
This draws many pictures for each frame and blends them, like an open camera shutter.

  python3 camera_blur.py <project folder> -o film.mp4 [--fps 30] [--smooth 3]

--smooth 3 blends 15 pictures a frame. 2 is faster. 1 shows stacked copies on very fast moves.
It works on a copy, so the project is not changed. Sound in the project is kept.
HyperFrames stops at 240 frames a second, so the copy runs in slow motion to get more."""
import argparse, pathlib, re, shutil, subprocess, sys, tempfile

a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
a.add_argument("project")
a.add_argument("-o", "--out", required=True)
a.add_argument("--fps", type=int, default=30, choices=[24, 25, 30])
a.add_argument("--smooth", type=int, default=3, choices=[1, 2, 3, 4])
a.add_argument("--version", default="0.10.82", help="HyperFrames version")
o = a.parse_args()
src = pathlib.Path(o.project).resolve()
if not (src / "index.html").exists():
    sys.exit(f"No index.html in {src}")
out = pathlib.Path(o.out).resolve()
k = o.smooth
html = (src / "index.html").read_text()
if k > 1 and re.search(r"<video|data-composition-src", html):
    print("This project has video clips or scene files, which can't be slowed safely. Using --smooth 1.")
    k = 1
sound = "<audio" in html

# runs the film's timeline k times slower, however the page hands it over
SLOW = """<script>(()=>{const K=%d,wrap=(t)=>{const m=gsap.timeline({paused:true});t.paused(false);t.timeScale(1/K);m.add(t,0);return m};
const box=(v)=>new Proxy({},{set(o,n,t){o[n]=wrap(t);return true}});let b=box();
Object.defineProperty(window,"__timelines",{configurable:true,get:()=>b,set:(v)=>{if(v===b)return;b=box();for(const n in v)b[n]=v[n]}})})();</script>"""

def render(folder, fps, to):
    r = subprocess.run(["npx", "--yes", f"hyperframes@{o.version}", "render", ".", "--fps", str(fps), "-o", str(to)], cwd=folder, capture_output=True, text=True)
    if not to.exists():
        sys.exit("The render failed:\n" + (r.stdout + r.stderr)[-1500:])

with tempfile.TemporaryDirectory() as t:
    t = pathlib.Path(t)
    work = t / "film"
    shutil.copytree(src, work, ignore=shutil.ignore_patterns("node_modules", ".hyperframes", "shots"))
    h = re.sub(r'\sdata-motion-blur="on"', "", html)  # one kind of blur only
    if k > 1:
        h = re.sub(r"<audio\b.*?(</audio>|/>)", "", h, flags=re.S)
        h = re.sub(r'(data-(?:start|duration)=")([\d.]+)"', lambda m: f'{m[1]}{float(m[2]) * k:.6f}"', h)
        h = h.replace("</head>", SLOW % k + "</head>", 1)
    (work / "index.html").write_text(h)
    many = t / "many.mp4"
    render(work, o.fps * 8, many)
    cmd = ["ffmpeg", "-v", "error", "-y", "-i", str(many)]
    if sound and k > 1:
        (work / "index.html").write_text(html)
        render(work, o.fps, t / "plain.mp4")
        cmd += ["-i", str(t / "plain.mp4"), "-map", "0:v", "-map", "1:a?"]
    # blend the first part of each group, so a cut on a frame edge stays a clean cut
    n = 8 * k
    b = 5 * k
    vf = f"tmix=frames={b},select='eq(mod(n,{n}),{b - 1})',setpts=N/{o.fps}/TB"
    r = subprocess.run(cmd + ["-vf", vf, "-r", str(o.fps), "-c:v", "libx264", "-crf", "15", "-preset", "medium", "-pix_fmt", "yuv420p", "-c:a", "copy",
                              "-movflags", "+faststart", str(out)], capture_output=True, text=True)
    if r.returncode:
        sys.exit(r.stderr)
print("saved", out)
