---
name: launch-look
description: Colour, light, type, layout and product-screen design for launch films, product ads and motion graphics, measured from 12 studied films. Use with launch-video, or whenever a video's frames look flat, cluttered, generic, hard to read or off brand, or when showing an app or website inside a video.
---

# Launch look

Every frame should have one thing to look at. Pause anywhere, and it should still look like a poster.

## Colour

1. Start from the user's brand. Never swap it for a trend.
2. **Page:** one colour per chapter. Off-white or deep and dark. Avoid pure white and pure black.
3. **Ink:** one text colour.
4. **Action:** one bright colour on under 5% of the frame. It marks buttons, the key word, the cursor's target.
5. **Rich colour:** saved for the reveal, the win and the end card.

Flip the page colour when the story turns: problem to product, or proof to result. Do this 2 to 5 times in a film. Give AI or automatic work its own colour pair, and use it for nothing else.

**Contrast:** words need at least 4.5 to 1 against the page, or 3 to 1 for very large words. Check the worst spot of a colour blend. White on pale colour is the most common fault in the studied films.

## Light and depth

- Two to four very large soft light shapes. They cross the frame edges and move slowly.
- Fine grain on top. It stops stripes in the blend.
- Shadows are big, soft, and carry a little of the page colour.
- Glow goes behind the one thing that matters. Never on everything.
- Blur what is not in focus.

`LK.light()` in [launch-motion](../launch-motion/SKILL.md) makes the light and grain.

## Soft glass look

Studied from one 52 s film for a calm work tool. Use it when the user asks for glass, frosted, airy, clean or "Apple-like". The recipes below were built and rendered as stills, and they hold up. Still check one still before a full film.

Values that worked at 1920x1080, with blue as the brand colour:
```css
/* background */
.page  { background:#f3f6fc }
.blob  { position:absolute; border-radius:50%; filter:blur(130px) }
.tint  { left:1000px; top:-360px; width:1300px; height:820px; background:#aee6f6 }
.pool  { left:-200px; top:640px; width:2300px; height:900px; background:#3f6fe8 }
/* glass pill: white pill, then three rings, each about 50 px bigger all round */
.pill  { border-radius:999px; background:#fff; box-shadow:0 30px 80px #2f55d833, inset 60px 0 90px -40px #3f6fe855 }
.ring  { border-radius:999px; border:1.5px solid #ffffff66 }   /* fills: #ffffff55, #ffffff2e, #ffffff1a */
/* glass bead */
.bead  { border-radius:50%; background:radial-gradient(circle at 38% 26%,#fff 0 22%,#dfe9ff 38%,#6d92f2 72%,#2f55d8 100%); box-shadow:0 30px 50px #2f55d844, inset 0 -10px 24px #1f3fb055 }
/* glass sheet, inside a parent with perspective:2400px, turned rotateX(16deg) rotateY(-5deg) */
.sheet { border-radius:36px; background:#ffffffe6; border:2px solid #ffffffcc; box-shadow:0 0 0 1px #9fd8f566, 0 0 90px #7fb6ff66 }
.ghost { border-radius:40px; border:2px solid #ffffff55; background:#ffffff14 }   /* two of them, 17 and 34 px wider */
```
Add fine grain over the background at about 5%. `backdrop-filter` rendered without trouble, but the look does not need it.

**Background: one family of colour, three depths.**
- Near-white page with a hint of the brand colour.
- A pale tint of that colour in the top right corner.
- A deep pool of that colour rising from the bottom, like a hill. All edges fully soft.
- The pool moves slowly and swells a little on each scene change. For the logo moment it turns darker right behind the logo, then relaxes.
- Now and then a scene sits on plain near-white for contrast. Then the pool comes back.
- Build: 3 big blurred shapes (`filter: blur(120px)` or more) on the page colour. Add grain.

**Glass pill.** For a search box, a number or a key phrase.
- A white or tinted pill in the middle.
- Two or three larger rings around it, same shape, each one fainter. They look like thick glass edges.
- A soft inner glow of the brand colour at one end of the pill.
- Build: stacked rounded boxes, each bigger and more see-through, a thin white edge line, and a soft coloured shadow inside. Make the pill wide enough that the full line and the cursor stay inside it.
- The pill starts huge, past the frame edges, and shrinks to its place as the typing ends.

**Glass ball and rings.** A soft ball of brand colour with 2 or 3 faint rings round it sits behind a line of words. One word inside the ball turns white. The ball slides to the next word.

**Glass beads.** White-to-colour balls, light on top, colour underneath, soft shadow. They fly in as a chain, then spread and float in front of and behind the words. Words they pass over blur a little. Use 8 to 12, in three sizes.

**Glass on product screens.** See [product-mockups](../product-mockups/SKILL.md), "Glass panels".

**Words in this look.**
- One huge word fills the frame first, a little see-through and blurred. Then the camera pulls back and the full line sits small in the middle.
- Dark ink for most words. One word in the brand colour.
- Words arrive blurred and sharpen. Old words fade to grey as the next ones come.
- A tall list scrolls up through the middle. The middle line is big and in colour. Lines above and below are small, pale and blurred.

## Type

| Use | Capital height, share of the frame | About, at 1080p |
|---|---|---|
| Normal line | 6 to 10% | 90 to 150 px font |
| Big hit | 13 to 33% | 200 to 500 px font |
| Smallest text to be read | 2.5% | 38 px font |
| Address on the end card | about 4% | 60 px font |

- One clean sans, weight 500 to 700. Spacing -2 to -5%.
- One to five words. One line. In the centre.
- Go small, then big. The jump in size gives energy.
- **One leader per frame.** The biggest text is at least 2.5 times the next one. Two lines of nearly the same size have no leader. Make the rest smaller and greyer, not the leader louder.
- **End card:** the logo and name lead. One short grey line sits under them, about a quarter of the name's size. Then the button and address. Keep the bright colour for the logo and the button only.
- One accent word per line.
- If a line doesn't fit, cut words. Don't shrink it.
- Numbers use fixed-width digits, or they wobble as they count.

HyperFrames has these fonts by name: Inter, Outfit, Montserrat, Poppins, Nunito, Archivo Black, EB Garamond, Playfair Display and more. Any other font needs its file in the project.

## Layout

**Change the framing from scene to scene.** One film should use at least four of these, and never the same one twice in a row:
- One huge word that fills the frame.
- A small line in the middle of an empty page.
- One object in the middle with a short line close to it.
- A product screen that fills the frame, tilted back.
- A close-up of one part of that screen.
- A line on top with the screen rising from the bottom edge.
- Several panels floating at different depths.
- A scrolling list with the middle line lit.

- One main thing, large, near the centre. Fill 50 to 80% of the width.
- Let big things run off the edge. A cropped screen feels larger than a small whole one.
- Keep words inside the middle 80%.
- One object in the middle with a short line close to it beats two columns. Two columns look like a slide.
- Empty space is fine around one strong object. A small window in a big empty frame isn't.
- In a short clip, the one object can be small, 25 to 40% of the width, when the background is plain and nothing else is on screen.
- A very tight crop works too. One button or one field can fill the frame for a second.
- Behind a headline, the product screen can be wallpaper: large, faded to about 15%, a little blurred.
- In an explainer, give each idea its own background colour. Keep the guide dot and the text style the same in all of them.
- Make pictures and backgrounds bigger than the frame, so moves never show a bare edge.

## Product screens

This is how they should look. For the camera, cursor and button moves, see [launch-motion](../launch-motion/SKILL.md).

1. **Rebuild it in code** from the real product. Keep its colours, shapes and names. Remove most of the rest.
2. **Use true content.** Real tasks, real words, dates that make sense. Every part should tell the same story.
3. **Show it whole for 1 to 2 s.** This only says "it's a real app".
4. **Then one part, 1.5 to 3 times bigger.** Grey out or blur the rest.
5. **Show the button huge** before its result.
6. Tilt it only when nobody needs to read it. For a browser, laptop, phone, floor or wall framing, use [product-mockups](../product-mockups/SKILL.md).
7. Text people must read is at least 38 px after zooming. (`hyperframes check` allows 28. Use 38 here.) Turn the rest into plain grey bars.
8. A phone is tall and the frame is wide. Crop in on it, or put words beside it. Don't leave both sides empty.
9. Cursor: 4 to 15% of the frame height. One style all film.

Don't show an invented feature as real. Ask for screenshots, the site or the code.

## Tall videos

Same rules, but stack things. Words sit in the middle third. Keep the top 12% and bottom 20% clear, since apps cover them. One word group per line, two lines at most.

## Frame test

- Can you say the one thing to look at?
- Can you read it at phone size in one second?
- Squint at it. Is there one clear thing to look at first, then second, then third?
- Is there one accent, not three?
- Does it look like this brand with the logo covered?
- Is every word spelled right?
