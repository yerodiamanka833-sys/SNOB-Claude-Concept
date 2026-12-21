# SNOB deep deck — synthesis after research (Step 6), pre-Checkpoint 4

## Verdicts per leaf
| Leaf | Hypothesis | Verdict | One line |
|---|---|---|---|
| 1a | "Rate my fit" is a mass habit | REVISED | Outfit content is mass (TikTok 61% of teens daily; #ootd 89.3M posts; r/Outfits 2.9M); asking strangers for a rating is visible but unmeasured |
| 1b | Blind faceless jury is the draw | REFUTED (partly) | Trust sits with friends 34% / family 27%; influencers <=11%; anonymous apps hit #1 but were compliment-only and died ~9 months after acquisition. Friend competition leads; the blind jury is the hook + verdict engine |
| 2a | One-gimmick apps spike and fade | CONFIRMED | tbh 259 days, Gas 294 days after acquisition; Clubhouse installs -90% in 2 months; BeReal -61% DAU in 5 months (est.). But BeReal kept a habitual core (half of 40M use 6+ days/week) |
| 2b | Leagues/streaks bring people back | CONFIRMED, revised | It is competition among friends: STEP UP RCT competition +920 steps/day, only arm persisting (+569); support alone ineffective; Duolingo 43M DAU on 7+ day streak, 1/3 of DAU Friend Streak |
| 2c | Verdict within minutes without big base | REVISED, at risk | 90-9-1; Photofeeler 12-24h for 20 free votes. Works only if voting is mandatory (SNOB: rate 10 to post), one dense network, lower vote threshold at launch. Calc: 60 ballots/peak hour -> ~300 daily posters |
| 3a | Anonymous rating apps end in harm/bans | CONFIRMED, nuance | NGL $5M + under-18 ban (FTC 2024); Sendit DOJ 2025; Sarahah, After School pulled; YOLO/LMK suspended; Apple 1.2 bans "hot-or-not" objectification (opened). Cases hinge on minors, deception, paid unmasking |
| 3b | Neck-down + garment prompts + auto checks = cheap safety | REVISED | Classifiers ~$1-1.50 per 1,000 images (AWS, Google opened) but catch nudity, not body talk. SNOB verdict = slider, no free text -> designs out comments. Binding risk = App Review 1.2 "objectification of real people": must rate garments, not people |
| 3c | 18+ launch avoids duties | REVISED | 18+ avoids COPPA/parental consent/Texas minor consent, but Apple: 18+ apps must still check age where laws apply (TX since 2026-06-04, UT 2026-05-06, LA 2026-07-01, CA Jan 2027 per Google) |
| 4a | Fashion social graveyard | CONFIRMED, revised | Died on revenue not engagement (Fashism 2013 lack of revenue; Go Try It On 20M opinions -> acqui-hire; Polyvore shut 2018). Survivors: Pinterest 661M MAU, Vinted EUR1.1bn rev, Depop (sold -14 to -26% vs 2021) |
| 4b | Platforms copy fast; moat = data + leagues | CONFIRMED, nuance | Stories copied after ~34 months, BeReal after ~6. Copies cap originals (Snap 495M DAU today); TikTok Now died <1 year |
| 5a | Shop links + sponsored leagues fit | REVISED | Fit yes, size no: 4% apparel x ~$494 teen clothing spend = ~$20/user/yr ceiling; ads need Snap/Pinterest scale ($8-14/user/quarter); freemium 2.1%; the proven anonymous-app money (paid reveal: Gas ~$7M, NGL, Sendit) breaks the promise and drew FTC action. Brand budgets exist (LTK $450M to creators; IAB $37B) |
| 5b | Traction reachable organically | REVISED | Organic is required: paid install ~$2.49 > first-year revenue per user; infra floor tiny (Vercel Pro $20/mo, opened; Hobby bans commercial use, opened). Bar: DAU/MAU 40% good (a16z) |

## New governing thought
Launch publicly by mid-2027 on one campus, adults-only and led by friend leagues; go national only after verdict-speed, retention and safety gates pass and a brand pays for verdicts

## Exec summary (draft)
1. Outfit content is a mass habit, but young adults trust friends over strangers, so leagues must lead and the blind jury is the hook
2. Novelty apps fade within a year; competition among friends is the mechanic shown to bring people back, and a campus of ~300 daily posters gives verdicts in minutes
3. Clothes-only verdicts are cheap to police, but SNOB must show it rates garments, not people, and check ages even at 18+
4. Fashion social apps died for lack of revenue and platforms now copy within months, so SNOB's defence is its jury data and leagues
5. Shop links fit the promise but cap near $20 a user a year, so brand-paid verdicts are the revenue line to test before scaling
6. Launch on one campus in spring 2027 and go national only after four gates pass

## Cold-start calc (2c, calculation-bridge)
Rule from repo: every ballot rates 10 looks (ballot/route.ts:22). FIFO queue: each new ballot gives one vote to each of the 10 oldest open fits -> a fit needs v consecutive ballots.
ballots per peak hour = v / T * 60 = 10 / 10 * 60 = 60
daily active posters = 60 / (peak share 0.2 * posts per user per day 1) = 300
Ranges: v 5-20; peak share 0.15-0.3; posts/day 0.5-1 -> low 100, high 1,600

## Decision audit
Constraints: free tools/small budget (Vercel Hobby bans commercial use -> $20/mo Pro at first revenue); clothes-only (house rule + Apple 1.2); age checks even at 18+; UGC safeguards filter/report/block/contact (Apple 1.2); mid-2027.
Alternatives: (1) brand-paid blind verdicts B2B -> COMBINED (consumer app = jury supply; test one paying brand panel in pilot = money gate); (2) bot/feature inside platforms -> REJECTED (no data/leagues moat; use shareable verdict cards for distribution instead); (3) friend leagues only -> COMBINED (leagues lead, jury gives verdicts); (4) 16+ -> REJECTED.
Failure threshold: ballots per peak hour; below 60 the median verdict takes >10 min at 10 votes. Low/base/high daily posters 100/300/1,600.
Cases: base 300 posters on one campus; stress 1,600 (20 votes, 0.5 posts/day, 15% peak) -> fallback: early verdict at 5 votes, more campuses before opening. Holds with fallback.
Gates: G1 speed median time to verdict <=10 min at peak (needs >=60 ballots/hr) else lower v / delay opening, never fake jurors; G2 habit league members DAU/MAU >=40% (a16z good), <25% = fix leagues; G3 safety every report handled within 24h + zero body-focused content reaching users; G4 money at least one brand pays for a blind panel or sponsored league by end of pilot, else rethink revenue before national launch.

## Opened (verified) items so far
Apple 1.2 hot-or-not + safeguards; Apple 150K apps blocked; Google Vision $1.50/1k; AWS Rekognition $1.00/1k; Apple TX SB2420 2026-06-04; Apple UT/LA dates; Apple 18+ still check age FAQ; Google Play regional (CA Jan 2027); Google Play 18+ block outside US; Apple Australia under-16; Apple social media capability; Vercel Pro $20, Hobby non-commercial, Blob $0.023/GB, image $0.05/1k.
Reachable hosts: developer.apple.com, cloud.google.com, developer.android.com, pricing.us-east-1.amazonaws.com, vercel.com

## Hosts to allow for verification
www.pewresearch.org www.sec.gov www.ftc.gov techcrunch.com investors.ebayinc.com investors.etsy.com voodoo.io www.revenuecat.com a16z.com www.adjust.com www.prnewswire.com onbrand.shopltk.com www.iab.com affiliate-program.amazon.com pmc.ncbi.nlm.nih.gov about.instagram.com about.fb.com newsroom.tiktok.com s204.q4cdn.com www.cnbc.com fashionista.com company.vinted.com www.retaildive.com redditforcommunity.com www.nngroup.com investor.snap.com blog.duolingo.com help.openai.com
