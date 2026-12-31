---
name: launch-motion
description: Motion and transition recipes for launch films, product ads and motion graphics, with exact speeds, timings and ready-made GSAP code measured from 12 studied films and a later set of 18 short clips. Use with launch-video, or whenever a video's animation, transitions, camera, kinetic type, cursor or UI movement feels slow, floaty, stiff, generic or cheap.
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
| `LK.guide(tl, "#dot", stops)` | One small dot that flies, hits things and causes each change |
| `LK.world(tl, "#next", "#icon", t)` | A new colour world opens as a circle from one spot |
| `LK.ring(tl, ".chip", {x:960,y:540}, t, dur)` | Things open into a ring round a centre line and turn slowly |
| `LK.slot(tl, "#word", t)` | One word in a line keeps changing. The rest stays |

To turn a pill, card or dot into something else, use `MO.box` from [morph-transitions](../morph-transitions/SKILL.md). The example still uses `LK.shape`, an older and simpler version. Don't use it in new films.

**Traps found while testing**
- **Size jump before a cut.** After `drift`, the thing is no longer at size 1. `drift` gives back its end size. Pass that as `now`: `const n = LK.drift(...)`, then `{now: n}`.
- **Double image on the first frame.** Speed blur mixes the resting place with the start place. Use `LK.ready(tl, x, {scale:1.8}, cut)` before your own slams. `words`, `swap`, `pushCut`, `zoomCut` and `fly` do it for you.
- **Bare edge in a push.** Move the things in the scene, not the background.
- **Wash order.** Bottom to top: old, wash, new. The new one needs a solid background.
- **Fills.** Colours for `light` must be six-digit hex.

Turn on speed blur with `data-motion-blur="on"` on the root. It should show only on the fastest 2 to 5 frames. It skips 3D things. It's fine while you build. Make the final film with `camera_blur.py` from [product-mockups](../product-mockups/SKILL.md), which takes over from it.

## A guide that leads the eye

The user likes this one. Use it when a film explains several ideas in a row. A small dot is never cut. It flies to a thing, hits it, and the hit is the cause of the next change. The viewer always knows where to look. [guide-example.html](assets/guide-example.html) is a tested 12 s sample.

```js
const G = LK.guide(tl, "#dot", [
  { t: 0,   x: 1640, y: 150 },                 // where it starts
  { t: 0.5, hit: "#tile" },                    // strikes the edge at top speed. The tile tips and settles
  { t: 2.6, around: "#tile", turns: 0.7 },     // circles while the line is read
  { t: 3.2, hit: "#tile" },
  { t: 4.0, x: 960, y: 250 },                  // or just fly to a place
]);
LK.world(tl, "#world2", "#tile", G.hits[1], 12 * F, { rim: "#rim" });
```

The dot is `position:absolute; left:0; top:0`, in a full-frame parent, above everything. `G.hits` holds the hit times. Start every change from one of them.

Numbers from the studied film:
- **The dot.** About 2% of the frame width. One strong colour, the same in every scene. Round when slow. A pill about 3 times as long as wide when fast. The kit does this from its speed.
- **The hit.** It arrives speeding up, never slowing. The thing tips about 12° and shrinks a little in 2 f, then settles over 12 f.
- **The change.** It starts 2 to 4 f after the hit. Swap the icon first, then build the new content piece by piece, about 2 f apart.
- **Between hits.** The dot circles the thing, about half a turn in 1.5 s, or rests near it. It never stops dead.
- **A new idea.** One colour world for each idea, about 2.5 s each. `LK.world` opens it from the thing that was hit, in about 12 f, with a paler rim on the edge.
- **Give the hit a job each time.** It draws a line, starts a counter, knocks coins out, presses record, rides a timeline. If a hit changes nothing, cut it.
- **The object is the picture.** It doesn't hold an icon. It becomes the thing the words talk about: a question mark, an editor, a counter, three cards, a speech bubble, a bag. A new form about every 1.5 to 2 s.
- **Framing.** The object stays near the middle. A few words sit close to it and arrive one at a time. Old words lift and fade as new ones come. The pair shifts a little all the time. It is never a fixed "picture one side, text the other" slide.
- **Never repeat one layout.** A film of same-shaped scenes reads as a slide deck. The user scored a film built that way 2 out of 10.
- **End.** Finish on the same tile it began with, so the film can loop.

The guide can be other things: a brand star, a cursor hand, a small ball with eyes, a bright arc that gathers into the logo. Same rules. Pick one guide and keep it for the whole film.

**Sound.** Each hit gets a short tap. Each new world gets a soft whoosh. See [sound-design](../sound-design/SKILL.md).

## Which transition?

| The story does this | Use |
|---|---|
| Same idea, next step | Object turns into the next thing: [morph-transitions](../morph-transitions/SKILL.md). Or `pushCut` |
| New idea or a punch | `swap` |
| Go inside the product | `zoomCut`, or grow a card past the frame |
| AI or automatic change | `wash` |
| Problem to product | Near silence, then a hard cut to a new colour world |
| Next example of the same kind | `row`, or a hard cut near a beat |
| Next idea in an explainer | The guide dot hits, then `world` opens a new colour |
| "It works for all of these" | `slot` for the word, or `ring` for the things |
| Brand moment | Grow the brand mark past the frame. Its colour becomes the next background |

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
- **One word keeps changing.** "from idea to brand / website / reality". Put the choices in one holder and call `LK.slot`. Each stays 14 to 24 f. The line slides to make room. Hold the last one longest. Don't run `LK.words` on that line.
- **Things round a line.** `LK.ring` puts 6 to 10 small cards on a wide oval round one short centred line. They open from the middle 1.5 f apart, turn about a fifth of a turn, then close. Keep the cards under 10% of the width so the line stays the main thing.
- **Fold to a speck, then open.** The most common change in the short clips. The thing shrinks to a point in the middle with a spin, in 3 to 5 f. The next thing opens from that point in 6 to 10 f and settles. With `MO.box`: go to a 30 px round box, then to the new form, and turn the wrapper while it happens. Let the dot dive into the speck so the dot is the cause.
- **Words come in soft.** Each word starts a little low and blurred, and sharpens in 8 to 9 f.
- **Flash frames.** For a loud showreel only. 1 or 2 frames of one bold colour between two dark holds. At most 3 in a film.
- **Typing with a following camera.** Zoom in on the search bar until it nearly fills the width. Run `LK.type`, and at the same time move `LK.cam` along the bar with a `none` ease so the caret stays near the middle. End on the send button, then press it.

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
