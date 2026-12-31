---
name: launch-video
description: Direct a product launch, product ad, promo, feature reveal or brand motion film to the standard of 12 studied launch films. Read FIRST whenever the user asks for a launch video, product video, product ad, promo, teaser, SaaS or app video, or says a video should feel premium, impressive or less generic. Sets the story, pacing, style, motion, colour and sound plan, then builds with HyperFrames and checks the result against measured numbers.
---

# Launch video

This skill leads. It says what a good launch film does, with numbers measured from 12 films. `/hyperframes` holds the build rules. Always follow its Contract section. The beat sheet below replaces its three storylines, `SPEC.md` and `REVIEW.md` for these films.

Six partner skills hold the craft. Read them before building:
- [launch-look](../launch-look/SKILL.md): colour, light, type, layout, product screens
- [launch-motion](../launch-motion/SKILL.md): moves, transitions, ready-made code
- [morph-transitions](../morph-transitions/SKILL.md): one object turns into the next, for rule 7
- [product-mockups](../product-mockups/SKILL.md): the product in a browser, laptop, phone, tilted, lying on the floor or tiled, in real 3D
- [launch-sound](../launch-sound/SKILL.md): music shape, voice, loudness
- [sound-design](../sound-design/SKILL.md): sound effects that sound right and land on the frame, and the final mix

If the product is a website link, `/product-launch-video` can capture the site. Use its capture steps. Use the taste rules here.

## The ten rules

1. Move fast, then drift. Never freeze, except on the end card.
2. Arrive fast and settle slowly. Leave by speeding up.
3. Cut at top speed. The next shot is already moving the same way.
4. Hold the sound back, go near silent, then open on the reveal.
5. One to five words on screen. One line, centred.
6. One idea per shot. Something new every 1.5 to 2.8 s. After each burst, about 2 s of calm.
7. Carry one object through the film. It turns into the next thing.
8. Rebuild the product simpler and bigger. Show all of it, then lift one part.
9. One page colour, one action colour. Save rich colour for the reveal.
10. Every sound has a visible cause.

## Short clips, 8 to 15 s

A newer format, studied from 13 clips made for phone feeds. Use it when the user asks for a short, a teaser, a loop or "one for TikTok".

- **One idea.** One product, one feature, one small story.
- **One object in the middle** on a plain soft background. It changes 5 to 8 times: icon, card, search bar, list, pill, player, full screen. Each form holds 0.5 to 1 s. Build it as a `MO.box` chain from [morph-transitions](../morph-transitions/SKILL.md).
- **Small words, lots of space.** Text can be as small as 3% of the height. Nothing else on screen.
- **A guide helps.** A cursor, a dot or a star leads the eye from one change to the next. See [launch-motion](../launch-motion/SKILL.md).
- **Make it loop.** End on the frame it began with.
- **Music.** 96 to 136 beats a minute. Change the object on the beat.

For a longer explainer with a voice, give each idea its own colour world, about 2.5 s each, and let one dot cause every change.

## Steps

**1. Brief.** Find these in the request, the product and its code: who it is for, the one promise, the real task it does, brand colours and logo, length, shape (wide or tall), voice or no voice, the next step for the viewer. Ask only what you can't find and can't sensibly choose. Defaults: 30 to 45 s, 1920x1080, 30 frames a second, no voice.

**2. Story.** Read [references/story-and-pacing.md](references/story-and-pacing.md). Write one sentence: "The idea that makes this film work is ___." It must name something you can see. If it could fit any product, write it again.

**3. Style.** Pick one family from [references/styles.md](references/styles.md). The user's brand always wins over the family's colours and fonts.

**Offer choices first.** Before building, give the user two or three clearly different directions. Each is two lines: the family, the background, how the product is shown, and the main move. For example: "Soft glass: pale blue page, product on tilted glass sheets, huge words that pull back" against "One object: warm page, a dot that turns one object into the next". Let them pick or mix. Skip this only if they named a style or said not to stop.

**Don't repeat the last film.** Look at the last film made for this user. Change at least two of these: the family, the background, how the product is framed, the main kind of scene change.

**4. Beat sheet.** Write a table before any code: time, words on screen, what we see, how it leaves, sound. Choose the music first when there is no voice. Record the voice first when there is one. Show the user this table unless they asked for no stops.

**5. Build.** Block the whole film with plain boxes and check the timing. Then add the look and grain. Pick the kits you need:

| Kit | Copy it when |
|---|---|
| `launch-kit.js` from launch-motion | Always. Words, cursor, camera, cuts, light |
| `morph-kit.js` from morph-transitions | One thing turns into the next |
| `mockup-kit.js` from product-mockups | The product sits in a browser, laptop, phone, floor or wall |

Use 2 or 3 kinds of scene change in the whole film. Cuts, pushes and morphs all count toward that.

Then finish in this order:
1. Render with `camera_blur.py` from product-mockups. It gives every fast move smooth, camera-like blur, 3D included. Use a plain render only for quick looks.
2. Mix the sound onto that film with `sound.py mix` from sound-design. It sets the final loudness.

HyperFrames may warn that each scene should be its own file. That is fine to ignore for a film under a minute. Split longer ones. Wait for a render to finish; if the shell that started it closes, the render stops.

**6. Check.** Run the first check before the final render, and the second on the finished film:
```bash
npx hyperframes check --json
```
```bash
uv run <this skill>/scripts/check_film.py film.mp4 -o review/ --reveal 6.0 --cuts 3.5,6,8,10
```
- Fix each WARN, or say why it is on purpose. Add `--calm` for a slow film.
- Open every sheet in `review/` and look at it.
- Give `--cuts` every cut time, then open `review/cuts.jpg`. Look for double images, bare edges and jumps in size.
- Read every word on screen for spelling, menus and fake data too. 5 of the 12 studied films had wrong words.
- Look at it at phone size. If a line can't be read, make it bigger or cut it.

Passing the checker is not proof that a film is good. It only finds known faults. Ask of each shot: would I miss it if it were gone?

**7. Hand over.** Say what is made up (numbers, names, quotes). Say plainly that you measured the sound but could not hear it, and ask the user to listen.

## Never
- Build a film as a row of slides: the same layout again and again, a picture on one side and a line on the other. Keep one object in the middle and let it turn into the next thing.
- Write lines that name a feature in the abstract ("It plans the story"). Speak to the viewer, say what they get, and show the real thing: the prompt they type, a real result, the real install line.
- Judge a film by the checker alone. Before handing over, put its frames next to frames of the films it learned from.

- Invent a number, customer, quote or award. Use a clear placeholder and tell the user.
- Copy a studied film's art, words, music or layout. Take the method only.
- Draw a chart that misleads. Bars start at zero.
- End without a next step. Show the address or the action for 2 to 4 s.
- Flash the full screen more than 3 times a second.

## Where this differs from `/hyperframes`

| Topic | HyperFrames says | Do this for launch films |
|---|---|---|
| Titles after landing | Hold dead still | Drift 1 to 2% a second, carrying on from the landing. Never a pulse or loop. The studied films do this |
| Tilted product screens | Never | Tilt short "look at it" shots only. Keep anything to be read flat |
| Click rings | Never | Skip them by default |
| Prompt box typing as the opener | Avoid | Agree. Use it after the reveal, never first |

Its build rules, such as timing, fonts and audio tags, always win.

## Limits

Say these early if the idea needs them:
- **Photos and footage:** the user supplies them, or approves licensed or generated ones.
- **3D:** browsers, laptops, phones, tablets and tiled walls work well. See product-mockups. Glass, real cloth and detailed objects don't. Offer a ready-made picture for those.
- **Music:** made on this Mac, or the user's own track. Someone must listen before it ships. See launch-sound.
- **Voice:** a generated voice works. A real actor is better.

The proof behind these rules is in the project's `AUDIT.md` and `studies/`.
