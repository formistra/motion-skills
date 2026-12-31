---
name: product-mockups
description: Frame a product on screen in real 3D - browser window, laptop with an opening lid, phone, tablet, app panel tilted or lying slanted on the floor, tiled wall of screens, parts lifting off a screen, or a live screen fitted into a photo. Includes a ready-made kit, measured angles from 12 launch films, and camera blur. Use with launch-video, or whenever a video, ad or hero shot shows an app, website or dashboard and the screen looks flat, small, plain or fake.
---

# Product mockups

A bare screenshot looks like a slide. A framed one looks like a product. Pick the frame for the job, tilt it with purpose, and keep it moving.

## Pick the frame

| The shot must say | Use | Seen in |
|---|---|---|
| "Here it is" (the reveal) | `laptop`, lid opening or pulled out of a full screen | 4 of 12 films |
| "It's a website" | `browser` | 3 |
| "It's a real, rich app" | `slab` tilted, running off the frame | 8 |
| "Look at all it covers" | `slab` or `browser` lying on the floor | 4 |
| "People make lots with it" | `wall` | 5 |
| "It goes with you" | `phone`, or phone and tablet together | 3 |
| "This one number matters" | tilt the screen, then `lift` the part off | 2 |
| "Look, read this" | No tilt. Flat, full frame | all |

Use 3 to 5 framings in a film, not all of them. Each one should show something new. Don't put a frame round every shot: people read flat screens best.

## The angles

Measured from the films. The kit has them by name.

| Pose | Lean / turn / spin | For |
|---|---|---|
| `front` | 0 / 0 / 0 | Reading, clicking, typing |
| `left`, `right` | 8 / ±26 / 0 | A calm product shot |
| `peek` | 18 / 32 / -2 | Lifting a part off |
| `floor` | 55 / 0 / 0 | Lying on the floor, headline above it |
| `slant` | 50 / 0 / -32 | Lying on the floor like a dropped sheet |
| `wall` | 14 / 18 / -8 | Tiled wall |
| `desk`, `deskRight` | -16 / ±28 / 0 | Laptop seen from a little above. Size and place are set too, so all of it fits |

`+turn` sends the right side away. Under 5 degrees looks like a mistake. Over 40 turns to a sliver, so only pass through it.

**Size:** main device 45 to 75% of the frame width. A slab or floor shot can run off one or two edges. Never let it cut the logo or the one thing you're showing.

**Lens:** `depth` 2600 is calm. Use 1600 to 1900 for floor shots, for a stronger sense of space.

## The kit

Copy [assets/mockup-kit.js](assets/mockup-kit.js) into the project and load it after GSAP. It gives you `MK`. For words, cursor and logo moves, also load `launch-kit.js` from [launch-motion](../launch-motion/SKILL.md). The example uses both. A full 24 s film is in [assets/example.html](assets/example.html), with its made-up app in [assets/example-app.js](assets/example-app.js). Read it for the calls, not as a design to copy.

```js
const w = MK.stage("#shot2");                                   // one stage per shot
const lap = MK.laptop(w, appHTML, {pose:{lean:-24, turn:-30, s:.54, y:-300}, glow:"246,241,228", mark:logoHTML});
MK.shut(lap);                                                    // starts closed
MK.lid(tl, lap, 104, 5, 1.05);                                   // opens at 5 s, screen wakes
MK.to(tl, lap, {turn:20, lean:-15, y:-70, s:.6}, 5, 1.25, "power3.inOut");
MK.drift(tl, lap, 6.25, .95);                                    // never freeze
MK.to(tl, lap, MK.full(lap), 7.2, .8, "power4.in");              // dive: the screen fills the frame
```

| Call | What it does |
|---|---|
| `MK.browser(w, html, {url, dark, w, h})` | Window with a plain bar. `bar` is its height |
| `MK.laptop(w, html, {metal:"dark"/"light", glow, open, mark})` | Real hinge, keys, table shadow. `glow` is screen light on the table |
| `MK.phone`, `MK.tablet` | `metal`, `w`, `h`. Tall 860x1840, wide 1600x1160 |
| `MK.slab(w, html, {w, h, deep})` | App panel or card with a solid edge |
| `MK.wall(w, [html...], {cols, rows, w, h})` | Tiled wall, columns staggered. `MK.slide` moves the columns, `MK.land` drops the tiles in |
| `MK.to(tl, obj, pose, at, dur, ease, then)` | Move to a pose. `then` adds that many seconds of drift |
| `MK.drift(tl, obj, at, dur, {turn:-3})` | Slow hold. Numbers are the total change |
| `MK.full(obj)` | The pose where the screen covers the frame |
| `MK.lift(tl, obj, ".chart", at, {up, grow, x, y, back, rim, bg})` | One part floats off the screen. `back` = when it returns |
| `MK.pin(parent, html, corners, w, h)` | Puts a live screen into a photo |

Options for any screen: `far:"right"` blurs the far side like a lens. `fade:"bottom"` melts a side into the page. `glare:.12` adds a soft shine. `gap` is how high it floats, `shadow` how dark.

**Dark apps:** pass `bg:"#14161f"` to every screen and wall, because the back is white by default and shows at the corners. A shadow can't be seen on a dark screen. So give a lifted part `rim:"#ffffff40"`, a slightly lighter `bg`, and `shadow:.6`.

## Moves that work

1. **Dive in.** Laptop on a table, then its screen grows to fill the frame in 0.8 s with `power4.in`. Cut at the last frame to the same screen, flat. The next shot can now be used and read.
2. **Pull out.** The other way round: `MK.set(lap, MK.full(lap))`, then move to `desk`. 0.6 to 1.3 s. It turns a page into a product.
3. **Lid opens.** Words sit above the shut laptop. They leave as the lid comes up. About 1 s.
4. **Stand up.** Start on the `floor`, low, with the top third already in the frame. Rise and flatten to `lean` 8 in 1 s with `power3.inOut`. The normal curve is too quick here, and the floor is never seen.
5. **Fall away and lift.** From flat to `peek` in 0.8 s with `expo.inOut`. The part lifts as it lands, 0.05 s before the end.
6. **Slide over the floor.** Come in from a corner, `expo.out` 0.9 s. Turn `spin` by 10 to 15 degrees on the way.
7. **Wall pull-back.** Start close (`s` .95), land at .66 in 1 s. Columns keep sliding past each other. Then dim it to 80% and slam words on top.
8. **Pair rise.** Tablet first, phone 0.15 s later and nearer to us.
9. **Phone alone.** It is tall and thin, so make it big and let the bottom run off: `{pose:"right", s:.72, x:430, y:290}`. Words go on the left, two short lines at most, up to 850 px wide. Turn it through about 60 degrees as it arrives, or it looks like a stock template.

After every move, drift 1 to 3 degrees a second. A tilted thing that stops dead looks like a still.

## Glass panels

Studied from one 52 s film. The product screen is shown as a sheet of soft glass, with no browser bar and no laptop.

- **The sheet.** White at about 90%, corners rounded 28 to 40 px. A thin bright edge line, and a soft outer glow in the brand colour. No hard shadow.
- **Ghost edges.** Two or three faint copies sit behind it, each a few pixels wider and more see-through. It reads as thick glass.
- **Arrive close, then pull back.** Start so close that only the logo and menu show. Pull back and tilt the top away until the whole sheet stands in frame, with its bottom running off the edge. About 1.2 s.
- **Tilt.** Lean it back 15 to 25 degrees, and turn it a little left or right. Keep it turning slowly.
- **Close-up pass.** Push in on one corner until its text is the size of a headline. Slide across the top row. Pull back out. This is how the viewer reads the numbers.
- **Swap by passing through.** The next screen fades in over the old one while both keep the same tilt and drift. For a few frames you see both, like two sheets of glass.
- **Many sheets.** Four or five small sheets float at different depths and sizes, some cut by the frame edge. The camera drifts through them. Faint words sit behind them. Then one sheet comes forward and fills the frame.
- **Line and sheet.** A short line on top, the sheet rising from the bottom edge. Use it once, near the end.

Fill each sheet with a real, full screen of the product. A sheet with three grey bars looks like a template.

## Make it look real

- **Draw screens big.** Laptop 1920x1200, browser 1920x1154, phone 860x1840. The pose shrinks them. This keeps text sharp.
- **Fill the screen.** An empty bottom third looks like a mockup. Real words, sums that add up.
- **Keep the story straight.** If the user pressed "order" in shot 3, shot 5 shows it ordered.
- **One light.** Shadows fall down in every shot. On a dark table give `glow` the main colour of the screen.
- **Contrast with the page.** A white window needs a tinted page. A dark laptop needs a rim of light or a lighter floor.
- **No famous hardware marks.** Put the product's own logo on the lid with `mark`, or nothing.

## Camera blur: do this for the final film

HyperFrames' speed blur skips 3D things, so fast moves look jumpy. Make the final film with:
```bash
python3 <this skill>/scripts/camera_blur.py <project folder> -o film.mp4
```
It draws 24 pictures for each frame and blends 15, like a real camera. A 24 s film takes about 2 minutes, so run it in the background. Use `--smooth 2` for a quicker look. Leave it out while you build. Then add sound with [sound-design](../sound-design/SKILL.md).

## Photos of real places

Three studied films put the live screen into a photo or 3D picture: a desk, a rock, a hand. Code can't draw those. Ask the user for a photo with a blank screen, or offer an image tool if they agree to it. Then read the four corners of the screen from the photo and call:
```js
MK.pin("#photo", appHTML, [[610,180],[1390,210],[1360,760],[640,720]], 1920, 1200);
```
Corners go: top left, top right, bottom right, bottom left. Check the edges at 3x zoom. Move the photo and screen together, inside one box.

## Traps

- **Never fade or clip a 3D thing** (`opacity`, `filter`, `overflow` or a mask on it or its stage's world). It goes flat. Move it out of frame, cut, or lay a coloured sheet over it.
- **Move things only with `MK.to`.** A plain GSAP `x` or `rotation` on the same thing breaks its place.
- **Each move carries on from the one before.** Write moves in time order. Don't overlap two moves on one thing.
- **`MK.lift` measures the screen.** Call it after the fonts are ready. Move the part sideways if it hides half a button.
- **Words over a wall** need the dimming sheet at 80%, or they can't be read.
- **Tiny text is fine here.** `check` warns about small text on tilted screens. That's texture. But show anything that matters flat, at 38 px or more.
- **`check` will fail with "text hidden"** when a lifted part covers something. That is expected. Look at the frame, and accept it if what's covered doesn't matter.

## Check

Look at one still of each framing, then 4 frames across each fast move:
- Does it look like a solid thing, with an edge and a shadow?
- Is any corner of the wall bare?
- Is the logo whole?
- Does the dive land on the same picture as the next shot?
- Can you name why this shot is tilted?
