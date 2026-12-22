"""SNOB deep deck: full spec builder (Step 7).

python build_deck.py <out.json> [--candidate]
  --candidate  emit every data point (for verify.py); otherwise only verified ones, the rest become "?" placeholders
Verified results live in verified.json ({dp_id: {result, at, by, note, excerpt?, value?}}).
"""
import json, sys, pathlib, re

HERE = pathlib.Path(__file__).parent
OUT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 and not sys.argv[1].startswith("--") else HERE / "snob-launch.json")
CANDIDATE = "--candidate" in sys.argv
ACC = "2026-12-21"
VER = json.loads((HERE / "verified.json").read_text()) if (HERE / "verified.json").exists() else {}

# ------------------------------------------------------------------ sources
SRC = {}
def S(id_, name, publisher, url, published, tier):
    SRC[id_] = {"id": id_, "kind": "web", "name": name, "publisher": publisher, "url": url, "accessed": ACC, "published": published, "tier": tier}

SRC["s0"] = {"id": "s0", "kind": "derived", "name": "Team analysis of the sources above"}
SRC["u1"] = {"id": "u1", "kind": "user_provided", "name": "SNOB repository (Blind Jury and league code)", "input_id": "repo"}
SRC["u3"] = {"id": "u3", "kind": "user_provided", "name": "Team planning assumptions for the founder to confirm", "input_id": "assume"}
SRC["u2"] = {"id": "u2", "kind": "user_provided", "name": "Launch planning choices confirmed by the founder at checkpoint 4", "input_id": "cp4"}

S("pew25t", "Teens, Social Media and AI Chatbots 2025", "Pew Research Center", "https://www.pewresearch.org/internet/2025/12/09/teens-social-media-and-ai-chatbots-2025/", "2025-12-09", "T1")
S("pew25m", "Social Media and Teens' Mental Health", "Pew Research Center", "https://www.pewresearch.org/internet/2025/04/22/teens-social-media-and-mental-health/", "2025-04-22", "T1")
S("rfc", "How r/Outfits grew their community to 2.9M subscribers", "Reddit", "https://redditforcommunity.com/blog/community-stories/outfits", "2024-11-20", "T1")
S("ttag", "#OOTD hashtag page", "TikTok", "https://www.tiktok.com/tag/ootd", ACC, "T1")
S("netinf", "Gen Z discovers brands on TikTok but trusts influencers less than friends and family (Pacsun Youth Report 2026)", "Net Influencer", "https://www.netinfluencer.com/gen-z-discovers-brands-on-tiktok-but-trusts-influencers-less-than-friends-family-report-finds/", "2026-09", "T3")
S("pacsun", "Meet the Drawbridge Generation: Pacsun's second annual Youth Report", "Pacsun (PR Newswire)", "https://www.prnewswire.com/news-releases/meet-the-drawbridge-generation-pacsuns-second-annual-youth-report-302874422.html", "2026-09-10", "T2")
S("npr", "Instagram users hiding profiles (Mosseri on how teens use Instagram)", "NPR", "https://www.npr.org/2024/04/19/1245316400/grid-zero-instagram-users-hiding-profile-privacy", "2024-04-19", "T3")
SRC["npr"]["cites"] = "Adam Mosseri on the 20VC podcast (audio; no transcript published)"
S("cnbcgas", "Discord is paying for teens to give each other compliments", "CNBC", "https://www.cnbc.com/2023/01/19/discord-is-paying-teens-to-give-each-other-compliments.html", "2023-01-19", "T3")
SRC["cnbcgas"]["cites"] = "Discord statement on the acquisition; app-intelligence estimate of user spending"
S("tcbr", "BeReal pushes back at report that it's losing steam, says it now has 25M daily users", "TechCrunch", "https://techcrunch.com/2023/09/29/bereal-pushes-back-at-report-that-its-losing-steam-says-it-now-has-25m-daily-users/", "2023-09-29", "T3")
S("voodoo", "Voodoo acquires BeReal", "Voodoo", "https://voodoo.io/news/voodoo-acquires-bereal", "2024-06-11", "T1")
S("tcgas", "Discord kills Gas, the anonymous compliments app it bought nine months ago", "TechCrunch", "https://techcrunch.com/2023/10/19/discord-kills-gas-anonymous-compliments-app-bought-nine-months-ago/", "2023-10-19", "T3")
S("tctbh", "Facebook acquires anonymous teen compliment app tbh", "TechCrunch", "https://techcrunch.com/2017/10/16/facebook-acquires-anonymous-teen-compliment-app-tbh-will-let-it-run/", "2017-10-16", "T3")
S("stepup", "Effectiveness of behaviorally designed gamification interventions with social incentives (STEP UP trial)", "JAMA Internal Medicine (Patel et al.)", "https://pmc.ncbi.nlm.nih.gov/articles/PMC6735420/", "2019", "T1")
S("duo10k", "Duolingo annual report, fiscal year 2025", "Duolingo, Inc. (SEC filing)", "https://www.sec.gov/Archives/edgar/data/1562088/000162828026025737/duolingodecember312025an.htm", "2026", "T1")
S("adjret", "Mobile app retention benchmarks for 2023", "Adjust", "https://www.adjust.com/blog/get-the-mobile-app-retention-benchmarks-for-2023/", "2023", "T2")
S("nng", "The 90-9-1 rule for participation inequality", "Nielsen Norman Group", "https://www.nngroup.com/articles/participation-inequality/", "2006-10", "T2")
S("apple12", "App Review Guidelines", "Apple", "https://developer.apple.com/app-store/review/guidelines/", "2026-10-16", "T1")
S("applenews", "Strengthening App Review Guidelines against nonconsensual intimate imagery and bait-and-switch apps", "Apple", "https://developer.apple.com/news/?id=vvzx6cul", "2026-10-16", "T1")
S("gvis", "Cloud Vision API pricing", "Google Cloud", "https://cloud.google.com/vision/pricing", "2026", "T1")
S("awsrek", "AWS Price List API, Amazon Rekognition, US East", "Amazon Web Services", "https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/AmazonRekognition/current/us-east-1/index.json", "2026-09-11", "T1")
S("ftcngl", "FTC order will ban NGL Labs and its founders from offering anonymous messaging apps to kids under 18", "US Federal Trade Commission", "https://www.ftc.gov/news-events/news/press-releases/2024/07/ftc-order-will-ban-ngl-labs-its-founders-offering-anonymous-messaging-apps-kids-under-18-halt", "2024-07-09", "T1")
S("appletx", "Update for apps distributed in Texas", "Apple", "https://developer.apple.com/news/?id=sg176nne", "2026-06-03", "T1")
S("appleut", "Age requirements for apps distributed in Brazil, Australia, Singapore, Utah, and Louisiana", "Apple", "https://developer.apple.com/news/?id=f5zj08ey", "2026-02-24", "T1")
S("appleage", "Age assurance frameworks Q&A", "Apple", "https://developer.apple.com/support/age-assurance", "2026", "T1")
S("gplay", "Regional age-related protections on Play", "Google (Android Developers)", "https://developer.android.com/distribute/age-appropriate-experiences/regional-protections", "2026-12-15", "T1")
S("pin8k", "Pinterest announces third quarter 2026 results", "Pinterest, Inc. (SEC 8-K)", "https://www.sec.gov/Archives/edgar/data/1506293/000150629326000151/q3-26xpressrelease.htm", "2026-10-29", "T1")
S("ebay", "eBay to acquire Depop from Etsy", "eBay Inc.", "https://investors.ebayinc.com/investor-news/press-release-details/2026/eBay-to-Acquire-Depop-from-Etsy/default.aspx", "2026-02-18", "T1")
S("etsy21", "Etsy to acquire global fashion resale marketplace Depop", "Etsy, Inc.", "https://investors.etsy.com/news-events/press-releases/detail/81/etsy-to-acquire-global-fashion-resale-marketplace-depop", "2021-06-02", "T1")
S("fashionista", "Ashton Kutcher and Nina Garcia-backed startup Fashism shutters", "Fashionista", "https://fashionista.com/2013/09/ashton-kutcher-and-nina-garcia-backed-startup-fashism-shutters", "2013-09", "T3")
S("snapq3", "Snap Inc. announces third quarter 2026 financial results", "Snap Inc.", "https://investor.snap.com/news/news-details/2026/Snap-Inc--Announces-Third-Quarter-2026-Financial-Results/default.aspx", "2026-11-04", "T1")
S("tcstories", "Instagram Stories hits 200M users, surpassing Snapchat", "TechCrunch", "https://techcrunch.com/2017/04/13/instagram-stories-bigger-than-snapchat/", "2017-04-13", "T3")
S("snaps1", "Snap Inc. Form S-1", "Snap Inc. (SEC filing)", "https://www.sec.gov/Archives/edgar/data/1564408/000119312517029199/d270216ds1.htm", "2017-02-02", "T1")
S("tcnow", "TikTok kills BeReal clone TikTok Now after less than a year", "TechCrunch", "https://techcrunch.com/2023/06/27/tiktok-kills-bereal-clone-tiktok-now-after-less-than-a-year/", "2023-06-27", "T3")
S("amz", "Standard Commission Income Rates", "Amazon Associates", "https://affiliate-program.amazon.com/help/node/topic/GRXPHT8U84RAYDXZ", "2026", "T1")
S("rdive", "Teen spending up 6% as they trade athletic apparel for fashion (Piper Sandler, Fall 2026)", "Retail Dive", "https://www.retaildive.com/news/teen-spending-grows-trade-athletic-apparel-fashion-piper-sandler/833565/", "2026-10-21", "T3")
S("rc", "State of Subscription Apps 2026", "RevenueCat", "https://www.revenuecat.com/state-of-subscription-apps", "2026", "T2")
S("ltk", "LTK and Northwestern University release fourth annual creator marketing study", "LTK", "https://onbrand.shopltk.com/en/latest-news/ltk-and-northwestern-university-release-fourth-annual-creator-marketing-study-creator-marketing-enters-its-infrastructure-era", "2026-10-21", "T1")
S("a16z", "Do you have lightning in a bottle? How to benchmark your social app", "Andreessen Horowitz", "https://a16z.com/do-you-have-lightning-in-a-bottle-how-to-benchmark-your-social-app/", "2023-03-03", "T2")
S("adjcpi", "Mobile app trends: 2026 edition", "Adjust", "https://www.adjust.com/resources/ebooks/mobile-app-trends-2026/", "2026-02-18", "T2")
S("vhobby", "Vercel Hobby plan", "Vercel", "https://vercel.com/docs/plans/hobby", "2026-11-12", "T1")
S("vterms", "Terms of Service", "Vercel", "https://vercel.com/legal/terms", "2026", "T1")
S("snap10q", "Snap Inc. Form 10-Q, quarter ended Sep 30, 2026", "Snap Inc. (SEC filing)", "https://www.sec.gov/Archives/edgar/data/1564408/000156440826000067/snap-20260930.htm", "2026-11-04", "T1")
S("rddt10q", "Reddit Form 10-Q, quarter ended Sep 30, 2026", "Reddit, Inc. (SEC filing)", "https://www.sec.gov/Archives/edgar/data/1713445/000171344526000116/rddt-20260930.htm", "2026-10-29", "T1")
SRC["netinf"]["cites"] = "Pacsun Youth Report 2026, survey by Pacsun with GlobalData"
SRC["rdive"]["cites"] = "Piper Sandler Taking Stock With Teens survey"
SRC["tcbr"]["cites"] = "Similarweb app-usage estimates"
SRC["stepup"]["recency_ok"] = "Randomised trial of how game rules change behaviour; no newer trial compares competition, support and collaboration head to head"
SRC["nng"]["recency_ok"] = "Still the standard description of participation inequality in online communities; no newer benchmark replaces it"
SRC["etsy21"]["recency_ok"] = "The 2021 purchase price is the baseline the 2026 sale is compared with"
SRC["tctbh"]["cites"] = "tbh usage figures reported at Facebook's acquisition"
SRC["tctbh"]["recency_ok"] = "Historical outcome of a teen compliment app; the outcome does not change with time"
SRC["ttag"]["recency_ok"] = "Live counter on the hashtag page, read on the access date"

OPENED = {"by": "verifier", "at": ACC, "result": "match", "note": "page opened during research; excerpt copied from it"}

# ------------------------------------------------------------------ data points
DP = {}
def D(id_, label, value, unit, period, src, excerpt, locator, slide, **kw):
    d = {"id": id_, "slide_id": slide, "label": label, "value": value, "unit": unit, "period": period, "source_id": src}
    if excerpt is not None:
        d["excerpt"] = excerpt
    if locator:
        d["locator"] = locator
    d.update(kw)
    if id_ in VER:
        v = dict(VER[id_])
        for k in ("excerpt", "value", "locator"):
            if k in v:
                d[k] = v.pop(k)
        d["verified"] = v
    DP[id_] = d

def DER(id_, label, value, unit, period, slide, ins, formula, calc, **kw):
    d = {"id": id_, "slide_id": slide, "label": label, "value": value, "unit": unit, "period": period, "source_id": "s0",
         "derived_from": ins, "formula": formula, "calc": calc}
    d.update(kw)
    DP[id_] = d

# Demand
D("tt61", "US teens who use TikTok at least daily", 0.61, "%", "Sep\u2013Oct 2025", "pew25t",
  "Somewhat smaller shares report going on two other platforms daily: TikTok (61%) and Instagram (55%).", "Report overview, daily use", "1a1",
  geography="US", definition="Population: Teens 13\u201317, n=1,458")
D("ig55", "US teens who use Instagram at least daily", 0.55, "%", "Sep\u2013Oct 2025", "pew25t",
  "Somewhat smaller shares report going on two other platforms daily: TikTok (61%) and Instagram (55%).", "Report overview, daily use", "1a1",
  geography="US", definition="Population: Teens 13\u201317, n=1,458")
D("outfits", "Members of r/Outfits", 2900000, "count", "Nov 2024", "rfc", "How r/Outfits grew their community to 2.9M subscribers", "Page title", "1a1",
  geography="Global", definition="Cumulative subscribers, not active users")
D("ootd", "TikTok posts tagged #OOTD", 89300000, "count", "Dec 2026", "ttag", "89.3M posts", "Hashtag page counter", "1a1", geography="Global, all time")
D("frd", "Young Americans who trust friends most for style advice", 0.34, "%", "Jun 2026", "netinf",
  "only 10.8% named influencers or creators they follow, trailing far behind friends (34%) and family (27%)", "Trust section", "1b1",
  geography="US", definition="Population: Ages 11\u201324, n=6,126 (Pacsun with GlobalData)")
D("fam", "Young Americans who trust family most for style advice", 0.27, "%", "Jun 2026", "netinf",
  "only 10.8% named influencers or creators they follow, trailing far behind friends (34%) and family (27%)", "Trust section", "1b1",
  geography="US", definition="Population: Ages 11\u201324, n=6,126")
D("inf", "Young Americans who trust influencers they follow most for style advice", 0.108, "%", "Jun 2026", "netinf",
  "only 10.8% named influencers or creators they follow, trailing far behind friends (34%) and family (27%)", "Trust section", "1b1",
  geography="US", definition="Population: Ages 11\u201324, n=6,126")
D("aif", "Young Americans who trust AI for fashion advice", 0.02, "%", "Jun 2026", "pacsun",
  "85% used AI in the past year and 74% are open to using it for shopping discovery, yet only 5% trust it for financial advice, 4% for relationships, and 2% for fashion.",
  "AI section", "1b1", geography="US", definition="Population: Ages 11\u201324, n=6,126")
D("press", "US teens who feel pressure to post content that will be popular", 0.31, "%", "Sep\u2013Oct 2024", "pew25m",
  "smaller shares say these platforms make them feel pressure to post popular content (31%), excluded by friends (31%) or worse about their own life (27%)",
  "How social media makes teens feel", "1b1", geography="US", definition="Population: Teens 13\u201317, n=1,391")
DER("trustx", "Trust in friends compared with influencers for style advice", 0.34 / 0.108, "times", "Jun 2026", "1b1",
    ["frd", "inf"], "34% \u00f7 10.8%", "frd / inf", decimals=1)
D("tt616", "Young Americans naming TikTok a source of fashion inspiration", 0.616, "%", "Jun 2026", "netinf",
  "TikTok is also the most-cited source of fashion inspiration overall, named by 61.6% of respondents in 2026, essentially flat against 61.9% in 2025.",
  "Inspiration section", "1a2", geography="US", definition="Population: Ages 11\u201324, n=6,126")
D("ig523", "Young Americans naming Instagram a source of fashion inspiration", 0.523, "%", "Jun 2026", "netinf",
  "Instagram (52.3%)", "Inspiration section", "1a2", geography="US", definition="Population: Ages 11\u201324, n=6,126")
D("pin399", "Young Americans naming Pinterest a source of fashion inspiration", 0.399, "%", "Jun 2026", "netinf",
  "Pinterest (39.9%)", "Inspiration section", "1a2", geography="US", definition="Population: Ages 11\u201324, n=6,126")
D("yt365", "Young Americans naming YouTube a source of fashion inspiration", 0.365, "%", "Jun 2026", "netinf",
  "YouTube (36.5%)", "Inspiration section", "1a2", geography="US", definition="Population: Ages 11\u201324, n=6,126")

# Habit
D("brus1", "BeReal US monthly active users, Nov 2022 (Similarweb estimate)", 3700000, "count", "Nov 2022", "tcbr",
  "dropped from 3.7 million users in November to roughly three million in August", "Article body citing Similarweb", "2a1", geography="US")
D("brus2", "BeReal US monthly active users, Aug 2023 (Similarweb estimate)", 3000000, "count", "Aug 2023", "tcbr",
  "dropped from 3.7 million users in November to roughly three million in August", "Article body citing Similarweb", "2a1", geography="US")
DER("brleft", "BeReal US monthly users left nine months after the peak", round(3.0 / 3.7, 2), "%", "Nov 2022 to Aug 2023", "2a1",
    ["brus2", "brus1"], "3.0M \u00f7 3.7M", "brus2 / brus1")
D("tbhdau", "tbh daily active users in its first nine weeks", 2500000, "count", "Aug\u2013Oct 2017", "tctbh",
  "tbh had scored 5 million downloads and 2.5 million daily active users in the past nine weeks.", "Article body", "2a1", geography="US")
D("su_c", "Extra daily steps from competition compared with control, 24 weeks", 920, "steps", "2018\u201319", "stepup",
  "920", "Abstract, Results", "2b1", definition="Population: 602 adult employees, US")
D("su_s", "Extra daily steps from support compared with control, 24 weeks", 689, "steps", "2018\u201319", "stepup",
  "689", "Abstract, Results", "2b1", definition="Population: 602 adult employees, US")
D("su_k", "Extra daily steps from collaboration compared with control, 24 weeks", 637, "steps", "2018\u201319", "stepup",
  "637", "Abstract, Results", "2b1", definition="Population: 602 adult employees, US")
D("su_f", "Extra daily steps from competition after the trial's rewards ended", 569, "steps", "2019", "stepup",
  "569", "Abstract, Results", "2b1", definition="Population: 602 adult employees, US")
DER("su_keep", "Share of competition's extra steps still there after rewards ended", 569 / 920, "%", "2018\u201319", "2b1",
    ["su_f", "su_c"], "569 \u00f7 920", "su_f / su_c", decimals=0)
D("duo43", "Duolingo daily users on a streak of 7 days or more", 43000000, "count", "31 Dec 2025", "duo10k",
  "As of December 31, 2025, there were about 43 million daily active users with a 7-day streak or longer", "Business section, engagement", "2b1", geography="Global")
D("nng90", "Share of online community users who never contribute", 0.9, "%", "2006", "nng",
  "90% of users are lurkers who never contribute", "Article body", "2c1")
D("v", "Jury votes a fit needs before it shows a verdict at launch", 10, "votes", "Launch 2027", "u2", None, "Checkpoint 4 answer", "2c1",
  range={"low": 5, "high": 20, "basis": "Photofeeler-style reliability tiers: rough 10+, standard 20+; 5 = early verdict"})
D("tgt", "Target minutes from upload to verdict at peak", 10, "minutes", "Launch 2027", "u2", None, "Checkpoint 3 and 4: target in this document", "2c1")
D("ballot", "Looks each juror rates per ballot", 10, "looks", "Current build", "u1", "altText={`Look ${s.idx + 1} of 10. An outfit photographed from the collar down.`}",
  "src/jury/ui/Jury.tsx:172 (the ballot API rejects anything short of all ten: src/app/api/jury/ballot/route.ts:22)", "L2")
DER("bph", "Ballots needed in the peak hour for a 10-minute verdict", 60, "ballots", "Launch 2027", "2c1", ["v", "tgt"],
    "votes per verdict \u00f7 target minutes \u00d7 60 minutes", "v / tgt * 60",
    estimate=True, assumptions=["Each new ballot gives one vote to each of the oldest open fits, so a fit needs one ballot per vote",
                                "Posters rate before they post, as the Blind Jury already requires", "No fake or paid jurors"])
D("peak", "Share of a day's posts made in the busiest hour", 0.2, "%", "Launch 2027", "u3", None, "Planning assumption", "2c1",
  range={"low": 0.15, "high": 0.3, "basis": "assumption: evenly spread over about seven active hours, to a sharp morning peak"})
D("ppd", "Fits posted per active poster per day", 1, "posts", "Launch 2027", "u3", None, "Planning assumption", "2c1",
  range={"low": 0.5, "high": 1, "basis": "assumption: every other day to daily"})
DER("dap", "Daily active posters needed for verdicts within 10 minutes", 300, "people", "Launch 2027", "2c1", ["bph", "peak", "ppd"],
    "ballots in the peak hour \u00f7 (peak-hour share \u00d7 posts per poster per day)", "bph / (peak * ppd)",
    estimate=True, assumptions=["Inputs as listed; ranges in the appendix"],
    range={"low": 100, "high": 1600, "basis": "each driver across its range (appendix)"})

# Safety
D("ngl5", "NGL settlement with the FTC and Los Angeles District Attorney", 5, "$M", "Jul 2024", "ftcngl",
  "The defendants will pay $5 million to settle the lawsuit, and will be banned from offering their \u201cNGL: ask me anything\u201d app to anyone under the age of 18.",
  "Press release, first paragraph", "3a1", geography="US")
D("gv", "Google Cloud Vision SafeSearch price, 1,001 to 5 million images a month", 1.5, "$", "Dec 2026", "gvis",
  "Safe Search (explicit content) Detection 0 count to 1,000 count $0.00 (Free) 1,000 count to 5,000,000 count $1.50 5,000,000 count and above $0.60",
  "Pricing table, per 1,000 units", "3b1", definition="$ per 1,000 images")
D("awsi", "Amazon Rekognition image moderation price per image, first million a month", 0.001, "$", "Sep 2026", "awsrek",
  "\"description\" : \"Images Processed: Non Free Tier : 0 - 1000000 images processed per month\" \u2026 \"USD\" : \"0.0010000000\"",
  "SKU 22JVRTPVPTB5SRD7, USE1-Group2-ImagesProcessed", "3b1")
DER("aws", "Amazon Rekognition image moderation price per 1,000 images", 1.0, "$", "Sep 2026", "3b1", ["awsi"], "$0.001 \u00d7 1,000", "awsi * 1000")
D("apl150", "Apps Apple stopped from reaching customers for safety issues in a year", 150000, "count", "2025", "applenews",
  "Last year, we prevented over 150K apps with safety issues from reaching customers and terminated over 193K developer accounts for engaging in fraud and abuse.",
  "News post", "3b1")

# Position
D("pin661", "Pinterest global monthly active users", 661000000, "count", "Q3 2026", "pin8k",
  "Global Monthly Active Users (\u201cMAUs\u201d) increased 10% year over year to 661 million.", "Press release highlights", "4a1")
D("dep26", "Price eBay agreed to pay Etsy for Depop", 1200000000, "$", "Feb 2026", "ebay",
  "approximately $1.2 billion in cash", "Release, first paragraph", "4a1")
D("dep21", "Price Etsy agreed to pay for Depop", 1625000000, "$", "Jun 2021", "etsy21",
  "$1.625 billion consisting primarily of cash", "Release, first paragraph", "4a1")
DER("depchg", "Change in Depop's headline price, 2021 to 2026", round(1.2 / 1.625 - 1, 2), "%", "2021\u20132026", "4a1", ["dep26", "dep21"],
    "$1.2B \u00f7 $1.625B \u2212 1", "dep26 / dep21 - 1")
D("snap495", "Snapchat daily active users", 495000000, "count", "Q3 2026", "snapq3",
  "495 million", "Release highlights", "4b1")
D("igs200", "Instagram Stories daily users eight months after launch", 200000000, "count", "Apr 2017", "tcstories",
  "Instagram said there were now 200 million people using the Snapchat-inspired Stories feature every day, up from 150 million daily actives in January.",
  "Article, first paragraph", "4b1")
D("snap158", "Snapchat daily active users, Q4 2016", 158000000, "count", "Q4 2016", "snaps1",
  "We had 158 million Daily Active Users on average in the quarter ended December 31, 2016", "Prospectus summary", "4b1")

# Money
D("amz4", "Amazon Associates commission on apparel (US)", 0.04, "%", "Dec 2026", "amz", "4.00%", "Standard commission rates table, apparel row", "5a1")
D("tspend", "Self-reported annual spending per US teen", 2350, "$", "Fall 2026", "rdive",
  "Teens self-report spending about $2,350 each per year.", "Article body", "5a1", definition="Population: US teens 13\u201319, about 9,000")
D("tcloth", "Clothing share of spending, average-income teens", 0.21, "%", "Fall 2026", "rdive",
  "Clothing accounted for 22% of the overall spend for upper-income teens and 21% for average-income teens.", "Article body", "5a1")
DER("cap20", "Most a user could earn SNOB a year from commission on teen clothing spend", round(2350 * 0.21 * 0.04, 1), "$", "2026", "5a1",
    ["tspend", "tcloth", "amz4"], "$2,350 \u00d7 21% \u00d7 4%", "tspend * tcloth * amz4",
    estimate=True, assumptions=["Every clothing purchase goes through a SNOB link (an upper bound)", "Teen spending stands in for 16\u201330s; no figure for 20\u201330s was found"], decimals=0)
D("pinarpu", "Pinterest revenue per monthly user, US and Canada, one quarter", 8.38, "$", "Q3 2026", "pin8k", "$8.38", "Key metrics table", "5a1")
D("snaparpu", "Snap revenue per daily user, North America, one quarter", 11.07, "$", "Q3 2026", "snap10q", "$11.07", "MD&A, revenue per user by region", "5a1")
D("rc21", "Median share of installs paying by day 35, freemium subscription apps", 0.021, "%", "2025 data", "rc",
  "Freemium converts at a median of 2.1%.", "Paywall-type section", "5a1")
D("gas7", "Gas users' spending on paid features hinting who sent a compliment", 7000000, "$", "Aug 2022 \u2013 Jan 2023", "cnbcgas",
  "almost $7 million", "Article body", "5a1")
D("ltk450", "Brand investment in LTK creators in the past year", 450000000, "$", "12 months to Oct 2026", "ltk",
  "In the past 12 months, brands have invested $450 million in LTK Creators.", "Release body", "5a1")
D("cpi", "Average cost per paid install, North American e-commerce apps", 2.49, "$", "2025", "adjcpi", "$2.49", "Cost per install by vertical and region", "5b1")
D("cap5", "Share of users' clothing purchases made through SNOB links", 0.05, "%", "2027", "u3", None, "Planning assumption", "5b1",
  range={"low": 0.02, "high": 0.1, "basis": "assumption"})
DER("rpu", "Expected shop-link revenue per user per year", round(2350 * 0.21 * 0.04 * 0.05, 2), "$", "2027", "5b1", ["cap20", "cap5"],
    "ceiling \u00d7 share of purchases through SNOB", "cap20 * cap5", estimate=True, assumptions=["As for the ceiling, at a one-in-twenty capture"])
DER("cpix", "Paid install cost compared with first-year shop-link revenue per user", round(2.49 / (2350 * 0.21 * 0.04 * 0.05), 1), "times", "2027", "5b1",
    ["cpi", "rpu"], "$2.49 \u00f7 revenue per user", "cpi / rpu", estimate=True, assumptions=["As for revenue per user"])
D("vpro", "Vercel Pro price per developer seat a month", 20, "$", "Nov 2026", "vhobby",
  "Developer seats cost **$20 per user / month**, while Viewer seats are free", "Upgrading to Pro, step 4", "5b1")
D("a40", "DAU/MAU a16z rates 'good' for an early social app", 0.4, "%", "2023", "a16z", "OK \u2013 25% Good \u2013 40% Great \u2013 50%+", "DAU/MAU benchmark section", "6a")
D("a25", "DAU/MAU a16z rates 'OK' for an early social app", 0.25, "%", "2023", "a16z", "OK \u2013 25% Good \u2013 40% Great \u2013 50%+", "DAU/MAU benchmark section", "6a")
D("rep24", "Hours to act on a user report (team target)", 24, "hours", "2027", "u2", None, "Plan target", "6a")

for k in ("tt61",):
    pass
for k in ("gv", "awsi", "apl150", "vpro"):
    if k in DP and "verified" not in DP[k]:
        DP[k]["verified"] = dict(OPENED)

# Large numbers carry their scale in the unit (661M, $1.2B), as the renderer and the text check expect
for _d in DP.values():
    _v = _d["value"]
    if _d["unit"] == "count" and _v >= 1e6:
        _d["value"], _d["unit"] = round(_v / 1e6, 4), "M"
    elif _d["unit"] == "$" and _v >= 1e9:
        _d["value"], _d["unit"] = round(_v / 1e9, 4), "$B"
    elif _d["unit"] == "$" and _v >= 1e6:
        _d["value"], _d["unit"] = round(_v / 1e6, 4), "$M"
    elif _d["unit"] == "times":
        _d["unit"] = "x"

def ok(i):
    """Usable on a slide: verified on the page (or user / derived from usable inputs)."""
    d = DP.get(i)
    if d is None:
        return False
    src = SRC[d["source_id"]]
    if src["kind"] == "user_provided" or (src["kind"] == "derived" and "derived_from" not in d):
        return True
    if src["kind"] == "derived":
        return all(ok(x) for x in d["derived_from"])
    if CANDIDATE:
        return True
    return (d.get("verified") or {}).get("result") == "match"

def P(i, label=None):
    if ok(i):
        return {"data_ref": i}
    return {"placeholder": True, "label": label or DP[i]["label"]}

def fmt(i):
    d = DP[i]
    v, u = d["value"], d["unit"]
    dec = d.get("decimals")
    if u == "%":
        x = v * 100
        if dec is not None:
            return f"{x:.{dec}f}%"
        return f"{x:.1f}%" if abs(x - round(x)) > 0.05 else f"{round(x)}%"
    if u == "x":
        return f"{v:.{dec if dec is not None else 1}f} times"
    if u == "M":
        return f"{v:g}M"
    if u == "$B":
        return f"${v:g}B"
    if u == "$" and dec is not None:
        return f"${v:,.{dec}f}"
    if u in ("$", "$M"):
        if u == "$M":
            return f"${v:g}M"
        if v >= 1e9:
            return f"${v/1e9:g}B"
        if v >= 1e6:
            return f"${v/1e6:g}M"
        return f"${v:,.2f}" if v < 100 and v != int(v) else f"${v:,.0f}"
    if v >= 1e6:
        return f"{v/1e6:g}M"
    if v >= 1e3 and u == "count":
        return f"{v/1e3:g}K"
    return f"{v:,g}"

TXT = set()
def N(i):
    if ok(i):
        TXT.add(i)
        return fmt(i)
    return "?"

# ------------------------------------------------------------------ slides
SL = []
def content(id_, sec, title, arch, mtype, body, unit_line, node=None, numbers=None, highlights=None, **kw):
    lm = {"text": title}
    if highlights:
        lm["highlights"] = highlights
    if numbers:
        lm["numbers"] = [{"text": t, "data_ref": r} if ok(r) else {"text": t} for t, r in numbers]
    s = {"id": id_, "role": "content", "section_id": sec, "status": "filled", "lead_message": lm, "message_type": mtype,
         "archetype": arch, "unit_line": unit_line, "body": body}
    if node:
        s["tree_node"] = node
    s.update(kw)
    mark(s)
    SL.append(s)
    return s

def mark(s):
    """Slides with a "?" become drafted with the sticker and a data requirement per missing number."""
    ph = []
    def walk(o):
        if isinstance(o, dict):
            if o.get("placeholder"):
                ph.append(o.get("label", "number"))
            for v in o.values():
                walk(v)
        elif isinstance(o, list):
            for v in o:
                walk(v)
    walk({k: v for k, v in s.items() if k != "data_requirements"})
    if ph:
        s["status"] = "drafted"
        s["sticker"] = "ILLUSTRATIVE \u2014 DATA NEEDED"
        s["data_requirements"] = [{"id": f"r-{s['id']}-{n}", "description": f"{lab}: re-check on its source page before use",
                                   "candidate_sources": ["Source page listed in the workbook; host must be allowed in the environment"], "status": "needed"}
                                  for n, lab in enumerate(dict.fromkeys(ph))]

def backup(id_, of, title, arch, mtype, body, unit_line, **kw):
    s = {"id": id_, "role": "backup", "section_id": "6", "status": "filled", "backup_of": of,
         "lead_message": {"prefix": "BACKUP:", "text": title}, "message_type": mtype, "archetype": arch, "unit_line": unit_line, "body": body}
    s.update(kw)
    mark(s)
    SL.append(s)

def tracker(n):
    SL.append({"id": f"d{n}", "role": "agenda_tracker", "section_id": str(n), "status": "filled", "archetype": "agenda-tracker", "message_type": "navigation"})

def sidebar(header, bullets, **kw):
    sb = {"kind": "bullets", "header": header, "bullets": bullets}
    sb.update(kw)
    return {"variant": "takeaway_sidebar", "sidebar": sb}

def bignum(i, caption, bullets, header=None, **kw):
    sb = {"kind": "big_number", "big_number": P(i), "caption": caption, "bullets": bullets}
    if header:
        sb["header"] = header
    sb.update(kw)
    return {"variant": "takeaway_sidebar", "sidebar": sb}

SL += [{"id": "c", "role": "cover", "status": "filled"},
       {"id": "q", "role": "problem_statement", "status": "filled"},
       {"id": "es", "role": "exec_summary", "status": "filled", "archetype": "exec-summary", "message_type": "navigation"}]

# ---------------- Section 1: Demand
tracker(1)
content("L1", "1", "Outfit demand is real but runs through friends, which puts the league first and the blind jury second",
        "numbered-levers", "argument",
        {"kind": "levers", "headers": ["Finding", "Evidence"], "items": [
            {"code": "1a", "text": "Posting outfits is a mass daily habit on the apps young people already use; asking strangers for a score is not measured anywhere",
             "point": P("tt61"), "metric": "of US teens use TikTok every day"},
            {"code": "1b", "text": "Young people trust friends far more than strangers, influencers or AI to judge their style",
             "point": P("frd"), "metric": "of young Americans trust friends most for style advice"}]},
        "**Status of each condition**, latest data")

content("1a1", "1", "Outfit posting is already a mass habit, one SNOB can borrow rather than invent",
        "kpi-big-numbers", "item",
        {"kind": "kpi", "items": [
            {"point": P("tt61"), "caption": "of US teens use TikTok every day", "relation": f"Instagram: {N('ig55')} daily",
             "drivers": ["Where fit checks and get-ready videos live", "Daily, not occasional, use", "Teens 13\u201317; adults 18\u201329 are similar"]},
            {"point": P("ootd"), "caption": "TikTok posts tagged #OOTD", "relation": "Global, all time",
             "drivers": ["Outfit of the day is its own format", "Posts invite reactions, not scores", "Counter shown on TikTok's tag page"]},
            {"point": P("outfits"), "caption": "members of r/Outfits, a forum for posting full outfits", "relation": "Reddit, late 2024",
             "drivers": ["Strangers comment on whole looks", "Members, not active users", "Advice forums are larger still"]}]},
        "**Size of outfit-posting activity**, latest available", node="n1a",
        so_what="No survey yet measures how often young adults ask strangers to score an outfit",
        so_what_style="bar")

content("1a2", "1", "SNOB's verdict cards must travel on TikTok and Instagram, where young people get outfit ideas",
        "bar-ranking", "item",
        {"kind": "chart", "chart_type": "bar", "categories": ["TikTok", "Instagram", "Pinterest", "YouTube"],
         "series": [{"name": "Named as a source of fashion inspiration", "points": [P("tt616"), P("ig523"), P("pin399"), P("yt365")]}],
         "sort": "desc", "highlight": ["TikTok", "Instagram"], "value_format": "0%"},
        "**Sources of fashion inspiration**, % of US 11\u201324-year-olds naming each, June 2026, more than one answer allowed", node="n1a",
        highlights=["TikTok", "Instagram"],
        layout=sidebar("Distribution, not discovery, is SNOB's job on these apps", [
            "**TikTok and Instagram:** where outfit ideas start, so a verdict card must look native there",
            "**Pinterest:** saving looks for later, closer to a wardrobe tool than a game",
            "**Shareable verdicts:** the jury already makes a story card, the cheapest growth channel SNOB has"],
            implication="Every verdict should end in a card built for a TikTok or Instagram story"))

content("1b1", "1", f"Friends are the trusted judges of style: young people trust them {N('trustx')} as much as influencers",
        "survey-bars", "frequency",
        {"kind": "chart", "chart_type": "survey_bar", "categories": ["Friends", "Family", "Influencers they follow"],
         "series": [{"name": "Most trusted source for style advice", "points": [P("frd"), P("fam"), P("inf")]}],
         "sort": "desc", "highlight": ["Friends"], "value_format": "0%"},
        "**Most trusted source of fashion and style advice**, % of US 11\u201324-year-olds, June 2026", node="n1b", highlights=["Friends"],
        numbers=[(N("trustx"), "trustx")],
        layout=bignum("trustx", "trust in friends compared with influencers for style advice", [
            f"**Strangers rank lower still:** a blind jury starts with less trust than an influencer, so its verdict needs friends around it",
            f"**AI is no substitute:** only {N('aif')} trust AI for fashion advice",
            f"**Some fear is real:** {N('press')} of teens feel pressure to post content that will be popular, which a blind jury relieves"],
            header="The league is the draw; the jury is the hook"))

content("1b2", "1", "Young people are moving their sharing from public feeds into small trusted circles, where friend leagues live",
        "quote-interview", "item",
        {"kind": "text", "style": "quotes", "quotes": [
            {"header": "Sharing has moved to messages", "text": "If you look at how teens spend their time on Instagram, **they spend more time in DMs than they do in stories**, and they spend more time in stories than they do in feed.",
             "speaker": "Adam Mosseri, head of Instagram, as reported by NPR, April 2024", "source_id": "npr", "emphasis": True},
            {"header": "Trust is shrinking to a close circle", "text": "Gen Z and Gen Alpha are **retreating toward a smaller, more trusted circle of family, friends, and unfiltered connection.**",
             "speaker": "Pacsun Youth Report 2026, press release", "source_id": "pacsun"},
            {"header": "Anonymous fun spreads fast", "text": "Its tremendous success shows the opportunity that exists in **creating a playful yet meaningful place for young people.**",
             "speaker": "Discord, on buying the anonymous compliments app Gas, January 2023", "source_id": "cnbcgas"}]},
        "**What platform owners say about how young people share**, 2023\u20132026", node="n1b",
        so_what="A league of friends matches where sharing is going; an open feed of strangers fights it", so_what_style="line")

# ---------------- Section 2: Habit
tracker(2)
content("L2", "2", "A verdict becomes a habit only through competition among friends and verdicts that arrive in minutes",
        "numbered-levers", "argument",
        {"kind": "levers", "headers": ["Finding", "Evidence"], "items": [
            {"code": "2a", "text": "Breakout social apps lose most of their users within months of the peak", "point": P("brleft"),
             "metric": "of BeReal's US monthly users left nine months after the peak"},
            {"code": "2b", "text": "Competition among friends is the one mechanic shown to keep people coming back after rewards stop", "point": P("su_f"),
             "metric": "extra daily steps competition still added after a trial's rewards ended"},
            {"code": "2c", "text": "Verdicts within minutes need a few hundred daily posters, which one campus can supply", "point": P("ballot"),
             "metric": "looks every poster rates before posting, so the jury supplies itself"}]},
        "**Status of each condition**, latest data")

content("2a1", "2", "BeReal lost a fifth of its US users within nine months, and other novelty apps closed outright",
        "bar-ranking", "time-series",
        {"kind": "chart", "chart_type": "column", "categories": ["Nov 2022 (peak)", "Aug 2023"],
         "series": [{"name": "BeReal US monthly active users", "points": [P("brus1"), P("brus2")]}]},
        "**BeReal US monthly active users**, millions, iOS and Android, Similarweb estimates", node="n2a",
        layout=bignum("brleft", "of BeReal's US monthly users left nine months after the peak", [
            f"**tbh:** {N('tbhdau')} daily users in nine weeks, then shut by Facebook within a year of buying it",
            "**Gas:** topped the App Store in 2022, shut by Discord within a year of buying it",
            "**Against the trend:** BeReal kept a daily core and was sold in 2024, so a fade can stop if a habit forms"],
            header="Spike and fade is the base rate SNOB must beat"))

content("2b1", "2", "Only competition kept people active after rewards ended, which puts league standings at SNOB's core",
        "bar-ranking", "item",
        {"kind": "chart", "chart_type": "bar", "categories": ["Competition", "Support", "Collaboration"],
         "series": [{"name": "Extra daily steps compared with control, 24 weeks", "points": [P("su_c"), P("su_s"), P("su_k")]}],
         "sort": "desc", "highlight": ["Competition"], "value_format": "#,##0"},
        "**Extra daily steps compared with the control group**, steps a day, 24-week randomised trial, US adults", node="n2b", highlights=["Competition"],
        layout=bignum("su_keep", "of competition's extra steps were still there after rewards ended", [
            f"**Only competition persisted:** it still added {N('su_f')} steps a day; support and collaboration faded once rewards stopped",
            f"**At scale:** {N('duo43')} Duolingo users are on a streak of 7 days or more, with friend leagues and streaks",
            "**For SNOB:** league standings should be the reason to post, not a side feature"],
            header="Friends competing beat friends supporting"))

content("2c1", "2", f"Verdicts within 10 minutes need about {N('dap')} daily posters, a number one campus can supply",
        "calculation-bridge", "component",
        {"kind": "equation", "terms": [
            {"point": P("bph"), "caption": "ballots in the peak hour: each fit needs 10 votes, one per later ballot, within 10 minutes"},
            {"op": "\u00f7", "point": P("peak"), "caption": "of a day's posts land in the busiest hour (assumption)"},
            {"op": "\u00f7", "point": P("ppd"), "caption": "fit posted per poster per day (assumption)"},
            {"op": "=", "point": P("dap"), "caption": "daily active posters for a verdict within 10 minutes"}],
         "assumptions_header": "The estimate rests on four assumptions",
         "assumptions": ["Every poster rates a ballot of ten looks first, as the Blind Jury already requires, so the jury supplies itself",
                         "Votes go to the oldest open fits first, so each later ballot adds one vote to a waiting fit",
                         "No fake or paid jurors: seeding with fake votes would break the blind, honest promise",
                         f"Most people never contribute in open communities ({N('nng90')} never do), so voting must stay required"]},
        "**Daily active posters needed at launch**, people, team estimate", node="n2c", numbers=[(N("dap"), "dap")])

# ---------------- Section 3: Safety
tracker(3)
content("L3", "3", "Clothes-only verdicts can stay safe and cheap if SNOB rates garments, not people, and checks ages",
        "numbered-levers", "argument",
        {"kind": "levers", "headers": ["Finding", "Evidence"], "items": [
            {"code": "3a", "text": "Apps that let strangers judge people anonymously drew regulators, lawsuits and store bans", "point": P("ngl5"),
             "metric": "NGL paid to settle with the FTC, plus a ban on users under 18"},
            {"code": "3b", "text": "Automated photo checks are cheap, but only design keeps verdicts off bodies", "point": P("aws"),
             "metric": "per 1,000 images for automated photo moderation"},
            {"code": "3c", "text": "Adults-only is right, yet three states already require age checks, even for 18+ apps",
             "point": P("apl150"), "metric": "apps Apple blocked for safety issues in a year: review is strict"}]},
        "**Status of each condition**, latest data")

content("3a1", "3", "Apps that let strangers judge people anonymously ended in store removals, lawsuits or regulator action",
        "timeline-roadmap", "time-series",
        {"kind": "timeline", "periods": ["2014", "2016", "2018", "2020", "2022", "2024", "2026"],
         "rows": [
             {"label": "Pulled from stores", "bars": [{"start": "2014", "end": "2014", "label": "After School: threats"},
                                                     {"start": "2018", "end": "2018", "label": "Sarahah: bullying petition"}]},
             {"label": "Lawsuits", "bars": [{"start": "2020", "end": "2020", "label": "YOLO, LMK suspended by Snap, 2021"}]},
             {"label": "Regulators", "bars": [{"start": "2024", "end": "2024", "label": "FTC v. NGL: fine and ban on minors", "emphasis": True}]},
             {"label": "Store rules", "bars": [{"start": "2026", "end": "2026", "label": "Apple bans hot-or-not voting", "emphasis": True}]}],
         "milestones": [{"at": "2024", "label": "Regulators act"}]},
        "**Actions against anonymous rating and messaging apps**, 2014\u20132026", node="n3a",
        so_what="Each case turned on minors, deception or paid unmasking: the three things SNOB rules out by design",
        so_what_style="line")

content("3b1", "3", f"Automated checks cost about {N('aws')} per thousand photos, but only design keeps verdicts off bodies",
        "comparison-table", "item",
        {"kind": "table", "table_type": "comparison", "columns": ["SNOB's design control", "Automated check and price"],
         "rows": [
             {"label": "Nudity or explicit photos", "cells": [{"text": "Collar-down photo guide; every jury photo is framed from the collar down"},
                                                               {"point": P("aws")}], "note": "AWS, per thousand images"},
             {"label": "Comments about bodies", "cells": [{"text": "No comment box: the verdict is a slider on the outfit"},
                                                          {"text": "Nothing to scan"}], "note": "Designed out"},
             {"label": "Rating people, not clothes", "highlight": True, "cells": [{"text": "Prompt asks if the outfit works; faces never shown"},
                                                                               {"text": "Apple bans hot-or-not voting on real people"}], "note": "Binding risk"},
             {"label": "Harassment", "cells": [{"text": "Blind jury: no names, no messages between jurors"},
                                               {"text": "Report, block and contact, as Apple requires"}], "note": "Required by stores"},
             {"label": "Explicit images at scale", "cells": [{"text": "Second check above the first million images"},
                                                              {"point": P("gv")}], "note": "Google, per thousand"}]},
        "**Main harms and how SNOB handles each**, list prices December 2026", node="n3b", numbers=[(N("aws"), "aws")],
        callout={"target": "Rating people, not clothes", "header": "The store rule is the real test",
                 "detail": "SNOB must show reviewers it rates garments, not people"})

content("3c1", "3", "Adults-only holds, but three states already require app age checks and California joins in 2027",
        "comparison-table", "item",
        {"kind": "table", "table_type": "comparison", "columns": ["In force", "What it means for an 18+ SNOB"],
         "rows": [
             {"label": "Texas app-store law", "highlight": True, "cells": [{"text": "June 4, 2026"}, {"text": "Read the store's age signal; parents consent for minors' downloads"}]},
             {"label": "Utah app-store law", "cells": [{"text": "May 6, 2026"}, {"text": "Age category shared through Apple's Declared Age Range"}]},
             {"label": "Louisiana app-store law", "cells": [{"text": "July 1, 2026"}, {"text": "Same as Utah"}]},
             {"label": "California", "cells": [{"text": "January 2027"}, {"text": "Google Play returns an age range on a mandatory basis"}]},
             {"label": "Apple's own rule", "cells": [{"text": "Now"}, {"text": "18+ apps must still check age where the law requires it"}]}]},
        "**US age-check duties that apply to SNOB**, as described by Apple and Google, December 2026", node="n3c",
        so_what="An 18+ launch avoids parental consent and child-privacy duties, but not the age-signal work",
        so_what_style="bar")

# ---------------- Section 4: Position
tracker(4)
content("L4", "4", "The space is open because outfit apps died for lack of revenue, and only data and leagues will hold it",
        "numbered-levers", "argument",
        {"kind": "levers", "headers": ["Finding", "Evidence"], "items": [
            {"code": "4a", "text": "Outfit-rating apps closed for lack of revenue; the survivors sell things or are giant platforms", "point": P("pin661"),
             "metric": "monthly users of Pinterest, the fashion-discovery giant that survived"},
            {"code": "4b", "text": "Platforms copy breakout formats fast, yet the copies capped rather than killed the originals", "point": P("snap495"),
             "metric": "Snapchat daily users today, a decade after Instagram copied Stories"}]},
        "**Status of each condition**, latest data")

content("4a1", "4", "Outfit-rating apps keep closing for lack of revenue; the survivors sell things or are giant platforms",
        "landscape", "item",
        {"kind": "landscape", "segments": [
            {"label": "Outfit rating", "items": ["Fashism", "Go Try It On", "Pose", "Polyvore", "Lookbook.nu"], "note": "All closed or sold"},
            {"label": "Rating apps", "items": ["SLYDE", "AuraRate", "AI outfit raters"], "note": "Small, no leader"},
            {"label": "Wardrobe apps", "items": ["Whering", "Acloset", "Indyx"], "note": "Organize, then style"},
            {"label": "Resale, creators", "items": ["Depop", "Vinted", "LTK"], "note": "Earn on each sale"},
            {"label": "Giant platforms", "items": ["Pinterest", "Instagram", "TikTok"], "note": "Free, ad-funded"},
            {"label": "Friend leagues", "items": ["SNOB"], "note": "Empty until now"}],
         "marked": ["Fashism", "Go Try It On", "Pose", "Polyvore", "Lookbook.nu"], "marked_label": "Closed or sold", "us": "SNOB"},
        "**Fashion and outfit apps since 2009**, by model; marked = closed or sold", node="n4a",
        layout={"variant": "full"},
        so_what=f"They died on revenue, not on use, and even Depop's price fell {N('depchg').lstrip('-')} after 2021: SNOB needs revenue before scale",
        so_what_style="line")

content("4b1", "4", "Platforms copy breakout formats within months, but copies capped the originals instead of killing them",
        "timeline-roadmap", "time-series",
        {"kind": "timeline", "periods": ["2013", "2016", "2017", "2020", "2022", "2023", "2026"],
         "rows": [
             {"label": "Original", "bars": [{"start": "2013", "end": "2013", "label": "Snapchat Stories"},
                                            {"start": "2022", "end": "2022", "label": "BeReal goes viral"}]},
             {"label": "Big-platform copy", "bars": [{"start": "2016", "end": "2016", "label": "Instagram Stories", "emphasis": True},
                                                     {"start": "2022", "end": "2022", "label": "TikTok Now, Instagram Dual", "emphasis": True}]},
             {"label": "Outcome", "bars": [{"start": "2017", "end": "2017", "label": "Copy passes Snapchat"},
                                           {"start": "2023", "end": "2023", "label": "TikTok Now closed"},
                                           {"start": "2026", "end": "2026", "label": "Snapchat still growing"}]}]},
        "**Copies of breakout social formats and what followed**, 2013\u20132026", node="n4b",
        so_what=f"The copy came three years after Stories but within months of BeReal; Snapchat still has {N('snap495')} daily users",
        so_what_style="line")

# ---------------- Section 5: Money
tracker(5)
content("L5", "5", "Shop links fit the promise but stay small: brands paying for blind verdicts is the revenue to prove",
        "numbered-levers", "argument",
        {"kind": "levers", "headers": ["Finding", "Evidence"], "items": [
            {"code": "5a", "text": "Shop links fit the clothes-only promise but are small; ads need scale; selling the reveal breaks the promise", "point": P("amz4"),
             "metric": "Amazon commission on apparel, the benchmark for shop links"},
            {"code": "5b", "text": "Growth has to be organic: a paid install costs more than a user earns SNOB in a year", "point": P("cpi"),
             "metric": "per paid install, North American e-commerce apps"}]},
        "**Status of each condition**, latest data")

content("5a1", "5", "Brand-paid verdicts and shop links fit the blind promise; ads need scale and paid reveals break it",
        "matrix-2x2", "correlation",
        {"kind": "matrix", "x_axis": {"label": "Fit with the blind promise", "low": "Breaks it", "high": "Fits it"},
         "y_axis": {"label": "Revenue per user", "low": "Small", "high": "Large"},
         "quadrant_labels": ["Avoid", "Test first", "Not worth it", "Keep, but small"], "focus_quadrant": "top-right",
         "items": [{"label": "Brand-paid verdicts", "x": 0.85, "y": 0.7, "size": 1.0},
                   {"label": "Shop-the-fit links", "x": 0.8, "y": 0.3, "size": 0.6},
                   {"label": "Subscription", "x": 0.7, "y": 0.15, "size": 0.4},
                   {"label": "Ads", "x": 0.42, "y": 0.55, "size": 0.7},
                   {"label": "Paid reveal of jurors", "x": 0.1, "y": 0.84, "size": 0.6}]},
        "**Revenue models for SNOB**, team assessment of fit and revenue per user", node="n5a",
        highlights=["Brand-paid verdicts"],
        layout={"variant": "takeaway_sidebar", "sidebar": {"kind": "reasons", "header": "Why brand-paid verdicts go first", "reasons": [
            {"header": "Brands already pay for fashion content", "detail": "Brands invested this in LTK creators in the past year", "point": P("ltk450")},
            {"header": "Shop links pay a thin cut", "detail": "Amazon's commission on apparel, the rate a shop link earns on each sale", "point": P("amz4")},
            {"header": "Paid reveals are proven but off-limits", "detail": "Gas users spent this on hints of who sent compliments", "point": P("gas7")}]}})

content("5b1", "5", f"Growth has to be organic: one paid install costs {N('cpix')} what a user earns SNOB in a year",
        "kpi-big-numbers", "item",
        {"kind": "kpi", "items": [
            {"point": P("cpi"), "caption": "average cost per paid install, North American e-commerce apps", "relation": "No social-app figure published",
             "drivers": ["Buying users does not pay back", "Friends inviting friends must do it"]},
            {"point": P("rpu"), "caption": "shop-link revenue per user a year, team estimate", "relation": "At one purchase in twenty",
             "drivers": ["Teen clothing spend sets the ceiling", "Capture is an assumption"]},
            {"point": P("vpro"), "caption": "a month for Vercel Pro once SNOB earns anything", "relation": "Free plan is non-commercial",
             "drivers": ["Hosting is not the constraint", "Photo checks cost cents"]}]},
        "**Cost of growth compared with revenue per user**, latest prices; revenue per user is a team estimate", node="n5b",
        numbers=[(N("cpix"), "cpix")],
        basis={"header": "How the gap is built", "terms": [{"point": P("cpi"), "caption": "per paid install"}, {"op": "\u00f7", "point": P("rpu"), "caption": "shop-link revenue per user a year"},
                                                          {"op": "=", "point": P("cpix"), "caption": "install cost compared with a year of revenue"}]},
)

# ---------------- Section 6: How to launch
tracker(6)
content("L6", "6", "Three gated steps take SNOB from the Blind Jury to a public campus launch by mid-2027",
        "process-flow", "structure",
        {"kind": "process", "steps": [
            {"header": "Prepare, Jan\u2013Feb 2027", "detail": ["18+ sign-up reading store age signals", "Collar-down photo guide and checks",
                                                              "Report, block and contact in the app", "Jury threshold set at 10 votes"],
             "footer": "Exit: safety basics live"},
            {"header": "Campus beta, Mar\u2013Apr 2027", "detail": ["One campus, invited league by league", "Rate ten looks before posting",
                                                                  "Verdict cards shared to TikTok and Instagram", "One brand-paid jury panel"],
             "emphasis": True, "footer": "Gates: speed, habit, safety, money"},
            {"header": "Public on campus, May\u2013Jun 2027", "detail": ["Open sign-up on the first campus", "Add campuses only while gates hold",
                                                                       "Weekly gate review", "National plan written, not launched"],
             "footer": "National launch only after gates hold"}]},
        "**Launch phases**, January to June 2027", layout={"variant": "full"},
        callout={"target": "Campus beta, Mar\u2013Apr 2027", "header": "Decision point", "detail": "Go, fix or pivot on the four gates"})

content("6a", "6", "Four gates decide go, fix or pivot, each with a threshold taken from the research",
        "comparison-table", "item",
        {"kind": "table", "table_type": "comparison", "columns": ["Threshold", "Checked", "If missed"], "verdict_header": "Where the bar comes from",
         "rows": [
             {"label": "Speed: minutes to a verdict at peak", "cells": [{"point": P("tgt")}, {"text": "Weekly in the beta"},
                                                                        {"text": "Early verdict at fewer votes; delay opening; never fake jurors"}], "note": "Cold-start estimate (2c)"},
             {"label": "Habit: league members' DAU/MAU", "highlight": True, "cells": [{"point": P("a40")}, {"text": "End of the beta"},
                                                                                    {"text": "Below the 'OK' bar: fix leagues before adding campuses"}], "note": "Investor benchmark for social apps"},
             {"label": "Safety: hours to act on a report", "cells": [{"point": P("rep24")}, {"text": "Every report"},
                                                                     {"text": "Pause uploads until the queue clears"}], "note": "Apple asks for timely action"},
             {"label": "Money: brands paying for a jury panel", "cells": [{"text": "At least one"}, {"text": "End of the beta"},
                                                                          {"text": "Rethink revenue before any national launch"}], "note": "Revenue test (5a)"}]},
        "**Go, fix or pivot gates** for the campus beta, spring 2027",
        layout={"variant": "full"})

content("6b", "6", "The path to a public campus launch fits in six months on free tools and one paid plan",
        "timeline-roadmap", "time-series",
        {"kind": "timeline", "periods": ["Jan", "Feb", "Mar", "Apr", "May", "Jun"],
         "rows": [
             {"label": "Safety and age checks", "bars": [{"start": "Jan", "end": "Feb", "label": "18+ sign-up, photo guide, report and block"}]},
             {"label": "Jury and leagues", "bars": [{"start": "Jan", "end": "Feb", "label": "10-vote threshold, verdict cards"}]},
             {"label": "Campus beta", "bars": [{"start": "Mar", "end": "Apr", "label": "One campus, league invites", "emphasis": True}]},
             {"label": "Brand panel", "bars": [{"start": "Feb", "end": "Apr", "label": "Sign and run one paid panel"}]},
             {"label": "Public on campus", "bars": [{"start": "May", "end": "Jun", "label": "Open sign-up; add campuses if gates hold"}]}],
         "milestones": [{"at": "Apr", "label": "Gate review"}, {"at": "May", "label": "Go, fix or pivot"}]},
        "**Roadmap to a public campus launch**, January to June 2027",
        so_what="The only new cost is Vercel Pro once SNOB starts earning", so_what_style="line")

# ---------------- Appendix
SL.append({"id": "app", "role": "appendix_divider", "status": "filled"})
SL.append({"id": "bx", "role": "backup", "section_id": "6", "status": "filled",
           "lead_message": {"prefix": "BACKUP:", "text": "Four branches were left out on purpose: two by agreement and two the evidence does not support"},
           "message_type": "item", "archetype": "comparison-table", "tree_node": ["nx1", "nx2", "nx3", "nx4"],
           "unit_line": "**Branches of the issue tree not pursued**",
           "body": {"kind": "table", "table_type": "definition", "columns": ["Hypothesis", "Why it is not in the deck"], "rows": [
               {"label": "Fashion spend", "cells": [{"text": "Young people spend enough on clothes to make verdicts valuable"}, {"text": "Context SNOB cannot move; used only to size shop links (5a)"}]},
               {"label": "AI judges", "cells": [{"text": "An AI rater could replace the human jury"}, {"text": f"Only {N('aif')} of young Americans trust AI for fashion advice (1b)"}]},
               {"label": "Native apps", "cells": [{"text": "Build iOS and Android apps before launch"}, {"text": "Out of scope at the brief; age and safety rules still noted (3)"}]},
               {"label": "Outside the US", "cells": [{"text": "Launch in the UK or EU at the same time"}, {"text": "Out of scope at the brief"}]}]}})

backup("b1", "L1", "Every number is graded by source type and whether it was re-checked on its page", "definition-table", "item",
       {"kind": "table", "table_type": "definition", "columns": ["What it means"], "rows": [
           {"label": "Tier T1 / T2", "cells": [{"text": "Filings, regulators, peer-reviewed papers, company pages about themselves / research firms and industry bodies"}]},
           {"label": "Tier T3", "cells": [{"text": "News reporting another source's number; used for past events and where the original was not public"}]},
           {"label": "Grade A", "cells": [{"text": "T1 or T2, re-checked on the page, and a second source for headline numbers"}]},
           {"label": "Grade B", "cells": [{"text": "The excerpt matches its source, but not yet re-checked or only one source"}]},
           {"label": "Grade C", "cells": [{"text": "T3, or the page could not be re-checked; footnoted on the slide"}]},
           {"label": "Grade E", "cells": [{"text": "Team estimate built from sourced inputs and stated assumptions"}]},
           {"label": "?", "cells": [{"text": "Not yet re-checked on its page; the number is held back until it is"}]}]},
       "**Source tiers and confidence grades**, as used in this document")

backup("b2", "2c1", "The cold-start estimate rests on four inputs, each with its basis and range", "data-table", "item",
       {"kind": "table", "table_type": "comparison", "columns": ["Value", "Basis", "Range"], "rows": [
           {"label": "Votes per verdict", "highlight": True, "cells": [{"point": P("v")}, {"text": "Chosen at checkpoint 4; the lowest usable reliability tier"}, {"text": "Early verdict to standard"}]},
           {"label": "Minutes to a verdict", "cells": [{"point": P("tgt")}, {"text": "Target set in this document"}, {"text": "Fixed"}]},
           {"label": "Peak-hour share of posts", "cells": [{"point": P("peak")}, {"text": "Assumption: outfit posts bunch before school or work"}, {"text": "Spread out to sharp peak"}]},
           {"label": "Posts per poster a day", "cells": [{"point": P("ppd")}, {"text": "Assumption: one outfit a day"}, {"text": "Every other day to daily"}]},
           {"label": "Looks per ballot", "cells": [{"point": P("ballot")}, {"text": "Blind Jury code: a ballot must rate all ten"}, {"text": "Fixed"}]}]},
       "**Inputs to the daily-posters estimate**")

backup("b3", "2c1", "Votes per verdict and the peak-hour share move the cold-start estimate most", "estimate-model", "component",
       {"kind": "model", "drivers": [
           {"point": P("v"), "label": "Votes per verdict", "basis": "checkpoint 4"},
           {"point": P("peak"), "label": "Peak-hour share of posts", "basis": "assumption"},
           {"point": P("ppd"), "label": "Posts per poster a day", "basis": "assumption"}],
        "result": {"point": P("dap"), "label": "Daily active posters", "formula": "votes \u00f7 10 minutes \u00d7 60 \u00f7 (peak share \u00d7 posts a day)"},
        "sensitivity_header": "Daily active posters at each driver's low and high"},
       "**Daily active posters needed for 10-minute verdicts**, people, team estimate; each driver moved alone across its range")

backup("b4", "4a1", "Outfit and anonymous apps since 2009, with what happened to each", "data-table", "item",
       {"kind": "table", "table_type": "comparison", "columns": ["What it did", "What happened", "Why"], "rows": [
           {"label": "Fashism", "highlight": True, "cells": [{"text": "Strangers voted on outfit photos"}, {"text": "Closed, 2013"}, {"text": "Revenue never covered costs"}]},
           {"label": "Go Try It On", "cells": [{"text": "Community opinions on outfits"}, {"text": "Bought by Rent the Runway, 2013"}, {"text": "Team and technology deal"}]},
           {"label": "Polyvore", "cells": [{"text": "Outfit collages and shopping"}, {"text": "Shut by its buyer, 2018"}, {"text": "Bought for its users and traffic"}]},
           {"label": "tbh", "cells": [{"text": "Anonymous compliments for teens"}, {"text": "Shut by Facebook, 2018"}, {"text": "Low usage"}]},
           {"label": "Gas", "cells": [{"text": "Anonymous compliments for teens"}, {"text": "Shut by Discord, 2023"}, {"text": "Bought mainly for the team"}]},
           {"label": "NGL", "cells": [{"text": "Anonymous questions"}, {"text": "FTC order, 2024"}, {"text": "Minors, fake messages, paid reveals"}]},
           {"label": "BeReal", "cells": [{"text": "Daily photo with friends"}, {"text": "Sold to Voodoo, 2024"}, {"text": "Faded, kept a daily core"}]}]},
       "**Apps reviewed for sections 2 to 4**, as reported by the companies and the press")

backup("b5", "5a1", "Revenue benchmarks behind the money section, by model", "data-table", "item",
       {"kind": "table", "table_type": "comparison", "columns": ["Benchmark", "What it measures"], "rows": [
           {"label": "Ads, Pinterest", "cells": [{"point": P("pinarpu")}, {"text": "Revenue per monthly user, US and Canada, one quarter"}]},
           {"label": "Ads, Snapchat", "cells": [{"point": P("snaparpu")}, {"text": "Revenue per daily user, North America, one quarter"}]},
           {"label": "Shop links", "highlight": True, "cells": [{"point": P("amz4")}, {"text": "Amazon commission on apparel"}]},
           {"label": "Subscription", "cells": [{"point": P("rc21")}, {"text": "Median installs paying by day 35, freemium apps"}]},
           {"label": "Paid install", "cells": [{"point": P("cpi")}, {"text": "Average cost, North American e-commerce apps"}]},
           {"label": "Hosting", "cells": [{"point": P("vpro")}, {"text": "Vercel Pro seat a month; free plan bars commercial use"}]}]},
       "**Revenue and cost benchmarks**, latest available")

SL.append({"id": "end", "role": "end_page", "status": "filled"})
for s in SL:
    if s.get("basis") is None and "basis" in s:
        del s["basis"]

# ------------------------------------------------------------------ problem, tree, storyline, audit
problem = {
    "statement": "Should SNOB launch publicly by mid-2027, and what must be true about demand, retention, safety and revenue first?",
    "decision_maker": "The founder: go, fix or pivot",
    "success_criteria": ["A go, fix or pivot call with its conditions", "Each critical risk has a test and a threshold", "Runs on free tools and a small budget"],
    "deadline": "Before the public-launch decision, Q1 2027",
    "accuracy": "Order of magnitude (\u00b125%)",
    "out_of_scope": ["Fundraising terms", "Company and legal setup", "Native-app build plan", "Launches outside the US"],
    "one_day_answer": {
        "situation": "Posting outfits is a mass habit online, and SNOB has a working Blind Jury pre-launch built on free tools",
        "complication": "Young people trust friends over strangers, novelty apps fade within months, stores ban rating people, and outfit apps died for lack of revenue",
        "resolution": "Launch on one campus by mid-2027, adults-only and led by friend leagues, and go national only after gates on speed, habit, safety and money pass"},
}

def leaf(id_, code, parent, hyp, imp, inf, analysis, exhibit, sources, verdict, note, ko=False):
    wp = {"analysis": analysis, "exhibit": exhibit, "sources": sources}
    if ko:
        wp["knock_out"] = True
    return {"id": id_, "code": code, "parent": parent, "hypothesis": hyp, "priority": {"importance": imp, "influence": inf},
            "workplan": wp, "finding": {"verdict": verdict, "note": note}}

tree = [
    {"id": "n1", "code": "1", "label": "Demand", "hypothesis": "Enough young adults want an outside verdict on their outfits to support a dedicated app"},
    leaf("n1a", "1a", "n1", "\"Rate my fit\" is already a mass habit on TikTok, Instagram and Reddit", "high", "medium",
         "Size of outfit communities and posts; platform use", "kpi-big-numbers; bar-ranking", ["Pew", "Reddit", "TikTok", "Pacsun Youth Report"],
         "revised", "Outfit posting is mass; asking strangers for a score is visible but not measured", ko=True),
    leaf("n1b", "1b", "n1", "They want honest verdicts but avoid asking in public, so a blind, faceless jury is the draw", "high", "high",
         "Who young people trust for style advice; how sharing is changing", "survey-bars; quote-interview", ["Pacsun Youth Report", "Pew", "NPR"],
         "refuted", "Trust sits with friends; the league is the draw and the blind jury the hook", ko=True),
    {"id": "n2", "code": "2", "label": "Habit", "hypothesis": "A fit verdict can become a weekly habit, not a one-week novelty"},
    leaf("n2a", "2a", "n2", "Social apps built on one gimmick usually spike and fade within a year", "high", "medium",
         "Users after the peak for BeReal, tbh, Gas", "column chart; sidebar", ["TechCrunch", "Voodoo"], "confirmed",
         "BeReal kept 81% of US users after nine months; tbh and Gas closed within a year of being bought", ko=True),
    leaf("n2b", "2b", "n2", "Friend leagues and streaks bring people back in a way strangers' scores alone don't", "high", "high",
         "Effect of competition, support and collaboration in a randomised trial; streaks at scale", "bar-ranking",
         ["JAMA Internal Medicine trial", "Duolingo annual report"], "revised", "True for competition among friends, not friendship alone"),
    leaf("n2c", "2c", "n2", "The jury can return a verdict within minutes on launch day without a big user base", "high", "high",
         "Daily posters needed for a 10-minute verdict", "calculation-bridge; estimate-model", ["SNOB repo", "Checkpoint 4"], "revised",
         "Needs about 300 daily posters on one campus and required voting", ko=True),
    {"id": "n3", "code": "3", "label": "Safety", "hypothesis": "Every verdict can stay about clothes, not bodies, as SNOB grows"},
    leaf("n3a", "3a", "n3", "Apps where strangers rate or message people anonymously keep ending in harm, bans or shutdown", "high", "medium",
         "Actions against anonymous apps", "timeline-roadmap", ["FTC", "Apple", "press"], "confirmed",
         "Cases turned on minors, deception or paid unmasking", ko=True),
    leaf("n3b", "3b", "n3", "Neck-down photos, garment-only prompts and automated moderation keep the risk manageable at low cost", "high", "high",
         "Harms, design controls and tool prices", "comparison-table", ["Google Cloud", "AWS", "Apple"], "revised",
         "Checks cost about $1 per 1,000 images; the binding risk is the store's ban on rating people"),
    leaf("n3c", "3c", "n3", "Allowing 16\u201317s brings legal duties SNOB can't meet yet, so launch is 18+", "high", "high",
         "Age-check duties by state", "comparison-table", ["Apple", "Google"], "revised", "18+ is right but age signals are still required in four states"),
    {"id": "n4", "code": "4", "label": "Position", "hypothesis": "SNOB can own outfit verdicts and keep that space when big platforms notice"},
    leaf("n4a", "4a", "n4", "Fashion social apps have a long graveyard; survivors are utilities or giant platforms", "high", "medium",
         "Outfit apps since 2009 and their outcomes", "landscape", ["Company releases", "press"], "confirmed",
         "They died on revenue, not use"),
    leaf("n4b", "4b", "n4", "Big platforms copy winning formats fast, so the moat must be jury data and leagues, not the mechanic", "medium", "high",
         "Copies of breakout formats and what followed", "timeline-roadmap", ["Snap", "press"], "confirmed",
         "Copies come within months now, but capped rather than killed the originals"),
    {"id": "n5", "code": "5", "label": "Money", "hypothesis": "SNOB can earn without breaking its blind, clothes-only promise"},
    leaf("n5a", "5a", "n5", "Shop-the-fit links and brand-sponsored leagues fit better than ads or a paywall", "high", "high",
         "Revenue models by fit and revenue per user", "matrix-2x2", ["Amazon", "filings", "LTK"], "revised",
         "Shop links fit but cap near $20 a user a year; brand-paid verdicts are the line to test"),
    leaf("n5b", "5b", "n5", "A traction bar investors would back is reachable through shared verdicts rather than paid installs", "high", "medium",
         "Cost per install compared with revenue per user", "kpi-big-numbers", ["Adjust", "a16z", "Vercel"], "revised",
         "Organic growth is required: a paid install costs more than a year of revenue per user"),
    {"id": "nx1", "label": "Fashion spend", "hypothesis": "Young people spend enough on clothes to make outfit verdicts commercially valuable",
     "priority": {"importance": "medium", "influence": "low"}, "cut_reason": "Context only: SNOB cannot move it; used to size shop links"},
    {"id": "nx2", "label": "AI judges", "hypothesis": "An AI rater could replace the human jury",
     "cut_reason": "Few young people trust AI for fashion advice"},
    {"id": "nx3", "label": "Native-app cost", "hypothesis": "Building native iOS and Android apps is affordable before launch",
     "cut_reason": "Out of scope (checkpoint 1)"},
    {"id": "nx4", "label": "International launch", "hypothesis": "Launching in the UK or EU at the same time would speed growth",
     "cut_reason": "Out of scope (checkpoint 1)"},
]

sections = [
    {"id": "1", "title": "Young adults want verdicts from friends first", "tracker_label": "Demand", "exec_item_id": "1", "tree_node": "n1", "lead_slide": "L1",
     "question": "Do enough young adults want an outside verdict on their outfits, and why would they come to SNOB for it?"},
    {"id": "2", "title": "Competition among friends makes it a habit", "tracker_label": "Habit", "exec_item_id": "2", "tree_node": "n2", "lead_slide": "L2",
     "question": "Can a fit verdict become a weekly habit rather than a one-week novelty?"},
    {"id": "3", "title": "SNOB rates garments, not people", "tracker_label": "Safety", "exec_item_id": "3", "tree_node": "n3", "lead_slide": "L3",
     "question": "Can every verdict stay about clothes, not bodies, as SNOB grows?"},
    {"id": "4", "title": "Data and leagues hold the space", "tracker_label": "Position", "exec_item_id": "4", "tree_node": "n4", "lead_slide": "L4",
     "question": "Can SNOB keep outfit verdicts once big platforms notice?"},
    {"id": "5", "title": "Brands paying for verdicts is the revenue test", "tracker_label": "Money", "exec_item_id": "5", "tree_node": "n5", "lead_slide": "L5",
     "question": "How can SNOB earn without breaking its blind, clothes-only promise?"},
    {"id": "6", "title": "Campus first, national after the gates", "tracker_label": "Launch plan", "exec_item_id": "6", "lead_slide": "L6",
     "question": "What has to be true before a public launch, and how do we test it by mid-2027?"},
]

def sub(text, sid):
    return {"text": text, "slide_id": sid}

storyline = {
    "governing_thought": "Launch publicly by mid-2027 on one campus, adults-only and led by friend leagues; go national only after gates on verdict speed, habit, safety and brand revenue pass",
    "exec_summary": [
        {"id": "1", "text": "Outfit posting is a mass habit, and friends are the trusted judges: leagues must lead",
         "supports": ["L1", "1a1", "1a2", "1b1", "1b2"],
         "sub_points": [sub(f"Young people trust friends {N('trustx')} as much as influencers for style advice", "1b1")]},
        {"id": "2", "text": "Novelty fades, but competition among friends lasts, and one campus can supply fast verdicts",
         "supports": ["L2", "2a1", "2b1", "2c1"],
         "sub_points": [sub(f"Verdicts within 10 minutes need about {N('dap')} daily posters on one campus", "2c1")]},
        {"id": "3", "text": "Clothes-only verdicts are cheap to police; the real risks are rating people and age checks",
         "supports": ["L3", "3a1", "3b1", "3c1"],
         "sub_points": [sub("Texas, Utah and Louisiana already require app age checks; California follows in January 2027", "3c1")]},
        {"id": "4", "text": "Outfit apps died on revenue and platforms copy fast; SNOB's defence is jury data and leagues",
         "supports": ["L4", "4a1", "4b1"],
         "sub_points": []},
        {"id": "5", "text": f"Shop links cap near {N('cap20')} a user a year; brand-paid verdicts are the revenue line to test",
         "supports": ["L5", "5a1", "5b1"],
         "sub_points": [sub(f"Brands invested {N('ltk450')} in LTK creators in a year, so budgets for fashion content exist", "5a1")]},
        {"id": "6", "text": "Launch on one campus in spring 2027 and go national only after four gates pass",
         "supports": ["L6", "6a", "6b"],
         "sub_points": [sub("Gates: verdict speed, league habit, report handling and one paying brand", "6a")]},
    ],
    "next_steps": [
        {"action": "Ship 18+ sign-up with store age signals, the collar-down photo guide, and report and block", "owner": "Founder", "timing": "Jan\u2013Feb 2027"},
        {"action": "Pick the first campus and recruit ten founding leagues", "owner": "Founder", "timing": "Feb 2027"},
        {"action": "Sign one brand for a paid blind jury panel", "owner": "Founder", "timing": "Feb\u2013Apr 2027"},
        {"action": "Run the campus beta and review the four gates", "owner": "Founder", "timing": "Mar\u2013Apr 2027"},
        {"action": "Make the go, fix or pivot call", "owner": "Founder", "timing": "May 2027"},
    ],
}

decision_audit = {
    "constraints": [
        {"item": "Free tools and a small budget", "reflected": True, "effect": "only Vercel Pro is added, once SNOB earns anything", "slide_ids": ["5b1", "6b"]},
        {"item": "Criticism only about clothes, never bodies", "reflected": True, "effect": "slider-only verdicts, collar-down photos, no comment box", "slide_ids": ["3b1"]},
        {"item": "Age checks required even for 18+ apps in four states", "reflected": True, "effect": "store age signals built before the beta", "slide_ids": ["3c1", "L6"]},
        {"item": "App-store ban on rating real people", "reflected": True, "effect": "the prompt and photos are about the outfit only", "slide_ids": ["3b1"]},
    ],
    "alternatives": [
        {"option": "Sell blind jury verdicts to brands instead of launching a consumer app", "verdict": "combined",
         "why": "brands need a jury, and the consumer app is what supplies it; a paid brand panel becomes the money gate", "triage": "body", "slide_ids": ["5a1", "6a"]},
        {"option": "Launch nationally by mid-2027", "verdict": "rejected",
         "why": "verdicts in minutes need a dense network, and growth cannot be bought at today's install costs", "triage": "body", "slide_ids": ["2c1", "5b1"]},
        {"option": "Run SNOB as a feature or bot inside an existing platform", "verdict": "rejected",
         "why": "it gives up the jury data and leagues, the only defence against copies", "triage": "body", "slide_ids": ["4b1"]},
        {"option": "Friend leagues only, no stranger jury", "verdict": "combined",
         "why": "leagues lead, but the blind jury gives the verdict and the hook", "triage": "body", "slide_ids": ["1b1"]},
    ],
    "failure_threshold": {"driver": "ballots in the peak hour", "threshold": "below 60 ballots in the busiest hour, the median verdict takes longer than 10 minutes at 10 votes",
                          "range": "daily posters needed: 100 low, 300 base, 1,600 high", "triage": "body", "slide_ids": ["2c1", "b3"]},
    "consistency": {"headline": "Launch publicly by mid-2027 on one campus ... go national only after gates pass", "holds": True, "fix": ""},
    "cases": {"base": "about 300 daily posters on one campus give 10-minute verdicts",
              "stress": "at 20 votes, half the posts and a flat day, about 1,600 posters are needed: show an early verdict at fewer votes and add a second campus",
              "holds_in_stress": True, "slide_ids": ["2c1", "6a"]},
    "gates": [
        {"metric": "minutes from upload to verdict at peak", "threshold": "more than 10", "when": "weekly in the beta",
         "response": "early verdict at fewer votes and delay opening; never fake jurors", "slide_ids": ["6a"]},
        {"metric": "league members' DAU/MAU", "threshold": "below 40%; below 25% is a fix", "when": "end of the beta",
         "response": "fix leagues before adding campuses", "slide_ids": ["6a"]},
        {"metric": "hours to act on a report", "threshold": "more than 24", "when": "every report", "response": "pause uploads until the queue clears", "slide_ids": ["6a"]},
        {"metric": "brands paying for a jury panel", "threshold": "0 paying brands by the end of the beta", "when": "end of the beta",
         "response": "rethink revenue before any national launch", "slide_ids": ["6a"]},
    ],
}

used = set()
def refs(o):
    if isinstance(o, dict):
        if "data_ref" in o:
            used.add(o["data_ref"])
        for v in o.values():
            refs(v)
    elif isinstance(o, list):
        for v in o:
            refs(v)
refs(SL)
used |= TXT
def closure(i):
    if i in DP and "derived_from" in DP[i]:
        for x in DP[i]["derived_from"]:
            used.add(x); closure(x)
for i in list(used):
    closure(i)
dps = [DP[i] for i in DP if i in used]
srcs = sorted({d["source_id"] for d in dps} | {q["source_id"] for s in SL for q in (s.get("body", {}) or {}).get("quotes", [])} | {"s0"})

spec = {
    "spec_version": "0.1", "mode": "deck_deep",
    "meta": {"title": "Should SNOB launch?", "subtitle": "Stress test of the idea before a public launch", "company_name": "SNOB", "audience": "Founder",
             "purpose": problem["statement"], "date": ACC, "language": "en-US",
             "confidentiality": "Prepared for the founder; market numbers from public sources, SNOB economics are estimates",
             "theme": "navy", "deck_type": "client_diagnostic"},
    "storyline": storyline, "decision_audit": decision_audit, "problem": problem, "issue_tree": tree, "sections": sections,
    "slides": SL, "data_points": dps, "sources": [SRC[s] for s in srcs],
    "inputs": [{"id": "assume", "kind": "qa_answer", "label": "Team planning assumptions, shown to the founder for confirmation", "content": "20% of a day's posts in the busiest hour; one fit per poster per day; 5% of clothing purchases through SNOB links"},
               {"id": "repo", "kind": "pasted_research", "label": "SNOB repository code", "content": "Blind Jury ballot requires all ten looks (src/app/api/jury/ballot/route.ts:22); jury photos framed from the collar down (src/jury/ui/Jury.tsx:172); league order is the best-three average (src/snob/data/derive.ts:50)"},
               {"id": "cp4", "kind": "qa_answer", "label": "Choices confirmed by the founder at checkpoint 4", "content": "Accept campus-first answer; 10 jury votes per verdict at launch; verdict target 10 minutes; report target 24 hours"}],
}
OUT.write_text(json.dumps(spec, indent=1, ensure_ascii=False))
print(OUT, len(SL), "slides,", len(dps), "data points,", sum(1 for d in dps if (d.get("verified") or {}).get("result") == "match"), "verified")
