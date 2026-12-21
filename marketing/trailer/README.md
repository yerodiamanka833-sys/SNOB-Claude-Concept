# SNOB launch trailer v2: "THE SPORT"

A 32-second vertical trailer (1080×1920, 30 fps) for the Blind Jury pre-launch. It opens on a truth everyone knows, "Your friends said it looked good." (LIE ×4, THEY LIED.), then calls outfits like a live sports broadcast: PLAY OF THE DAY, FOUL with a referee whistle, INSTANT REPLAY and ROBBED. After one bar of silence it ends on the dare: **PROVE IT.**

It was directed with the DirectorSKILL method. The full director's book is [DIRECTOR.md](DIRECTOR.md), including why v1 was retired. Nothing in it needs a paid tool: the picture is HTML rendered frame by frame, and the score is 150 BPM hard techno with an acid line, synthesised in numpy.

**Output:** `public/trailer/snob-trailer.mp4` and `snob-trailer-poster.jpg`, the hook frame used as the cover. Production serves the video at `/trailer/snob-trailer.mp4`.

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

To scrub one moment in a browser, open `/marketing/trailer/index.html?t=10.9`. To render a few stills, run:

```bash
node marketing/trailer/render.mjs --stills 0,10.9,26.5
```

Every frame is a pure function of `t` (`window.renderFrame`), so a render always reproduces exactly.

## QC (last render)

| Gate | Result |
|---|---|
| Hook | "Your friends said it looked good." is fully legible on frame 0, below the top unsafe band |
| Rhythm | Shot lengths run 3.2 / 1.6 / 1.2 / 2.0 / 3.2 / 2.0 / 1.6 / 2.4 / 2.0, then an accelerating run and a 0.4 s barrage. No metronome |
| Safe area | Settled type stays inside x 72–1008 and y 230–1536. Below y 900, type stays inside x 72–930. Only first-frame slam, whip and pop overshoots cross these lines |
| Legibility | Labels are 24 px or larger and the fine print is 22 px |
| Sync | Picture cuts fall on their planned frames; the hits at 2.4, 3.2 and 25.6 s land 0 ms from their cuts |
| Silence | 24.0–25.2 s measures −132 dBFS |
| Loudness | −14.1 LUFS integrated, −3.2 dBTP, mixed for phone speakers (sub −4 dB, mids −12 dB relative) |
| Photos | Unsplash, Pexels and CC BY 2.0 only, with no BY-SA. Cut-outs are shown at no more than 1.8× their source size; the barrage uses solid silhouettes |
| Labels | "Simulated broadcast" on the ticker, "Simulated votes" on screen and "simulated" in the fine print |
| Size | 37.7 MB, H.264 High at CRF 20 capped at 9 Mb/s, AAC at 256 kb/s |
