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
