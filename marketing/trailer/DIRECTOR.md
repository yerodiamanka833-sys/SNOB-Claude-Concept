# SNOB: launch trailer v2, "THE SPORT" (32 s, 9:16)

Directed with the [DirectorSKILL](https://github.com/wuwangzhang1216/DirectorSKILL) method (MIT). It is rendered in code from the app's own type, colours and cut-outs. Every tool is free: Playwright captures the frames, ffmpeg encodes them, and the score is synthesised in numpy. Pipeline steps 8–10 (keyframes and AI motion prompts) are replaced by a deterministic renderer, `index.html`, which treats every frame as a function of `t`.

## 0 · Why v1 failed (the owner said "it's just alright")

Diagnosed against `failure-modes.md`, `editing-and-assembly.md` and `genre-playbooks.md`:

| Symptom | Rule broken | v2 repair |
|---|---|---|
| Feels like a template | Anti-slideshow rule 6 (metronome): 11 of 13 shots were exactly 2.0 s | Shot lengths run 3.2 · 1.6 · 1.2 · 2.0 · 3.2 · 2.0 · 1.6 · 2.4 · 2.0, then an accelerating run |
| Same picture every shot | Rules 2 and 3: the same layout (headline on top, card in the middle) every time | Every shot changes size or axis: type-only, a full silhouette walking at camera, a penalty card, a zoom replay, split bars, solid silhouettes |
| No point of view | Commercial engine: "a single claim made visible in one action". v1 toured six features | One claim, **SNOB is the only judge that won't lie to you**, proven as a sport |
| Outfits too small to matter | Fashion playbook: "the silhouette is the product". Subjects were 470 px cards | Cut-outs walk toward camera until they fill 60–70 % of the frame height |
| Polite, ringtone-y music | Sound has to drive the trailer | 150 BPM hard techno with an acid line (the sound of runway shows and hard-techno fit edits), plus broadcast SFX: whistle, crowd, marker squeak, rewind |
| UI-demo vocabulary | Every startup trailer has rings and leaderboards | A sports-broadcast language for clothes: telestrator, PLAY OF THE DAY, FOUL, INSTANT REPLAY, a scorebug and a ticker |

## 1 · Intake

- **Format:** a trailer delivered as social vertical (TikTok, Reels, Shorts), 1080×1920, 30 fps, 32.0 s, H.264 + AAC.
- **One action:** open the Blind Jury link and rate 10 fits.
- **Audience:** 16–30, fashion-literate and online. They have all been hyped up by a group chat.
- **Sound:** off first, so every beat reads with sound off. With sound on it should feel like a club.

## 2 · Logline, claim, contract

- **Logline:** your friends lie about your outfits; SNOB turns getting dressed into a sport with honest, blind judges, and dares you to play.
- **Claim:** *SNOB won't lie to you.*
- **Proof:** real outfits get called like sports plays (90, 41, ROBBED).
- **Denied ending:** your critic type is `THE ???`. The only way to find out is to rate.

## 3 · Concept: hybrid, split by domain (genre-playbooks, "Hybrid and subverted genre")

| Dial | Owner | Rule |
|---|---|---|
| Engine / contract | Trailer + social vertical | Hook in second 1, change by 3 s, escalate, one silence, barrage, button |
| Camera / blocking | **Fashion** | Full silhouette, walk toward camera, hold still, then one gesture; the garment is the only chroma event on Powder |
| Palette | Brand | Powder and Ice grounds, Ink type, Flare only for slams, stamps and telestrator |
| Graphics | **Sports broadcast** | Scorebug, ticker, telestrator, PLAY OF THE DAY / FOUL / REPLAY |
| Pacing / sound | **Sports broadcast × club** | Play → foul → replay → result, cut to a 150 BPM grid (beat 0.4 s = 12 frames, bar 1.6 s = 48 frames) |
| Type | Both, on purpose | Bodoni italic is the *voice* (magazine, the critic) and Archivo Extended Black is the *scoreboard*. Vogue meets ESPN. That pairing is the brand in one glance |

## 4 · Beat sheet (premise 0–35 %, escalation 35–75 %, silence, barrage + button)

| Act | Beat | Time | Job |
|---|---|---|---|
| 1 | The lie | 0.0–3.2 | A human truth on frame 0 |
| 1 | The turn | 3.2–6.0 | THEY LIED. → SNOB won't. Brand inside 5 s |
| 1 | The world | 6.0–8.0 | Getting dressed is now a sport (the broadcast opens) |
| 2 | Play of the day | 8.0–11.2 | Proof 1: a big score, earned (90) |
| 2 | Foul | 11.2–13.2 | Proof 2: the honest low score (41) |
| 2 | Replay | 13.2–14.8 | Proof 3: the joke lives in the detail |
| 2 | Critic vs crowd | 14.8–17.2 | Stakes: the crowd disagrees, ROBBED. |
| 2 | Your turn | 17.2–19.2 | The mechanic: rate fits, blind |
| 2 | Accelerating run | 19.2–22.4 | No names, no faces, just clothes |
| 2 | Tease | 22.4–24.0 | What kind of critic are you? THE ??? |
| — | **Silence** | 24.0–25.6 | One bar of true silence: "Everybody thinks they dress well." |
| 3 | Barrage | 25.6–28.8 | PROVE IT. Then TEN / FITS. / BLIND. / ONE / VERDICT. / YOURS. |
| 3 | Button | 28.8–32.0 | The wordmark and the link |

## 5 · Shot list

The scorebug ("● LIVE · SNOB LEAGUE · WK 12") and the ticker ("SIMULATED BROADCAST · BLIND JURY NO. 001 OPENS NOW · NO NAMES · NO FACES · JUST CLOTHES") hold from 6.0 to 22.4 s. They glue act 2 together and carry the *simulated* label.

| Shot | In–Out | Ground | Picture | Type | Sound |
|---|---|---|---|---|---|
| S01 | 0.0–3.2 | Powder | Act-1 move: a slow push from 1.00 to 1.07. Chat bubbles pop in at 0.8, 1.2, 1.6 and 2.0; flare LIE stamps slam at 2.4, 2.6, 2.8 and 3.0 | *Your friends said it looked good.* (Bodoni, legible on frame 0) · obsessed 😍 · SLAYYY · 10/10 no notes · so brave omg | Sub drone, filtered acid tick, a ding per bubble, stamps on 8ths, reverse swell |
| S02 | 3.2–4.8 | Flare | Slam with a 1-frame flash and a shake | THEY / LIED. · *(so did your mirror.)* at 4.0 | DROP: impact + crash, the kick starts |
| S03 | 4.8–6.0 | Powder | The wordmark slams and the ring spins in | SN◯B · *won't.* at 5.2 | Hit, hats enter |
| S04 | 6.0–8.0 | Ice | Diagonal stripe wipe, then lines whip in with motion blur on 8ths; the scorebug and ticker come on | GETTING / DRESSED / IS NOW A / SPORT. | Whoosh + crash; the acid line opens |
| S05 | 8.0–11.2 | Powder | Act-2 move: **f39 walks at camera**, 5 steps on the beat (8.0–9.6), stops, holds. The telestrator rings the jacket from 9.6 | PLAY OF THE DAY · VISIBLE FROM SPACE. (10.0) · **90** ELITE (10.4) | Steps on the kick, marker squeak, crowd swell on 90 |
| S06 | 11.2–13.2 | Flare | f16 drops in like a penalty card; the telestrator rings the sandals from 11.6 | FOUL. · NOBODY TOLD THE SANDALS. (12.0) · **41** EVICTED (12.4) | Referee whistle; the kick drops for a beat; impact on 41 |
| S07 | 13.2–14.8 | Ice | Stripe wipe, then f33 in stuttered slow-motion zooms toward the sock, with scanlines; an arrow draws at 13.8 | INSTANT REPLAY · ONE. LOUD. SOCK. (14.0) | Rewind scratch, half-time drums |
| S08 | 14.8–17.2 | Powder | f28 tracks in laterally; the critic and crowd bars race | THE CRITIC 62 · THE CROWD 94% · ROBBED. (16.4) | Groove back, tally ticks, stamp + impact |
| S09 | 17.2–19.2 | Flare | f57 card with a slider: drag 50→88, LOCKED | YOUR TURN. · Rate 10 fits. Blind. | Zip, lock click |
| S10 | 19.2–22.4 | Alternating | Accelerating run: cuts of 0.8 / 0.8 / 0.4 / 0.4 / 0.4 / 0.4 s, each outfit stomping at camera | NO NAMES. / NO FACES. / JUST / CLOTHES. / 96 / 41 | A stab on every cut |
| S11 | 22.4–24.0 | Ink | A persona reel spins and stops on THE ??? at 23.6 (the denied ending) | WHAT KIND OF CRITIC ARE YOU? | Riser, snare roll, reel clicks; the kick drops at 23.2 |
| S12 | 24.0–25.6 | Powder | Empty | *Everybody thinks they dress well.* | **Silence** until a reverse swell from 25.2 |
| S13 | 25.6–28.8 | Flare, then alternating | PROVE IT. slam for 0.8 s, then six 0.4 s cuts of solid silhouettes stomping behind the words | PROVE IT. · TEN · FITS. · BLIND. · ONE · VERDICT. · YOURS. | Biggest drop, a hit on every cut |
| S14 | 28.8–32.0 | Powder | Act-3 move: the wordmark settles from 0.9 to 1.0 | Everybody's a critic. · Blind Jury No. 001 is open. · RATE 10 FITS → LINK IN BIO · URL · fine print | Final hit + chord, ring-out |

## 6 · Invariants (continuity bible)

- **Type:** Archivo Variable at stretch 125 % and weight 900 for the scoreboard voice; Bodoni Moda italic for the critic voice; JetBrains Mono for broadcast labels.
- **Colour:** Powder #c9d8ec · Ice #dbe7f7 · Ink #0a1230 · Flare #ff5a2c. No other hues except the garments themselves.
- **Telestrator:** flare, a 14 px round-capped hand-drawn wobble, drawn on in 0.35 s. Labels are ink text on flare tape at −3°.
- **Photos:** Unsplash, Pexels and CC BY 2.0 only, never BY-SA. Cut-outs never exceed about 1.8× their source pixels in the walking shots; S13 uses solid silhouettes, which have no resolution limit.
- **Criticism** is only ever about clothes: the jacket, the sandals, the sock. Never bodies.

## 7 · QC gates

| Check | Pass condition |
|---|---|
| Hook | Frame 0 reads as a complete sentence with sound off |
| Changes | Bubbles by 0.8 s, a new scene at 3.2 s, the world at 6.0 s, the first proof by 10.4 s |
| Rhythm | No three consecutive shots within 0.3 s of each other in length, except the declared accelerating run |
| Safe area | Settled type stays inside x 72–1008 and y 230–1536. Below y 900, type stays inside x 72–930 |
| Legibility | Labels 24 px or larger, fine print 22 px or larger |
| Sync | Every hit lands within ±1 frame of its cut |
| Silence | 24.0–25.2 s below −60 dBFS |
| Rules | Clothes-only lines; SIMULATED on the ticker and in the fine print; no BY-SA photo |
| Loudness | −14 ± 1 LUFS, true peak ≤ −1 dBTP |
