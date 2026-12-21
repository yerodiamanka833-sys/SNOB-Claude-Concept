# SNOB — Launch trailer "PROVE IT" (32 s, 9:16)

Directed with the [Cinematic Director skill](https://github.com/wuwangzhang1216/DirectorSKILL) (MIT): full pass, steps 1–13.
Rendered in code from the app's own type, colour and photos, with free tools only (Playwright frames → ffmpeg; score synthesised in numpy).
No paid video model was used, so steps 8–10 (keyframes, tool adapter, motion prompts) are replaced by a deterministic renderer
(`index.html`, every frame is a function of time), which gives us total control over the frame. That's the whole point of a keyframe.

## 1 · Intake (assumptions, not questions)

- Format: trailer, delivered as **social vertical** (TikTok, Reels, Shorts). 1080×1920, 30 fps, 32.0 s, H.264 + AAC.
- Goal: one action from a stranger — open the Blind Jury link. Everything that doesn't serve that gets cut.
- Audience: 16–30, fashion-curious, competitive, watching sound-off first.
- Constraints carried from the project: critique is about **clothes and styling only**; seeded numbers are **labelled simulated**;
  photos limited to **Unsplash, Pexels and CC BY 2.0** (no BY-SA, so the trailer can't inherit share-alike terms); no paid tools.
- Shot budget: 32 s ÷ ~2 s average = 16 shots.

## 2 · Breakdown (non-narrative: claim + proof replace subtext)

- **Claim:** getting dressed is now a competitive sport, and you can play today.
- **Single visible proof:** a real outfit gets a real number in front of you, then the crowd disagrees with it.
- **Denied ending (trailer contract):** the viewer's own critic type. The trailer shows six of them and stops on `THE ???`.

## 3 · Beat map

Format owns the blocks: vertical = hook ≤1 s · change by 3 s · change by 7 s · payoff before 15 s; trailer = premise 0–35 % · escalation
35–80 % · silence · barrage + button 80–100 %. Format wins where they collide; the trailer fills them.

| # | Block | Story function | State in → out (viewer) | Visual action | Shot family | Sec |
|---:|---|---|---|---|---|---:|
| 1 | Hook | Pose the question in frame 1 | Scrolling → "do I dress well?" | Headline is legible on frame 0; outfits parade under it and two get stamped 41 and 96 | establishing | 2 |
| 2 | Change @2 s | Answer with the brand's line | Curious → invited | `LET'S FIND OUT.` rises letter by letter on flare; the beat drops | reveal | 2 |
| 3 | Premise | Show the mechanic once | Invited → understands | `POST ONE FIT.` A card rises, a shutter fires, the ring fills to 90 ELITE, the critic speaks | insert/detail | 4 |
| 4 | Change @8 s | Show the stakes run both ways | Understands → amused | Three cards: 96 ICON, 73 SOLID, 41 ROUGH — `SOME DAYS: ICON. SOME DAYS: EVICTED.` | relation | 2 |
| 5 | Escalation | Add other people | Amused → engaged | `THEN THE CROWD VOTES.` Cards fling left and right; the tally climbs to 94 % | relation | 2 |
| 6 | **Payoff @13 s** | Conflict: critic vs crowd | Engaged → takes a side | CRITIC 62 · CROWD 94 % → `ROBBED.` stamp, screen kicks | reveal | 2 |
| 7 | Escalation | Scale: it's a league | Takes a side → wants to win | Leaderboard; YOU climbs from 6th to 1st | relation | 2 |
| 8 | Escalation | Depth: it tracks you | Wants to win → invested | Dark stats: taste match 71 %, streak 12, ovations 4 | insert/detail | 2 |
| 9 | Escalation | The hook for the CTA | Invested → needs to know | `WHAT KIND OF CRITIC ARE YOU?` A reel spins through the types and stops on `THE ???` | reveal | 2 |
| 10 | Escalation | The exact thing they'll do | Needs to know → knows how | `RATE 10 FITS. BLIND.` A slider drags to 88 and locks; next card drags to 34 and locks | insert/detail | 3 |
| 11 | Silence | Give the barrage scale | Hyped → leaning in | Midnight, one mono line: `NO NAMES · NO FACES · JUST CLOTHES` | aftermath | 1 |
| 12 | Barrage | Compress the offer | Leaning in → convinced | `TEN FITS.` `BLIND.` `ONE VERDICT.` `YOURS.` — one per second | reveal | 4 |
| 13 | Button | Name the action | Convinced → taps | Wordmark lands, `EVERYBODY'S A CRITIC.` `PROVE IT.`, link pill, fine print | reveal | 4 |

## 4 · Style lens

**None.** A packaged lens outranks the genre on palette and lighting, and SNOB's palette is fixed (Powder / Flare / Ink).
Nearest candidate was Fincher (locked frames, precise, judgmental), rejected because its sodium-green grade fights the brand.
The trailer and social-vertical playbooks set the craft dials instead.

## 5 · Director's book

**Frame.** 1080×1920. Safe area: top 230 px and bottom 384 px carry platform chrome; the right 150 px below y=900 carries the like and
share stack. All type sits inside x 72–1008, y 230–1536; nothing that matters goes in the right column below the fold line.

**Framing policy.** Trailer blocking rule: the subject (a card or a word) is never smaller than a quarter of frame height (480 px).
No phone mockups: the trailer is already playing on a phone, and a phone inside a phone shrinks every subject below that rule.

**Camera grammar.** The camera is locked. One large move per act, and only these:
Act 1 — the card rise in shot 3 · Act 2 — the leaderboard climb in shot 7 · Act 3 — the wordmark settle in shot 13.
Type moves; the frame doesn't. Downbeat hits may punch scale by ≤ 4 %. One screen kick in the whole piece: the ROBBED stamp.

**Light.** Flat graphic light. The only "light" is the flare gradient drifting under grain. No lens flares, no glows.

**Palette and colour script.** Powder `#c9d8ec` is home; Ice `#dbe7f7` for explanation; Flare `#ff5a2c` is reserved for heat
(the line, scores ≥ 90, the crowd, the question, the barrage, the CTA); Ink `#0a1230` for type; Midnight `#070c1f` for stats and the silence.
Script: Powder → **Flare** → Powder → Ice → Powder → Ice → Powder → Midnight → **Flare** → Ice → Midnight → Flare/Midnight/Powder/Flare → Powder.

**Production design.** The app's own language: 36 px card radius, JetBrains Mono labels at 0.13 em tracking, Bodoni italic for the critic's
voice, Archivo Expanded ExtraBold uppercase for display, Archivo Condensed for numbers. Grain on every frame.

**Performance.** The critic is deadpan. Lines are quoted from the ballot verbatim and are about clothes only.

**Editing.** Hard cuts on the music grid only (120 BPM: beat = 15 frames, bar = 60). ASL 2.0 s overall —
Act 1 2.5 s (log: trailer default 3–6 s → chose 2.5 s because the vertical contract demands changes at 3 s and 7 s),
Act 2 2.2 s, barrage 1.0 s (vertical floor 0.7 s respected), button 4 s.

**Sound.** Music drives picture. UI sounds are the foley (shutter, ticks, swipes, stamps). One full stop of silence at 23–24 s.
One hit on the logo. Must also work sound-off: every idea is on screen as type.

**Invariants (repeat verbatim everywhere).**
`palette: powder #c9d8ec · ice #dbe7f7 · flare #ff5a2c · ink #0a1230 · midnight #070c1f`
`type: display Archivo wdth125 wght800 upper −0.02em lh0.88 · numbers Archivo wdth62 wght800 · critic Bodoni Moda italic 450 · labels JetBrains Mono 500 upper 0.13em`
`rules: clothes-only critique · simulated data labelled · photos Unsplash/Pexels/CC BY only · safe area x72–1008 y230–1536`

## 6–7 · Blocking and shot plan

Bodies are photographs, so blocking here is card placement: where the card enters, where it rests, and what it shares the frame with.

| Shot | In–Out | Bg | Subject and placement (start → motion → end) | Move | On-screen type | Assets |
|---|---|---|---|---|---|---|
| SH01 | 0:00–0:02 | Powder | Headline top block, static from frame 0; cutouts walk right→left at 260 px/s, feet at y 1500; stamps land on f16 @0.95 and f01 @1.45 | locked | EVERYBODY THINKS THEY DRESS WELL. · `41 ROUGH` · `96 ICON` | cutouts f39 f16 f01 f33 f25 f22 f57 f46 (f21 has no cutout; f16 · Pexels) |
| SH02 | 0:02–0:04 | Flare | Three words rise per letter from a clipped baseline, left-aligned, centred vertically | slow push 1.00→1.04 | LET'S FIND OUT. · kicker SNOB · BLIND JURY NO. 001 | — |
| SH03 | 0:04–0:08 | Powder | Card enters from +420 px and settles @4.7 (spring); flash @5.0; ring fills 0→90 from 5.3 to 6.4; quote types from 6.5 | **Act 1 move** | EVERY DAY · POST ONE FIT. · 90 ELITE · "Orange against snow and black. Planes could land on this. Planes should." | f39 |
| SH04 | 0:08–0:10 | Ice | Three cards fan in from below, staggered 0.12 s; tags stamp @8.5 (96) and @9.0 (41) | locked | SOME DAYS: ICON. / SOME DAYS: EVICTED. | f01 f22 f21 |
| SH05 | 0:10–0:12 | Powder | Stack of three; top card flings right @10.5, left @11.0, right @11.5; tally 61→94 % | locked | THEN THE CROWD VOTES. · CROWD 94% | f33 f25 f57 |
| SH06 | 0:12–0:14 | Ice | Card left; CRITIC 62 and CROWD 94 % tiles slide in right @12.2/12.45; stamp @13.0 with a 6 px kick | locked | THE CRITIC VS THE CROWD · ROBBED. | f28 |
| SH07 | 0:14–0:16 | Powder | Six rows; YOU (flare) rises from 6th to 1st 14.4→15.4, the others step down | **Act 2 move** | SIMULATED LEAGUE · WEEK 12 · CLIMB THE LEAGUE. · A 93 TODAY TAKES 1ST. | — |
| SH08 | 0:16–0:18 | Midnight | Ring + two tiles count up 16.2→17.4 | locked | TRAIN YOUR TASTE. · TASTE MATCH 71% · STREAK 12 · OVATIONS 4 | — |
| SH09 | 0:18–0:20 | Flare | Reel window spins through the seven types, decelerates, stops @19.5 on THE ??? | locked | WHAT KIND OF CRITIC ARE YOU? | — |
| SH10 | 0:20–0:23 | Ice | Card + slider; knob drags 50→88 (20.4–21.0), LOCKED @21.2, card exits left 21.5; next card, 50→44 (21.9–22.4), LOCKED @22.6 | locked | PRE-LAUNCH · BLIND JURY NO. 001 · RATE 10 FITS. BLIND. | f57 f25 |
| SH11 | 0:23–0:24 | Midnight | One line fades in @23.1 | locked | NO NAMES · NO FACES · JUST CLOTHES | — |
| SH12a–d | 0:24–0:28 | Flare / Midnight / Powder / Flare | Word slams from 1.25→1.0 in 4 frames on each downbeat; a card punches on the off-beat | locked | TEN FITS. · BLIND. · ONE VERDICT. · YOURS. | f01 f39 f33 f46 |
| SH13 | 0:28–0:32 | Powder | Wordmark settles 0.92→1.0 (spring) on the hit; lines stack in 0.4 s apart; hold | **Act 3 move** | SNOB · EVERYBODY'S A CRITIC. · PROVE IT. · RATE 10 FITS → LINK IN BIO · URL · fine print | — |

## 11 · Sound plan

| Section | Music | Foley / UI | Spot FX | Silence |
|---|---|---|---|---|
| 0–2 hook | Kick and sub through a closed low-pass, ticking hats | — | Two stamps (1.0, 1.5); reverse swell into 2.0 | — |
| 2–10 premise | **Drop @2.0**: four-on-the-floor, claps on 2 and 4, eighth hats, A-minor bass, pluck arpeggio Am–F–C–G | Shutter @5.0, ring-fill ticks 5.3–6.4, typing ticks 6.5–7.6 | Score hit @6.4; stamps @8.5, @9.0 | — |
| 10–23 escalation | Adds open hats and chord stabs; riser and snare roll 21–23 | Swipes @10.5/11.0/11.5, rank ticks 14.4–15.4, count ticks 16.2–17.4, reel clicks 18.0–19.5, slider zips, lock clicks | ROBBED stamp + sub @13.0 (loudest FX so far) | — |
| 23–24 | Everything cut | — | — | **Full stop**, 1.0 s |
| 24–28 barrage | One impact per downbeat, rising A–C–D–E, clap on each off-beat | — | — | — |
| 28–32 button | Final hit + bell on the wordmark, reverb tail to the end | — | — | Tail decays into the loop point |

Mix: −14 LUFS integrated, true peak ≤ −1 dBTP, checked on a phone speaker profile (nothing important below 120 Hz alone).

## 12 · Edit

Rendered as one composition, so the edit is the timeline in `index.html` (`SHOTS`). All transitions are hard cuts on the grid, except
SH01→SH02, which cuts on the drop. Exported as `public/trailer/snob-trailer.mp4` plus a poster frame.

## 13 · QC gates

| Check | Pass condition |
|---|---|
| Hook | Frame 0 reads as a complete sentence with sound off |
| Changes | A new number on screen by 1.0 s, a new scene at 2.0 s, a new idea at 8.0 s, payoff (ROBBED) at 13.0 s |
| Safe area | No type outside x 72–1008, y 230–1536; nothing important in the right 150 px below y 900 |
| Legibility | Every line readable when the frame is shown at 360 px wide |
| Subject size | Every card and headline ≥ 480 px tall, or a word ≥ 96 px cap height |
| Sync | Every hit lands within ±1 frame of its cut |
| Silence | 23.0–24.0 s below −60 dBFS |
| Rules | Clothes-only lines; SIMULATED label on the league and in the fine print; no BY-SA photo in any frame |
| Loudness | −14 ± 1 LUFS, true peak ≤ −1 dBTP |
