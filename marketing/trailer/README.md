# SNOB launch trailer: "Prove it."

A 32-second vertical trailer (1080×1920, 30 fps) for the Blind Jury pre-launch. It was directed with the DirectorSKILL method; the full plan is in [DIRECTOR.md](DIRECTOR.md). Nothing in it needs a paid tool: the picture is HTML rendered frame by frame, and the score is synthesised in numpy.

**Output:** `public/trailer/snob-trailer.mp4` and `snob-trailer-poster.jpg`. Production serves them at `/trailer/snob-trailer.mp4`.

## Rebuild

Run these from the repo root. The first command starts a local static server that the render step needs.

```bash
python3 -m http.server 3210 --bind 127.0.0.1 &
```

```bash
python3 marketing/trailer/score.py
```

```bash
node marketing/trailer/render.mjs
```

What each step does:

- `score.py` writes `build/score.wav`: 120 BPM, A minor, with every hit placed on the cue sheet.
- `render.mjs` captures 960 frames and encodes them with H.264.
  - It masters the audio to −14 LUFS with a ceiling of −1 dBTP or lower.
  - It writes the MP4 and the poster frame.

To scrub one moment in a browser, open `/marketing/trailer/index.html?t=13.2`. To render a few stills, run:

```bash
node marketing/trailer/render.mjs --stills 0,13.2,31
```

Every frame is a pure function of `t` (`window.renderFrame`), so a render always reproduces exactly.

## QC (last render)

| Gate | Result |
|---|---|
| Hook | The headline is fully legible on frame 0 |
| Safe area | Settled type stays inside x 72–1008 and y 230–1536. Below y 900, type stays inside x 72–930, clear of the platform buttons. Only 2–4-frame slam overshoots cross these lines |
| Legibility | Labels are 24 px or larger and the fine print is 22 px, so the fine print is about 7 px when the video is 360 px wide |
| Sync | The hits at 13.0 s and 24.0 s land 0 ms from their cuts; every cut falls on its planned frame |
| Silence | 23–24 s is digital silence (−240 dBFS) |
| Loudness | −13.9 LUFS integrated, −1.2 dBTP |
| Photos | Unsplash, Pexels and CC BY 2.0 only, with no BY-SA. f21 has no cutout, so the opening parade uses f16 (Pexels) |
| Labels | "Simulated league", "Simulated votes" and "Simulated profile" appear on screen, and the fine print says so too |
