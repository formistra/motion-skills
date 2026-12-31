---
name: morph-transitions
description: Morph transitions for launch films, product ads and motion graphics - one thing turns into the next instead of cutting. Dot to pill to card, card splits into many, many close into one, shape opens as a window into the next scene, app icon pulled open like cloth, word melts into word, word breaks into dust and builds a logo, words part for a button, laptop turns into phone. Ready-made GSAP code and timings from 18 studied films. Use when scenes feel like separate slides, when a video needs smooth, seamless or liquid transitions, or when the user says morph, transform, turn into, shape-shift, seamless or liquid.
---

# Morph transitions

A morph keeps one thing on screen while everything else changes. The eye follows it, so the film feels like one idea, not ten slides.

Times are at 30 frames a second. 1 frame (f) = 0.033 s.

## How the good ones really work

From 18 films I stepped through 48 morphs, one strip at a time. Most are simpler than they look:

1. **A plain shape carries across.** Dot, pill, card, ring. One flat colour. The hard part, the content, does not morph at all.
2. **Old content leaves first.** It is gone in 2 to 5 f, before the shape has moved much.
3. **New content comes late.** It fades in once the shape is about half way there. It is never stretched.
4. **It is fast.** 8 to 16 f. Most of the change happens in 4 to 6 f, then a long soft landing.
5. **It never jumps.** Same place, same size, same colour on the frame where one thing is swapped for another.

Rule 5 lets you cheat. Many "morphs" are a hard swap between two things that match on that one frame. If they match, nobody sees it.

## Pick the morph

| The story does this | Morph | Call | Length |
|---|---|---|---|
| A small idea grows | Dot, pill, card, window | `MO.box` | 10 to 14 f |
| One answer becomes several | Card splits into cards | `MO.split` | 12 to 16 f |
| Many things become one | Cards close up, or dots are pulled in | `MO.join`, `MO.gather` | 13 to 16 f |
| Done, success | Bar shrinks to a circle, tick draws itself | `MO.box`, `MO.draw` | 8 f, then 10 f |
| Enter a new world | Shape opens as a window | `MO.form` with `full` | 12 to 14 f |
| Open the product | App icon is pulled open like cloth | `MO.sheet` | 14 to 18 f |
| This, not that | Word melts into word | `MO.melt` | 16 to 18 f |
| The big name reveal | Word turns to dust, dust builds the name | `MO.dust` | 40 to 48 f |
| A feature inside a sentence | Words part, a button grows between them | `MO.gap` | 8 to 12 f |
| Symbol to logo | Star to flower to mark | `MO.form` | 8 to 14 f |
| Works on every device | Laptop frame narrows into a phone | `MO.box`, recipe below | 9 to 12 f |
| Day to night, before to after | Only the colours flip, nothing moves | recipe below | 7 to 9 f |

**How many?** 3 to 7 in a 20 to 60 s film. Use 2 or 3 kinds of scene change in the whole film. Cuts, pushes and morphs all count toward that. So a film led by morphs may use 2 kinds of morph and one cut. Save `dust` and `sheet` for one moment each. Hold each result for at least 1 s so people can read it. The sample film uses nearly every kind because it is a demo. Yours should not.

**Choose the carrier first.** Write one line before you code, like: "full stop, voice pill, plan card, four cards, tick, window". If you can't write it, use a normal cut from launch-motion. Take the shape from the logo when you can, so the last morph can land on it.

## The kit

Copy [assets/morph-kit.js](assets/morph-kit.js) into the project and load it after GSAP. It gives you `MO`. It needs no other kit. A 21 s film using it is in [assets/example.html](assets/example.html), which also needs `launch-kit.js` from launch-motion. Copy its timing, not its design.

Build after the fonts are loaded. The kit measures things at rest, so call it before other moves on the same elements.

### Box: the one you will use most
```html
<div id="dot"><div class="say">Dinner for six</div><div class="plan">...</div></div>
```
```js
const dot = MO.box("#dot", {x:960, y:540, w:150, h:150, r:999, bg:"#ff4b2e"});   // x,y = its middle
dot.to(tl, {w:1040, h:200, r:100, show:".say"}, 2.5, 13*F, {lead:"right"});       // stretches to the right
dot.to(tl, {w:1080, h:760, r:56, bg:"#ffffff", show:".plan"}, 4.5, 13*F, {squeeze:true}); // dips, then opens
```
- `show` picks which child you see. **Name it again on every `to`**, even when it stays the same. Leave it out and the shape goes empty. Give each child its own fixed width.
- `lead` makes one edge go first. The far edge catches up, so it stretches like rubber. Point it the way the story moves.
- `squeeze` makes it 7% smaller over the 6 f before `t`. Use it before an opening.
- `r:999` always means fully round. A number that is too small makes a circle look square.
- Old content leaves in the first 18% of the move, new content fades in from 40% to 75%. Change that with `{out:[0,.18], in:[.4,.75]}`. For a very short move use `out:[0,1]`, or it blinks off.
- `dot.hide(tl, t)` hides it at a time. `dot.showAt(tl, t)` keeps it hidden until then.
- Moves on one box follow each other in time. Write them in order. Don't overlap them.

### Split and join
```js
MO.split(tl, dot.now, ".card", 6.5, 16*F, {r:56});                       // cards sit at their final places in the page
MO.join(tl, ".card", {x:960, y:440, w:300, h:300}, 8.5, 13*F, {r:150});  // they close into a circle
```
Each card starts as its own slice of the one card, so the first frame looks the same as before. Hide the box at the same time as the split. Give the cards its colour first, then change to their own colours over 7 f. After a join, hide the cards and show the box on the last frame. Lay the cards out as a full block with no holes.

### Form: any outline to any outline
```js
const w = MO.form("#scene2", {shape:MO.shapes.circle(), x:960, y:440, s:300});  // a normal element is seen THROUGH the shape
w.to(tl, {shape:MO.shapes.star(.2), s:420}, 10.5, 9*F, {turn:90});
w.to(tl, {shape:MO.shapes.flower(), s:520}, 10.9, 8*F);
w.to(tl, {s:3600}, 11.17, 13*F, {full:true, ease:MO.ease.open});                 // the window opens all the way
```
- Give it an svg `<path>` instead and the shape is filled with `fill`.
- Shapes: `circle square rect pill star flower heart drop bubble play tick`, or your own path centred on 0,0 and about 100 across. A logo's path works. Start every piece with a capital `M`.
- `s` is the size, where 100 draws the shape as it is.
- `turn` adds a spin that hides the odd middle shapes. 90 for a star, 60 for a flower, 360 for the rest.
- To hide the swap, cover scene 2 with the old shape's colour. Then fade that cover out: 9 f for close colours, 4 to 6 f for colours far apart.
- The window shows as soon as its clip starts. Start that clip on the exact frame the morph begins.
- Bring in scene 2's words only when the window is wide enough to hold them.
- Going back works too: open window, then star, then a dot.

### The rest
```js
MO.sheet(tl, "#scene3", {x,y,w,h,r}, {x:960,y:540,w:1920,h:1080,r:0}, 14.5, 17*F, {dir:"up"}); // from an icon. dir = the way it is pulled
MO.melt(tl, "#wrap", "#wordA", "#wordB", 12.5, 17*F);       // wrap holds both words, one on top of the other, same colour
MO.dust(tl, "#canvas", "#line", "#name", 17.5, 1.45, {colors:["#fff","#ffd9a0"]});
MO.gap(tl, "#button", 15.75, 12*F);                         // in a centred flex row: word, button, word. {close:true} shuts it
const land = MO.gather(tl, ".dot", {x:960,y:540}, 4, 16*F); // pulled into one point. Gives back the landing times: swell the target on each
MO.goo(tl, "#wrap", 4, 5);                                  // while on, plain shapes that touch flow together
MO.draw(tl, "#tickPath", 9, 10*F);                          // a line draws itself
```

## Recipes

**Tick after loading.** Bar shrinks to a dot in 7 f, the old number goes with it. Dot swells to a badge over 8 f. Draw the tick from 2 f later. The badge can then square off into the next card.

**Full stop becomes the hero.** Place a small box where the full stop sits. Words leave, and the dot moves to the middle and grows. It costs nothing and starts a chain.

**Laptop to phone.** One `MO.box` is the outer frame, with a dark `bg`. Its two children are the two screens. Go from wide to narrow in 10 f. Fade the wide screen out in the first 3 f. Bring the phone screen in at 60%.

**Colours flip.** Keep every object still. Change page, card and text colour together over 7 to 9 f. Then add a glow. Good for "now it gets clever".

**Many logos become one.** `gather` the logos into the centre and swell your dot by 10% as each lands. Then grow the dot past the frame and let it become the next background.

**Card to new content of the same kind.** Don't move it. Swap the icon, tint and text in 3 to 4 f, on the beat, three or four times.

**Long chain, one object.** Short clips are often nothing but this. One `MO.box` in the middle goes through 5 to 8 forms: icon, card, search bar, list, pill, player, full screen. Hold each 0.5 to 1 s. Each change takes 6 to 10 f, with 1 or 2 blurred frames in the middle. Change on the beat.

**One row stays.** A list closes, but the row that was picked stays where it is. Fade the other rows in 3 f, then shrink the box round that row until it is a pill. The pill is the start of the next form.

**Grid out of nothing.** A thin bar opens into one wide card in 6 f. It splits in two, then four, while soft colour inside sharpens into the pictures. Good for "it made these for you".

## Sound and music

- A morph gets **one** sound, on its fastest frame, which is 3 to 5 f after it starts. See [sound-design](../sound-design/SKILL.md).
- Dot appears: `pop`. Stretch or open: `whoosh`, with `size` set by how much of the frame changes. Icon pulled open: `click`, then a big `whoosh`. Badge: `success`.
- In a chain, start the big morphs on beats and leave the small ones free.

## Traps

- **The kit owns `transform`** on the things it moves. If you also want a pop-in or a drift, put it on a wrapper.
- **Melt needs short words.** One or two words, bold, over 150 px. On long lines it's just mush.
- **Never melt or scale the product screen.** Fade the content and change only the frame around it.
- **Corners change too.** If a card opens and its corners stay the same, it looks like a zoom, not a morph.
- **Two colours far apart go muddy half way.** Flip the colour in 4 to 6 f, or go through white.
- **Goo makes text melt.** Turn it on for plain shapes only, and off when they are still.
- **A see-through old layer looks like a mistake.** Hide the old thing on the exact frame the new one takes over.
- **Dust needs loaded fonts and text inside the frame.** It stops with a clear message if it finds none.
- **Speed blur.** HyperFrames blurs moving things but not a changing window or sheet. For the final film use `camera_blur.py` from [product-mockups](../product-mockups/SKILL.md).

## Check every morph

Look at every single frame of it, not a sample:
```bash
npx --yes hyperframes@0.10.82 snapshot --at 4.500,4.533,4.567,4.600,4.633,4.667,4.700,4.733,4.767,4.800,4.833,4.867,4.900,4.933 --no-end -o shots
```
1. First and last frame match the scene on each side. No jump in place, size, colour or corner.
2. Never two things at once: no double text, no leftover shadow.
3. No squashed words.
4. No bare edge or thin line showing through.
5. Something is still readable within 0.5 s of the end.

`check` may warn that two texts overlap during a melt. That is expected.

## What this can't do

- Turn one filmed or photographed object into another, like a real flower into a logo. That needs an AI video tool or footage from the user.
- Turn a solid 3D object into another. Swap 3D mockups at a matching angle instead.
- Match letters one to one. `melt` flows between words. For true letter shapes, turn the words into outlines and use `form`.
