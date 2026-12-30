---
name: launch-motion
description: Motion and transition recipes for launch films, product ads and motion graphics, with exact speeds, timings and ready-made GSAP code measured from 12 studied films. Use with launch-video, or whenever a video's animation, transitions, camera, kinetic type, cursor or UI movement feels slow, floaty, stiff, generic or cheap.
---

# Launch motion

Times are at 30 frames a second. 1 frame (f) = 0.033 s.

## The core idea

**Fast, then drift, then fast.** Arrive in 0.3 to 0.9 s. Drift slowly while people read. Leave by speeding up. Cut at the fastest frame.

| Phase | Length | Speed curve |
|---|---|---|
| Arrive | 8 to 20 f. Half the trip in the first 2 to 4 f | `expo.out`, `power4.out` |
| Hold | as long as reading needs | even drift, 1 to 2% a second |
| Leave | 6 to 12 f, about half the arrival | `power3.in`, `power4.in` |

Never use the same entrance for every line. Never use `ease` or `linear` for an arrival.

## The kit

Copy [assets/launch-kit.js](assets/launch-kit.js) into the project and load it after GSAP. It gives you `LK`. A full 24 s film using it is in [assets/example.html](assets/example.html). Read that for timing, not as a design to copy.

| Call | What it does |
|---|---|
| `LK.grid(120, 0)` | Beat times that sit exactly on frames |
| `LK.words(tl, "#t", 0, {kind:"rise"})` | Words arrive. Also `fall`, `side`, `tint` |
| `LK.drift(tl, "#t", 0.6, 2, {rate:-0.015})` | Slow hold that never freezes |
| `LK.swap(tl, "#a", "#b", cut, {now:0.97})` | Shrink, cut, slam |
| `LK.pushCut(tl, "#a", "#b", cut, {dir:"left"})` | Leave fast, enter fast, same way |
| `LK.zoomCut(tl, "#a", "#b", cut, {now:1, to:1})` | Zoom in, cut at top speed |
| `LK.zoom(tl, x, from, to, t, dur, ease)` | Even zoom, near or far |
| `LK.click(tl, "#cursor", "#button", press)` | Cursor curves in, waits, presses, leaves |
| `LK.tap(tl, "#dot", "#button", press)` | Finger press for phone screens |
| `LK.cam(tl, "#scene", {cx,cy,s}, {cx,cy,s}, t, dur)` | Camera throw to one part. `cx,cy` is the point to centre, `s` the size |
| `LK.fly(tl, "#new", "#old", t)` | One part leaves its place and flies to a new one |
| `LK.wash(tl, "#new", "#wash", t)` | Soft light crosses and leaves the new version |
| `LK.type(tl, "#t", t, 16)` | Typing, in letters a second |
| `LK.count(tl, "#n", 0, 1200, t, 1.4)` | Number rushes, then crawls to the end |
| `LK.row(tl, ".card", t, 1)` | Row of cards that rolls one step at a time |
| `LK.speedUp(t, n, 0.36, 0.08)` | Start times that get closer together |
| `LK.light(tl, "#bg", ["#2d54ff","#ff6a3d"], t, dur)` | Big soft moving light with grain |

To turn a pill, card or dot into something else, use `MO.box` from [morph-transitions](../morph-transitions/SKILL.md). The example still uses `LK.shape`, an older and simpler version. Don't use it in new films.

**Traps found while testing**
- **Size jump before a cut.** After `drift`, the thing is no longer at size 1. `drift` gives back its end size. Pass that as `now`: `const n = LK.drift(...)`, then `{now: n}`.
- **Double image on the first frame.** Speed blur mixes the resting place with the start place. Use `LK.ready(tl, x, {scale:1.8}, cut)` before your own slams. `words`, `swap`, `pushCut`, `zoomCut` and `fly` do it for you.
- **Bare edge in a push.** Move the things in the scene, not the background.
- **Wash order.** Bottom to top: old, wash, new. The new one needs a solid background.
- **Fills.** Colours for `light` must be six-digit hex.

Turn on speed blur with `data-motion-blur="on"` on the root. It should show only on the fastest 2 to 5 frames. It skips 3D things. It's fine while you build. Make the final film with `camera_blur.py` from [product-mockups](../product-mockups/SKILL.md), which takes over from it.

## Which transition?

| The story does this | Use |
|---|---|
| Same idea, next step | Object turns into the next thing: [morph-transitions](../morph-transitions/SKILL.md). Or `pushCut` |
| New idea or a punch | `swap` |
| Go inside the product | `zoomCut`, or grow a card past the frame |
| AI or automatic change | `wash` |
| Problem to product | Near silence, then a hard cut to a new colour world |
| Next example of the same kind | `row`, or a hard cut near a beat |

- Avoid cross-fades. The studied films almost never use them.
- Zoom through a letter at most twice in a film.
- Keep one main direction. If shot one leaves left, shot two moves left.
- Use 2 or 3 kinds of scene change in the whole film. Cuts, pushes and morphs all count toward that.

## Words

- Words 3 to 5 f apart. Letters 1 to 3 f.
- `rise`: each word starts a little low, solid, no fade. Crisp and modern.
- `tint`: arrives in brand colour, turns to ink. Good on calm films.
- As words join a centred line, slide the row so it stays centred.
- Punch words one at a time: 8 to 9 f each, then hold the last one.

## Product screens and cursor

[launch-look](../launch-look/SKILL.md) says what to show, in what order and how big. [product-mockups](../product-mockups/SKILL.md) has the 3D frames. These are the moves:

1. Keep the whole screen slowly tilting or shrinking.
2. Throw the camera fast to one part. Dim the rest in 6 to 8 f.
3. Hold the camera still for typing or reading.
4. Cursor curves in over about 18 f, waits 2 to 6 f, presses.
5. On a phone, use `tap`, not a cursor. Keep the dot see-through so the button still shows.
6. The button dips 3 to 13% for 2 to 4 f, then swells back. The result starts 1 to 4 f later.
7. Build the result in parts: box, picture, words, number. 2 to 5 f apart.

## Special curves

| Name | Curve | Use |
|---|---|---|
| `LK.ease.throw` | creep, throw, long settle | Camera across a product screen |
| `LK.ease.whip` | half way by a third of the time | Camera push, 25 to 42 f |
| `LK.ease.pull` | slow start, soft end | Camera pull back |
| `LK.ease.step` | quick but smooth | Card rows |
| `LK.ease.snap()` | creep, jump, settle | One-shape brand films |

## Check each cut

Run `check_film.py` from launch-video with `--cuts 6,8,10`. It shows 2 frames before and 4 from each cut on. You should see speed on both sides, the same direction, one clean image and no bare edge.
