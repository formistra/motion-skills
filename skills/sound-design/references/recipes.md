# How each sound is built

Read this to fix a sound or build a new one. The numbers come from the 12 films, from real recordings, and from many scored tries.

## The idea behind all of them

A real sound has three parts:
1. **Touch:** 1 to 5 ms of noise. It says what hit what.
2. **Body:** a short tone or band of noise. It says how big the thing is.
3. **Space:** a little room. It says the sound is real.

Leave out the touch and you get a beep. Leave out the body and you get a tick. Leave out the space and it feels pasted on.

Three more truths:
- **Things that hit are mostly noise. Things that ring are mostly tone.** A click built from clean tones sounds like a toy.
- **Real ringing notes are uneven.** A struck bar has notes at about 1, 2.76 and 5.4 times the lowest one. Even steps (1, 2, 3) sound like a phone.
- **High parts die first.** Always.

## Numbers

| Sound | Build | Length |
|---|---|---|
| click | Two noise touches 16-22 ms apart, then a softer pair about 85 ms later. 0.7 to 13 kHz | 0.12 s |
| tap | Noise 250-3200 Hz, plus a 185 Hz body | 0.05 s |
| tick | 1 ms of noise above 1.9 kHz, plus a hint of 1.25 kHz | 0.03 s |
| key | Cap touch, bottom hit 7-13 ms later, spring back 55-90 ms after that | 0.12 s |
| typing | About 9 keys a second, uneven gaps, a deeper key now and then | as needed |
| pop, up | Tone jumps about 430 to 800 Hz in 10 ms, with 1 ms of noise in front | 0.05 s |
| pop, down | Tone drops from about 900 to 270 Hz in 20 ms | 0.05 s |
| whoosh | Three moving bands of noise: deep, middle, air. Slow rise, faster fall. Different noise left and right | 0.3 to 1 s |
| riser | Noise from 135 Hz up to 3-4 kHz, only a hint of tone, then a dead stop | 1 to 3 s |
| suck | A hit's tail played backwards, plus rising air | 0.3 to 0.7 s |
| impact | Crack (14 ms), knock (110-1400 Hz), bass falling 3.6 to 1 times its note in about 40 ms, then the room | 1 to 3 s |
| thud | As impact, but no crack and almost no room | 0.3 s |
| fall | Bass slides 95 to 30 Hz, with two quiet higher copies so phones play it | 2.4 s |
| success | Two struck bars, a fifth apart, 80-100 ms between | 1 s |
| ding | One struck bar, about 1 to 2 kHz | 1 s |
| error | Two soft low bars going down | 0.5 s |
| shimmer | A row of tiny rods brushed once, 1.8 to 3 kHz, plus air | 1.5 s |
| shutter | Clack, slide, clack | 0.1 s |
| paper | Dozens of tiny creases of random size | 0.2 to 0.5 s |

## What the films do

- **Whooshes** rise for about 170 to 350 ms and fall for 60 to 350 ms. Many are nearly all below 400 Hz, so they never fight the voice. They almost vanish on a phone. Ours keep some middle for that reason.
- **Low hits** fall fast in pitch. One runs 127 to 24 Hz. A phone plays only its first 60 ms, so give every hit a knock.
- **Clicks** have a before and an after: a tiny touch, the hit, the release.
- **Pops** go both ways. One film slides 780 to 1,040 Hz in 9 ms. Another drops 900 to 200 Hz in 25 ms. The first read as a beep until 1 ms of noise was added.
- **Crowds** use fewer sounds than things. One film plays about 30 ticks for about 270 dots, getting darker and softer as they go.
- **Progress ticks** come every 34 to 60 ms, each a little higher, and stop with the number.
- **Wide and middle:** voice, clicks and hits sit in the middle. Air and rumble sit at the sides. Never put a whole sound only at the sides: it disappears on one speaker.

## Loudness against the music

The mixer measures the music near each sound, then sets the sound over or under it by this much:

| dB | Sounds |
|---|---|
| +6 | impact, boom |
| +1 to 0 | fall, thud, shutter |
| -1 to -2 | click, pop, switch |
| -3 to -5 | tap, suck, riser, success, error, paper, glitch, ding, swipe, climb |
| -6 to -7 | pops, typing, tick, key, shimmer |

A `whoosh` follows its `size`: 0.75 is about -1 dB, 0.3 is about -7 dB. Under a voice, everything drops 4 dB more. If a sound is still hidden, the mixer lifts it up to 6 dB. A small sound is never allowed above the music's own peaks. Change one sound with `"db": -3`; that turns the automatic lift off.
