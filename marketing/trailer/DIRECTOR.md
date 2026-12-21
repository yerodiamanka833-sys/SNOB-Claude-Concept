# SNOB: launch trailer v3, "THE THRILLER" (35.5 s, 9:16, 24 fps)

Directed with the [DirectorSKILL](https://github.com/wuwangzhang1216/DirectorSKILL) method (MIT). It is rendered in code from the app's own type, colours and cut-outs. Every tool is free: Playwright captures the frames, ffmpeg encodes them, and the score is synthesised in numpy. Pipeline steps 8–10 (keyframes and AI motion prompts) are replaced by a deterministic renderer, `index.html`, which treats every frame as a function of `t`.

## 0 · Why v1 and v2 failed

| Version | Owner's verdict | What was really wrong |
|---|---|---|
| v1 "Prove it." | "just alright" | A feature tour. Six claims, a metronome of 2 s shots, small cards, polite music |
| v2 "THE SPORT" | "ehhh… complete redesign" | The same disease, louder. Busy motion graphics that shout, explain every joke and never let the viewer lean in. Both read as *an ad*. Neither had *cool*, and cool in fashion means restraint |

The owner chose this direction from four options: a **horror-trailer spoof**. The cure is the opposite register: black screen, small type, long holds, dread, and one idea seen through.

## 1 · Intake

- **Format:** a trailer delivered as social vertical (TikTok, Reels, Shorts), 1080×1920, **24 fps** (film cadence, not video), 35.5 s, H.264 + AAC.
- **One action:** open the Blind Jury link and rate 10 fits.
- **Audience:** 16–30, fashion-literate and online. "If X was an A24 movie" is a format they already share.
- **Sound:** sound-on is the experience (it is horror), but every beat still reads with sound off, because the cards carry the words.

## 2 · Logline, monster, contract

- **Logline:** every morning you get dressed and think it works. Somewhere, a stranger disagrees.
- **The monster:** *the flash*. A mirror selfie's flash is how every fit photo is born, and it is also horror's oldest trick (a flash in a dark room reveals what is standing there). When your photo flashes, strangers see it. They never see your face or name, only the clothes.
- **Proof that it's honest:** strangers' scores land on forensic evidence markers (73, 88, 41) and one-word verdicts name garments (THE BELT., THE JORTS.).
- **Denied ending:** your own verdict. The phone says *Your verdict is ready.* and the trailer cuts to black: **Find out.**

## 3 · Genre ownership (genre-playbooks: Horror and Trailer)

The **format** owns the container (hook in the first second, a change by 3 s, premise / escalation / one silence / barrage / button). The **genre** fills it. Horror owns every craft dial except one, which is subverted on purpose:

| Dial | Owner | Rule as executed |
|---|---|---|
| Camera | Horror | Locked frames with dead space (the dark doorway in the bedroom); one slow push per act (S01 phone, S03 mirror, S15 jury) |
| Movement | Horror / Trailer | None except one large move per act. No shake, no whips, no springs |
| Light | Horror | Single-source low-key (moonlight through a window, a phone screen, a camera flash), 8:1 or harder |
| Palette | Horror × Brand | Desaturated cold base = **Powder** tint on near-black ink. **Flare** is the single saturated accent (the "blood"): app icon, evidence markers, title ring |
| Pacing | Horror → Trailer | Long, long, longer (act 1: 2.5–3 s), then divide by five on the strike (barrage: 0.5 → 0.25 s) |
| Sound | Horror | Sound leads picture. A low bed doubled an octave up for phone speakers, a detuned music box, a heartbeat, and room tone that never stops: the silence is room tone, not digital zero |
| **Type (subverted)** | **Fashion** | Bodoni Moda, a Didone (the Vogue/Harper's face), instead of horror's usual sans. Fashion's typeface on horror's black screen is the joke and the brand in one glance |

## 4 · Beat sheet

| Act | Beat | Time | Job |
|---|---|---|---|
| Cold open | The phone | 0.00–3.00 | Hook: a phone buzzes in the dark. *SNOB: The jury has seen your outfit.* |
| 1 Premise | Routine | 3.00–8.00 | "Every morning, you get dressed." The mirror in the dark, a lullaby |
| 1 | The flash | 8.00–11.50 | "Every morning, you think it works." The mirror selfie flash: the first scare, paid early |
| 1 | The turn | 11.50–13.50 | "Somewhere, a stranger disagrees." |
| 2 Escalation | The critics | 13.50–15.25 | ★★★★★ "Terrifying." YOUR GROUP CHAT |
| 2 | The rules | 15.25–20.50 | Name / face / only the clothes, each answered by a flash photo and a score |
| 2 | The scale | 20.50–22.50 | An audience of phones in the dark, all looking at your photo |
| 3 Barrage | Verdicts | 22.50–25.50 | 8 flashes, accelerating: THE BELT. 58 → THE MARY JANES. 77 |
| — | **The silence** | 25.50–27.25 | Room tone only. "Everybody thinks they dress well." |
| 3 | Title | 27.25–30.00 | The braam and the SNOB title |
| Button | The phone again | 30.00–32.00 | 7:43. *Your verdict is ready.* Cut to black before it opens |
| End | Find out. | 32.00–35.50 | The link, the fine print |

## 5 · Shot list (24 fps; every cut is a whole frame)

| # | Time | Frames | Picture | Sound |
|---|---|---|---|---|
| S01 | 0.00–3.00 | 72 | Top-down: a phone on a dark nightstand lights up at f3, 7:42, and the notification drops in. It shakes on each buzz. Slow push 1.00 → 1.14 | Two buzzes (0.00, 0.54) on wood, room tone starts; drone swells in from 2.4 |
| S02 | 3.00–5.50 | 60 | Black. *Every morning, you get dressed.* fades in at 3.25 | Drone (low D plus an octave-up minor second), music box enters at 3.50 |
| S03 | 5.50–8.00 | 60 | Wide: a floor mirror in a dark bedroom, moonlight shaft, a dark doorway right (dead space). In the mirror, a faceless reflection in a white trench (f46). Push 1.00 → 1.10 | Music box, drone |
| S04 | 8.00–9.75 | 42 | Black. *Every morning, you think it works.* | Music box detunes |
| S05 | 9.75–11.00 | 30 | The same mirror, one size tighter (a repeated framing, so the change registers). Flash charge whine, then **FLASH** at 10.50: the room blows out, a starburst in the mirror, hard shadows | Whine 10.10–10.50, shutter + braam + sub at 10.50 |
| S06 | 11.00–11.50 | 12 | Black | Braam tail |
| S07 | 11.50–13.50 | 48 | *Somewhere, a stranger disagrees.* | Low bed, music box gone |
| S08 | 13.50–15.25 | 42 | Laurels, ★★★★★, *"Terrifying."*, YOUR GROUP CHAT | Hit at 13.50, heartbeat starts (60 bpm) |
| S09 | 15.25–16.50 | 30 | *They don't know your name.* | Heartbeat |
| S10 | 16.50–17.125 | 15 | Flash photo: f39 on a wall, hard flash shadow, evidence marker **73** | Shutter + thump |
| S11 | 17.125–18.25 | 27 | *They never see your face.* | Heartbeat faster |
| S12 | 18.25–18.875 | 15 | Flash photo: f01, marker **88** | Shutter + thump |
| S13 | 18.875–19.75 | 21 | *Only the clothes.* | |
| S14 | 19.75–20.50 | 18 | Flash photo: f33, marker **41** | Shutter + thump |
| S15 | 20.50–22.50 | 48 | An audience of ~40 phones in the dark, all showing your mirror selfie (f46), lighting up from near to far, each with a rating slider moving. Push forward. *Blind Jury No. 001 is in session.* | Haptic ticks multiply in stereo, heartbeat 120+ |
| B1–B8 | 22.50–25.50 | 12·12·10·10·8·8·6·6 | Flash photos with a Didone verdict: THE BELT. 58 (f12) · THE JORTS. 47 (f26) · THE TROUSERS. 86 (f13) · THE SANDALS. 41 (f16) · THE RIPS. 63 (f43) · THE GOWN. 91 (f35) · THE HOODIE. 52 (f22) · THE MARY JANES. 77 (f28) | A shutter + impact on every cut, string riser |
| S16 | 25.50–27.25 | 42 | Black. *Everybody thinks they dress well.* at 25.75 | **Room tone only** (≈ −15 dB under the bed); reverse swell 26.92–27.25 |
| S17 | 27.25–30.00 | 66 | White pop, then the SNOB wordmark flickers on like a fluorescent tube; the Flare ring draws | Title braam + sub drop, long tail |
| S18 | 30.00–32.00 | 48 | The phone again, 7:43. Buzz. *Your verdict is ready. Tap to view.* | Buzz 30.25 and 30.79, two music-box notes |
| S19 | 32.00–35.50 | 84 | *Find out.* Blind Jury No. 001, the link, fine print | Low thud on the cut, a last music-box note, fade |

ASL: act 1 2.6 s · act 2 1.1 s (with a 2 s push) · barrage 0.375 s · button and end 2–3.5 s. No two adjacent shots share both size and layout: type card ↔ picture alternate, and pictures change between top-down, wide, tighter, flash portrait and the 3D crowd.

## 6 · Invariants (continuity bible)

- **Ground:** `#04060d` (ink pushed to near-black). Card type is `#e8eef8`, Powder-tinted white.
- **Flare `#ff5a2c` appears only** on the SNOB app icon, the evidence markers, the title ring and the end-card pill.
- **Your fit is f46** (white trench) in S03, S05 and S15, and it is never scored: that is the denied ending.
- **Faces:** every cut-out is already cropped at the neck, so the flash photos show clothes only, which makes "They never see your face" literally true.
- **Verdict words name garments only** (all criticism is about clothes and styling, never bodies).
- **Light:** one source per shot (phone screen, moonlight, flash). Flash shadows fall down-right.
- **Safe area:** type inside y 230–1536; below y 900 it stays left of x 930.

## 7 · QC gates

| Gate | Pass condition |
|---|---|
| Container | 1080×1920, 24 fps, 852 frames, 35.5 s, H.264 High + AAC 48 kHz stereo |
| Loudness | −14 LUFS integrated (±0.5), true peak ≤ −1.0 dBTP |
| Silence | 25.6–27.0 s sits at room tone: quieter than −45 dBFS RMS but above digital zero (> −90 dBFS) |
| Sync | Detected picture cuts and audio onsets (flashes, title) within 1 frame (42 ms) of the cue sheet |
| Type | Nothing below 22 px; safe area clean (DOM audit) |
| Licence | Only non-ShareAlike Fashionpedia photos (credited at /credits) |
| Honesty | Fine print says the scenes are a dramatisation and the scores are simulated |
