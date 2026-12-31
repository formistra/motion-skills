---
name: launch-sound
description: Music and voice for launch films, product ads and promos - making a track on this Mac, music shape, the quiet gap before a reveal, beat sync, voiceover balance and loudness, measured from 12 studied films, with a script that fits any track to the film. Use with launch-video, or whenever a video's music, voice mix or sync feels flat, late or too loud. For sound effects use sound-design.
---

# Launch sound

You can't hear. Measure, place things by the numbers, and ask the user to listen before release.

## Where the music comes from

In this order:
1. A track the user gives you.
2. **Made on this Mac.** This is the user's choice for new music. It is free, works offline, and takes about 4 s a track.
3. If that fails, say why and ask. Don't switch to a paid service without a yes.

```bash
python3 <this skill>/scripts/make_music.py "<the feel>" -o tracks/ --bpm 120 --key "A minor" --seconds 60 --takes 5
```

It borrows ACE-Step 1.5 from the user's movie studio folder and never writes there. Its licence (MIT) allows business use. Don't use the MusicGen model on this Mac for ads: its licence is non-commercial.

**Write the feel, not the product.** Name the style, the drums, the bass, one or two lead sounds, the mood, and "clean mix". Keep it under 500 letters. Three that worked:
- "modern electronic product launch music, tight punchy drums, round warm bass, bright plucked synths, confident and playful, clean polished mix"
- "epic cinematic trailer score, dark suspense build, low ominous drone, ticking clock pulse, tense rising strings, then huge taiko drums, deep brass braams and heroic hybrid orchestra, powerful, clean mix". The user approved this one for a security product
- "playful light funk pop for a phone app advert, dry snappy drums, bouncy slap bass, muted guitar, finger snaps, sunny and clever, clean mix"

**A song the user likes.** The music in Google's "Welcome to the Gemini era" film. Its name isn't known. Measured, not heard: about 89 beats a minute, which can also be felt as 178. Likely C sharp major. Soft and warm, with strong low and middle sound and little sparkle on top. It likely has voices. The first 3 s are very quiet. Near the middle it drops to almost nothing for one second, then comes back louder. It fades over the last 5 s. Loudness about −16 LUFS, softer than most launch films. Words to try, not yet tested by ear:
- "warm uplifting indie pop for a tech film, soft hand claps and light drums, round bass, gentle piano and airy wordless voices, hopeful and human, starts very quiet, clean mix" with `--bpm 89 --key "C# major"`

Make 4 to 6 takes and let the user choose. Cut a one-second gap into the track near the middle and place the film's main reveal right after it.

**Pick a take:** `beat` of 0.8 or more, `closest_bpm` equal to what you asked, and `music_ends` later than the film needs. Soft, calm music scores lower, about 0.5, and that is normal. Tracks often end 4 to 12 s early, so ask for at least 20 s more than the film. Takes with the same words can differ a lot, so make 4 to 6. Then fit two of them and let the user choose by ear.

**What to look for in any track:** a clear drop, a thin intro, a steady beat. 110 to 128 beats a minute suits most launches. 120 is easiest, because each beat is exactly 15 frames.

## The shape

| Part | Music |
|---|---|
| Hook | Thin or dull, about 7 dB under the full part |
| Just before the reveal | Near silence, 0.15 to 0.7 s |
| Reveal | Full track, first strong beat on the exact frame |
| Proof | Steady |
| Past the middle | Drop back for 1 to 4 beats, then return on a big moment |
| End card | Finish on a bar, short fade |

The gap is clear in 6 of the 12 studied films. Use it for a big reveal. Skip it in a calm film.

One command makes this shape from any finished track:
```bash
uv run <this skill>/scripts/shape_music.py track.mp3 -o assets/music.wav --reveal 6.0 --end 32 --gap 0.4 --reset 20:1
```
It prints the beat and bar times. Put the big moments on them. Pass `--bpm` if you know it, since the guess can be wrong on odd rhythms. Pass `--start` to choose the drop yourself.

**For a finished film, use the arranger instead.** It uses the track's own quiet opening, lets echoes ring in the gaps, and moves tone and width close to the middle of 18 studied films. Copy the plan at the top of the script, then:
```bash
uv run <this skill>/scripts/arrange_music.py music_plan.json -o music.wav
```
Pick a take whose quiet opening is as long as the time before the reveal, and whose loud part stays loud for the rest of the film.

Read what it prints:
- **Level each second.** Thin parts sit 4 to 8 dB under the full part. Lower than about 12 dB sounds like the music broke. The gap and the ending may go lower.
- **Tone.** Takes made on this Mac have too much bass and too little brightness. If "after" is still 7 dB or more from "aim", try another take.
- **Beat.** "5x clearer" or more means it found the drums. Below that, pick another take.

## Sync

**"Always cut on the beat" is false.** In only 2 of 11 tested films were cuts clearly closer to the hits than luck. Do this:
- **Lock these to the music, within 1 frame:** the reveal and the music's return.
- **Lock these to the picture, within 1 frame:** clicks, pops and other small sounds. The beat doesn't matter for them. The mixer in sound-design does this.
- **Follow the voice** when there is one.
- **Let other cuts serve the story.** Near a beat is fine.

## Effects

Use [sound-design](../sound-design/SKILL.md). It makes the sounds, lands them on the frame, balances them and checks them. Don't pick effect files by name: several bundled ones don't sound like what they're called.

Order of work: fit the music here, render the film with no effects, then mix effects, voice and music there. That mix replaces the film's sound and sets the final loudness.

## Voice

- About 2 words a second.
- Music about 10 dB under the voice.
- Raise the music about 8 dB on the first bar after the voice ends.
- Key words show with the spoken word, or up to 0.25 s before.
- Leave gaps. The quiet before the reveal needs the voice to stop too.

## Loudness

Aim for about -14 LUFS (a loudness score) with peaks at -1 dB or lower. Many studied films hit 0 dB. Don't copy that.

The mixer in [sound-design](../sound-design/SKILL.md) sets this for you. **Only if you did not use the mixer**, lift a quiet film by the missing amount. This also catches the peaks:
```bash
ffmpeg -i film.mp4 -c:v copy -af "volume=3dB,alimiter=limit=0.84:attack=2:release=60:level=false,aresample=48000" -c:a aac -b:a 256k film-final.mp4
```
Don't use one-pass automatic levelling. It pulls up the quiet hook and ruins the gap.

## Check

`check_film.py` in [launch-video](../launch-video/SKILL.md) measures the gap, the lift, loudness and peaks. Then ask the user to listen for: harsh hits, a voice that's hard to hear, and a join in the music.
