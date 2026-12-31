---
name: sound-design
description: Make and place sound effects that sound like the real thing - pops, clicks, taps, typing, whooshes, swipes, risers, impacts, thuds, booms, chimes, sparkles, errors, paper, camera shutter, glitch - and mix them with music and voice. Includes a sound maker, a mixer that lands each sound on its frame, and a listener that names what it hears. Use for any video, app or motion piece whose sound effects are missing, wrong, fake, late, cluttered or buried, and whenever a launch film needs effects.
---

# Sound design

Built from the sound of 12 launch films, studied one by one. You can't hear, so never trust a file's name. Make it, measure it, let the listener name it, and ask the user to listen.

## The five-step job

**1. Watch the picture and list what moves.** Write each moment, its cause and its weight. Read exact times from the code. If you only have the film, this lists when the picture moves:
```bash
uv run <this skill>/scripts/sound.py moves film.mp4
```
Then look at those frames. The list says when, not what.

**2. Choose what stays silent.** Most of the craft is here. If a sound has no visible cause, cut it. One film has 28 button presses and no sound I could find on its typing or colour washes.

**3. Write the sound list** as `cues.json`:
```json
{"end": 20, "music": "music.wav", "key": "D major",
 "cues": [
  {"t": 3.45, "sound": "whoosh", "size": 0.5},
  {"t": 4.0,  "sound": "impact", "size": 0.8},
  {"t": 9.5,  "sound": "click"},
  {"t": 10.2, "sound": "typing", "len": 1.3}]}
```
`t` is the moment on the picture: the press, the first touch, the cut, the fastest frame. For `typing`, `pops` and `climb`, `t` is the **start** and `len` is how long it runs. For `riser` and `suck`, `t` is the **end**. The mixer slides each sound so the right part lands there. Never shift times yourself. Two extras help a finished film. `"duck": 3` on a cue makes the music step back 3 dB for that moment. Use it on 3 to 5 key moments. `"space": 0.12` beside `"music"` puts all effects in one shared room. `pitch` is a multiplier: 1 is normal, 1.08 is a little higher. Add `"voice": "voice.wav"` if there is one. The music then drops under it and effects get softer.

**4. Mix.** Render the film first, then:
```bash
uv run <this skill>/scripts/sound.py mix cues.json -o mix.wav --film film.mp4 --out final.mp4
```
This replaces the film's sound, so leave effects out of the HyperFrames project. The picture is copied untouched. It saves three files: the mix, the effects alone (`mix_fx.wav`), and the report (`mix.txt`).

**5. Read the report and fix every WARN.** `WARN hidden` means the music covers a sound: move it, or cut it. `loud` compares each effect to the loudest one. Small sounds should sit 3 dB or more under the big hit. "3 frames later" means the picture moves most 3 frames after your time. That's a hint, not an order: check the frame. "Nothing moves here" means the sound has no cause on screen. Move it or cut it, unless it marks the end of something.

## Which sound for what

| On screen | Sound | Notes |
|---|---|---|
| Mouse press | `click` | On the press. The screen may answer 0.1 s later |
| Finger tap, a card touching down | `tap` | Softer than a click. For paper notes use `paper` |
| Visible typing | `typing` | `len` = how long the typing lasts. Very quiet |
| One word or row arriving | `tick` | Raise `pitch` a little for each row in a list |
| Small thing appears | `pop` | Slides up, like a bubble. `"up": false` drops, like a cork |
| Many small things appear | `pops` | One ripple, not one per item |
| Progress bar, number counting | `climb` | Starts at `t`. Set `len` so it stops with the number |
| Toggle | `switch` | |
| Scene change, big card, camera move | `whoosh` | `size` = how big the move is. `side` -1 or 1 = which way it goes |
| Small thing slides | `swipe` | |
| Build-up | `riser` | `t` is when it ends |
| Last breath before a reveal | `suck` | `len` 0.3. `t` is the reveal |
| The reveal | `impact` | Once or twice in a film |
| Very heavy moment | `boom` | Longer room than `impact` |
| Something set down | `thud` | |
| A new world opens slowly | `fall` | A long bass slide |
| It worked | `success` | In the film's key |
| Notice, answer ready | `ding` | |
| It failed | `error` | |
| Magic, a prize | `shimmer` | Once at most |
| Photo taken | `shutter` | |
| Receipts, pages | `paper` | |
| Broken screen | `glitch` | |

## Rules that hold in the films

1. **Follow the picture, not the beat.** Where it could be tested, the effects ignored the beat. Only the reveal is locked to the music.
2. **Cause first.** Sound the press, then let the screen answer.
3. **Small sounds land on the frame.** Clicks, ticks and pops: within 1 frame. A whoosh is loudest 1 to 3 frames after the cut, or at the fastest frame. The mixer does this.
4. **Size sets loudness.** A camera dive is loud. A text slide is about 11 dB softer. Same sound, different weight.
5. **A whoosh is for a big move only.** Two or three in a film. A film where every change gets a whoosh sounds cheap, and the user said so. Hits get a `tap`, presses a `click`, small things a `pop`, rows a `tick`.
5b. **One job, one sound.** Pick 4 to 7 kinds for the whole film. The same action always gets the same kind.
6. **Never the same take twice in a row.** Most films reuse one file, and it's their weakest habit. The mixer changes the take and softens fast repeats.
7. **4 to 8 sounds per 10 s, with rests.** A run of ticks counts as one. Leave at least one rest of 1.5 s or more. One very busy film uses about 14.
8. **Effects lead in thin music. Music leads in full music.** Put the detail in the quiet opening. Once the beat is in, keep only presses and big moves.
9. **Give the big hit a hole.** 0.2 to 0.8 s of near silence, a short `suck`, then `impact`. The jump makes it big, not the volume.
10. **Tune the notes.** Set `key` to the music's key. `success`, `ding`, `error`, `riser` and `impact` follow it.
11. **Keep the middle for the voice.** No bright whoosh under a word. Move it to a gap between words.
12. **Stay clear at the end.** Let the last 2 to 3 s ring with music only.

## Is it the right sound?

```bash
uv run <this skill>/scripts/sound.py listen some.wav     # what does it sound like?
uv run <this skill>/scripts/sound.py make success -o s.wav --key "D major" --seed 4   # one sound. seed = the take in the report
uv run <this skill>/scripts/sound.py kit -o kit/ --only pop whoosh --takes 10
```
`listen` uses the sound recogniser built into macOS. It is free and offline. It prints its best guesses at three window lengths. Read them like this:
- **Trust it for** whoosh, click, typing, knock, bell, chime, paper.
- **It has no word for pop.** "Hiccup" and "click" are good signs. "Beep", "whistle" or "telephone" are bad.
- **It is weak on very low and very short sounds.** It calls a good low hit "drum" or "music".
- **"Telephone", "smoke detector" or "insect" on a sparkle** means the notes are too pure or too even.

On other machines it stays silent. Then use the numbers in [recipes.md](references/recipes.md).

**Files that lie.** I tested the sound files bundled with `/media-use`. `pop` reads as a beep, `sparkle` as a ringing phone, `chime` as a smoke alarm, `error` as a beep, and both `impact-bass` files as synth notes. Use the maker for those. `click`, `key-press`, `typing`, the whooshes and `ping` are good, and `glitch-3` is a better camera shutter than ours. To use any file:
```json
{"t": 9.5, "sound": "shutter", "file": "glitch-3.mp3"}
```

## If a sound is wrong

| It sounds | Do this |
|---|---|
| Like a beep | Shorten it. Add 1 ms of noise at the front |
| Like a phone or alarm | Fewer notes, uneven timing, softer high notes |
| Like hiss, not a whoosh | Lower `bright`, raise `size`. It needs weight below 400 Hz |
| Thin on a phone | It is all bass. Add body between 150 and 1400 Hz |
| Like a toy hit | Shorter bass, more knock, more room |
| Like a machine | Change `seed` and `pitch`, make the gaps uneven |
| Late | Fix `t`. Don't trim the file |
| Buried | Move it 0.1 to 0.2 s, or cut something near it |

To build a new sound, read [recipes.md](references/recipes.md), then add a function to `scripts/sounds.py`.

## Before you hand over

- Every WARN is fixed or explained.
- Tell the user you measured the sound but could not hear it.
- Ask them to listen twice: on headphones, then on a phone. Name the two or three moments to judge.
