<p align="center">
  <img src="docs/banner.svg" alt="Motion Skills. Launch films with real pace, sound and polish. Built in code." width="100%">
</p>

# Motion Skills

Seven skills that teach Claude to make product launch films.

You ask in plain words. Claude plans the story, builds every scene in code, adds music and sound, and checks its own work.

Nothing here is guesswork. We studied 12 real launch films, one picture at a time. Every speed, size and loudness in the skills comes from those films.

**See it first:** [watch the 29 second film about these skills](https://github.com/formistra/motion-skills/releases/download/samples-v1/motion-skills.mp4). It was made with them.

<p align="center">
  <img src="docs/tideline.gif" alt="A sample film for a made-up app called Tideline" width="49%">
  <img src="docs/larder.gif" alt="A sample film for a made-up app called Larder, shown on a laptop" width="49%">
</p>
<p align="center">
  <img src="docs/dottle.gif" alt="A sample film where one dot turns into a button, a card and a grid" width="49%">
  <img src="docs/pocketful.gif" alt="A sample film for a made-up app called Pocketful" width="49%">
</p>

<p align="center"><sub>All four were made with these skills. The products are made up.</sub></p>

## Contents

- [What you get](#what-you-get)
- [How it works](#how-it-works)
- [Install](#install)
- [How to use it](#how-to-use-it)
- [The seven skills](#the-seven-skills)
- [Sample films](#sample-films)
- [The research](#the-research)
- [The self-check](#the-self-check)
- [What it can't do](#what-it-cant-do)
- [What is in this repo](#what-is-in-this-repo)
- [Licence](#licence)

## What you get

- **A story that fits a launch.** Hook, problem, reveal, proof, end card.
- **Motion that feels made by hand.** Things arrive fast and settle slowly. They never stop dead.
- **Scenes that turn into each other.** A dot becomes a button. The button becomes a card.
- **Your product in a frame.** Laptop, phone, browser, tilted panel, or a wall of screens.
- **Music that fits the film.** It goes quiet just before the reveal, then opens up.
- **Sound effects that sound real.** Pops sound like pops. Each one lands on its exact frame.
- **A checker.** It scores the finished film on 11 points and shows what to fix.

<p align="center">
  <img src="docs/stills.jpg" alt="Six still frames from the sample films" width="100%">
</p>

## How it works

<p align="center">
  <img src="docs/how-it-works.svg" alt="You ask. The launch-video skill plans. It calls in six helper skills. HyperFrames turns the result into a video, and a checker scores it." width="100%">
</p>

1. You ask for a video.
2. `launch-video` takes the lead. It sets the story, the pace and the style.
3. It calls in the other six skills as it needs them.
4. HyperFrames turns the pages into a video. HyperFrames is a free tool that records web pages as video.
5. The checker scores the film. Claude fixes what fails.

## Install

### What you need first

| Tool | Why | How to get it |
|---|---|---|
| [Claude Code](https://claude.com/claude-code) | Runs the skills | See its site |
| [Node.js](https://nodejs.org) | Runs HyperFrames | `brew install node` |
| [ffmpeg](https://ffmpeg.org) | Joins picture and sound | `brew install ffmpeg` |
| [uv](https://docs.astral.sh/uv/) | Runs the sound and check scripts | `brew install uv` |
| The HyperFrames skill | Holds the build rules that `launch-video` follows | See [HyperFrames](https://github.com/heygen-com/hyperframes) |

Made and tested on a Mac. One small part, the sound listener, only works on a Mac.

### The quick way

One command installs all seven skills:

```bash
npx skills add formistra/motion-skills
```

It asks where to put them. Pick Claude Code. To update later, run it again.

### By hand

Get the files:

```bash
git clone https://github.com/formistra/motion-skills.git ~/motion-skills
```

Make sure the skills folder is there:

```bash
mkdir -p ~/.claude/skills
```

Link each skill into it:

```bash
for s in ~/motion-skills/skills/*; do ln -s "$s" ~/.claude/skills/; done
```

Start a new Claude session. The skills now work in every project.

A link means there is one real copy. Change a file in `~/motion-skills` and Claude sees it everywhere.

### Update

```bash
git -C ~/motion-skills pull
```

### Remove

```bash
for s in ~/motion-skills/skills/*; do rm ~/.claude/skills/"$(basename "$s")"; done
```

### Music (optional)

The music script makes tracks on your own computer with [ACE-Step 1.5](https://github.com/ace-step/ACE-Step-1.5). It is free and works offline.

Set it up, then tell the script where it lives:

```bash
export ACE_STUDIO=/path/to/your/ace-step/folder
```

The script expects the layout from our own setup, so you may need to adjust [make_music.py](skills/launch-sound/scripts/make_music.py). No ACE-Step? Bring your own track. The other sound scripts will fit it to your film.

## How to use it

Just ask. For example:

> Make a 25 second launch video for my app. It is a to-do list for small teams.

> Make a product ad for this website. Show it on a laptop, then on a phone.

> This video feels flat. Fix the motion and add sound effects.

You can also call a skill by name:

```
/launch-video
```

**Tips**

- Say what the product does in one line.
- Give your brand colours and logo if you have them.
- Say how long it should be. 20 to 60 seconds works best.
- **Listen to the result.** Claude measures sound but can't hear it. You are the final judge.

## The seven skills

| Skill | What it does |
|---|---|
| [launch-video](skills/launch-video/SKILL.md) | The lead. Story, pace, style and the final check. |
| [launch-look](skills/launch-look/SKILL.md) | Colour, light, type, layout and product screens. |
| [launch-motion](skills/launch-motion/SKILL.md) | Moves and scene changes, with ready-made code. |
| [morph-transitions](skills/morph-transitions/SKILL.md) | One thing turns into the next, twelve ways. |
| [product-mockups](skills/product-mockups/SKILL.md) | The product in a laptop, phone, browser, tilted, on the floor or tiled. |
| [launch-sound](skills/launch-sound/SKILL.md) | Music shape, voice and loudness. |
| [sound-design](skills/sound-design/SKILL.md) | Makes sound effects, checks them and mixes the film. |

### Product frames

`product-mockups` draws every frame in real 3D. No pictures of laptops are pasted in.

<p align="center">
  <img src="docs/mockups-wall.gif" alt="A tilted app panel, then a wall of screens, then a phone and a tablet" width="70%">
</p>

### Morphs

`morph-transitions` joins scenes with one moving shape. Here one dot plays every part.

<p align="center">
  <img src="docs/dottle.gif" alt="A dot turns into a button, then a card, then four tiles" width="70%">
</p>

### Sound

`sound-design` builds each sound from scratch. There are no sound files to license.

Want to hear them? Download [sound-board.html](https://github.com/formistra/motion-skills/releases/download/samples-v1/sound-board.html) and open it. Press a button to play a sound.

## Sample films

The films are on the [sample films page](https://github.com/formistra/motion-skills/releases/tag/samples-v1). Click a name below to download it.

Start with [motion-skills.mp4](https://github.com/formistra/motion-skills/releases/download/samples-v1/motion-skills.mp4). It is the film about the skills themselves, 29 s, with sound.

The six below are test films.

| Film | Length | What it tests | Who made it |
|---|---|---|---|
| [tideline.mp4](https://github.com/formistra/motion-skills/releases/download/samples-v1/tideline.mp4) | 24 s | Every move | The author of the skills |
| [pocketful.mp4](https://github.com/formistra/motion-skills/releases/download/samples-v1/pocketful.mp4) | 20 s | The skills alone | A fresh Claude with only the skills |
| [larder.mp4](https://github.com/formistra/motion-skills/releases/download/samples-v1/larder.mp4) | 24 s | Every product frame | The author of the skills |
| [quillo.mp4](https://github.com/formistra/motion-skills/releases/download/samples-v1/quillo.mp4) | 12 s, no sound | Product frames alone | A fresh Claude with only that skill |
| [dottle.mp4](https://github.com/formistra/motion-skills/releases/download/samples-v1/dottle.mp4) | 21 s | Every morph | The author of the skills |
| [tolla.mp4](https://github.com/formistra/motion-skills/releases/download/samples-v1/tolla.mp4) | 10 s, no sound | Morphs alone | A fresh Claude with only that skill |

The "fresh Claude" films matter most. They show what the skills do with no extra help. Each one found real faults, and we fixed them.

## The research

We studied 12 launch films from well-known software companies.

For each one we logged every shot, measured the motion and measured the sound.

**Ten things the best films share**

1. Fast move, then slow drift.
2. Arrive fast, settle slowly.
3. Leave by speeding up, and cut at top speed.
4. Hold the sound back, then open it.
5. One to five words on screen.
6. One idea per shot. Something new every 1.5 to 2.8 seconds.
7. One object links the scenes.
8. Rebuild the product screen simpler and bigger.
9. Save the colour for the reveal.
10. Keep sound effects quiet. Each one needs a cause you can see.

One surprise: "always cut on the beat" is not true. Most of the films don't do it. They lock only the few big moments to the music.

The full notes on each film are kept private. What they taught us is built into the skills.

## The self-check

`launch-video` comes with a checker. It reads a finished film and scores it on 11 points, such as pace, calm moments, loudness and the quiet gap before the reveal.

```bash
uv run ~/motion-skills/skills/launch-video/scripts/check_film.py film.mp4 -o review/ --reveal 6.0 --cuts 3.5,6,8,10
```

- `--reveal` is the second when the product lands.
- `--cuts` is the list of seconds where the scene changes.
- It saves picture sheets in `review/` so you can look at each cut.

Passing the checker doesn't prove a film is good. It only finds known faults.

## What it can't do

| Part | Can it make it? |
|---|---|
| Type, shapes, product screens, cursor, cards | Yes |
| Soft light, grain, colour washes | Yes |
| Laptop, phone, tablet, browser, tilted and tiled screens | Yes |
| Morphs between shapes, words and logos | Yes |
| Music | Yes, but you must judge it by ear |
| Sound effects | Yes, but you must judge them by ear |
| Real photos and footage | No. You supply them |
| A real object turning into another | No. That needs an AI video tool or footage |
| Studio-level voice acting | No. Use a generated voice or your own recording |

## What is in this repo

```
skills/     the seven skills. This is the part you install
docs/       pictures for this page
```

## Licence

Free to use, change and share under the [MIT licence](LICENSE).

---

<p align="center"><sub>Made by <a href="https://github.com/formistra">Formistra</a> with Claude.</sub></p>
