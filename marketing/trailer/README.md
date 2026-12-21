# SNOB launch trailer v4: "THE THRILLER", photographed

A 35.5-second vertical trailer (1080×1920, 24 fps) for the Blind Jury pre-launch, cut as a prestige horror-trailer spoof. A phone buzzes on a nightstand in the dark: *SNOB: The jury has seen your outfit.* Title cards on black ("Every morning, you get dressed."), the camera app framing a fit, and then the monster: the **flash**. Strangers see the photo, never your name or face, only the clothes. Scores land as JURY tags, verdicts arrive in Didone caps (THE BELT. THE JORTS.), the sound drops to room tone for "Everybody thinks they dress well.", and the title hits. The button withholds the ending: *Your verdict is ready.* Cut to black. **Find out.**

v4 keeps v3's idea, cut and score and rebuilds the look so every picture reads as photographed: a 3D phone with real depth of field, a live camera viewfinder, the real fit photos full-bleed under a flash grade, and a 3D crowd of jury phones, all through one lens pipeline (halation, chromatic aberration, grain). It is still fully generated. The full director's book is [DIRECTOR.md](DIRECTOR.md), including why v1–v3 were retired. Nothing in it needs a paid tool: three.js (MIT) renders the picture frame by frame, the photos are sharpened locally with OpenCV's EDSR model, and the score (drone, detuned music box, heartbeat, shutters, braams) is synthesised in numpy.

**Output:** `public/trailer/snob-trailer.mp4` and `snob-trailer-poster.jpg`, the phone notification used as the cover. Production serves the video at `/trailer/snob-trailer.mp4`.

## Rebuild

Run these from the repo root. The first command starts a local static server that the render step needs.

```bash
python3 -m http.server 3210 --bind 127.0.0.1 &
```

```bash
python3 marketing/trailer/score.py
```

Sharpen the photos 4× (optional, but the render looks soft without it). This needs `pip install "opencv-contrib-python-headless<5"` and the EDSR weights (Apache-2.0, about 38 MB, not committed):

```bash
curl -L -o marketing/trailer/build/EDSR_x4.pb https://raw.githubusercontent.com/Saafke/EDSR_Tensorflow/master/models/EDSR_x4.pb
```

```bash
python3 marketing/trailer/upscale.py
```

```bash
node marketing/trailer/render.mjs
```

To scrub one moment in a browser, open `/marketing/trailer/index.html?t=10.6`. To render a few stills, run:

```bash
node marketing/trailer/render.mjs --stills 1.5,10.6,23.2
```

Every frame is a pure function of `t` (`window.renderFrame`), so a render always reproduces exactly.

## QC (last render)

| Gate | Result |
|---|---|
| Hook | The phone is lit on frame 0 and buzzes at 0.00 s; the notification is in by 0.4 s |
| Rhythm | Act 1 holds 2.5–3 s, act 2 alternates cards and 0.6 s flashes, the barrage runs 12·12·10·10·8·8·6·6 frames |
| Sync | Every planned picture cut is detected on its frame; the master lines up with the score at 0 ms offset and every hit lands on its cut |
| Silence | 25.6–27.0 s holds room tone at −51 dBFS RMS: silent to the ear, never digital zero |
| Loudness | −14.1 LUFS integrated, −2.2 dBTP, LRA 9.3 LU. The dread is doubled an octave up so it carries on phone speakers |
| Safe area | Type stays inside x 72–1008 and y 230–1536; below y 900 it stays left of x 930 (DOM audit every 4 frames). The camera-app chrome in S03/S05 (status bar, modes, shutter) sits outside on purpose, because it is the phone's own UI and carries no message. The lock-screen text (drawn in 3D) was checked by eye on the final frames of S01 and S18 |
| Legibility | Nothing below 22 px (the fine print) |
| Look | Every picture shot is a 3D render through the lens pipeline or a real photo; no CSS-drawn scenery and no cut-outs on gradients |
| Photos | 12 full photos, all CC BY 2.0, Pexels or Unsplash, with no BY-SA; credited at /credits. Each is already cropped at the neck, so no faces appear. They are upscaled locally 4× (EDSR, Apache-2.0 weights, downloaded at build time and not committed) |
| Honesty | The fine print says "Dramatization. Scores shown are simulated." |
| Size | H.264 High at CRF 20 capped at 9 Mb/s, AAC at 256 kb/s; about 31 MB (grain and real photo detail cost bits) |
