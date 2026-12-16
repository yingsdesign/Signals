import type {
  ActivityLogEntry,
  AudienceSegment,
  ConflictingSignal,
  EmergingTheme,
  Insight,
  NextResearchStep,
  OpportunityDirection,
} from "../types";
import shoeLighterImage from "../assets/images/shoe_lighter_design_1797396115415.jpg";
import shoePerformanceImage from "../assets/images/shoe_performance_feel_1797396117709.jpg";
import shoeTechnicalImage from "../assets/images/shoe_technical_minimal_1797396117161.jpg";

export const STUDY_META = {
  projectName: "Next-Gen Running Collection",
  brandScenario: "Global athletic footwear brand · Concept evaluation study",
  season: "FW27 Pre-Line",
  totalResponses: 1284,
  segmentCount: 4,
  themeCount: 6,
  conflictCount: 3,
  fieldWindow: "Nov 18 – Dec 06, 2026",
  disclaimer:
    "Fictional demo dataset created for portfolio presentation. Does not represent real MakerSights data, clients, or commercial decisions.",
};

export const AUDIENCE_SEGMENTS: AudienceSegment[] = [
  {
    id: "performance",
    name: "Performance runners",
    shortName: "Performance",
    count: 342,
    sharePct: 26.6,
    avgWeeklyMiles: 38,
    medianWtp: 175,
    positive: 164,
    neutral: 72,
    negative: 106,
    primaryDriver: "Weight-to-responsiveness & visible stability engineering",
    summary:
      "High-mileage runners training 5+ days a week. Skeptical of lifestyle-first styling and willing to pay above $165 when foam responsiveness and outsole longevity are clearly proven.",
    priorities: {
      lightweight: 78,
      cushioning: 64,
      durability: 71,
      minimalStyle: 29,
      visibleTech: 68,
      valuePrice: 28,
    },
  },
  {
    id: "everyday",
    name: "Everyday runners",
    shortName: "Everyday",
    count: 418,
    sharePct: 32.6,
    avgWeeklyMiles: 14,
    medianWtp: 140,
    positive: 234,
    neutral: 100,
    negative: 84,
    primaryDriver: "All-around cushioning, heel durability & reliable daily rotation",
    summary:
      "The largest cohort in the study. Most rotate a single pair across 3–4 weekly runs and errands, prioritizing predictable protection past 300 miles over race-day weight savings.",
    priorities: {
      lightweight: 54,
      cushioning: 81,
      durability: 76,
      minimalStyle: 49,
      visibleTech: 46,
      valuePrice: 52,
    },
  },
  {
    id: "style",
    name: "Style-conscious consumers",
    shortName: "Style-conscious",
    count: 268,
    sharePct: 20.9,
    avgWeeklyMiles: 4,
    medianWtp: 160,
    positive: 110,
    neutral: 75,
    negative: 83,
    primaryDriver: "Understated tonal silhouette & all-day walking versatility",
    summary:
      "Run occasionally but wear running footwear 5+ days weekly for commuting and travel. Strongly reject oversized heel logos, neon cages, and visibly bulky midsoles.",
    priorities: {
      lightweight: 66,
      cushioning: 58,
      durability: 42,
      minimalStyle: 74,
      visibleTech: 24,
      valuePrice: 36,
    },
  },
  {
    id: "beginner",
    name: "Beginner runners",
    shortName: "Beginner",
    count: 256,
    sharePct: 19.9,
    avgWeeklyMiles: 6,
    medianWtp: 115,
    positive: 156,
    neutral: 59,
    negative: 41,
    primaryDriver: "Forgiving step-in feel, clear guidance & accessible entry price",
    summary:
      "Recently started running or preparing for a first 5K/10K. Easily overwhelmed by proprietary foam jargon and hesitate sharply when retail price crosses $125 without clear durability proof.",
    priorities: {
      lightweight: 41,
      cushioning: 74,
      durability: 61,
      minimalStyle: 46,
      visibleTech: 35,
      valuePrice: 79,
    },
  },
];

export const SEGMENT_MAP = Object.fromEntries(
  AUDIENCE_SEGMENTS.map((s) => [s.id, s])
) as Record<AudienceSegment["id"], AudienceSegment>;

export const EMERGING_THEMES: EmergingTheme[] = [
  {
    id: "theme-comfort",
    title: "Fragmented comfort expectations",
    mentions: 684,
    shareOfStudyPct: 53.3,
    isConflicting: true,
    linkedInsightId: "ins-comfort",
    summary:
      "More than half of all respondents cited “comfort” as their decisive factor, yet open-text analysis reveals three competing definitions: featherweight freedom, plush step-in softness, and late-mile structural stability.",
    keyTension:
      "Optimizing solely for plush softness satisfies beginners and some everyday runners, but triggers instability complaints among high-mileage performance testers.",
    segmentMentions: { performance: 186, everyday: 242, style: 118, beginner: 138 },
    sentiment: { positivePct: 49, neutralPct: 24, negativePct: 27 },
    quotes: [
      {
        id: "q-tc-1",
        respondentCode: "R-0412",
        segmentId: "performance",
        segmentLabel: "Performance runner",
        weeklyContext: "42 mi/wk",
        sentiment: "negative",
        text: "When brands say comfortable, I worry they mean mushy. At mile ten, comfort means a light shoe that disappears and does not let my arch collapse.",
      },
      {
        id: "q-tc-2",
        respondentCode: "R-0887",
        segmentId: "everyday",
        segmentLabel: "Everyday runner",
        weeklyContext: "15 mi/wk",
        sentiment: "positive",
        text: "My knees tell me within a week if the cushion works. I want soft impact on concrete and enough heel support that my ankles feel steady.",
      },
      {
        id: "q-tc-3",
        respondentCode: "R-1104",
        segmentId: "beginner",
        segmentLabel: "Beginner runner",
        weeklyContext: "5 mi/wk",
        sentiment: "positive",
        text: "If it feels like a pillow the second I slip it on in the store, I trust it. I do not want a shoe that needs a two-week break-in.",
      },
    ],
  },
  {
    id: "theme-style",
    title: "Minimalist vs. technical silhouette",
    mentions: 519,
    shareOfStudyPct: 40.4,
    isConflicting: true,
    linkedInsightId: "ins-style",
    summary:
      "Visual concept reactions split sharply along functional vs. lifestyle identity. Exposed plates, contrast heel clips, and aggressive sculpting polarize the audience.",
    keyTension:
      "Visible technical features raise perceived credibility with performance buyers while directly lowering purchase intent among style-conscious consumers.",
    segmentMentions: { performance: 148, everyday: 124, style: 194, beginner: 53 },
    sentiment: { positivePct: 44, neutralPct: 21, negativePct: 35 },
    quotes: [
      {
        id: "q-ts-1",
        respondentCode: "R-0219",
        segmentId: "style",
        segmentLabel: "Style-conscious",
        weeklyContext: "4 mi/wk · daily wear",
        sentiment: "negative",
        text: "If I cannot wear it with relaxed trousers to coffee after a run, it stays on the rack. The exposed plastic heel frame feels overly tactical.",
      },
      {
        id: "q-ts-2",
        respondentCode: "R-0651",
        segmentId: "performance",
        segmentLabel: "Performance runner",
        weeklyContext: "36 mi/wk",
        sentiment: "positive",
        text: "I actually like seeing the stability geometry and dual-density layers. When a running shoe looks completely plain, it looks like a fashion sneaker with weak foam.",
      },
      {
        id: "q-ts-3",
        respondentCode: "R-0934",
        segmentId: "everyday",
        segmentLabel: "Everyday runner",
        weeklyContext: "12 mi/wk",
        sentiment: "neutral",
        text: "Clean lines are great, as long as it still reads as a real running shoe and not a flat knit slip-on.",
      },
    ],
  },
  {
    id: "theme-price",
    title: "Price-to-benefit justification",
    mentions: 492,
    shareOfStudyPct: 38.3,
    isConflicting: true,
    linkedInsightId: "ins-price",
    summary:
      "Stated willingness to pay spans $60 between median Beginner ($115) and Performance ($175) respondents. Resistance drops markedly when respondents understand longevity or dual-use value.",
    keyTension:
      "A single $160+ flagship risks alienating beginners, yet discounting or stripping down materials risks eroding credibility with experienced runners.",
    segmentMentions: { performance: 112, everyday: 158, style: 84, beginner: 138 },
    sentiment: { positivePct: 41, neutralPct: 29, negativePct: 30 },
    quotes: [
      {
        id: "q-tp-1",
        respondentCode: "R-1203",
        segmentId: "beginner",
        segmentLabel: "Beginner runner",
        weeklyContext: "6 mi/wk",
        sentiment: "negative",
        text: "I am not even sure I will stick with running past spring. Spending $165 on my first serious pair feels risky without knowing why it beats a $110 shoe.",
      },
      {
        id: "q-tp-2",
        respondentCode: "R-0309",
        segmentId: "performance",
        segmentLabel: "Performance runner",
        weeklyContext: "44 mi/wk",
        sentiment: "positive",
        text: "I gladly pay $175 if the foam stays lively past 350 miles. Cheap shoes that flatten at 150 miles cost me more per mile.",
      },
      {
        id: "q-tp-3",
        respondentCode: "R-0745",
        segmentId: "style",
        segmentLabel: "Style-conscious",
        weeklyContext: "3 mi/wk · daily wear",
        sentiment: "neutral",
        text: "I will spend $160 on one clean pair I can pack for a work trip and actually run in—because it replaces two pairs.",
      },
    ],
  },
  {
    id: "theme-durability",
    title: "Long-wear durability & outsole life",
    mentions: 438,
    shareOfStudyPct: 34.1,
    isConflicting: false,
    linkedInsightId: "ins-comfort",
    summary:
      "Everyday and performance runners frequently raised concern about exposed soft foam wearing down prematurely at the lateral heel and translucent mesh tearing after damp weather.",
    keyTension:
      "High-coverage rubber adds weight, directly trading off against the ultralight silhouette favored in concept ratings.",
    segmentMentions: { performance: 134, everyday: 189, style: 48, beginner: 67 },
    sentiment: { positivePct: 38, neutralPct: 31, negativePct: 31 },
    quotes: [
      {
        id: "q-td-1",
        respondentCode: "R-0520",
        segmentId: "everyday",
        segmentLabel: "Everyday runner",
        weeklyContext: "18 mi/wk",
        sentiment: "negative",
        text: "My last ultralight pair felt incredible on day one and shed half its heel tread in four months. I need real rubber where I strike.",
      },
      {
        id: "q-td-2",
        respondentCode: "R-0174",
        segmentId: "performance",
        segmentLabel: "Performance runner",
        weeklyContext: "34 mi/wk",
        sentiment: "neutral",
        text: "Exposed foam saves maybe 20 grams, which I appreciate on tempo days, not on gravel park loops.",
      },
    ],
  },
  {
    id: "theme-versatility",
    title: "Day-to-run wardrobe versatility",
    mentions: 376,
    shareOfStudyPct: 29.3,
    isConflicting: false,
    linkedInsightId: "ins-style",
    summary:
      "Roughly three in ten respondents evaluate whether a running shoe can transition smoothly across travel, errands, and light workouts—most acutely in the Style-conscious and Everyday cohorts.",
    keyTension:
      "Breathable open mesh keeps feet cool during tempo runs but shows dark socks and feels fragile for daily commuting.",
    segmentMentions: { performance: 42, everyday: 129, style: 151, beginner: 54 },
    sentiment: { positivePct: 62, neutralPct: 22, negativePct: 16 },
    quotes: [
      {
        id: "q-tv-1",
        respondentCode: "R-0618",
        segmentId: "style",
        segmentLabel: "Style-conscious",
        weeklyContext: "5 mi/wk · daily wear",
        sentiment: "positive",
        text: "A tonal knit that hides my sock color and pairs with monochrome outfits is an instant yes for travel.",
      },
      {
        id: "q-tv-2",
        respondentCode: "R-1022",
        segmentId: "everyday",
        segmentLabel: "Everyday runner",
        weeklyContext: "11 mi/wk",
        sentiment: "positive",
        text: "Being able to walk the dog, run a 5K, and grab groceries in one understated shoe matters way more to me than shaving five seconds off a mile.",
      },
    ],
  },
  {
    id: "theme-onboarding",
    title: "Onboarding guidance & foam jargon",
    mentions: 289,
    shareOfStudyPct: 22.5,
    isConflicting: false,
    linkedInsightId: "ins-price",
    summary:
      "Beginners and casual everyday runners expressed friction with abstract marketing labels (e.g. supercritical polymers, drop millimeters) when trying to judge which model suits their stride.",
    keyTension:
      "Stripping away technical specs helps beginners decide faster, while performance runners specifically check stack height, weight, and foam compound before buying.",
    segmentMentions: { performance: 31, everyday: 88, style: 49, beginner: 121 },
    sentiment: { positivePct: 35, neutralPct: 37, negativePct: 28 },
    quotes: [
      {
        id: "q-to-1",
        respondentCode: "R-1158",
        segmentId: "beginner",
        segmentLabel: "Beginner runner",
        weeklyContext: "4 mi/wk",
        sentiment: "negative",
        text: "Tell me in plain English: is this for easy neighborhood jogs or racing? Every product page sounds like a chemistry textbook.",
      },
      {
        id: "q-to-2",
        respondentCode: "R-0812",
        segmentId: "everyday",
        segmentLabel: "Everyday runner",
        weeklyContext: "13 mi/wk",
        sentiment: "neutral",
        text: "A simple wear-life estimate and feel guide—firm vs. bouncy vs. plush—would make me far more confident buying online.",
      },
    ],
  },
];

export const CONFLICTING_SIGNALS: ConflictingSignal[] = [
  {
    id: "conf-weight-durability",
    title: "Lightweight agility vs. structured durability",
    poleA: {
      label: "Featherweight & effortless",
      segments: "Performance (78%) · Style-conscious (66%)",
      shareNote: "Prioritize low weight & responsive feel",
    },
    poleB: {
      label: "Cushioned & built to last",
      segments: "Everyday (76%) · Performance (71%)",
      shareNote: "Expect high-coverage rubber & 300+ mi life",
    },
    summary:
      "Even within Performance runners, low weight and outsole durability collide—signaling that a single foam/rubber balance may satisfy neither extreme without clear trade-off framing.",
    linkedInsightId: "ins-comfort",
  },
  {
    id: "conf-minimal-tech",
    title: "Minimalist styling vs. visible tech cues",
    poleA: {
      label: "Understated & tonal",
      segments: "Style-conscious (74%)",
      shareNote: "Prefer concealed performance & clean lines",
    },
    poleB: {
      label: "Visible technical geometry",
      segments: "Performance (68%)",
      shareNote: "Treat exposed layers as proof of capability",
    },
    summary:
      "A 50-point gap separates Style-conscious and Performance preferences on visible hardware. Everyday runners split nearly down the middle (49% vs. 46%).",
    linkedInsightId: "ins-style",
  },
  {
    id: "conf-price-ceiling",
    title: "Premium value tolerance vs. entry price ceiling",
    poleA: {
      label: "Justified premium ($160–$175)",
      segments: "Performance ($175) · Style-conscious ($160)",
      shareNote: "Median stated WTP when benefit is clear",
    },
    poleB: {
      label: "Accessible threshold (≤ $125)",
      segments: "Beginner ($115) · Everyday ($140)",
      shareNote: "Sharp drop-off above entry tier",
    },
    summary:
      "A $60 median willingness-to-pay spread suggests positioning a single SKU across all four cohorts requires careful messaging—or confirming whether Beginners are the wrong primary buyer.",
    linkedInsightId: "ins-price",
  },
];

export const INITIAL_INSIGHTS: Insight[] = [
  {
    id: "ins-comfort",
    code: "INS-01",
    title: "Comfort is not one thing",
    originalTitle: "Comfort is not one thing",
    explanation:
      "Consumers use the word “comfort” to describe three distinct needs: lightweight movement, plush step-in cushioning, and long-wear structural support.",
    originalExplanation:
      "Consumers use the word “comfort” to describe three distinct needs: lightweight movement, plush step-in cushioning, and long-wear structural support.",
    observedEvidence:
      "Across 684 responses referencing comfort (53.3% of the 1,284-person study), Everyday runners (81%) and Beginners (74%) paired comfort with cushioning and immediate softness, while Performance runners (78%) paired it with low weight and late-mile arch stability. Separately, 438 mentions raised concern about soft midsoles wearing down prematurely.",
    aiInterpretation:
      "Treating comfort as a single design brief or headline claim masks a core product trade-off. Respondents are not agreeing on a single underfoot recipe—they are borrowing the same everyday word to ask for opposite mechanical qualities.",
    hypothesis:
      "If the collection names and tests one primary comfort promise per silhouette (rather than claiming universal comfort), concept preference clarity should rise across wear-test cohorts—especially between Everyday and Performance runners.",
    supportingMetrics: [
      { label: "Comfort mentions", value: "684", note: "53.3% of all responses" },
      { label: "Everyday cushioning rank", value: "81%", note: "Top-2 priority share" },
      { label: "Performance weight rank", value: "78%", note: "Top-2 priority share" },
    ],
    relevantSegments: ["performance", "everyday", "beginner"],
    confidenceTier: "Strong directional signal",
    confidenceRationale:
      "High response volume (684 mentions) and consistent language patterns across all four segments. Still grounded in concept/survey text rather than physical wear trials.",
    limitations:
      "Findings reflect stated semantic associations with the word “comfort” in a digital survey, without blind physical wear-testing to measure actual underfoot softness, heel lockdown, or 300-mile outsole abrasion.",
    businessImplication:
      "Avoid positioning one “does-everything comfortable” hero shoe without specifying underfoot feel. Align cushioning density, outsole coverage, and retail messaging around one clear primary comfort job.",
    recommendedValidation:
      "Run a 6-week blind wear trial (n = 48 Performance + Everyday runners) measuring step-in comfort vs. mile-10 arch stability and lateral heel rubber wear.",
    aiReasoningSummary:
      "Clustered co-occurring modifiers next to “comfort” and “comfortable” across open-text answers. Found low lexical overlap between Performance responses (“light”, “snappy”, “disappears”, “stable”) and Beginner/Everyday responses (“pillow”, “soft”, “knees”, “step-in”), then cross-checked against durability complaints (438 mentions).",
    supportingQuotes: [
      {
        id: "iq-c-1",
        respondentCode: "R-0412",
        segmentId: "performance",
        segmentLabel: "Performance runner",
        weeklyContext: "42 mi/wk",
        sentiment: "negative",
        stance: "supporting",
        text: "When brands say comfortable, I worry they mean mushy. At mile ten, comfort means a light shoe that disappears and does not let my arch collapse.",
      },
      {
        id: "iq-c-2",
        respondentCode: "R-0887",
        segmentId: "everyday",
        segmentLabel: "Everyday runner",
        weeklyContext: "15 mi/wk",
        sentiment: "positive",
        stance: "supporting",
        text: "My knees tell me within a week if the cushion works. I want soft impact on concrete and enough heel support that my ankles feel steady.",
      },
      {
        id: "iq-c-3",
        respondentCode: "R-1104",
        segmentId: "beginner",
        segmentLabel: "Beginner runner",
        weeklyContext: "5 mi/wk",
        sentiment: "positive",
        stance: "supporting",
        text: "If it feels like a pillow the second I slip it on in the store, I trust it. I do not want a shoe that needs a two-week break-in.",
      },
    ],
    contradictingQuotes: [
      {
        id: "iq-c-4",
        respondentCode: "R-0398",
        segmentId: "performance",
        segmentLabel: "Performance runner",
        weeklyContext: "32 mi/wk",
        sentiment: "positive",
        stance: "contradicting",
        text: "My favorite recovery trainer right now is both under 235 grams and plush—modern foams mean I no longer feel forced to pick only one.",
      },
    ],
    status: "pending",
    provenance: "ai_generated",
    editHistory: [],
    lastUpdatedAt: "Dec 06, 09:14",
  },
  {
    id: "ins-style",
    code: "INS-02",
    title: "Style signals are split",
    originalTitle: "Style signals are split",
    explanation:
      "Younger style-conscious consumers prefer understated silhouettes they can wear beyond a run, while performance-oriented consumers respond to visible technical design.",
    originalExplanation:
      "Younger style-conscious consumers prefer understated silhouettes they can wear beyond a run, while performance-oriented consumers respond to visible technical design.",
    observedEvidence:
      "In visual reaction ratings (519 open-text mentions), 74% of Style-conscious respondents ranked minimal styling as a top-2 priority versus only 24% favoring visible tech cues. Conversely, 68% of Performance runners favored visible technical features versus 29% choosing minimal styling. Everyday runners split nearly evenly (49% minimal vs. 46% visible tech).",
    aiInterpretation:
      "Visual cues are acting as a trust shortcut in opposite directions. For Performance buyers, exposed plates and layered midsoles signal engineered reliability; for Style-conscious buyers, those same cues signal single-purpose athletic gear that clashes with everyday wardrobes.",
    hypothesis:
      "A restrained, tonal silhouette with subtle, integrated performance detailing (and technical proof communicated through colorway/material storytelling) may retain Everyday and Style-conscious appeal without completely disqualifying Performance runners—pending side-by-side concept testing.",
    supportingMetrics: [
      { label: "Style theme mentions", value: "519", note: "40.4% of all responses" },
      { label: "Style-conscious minimal", value: "74%", note: "vs. 24% visible tech" },
      { label: "Performance visible tech", value: "68%", note: "vs. 29% minimal" },
    ],
    relevantSegments: ["style", "performance", "everyday"],
    confidenceTier: "Moderate polarized signal",
    confidenceRationale:
      "Strong internal agreement at both poles, creating a clear 44–50 point gap. However, the largest cohort (Everyday runners, n = 418) sits squarely in the middle and reactions were captured on static concept renders.",
    limitations:
      "Concept reactions relied on static side-profile renders with high-contrast accent clips; respondents were not shown monochrome tonal hardware variants or 360-degree on-foot lifestyle styling.",
    businessImplication:
      "Visual compromise risks looking generic to both poles. Decide whether the hero SKU targets the technical cred pole or the versatile minimal pole, and use targeted colorway stories rather than over-decorating a single upper.",
    recommendedValidation:
      "Field a monadic quantitative concept & colorway test (n ≈ 600) pitting matte tonal technical hardware against bright contrast overlays across Everyday and Style-conscious panels.",
    aiReasoningSummary:
      "Compared top-2 attribute rankings and sentiment polarity across the 4 cohorts on silhouette-related comments (519 mentions) and paired them with the 376 day-to-run versatility comments. Note: the phrase “younger” reflects sample skew in the Style-conscious cohort and deserves human verification before generalizing.",
    supportingQuotes: [
      {
        id: "iq-s-1",
        respondentCode: "R-0219",
        segmentId: "style",
        segmentLabel: "Style-conscious",
        weeklyContext: "4 mi/wk · daily wear",
        sentiment: "negative",
        stance: "supporting",
        text: "If I cannot wear it with relaxed trousers to coffee after a run, it stays on the rack. The exposed plastic heel frame feels overly tactical.",
      },
      {
        id: "iq-s-2",
        respondentCode: "R-0651",
        segmentId: "performance",
        segmentLabel: "Performance runner",
        weeklyContext: "36 mi/wk",
        sentiment: "positive",
        stance: "supporting",
        text: "I actually like seeing the stability geometry and dual-density layers. When a running shoe looks completely plain, it looks like a fashion sneaker with weak foam.",
      },
    ],
    contradictingQuotes: [
      {
        id: "iq-s-3",
        respondentCode: "R-0772",
        segmentId: "style",
        segmentLabel: "Style-conscious",
        weeklyContext: "6 mi/wk · daily wear",
        sentiment: "positive",
        stance: "contradicting",
        text: "Wait—if the heel clip and sculpted sole are done in all-bone or matte charcoal, I actually like the technical look. It is the bright neon accents that turn me off.",
      },
    ],
    status: "pending",
    provenance: "ai_generated",
    editHistory: [],
    lastUpdatedAt: "Dec 06, 09:14",
  },
  {
    id: "ins-price",
    code: "INS-03",
    title: "Price is a trade-off, not a barrier",
    originalTitle: "Price is a trade-off, not a barrier",
    explanation:
      "Some consumers accept a higher price when performance or versatility benefits are clearly explained, while beginners remain sharply more price-sensitive.",
    originalExplanation:
      "Some consumers accept a higher price when performance or versatility benefits are clearly explained, while beginners remain sharply more price-sensitive.",
    observedEvidence:
      "Median stated willingness to pay reaches $175 for Performance runners and $160 for Style-conscious consumers, drops to $140 for Everyday runners, and falls to $115 for Beginners (where 79% rank value/price in their top 2 priorities). Meanwhile, 289 mentions noted confusion around proprietary foam jargon when trying to compare price tiers.",
    aiInterpretation:
      "Price pushback in the upper tiers is frequently an explanation gap rather than strict budget refusal—Performance buyers think in cost-per-mile and Style-conscious buyers think in outfits-replaced. Beginners, however, face genuine commitment uncertainty and treat $125+ as a hard friction line.",
    hypothesis:
      "Replacing jargon with plain-language wear-life and use-case framing could defend a $145–$160 midpoint for Everyday and Style-conscious buyers, though Beginners likely still require a dedicated entry-tier offering rather than stronger copy alone.",
    supportingMetrics: [
      { label: "Price theme mentions", value: "492", note: "38.3% of all responses" },
      { label: "Median WTP spread", value: "$60", note: "$115 Beginner vs. $175 Perf." },
      { label: "Beginner price priority", value: "79%", note: "Top-2 priority share" },
    ],
    relevantSegments: ["beginner", "everyday", "performance", "style"],
    confidenceTier: "Emerging hypothesis",
    confidenceRationale:
      "Built on 492 stated-preference comments and self-reported willingness to pay. Stated WTP reliably overstates actual purchase conversion unless tested in a realistic choice or Van Westendorp study.",
    limitations:
      "Self-reported median willingness-to-pay ($115–$175) consistently inflates real checkout elasticity and omits promotional discounting behavior (such as Everyday runners waiting for 25% seasonal sales).",
    businessImplication:
      "Do not cut material quality purely to hit $115 across the entire line. Instead, test plain-language benefit architecture at $140–$160 and explicitly decide whether Beginners belong in a separate take-down SKU.",
    recommendedValidation:
      "Execute a Gabor-Granger or discrete choice pricing study across $125, $140, $155, and $170 with and without plain-language 350-mile durability claims.",
    aiReasoningSummary:
      "Cross-tabulated stated median WTP across the four segments against the 492 price mentions and 289 onboarding/jargon mentions. Noted that negative price comments from Performance runners usually referenced durability disappointment, whereas Beginner comments referenced uncertainty about sticking with running.",
    supportingQuotes: [
      {
        id: "iq-p-1",
        respondentCode: "R-0309",
        segmentId: "performance",
        segmentLabel: "Performance runner",
        weeklyContext: "44 mi/wk",
        sentiment: "positive",
        stance: "supporting",
        text: "I gladly pay $175 if the foam stays lively past 350 miles. Cheap shoes that flatten at 150 miles cost me more per mile.",
      },
      {
        id: "iq-p-2",
        respondentCode: "R-1203",
        segmentId: "beginner",
        segmentLabel: "Beginner runner",
        weeklyContext: "6 mi/wk",
        sentiment: "negative",
        stance: "supporting",
        text: "I am not even sure I will stick with running past spring. Spending $165 on my first serious pair feels risky without knowing why it beats a $110 shoe.",
      },
    ],
    contradictingQuotes: [
      {
        id: "iq-p-3",
        respondentCode: "R-0905",
        segmentId: "everyday",
        segmentLabel: "Everyday runner",
        weeklyContext: "16 mi/wk",
        sentiment: "negative",
        stance: "contradicting",
        text: "I completely understand why newer foams cost more—I just still wait for a 25% seasonal sale before buying anything over $140.",
      },
    ],
    status: "pending",
    provenance: "ai_generated",
    editHistory: [],
    lastUpdatedAt: "Dec 06, 09:14",
  },
];

export const OPPORTUNITIES: OpportunityDirection[] = [
  {
    id: "lighter",
    letter: "A",
    title: "Lighter by design",
    focus: "Lightweight materials and effortless movement.",
    imageUrl: shoeLighterImage,
    imageAlt:
      "Studio side-profile prototype of an ultralight warm off-white mesh running shoe with a thin chartreuse midsole stripe on a limestone plinth",
    targetPriceBand: "$145–$160",
    targetWeight: "~215 g (M9)",
    targetAudience: "Performance runners & weight-conscious everyday runners",
    primarySegments: ["performance", "everyday"],
    consumerNeed:
      "A nimble, disappearing-on-foot trainer that removes visual and physical bulk during tempo sessions and brisk daily miles.",
    supportingInsightIds: ["ins-comfort", "ins-price"],
    productDirection:
      "Translucent engineered monofilament upper paired with a lower-profile responsive foam midsole and zoned outsole rubber to trim unnecessary mass. Subtle restrained chartreuse accent line preserves kinetic clarity without heavy overlays.",
    keyTradeOffs: [
      "Reduced outsole rubber coverage heightens durability concerns raised by 76% of Everyday runners.",
      "Translucent mesh limits cold-weather commuting and shows dark socks for casual wear.",
      "Lower step-in plushness may underwhelm Beginner runners during first try-on.",
    ],
    openQuestions: [
      "Does zoned heel rubber survive 300+ miles for average heel-striking Everyday runners?",
      "Will translucent mesh depress appeal among travel-focused Style-conscious buyers?",
      "Is $150–$160 defensible if durability perception is lower than thicker-soled rivals?",
    ],
    validationHypothesis:
      "If zoned high-abrasion heel rubber is proven durable in a 6-week wear test, Performance and faster Everyday runners will trade modest plushness for sub-220 g responsiveness.",
    comparisonSpecs: {
      weightGrams: 215,
      midpointPriceUsd: 152,
      performanceFitPct: 78,
      everydayFitPct: 54,
      styleFitPct: 66,
      beginnerFitPct: 41,
    },
    matrix: {
      targetAudience: "Performance runners (26.6%) & weight-conscious Everyday runners",
      consumerAppeal: "High kinetic appeal with speed-focused buyers; lower casual allure",
      comfort: "Featherweight & effortless; firmer responsive step-in rather than pillow softness",
      performance: "Fast turnover & nimble tempo feel; zoned heel rubber needs wear proof",
      priceSensitivity: "$145–$160 ($30–$45 above Beginner $115 WTP; well below Perf. $175)",
      weight: "~215 g (M9) — lightest concept (-27 g vs. Direction C, -63 g vs. Direction B)",
      productDifferentiation: "Translucent engineered monofilament upper with kinetic midsole line",
      evidenceStrength: "Strong on lightness priority (78% Perf); physical durability remains untested",
      risks: "Exposed heel foam & translucent mesh trigger 438-mention durability anxiety",
      unresolvedQuestions: "Can zoned rubber survive 300+ miles for heel-striking Everyday runners?",
    },
  },
  {
    id: "performance",
    letter: "B",
    title: "Performance you can feel",
    focus: "Cushioning, support, and long-distance comfort.",
    imageUrl: shoePerformanceImage,
    imageAlt:
      "Studio side-profile prototype of a structured charcoal and sage cushioned running shoe with a sculpted cream midsole and muted orange heel clip",
    targetPriceBand: "$165–$180",
    targetWeight: "~278 g (M9)",
    targetAudience: "High-mileage Everyday runners & structured Performance runners",
    primarySegments: ["everyday", "performance"],
    consumerNeed:
      "Dependable impact protection, visible heel stability, and long-term durability that earns trust over hundreds of road miles.",
    supportingInsightIds: ["ins-comfort", "ins-style", "ins-price"],
    productDirection:
      "Structured engineered knit upper over a layered dual-density midsole with exposed geometric stability framing and full-contact rubber tread. Clear visual engineering cues anchor the higher price tier.",
    keyTradeOffs: [
      "Higher weight (~278 g) creates tension with the 78% of Performance runners prioritizing lightness.",
      "Exposed stability hardware alienates the Style-conscious cohort (74% minimal preference).",
      "$165–$180 retail band sits $50+ above the Beginner median threshold.",
    ],
    openQuestions: [
      "Do Everyday runners view $165+ as justified by durability, or wait for promotional markdowns?",
      "Would a monochrome colorway reduce the visual resistance from Style-conscious consumers?",
      "Does exposed geometry attract or intimidate returning Beginner runners?",
    ],
    validationHypothesis:
      "Pairing visible dual-density stability with a plain-language 350-mile durability story will hold strong purchase intent at $165–$175 among Everyday and Performance runners.",
    comparisonSpecs: {
      weightGrams: 278,
      midpointPriceUsd: 172,
      performanceFitPct: 68,
      everydayFitPct: 81,
      styleFitPct: 24,
      beginnerFitPct: 74,
    },
    matrix: {
      targetAudience: "Everyday daily trainers (32.6%) & mileage-focused Performance runners (26.6%)",
      consumerAppeal: "Strong functional trust among runners; rejected by 74% of Style-conscious cohort",
      comfort: "Plush concrete impact protection (81% Everyday priority) & late-mile heel stability",
      performance: "High structural reliability & 300+ mi outsole coverage; heavier tempo turnover",
      priceSensitivity: "$165–$180 (matches Perf. $175 WTP; +$32 over Everyday $140 & +$57 over Beg.)",
      weight: "~278 g (M9) — heaviest stability build (+63 g vs. Direction A)",
      productDifferentiation: "Visible dual-density midsole layers & external geometric heel frame",
      evidenceStrength: "Backed by Everyday cushioning (81%) & durability (76%); Style polarization high",
      risks: "Exposed hardware alienates style crossover; buyers above $140 often wait for 25% sales",
      unresolvedQuestions: "Will monochrome finishes soften Style-conscious pushback on the heel frame?",
    },
  },
  {
    id: "technical",
    letter: "C",
    title: "Technical, not tactical",
    focus: "Minimalist styling with subtle performance details.",
    imageUrl: shoeTechnicalImage,
    imageAlt:
      "Studio side-profile prototype of a minimalist bone-white seamless knit running shoe with a clean tonal sculpted midsole and dark rubber tread",
    targetPriceBand: "$140–$155",
    targetWeight: "~242 g (M9)",
    targetAudience: "Everyday runners & Style-conscious consumers (secondary: Beginners)",
    primarySegments: ["everyday", "style"],
    consumerNeed:
      "One balanced, genuinely run-capable shoe that avoids aggressive visual hardware and transitions effortlessly from daily miles to travel and work.",
    supportingInsightIds: ["ins-style", "ins-comfort", "ins-price"],
    productDirection:
      "Seamless matte ripstop knit in refined tonal palettes over a concealed, balanced-cushion sculpted midsole and full matte rubber outsole. Technical credibility lives in the underfoot ride, hidden internal heel counter, and clear product storytelling—not loud exterior overlays.",
    keyTradeOffs: [
      "Risks looking “too lifestyle” to dedicated Performance runners who equate visible hardware with capability.",
      "Balanced ~242 g weight and mid-plush cushion sit between extremes rather than winning any single lab spec.",
      "Requires sharper editorial storytelling to justify $140–$155 over plain lifestyle sneakers.",
    ],
    openQuestions: [
      "Can concealed performance tech hold credibility with Everyday runners once they see cut-away diagrams and wear-test data?",
      "Does replacing two shoes (run + travel) sustainably unlock $145–$155 willingness to pay?",
      "Could a dedicated entry-level colorway or take-down model later address Beginners below $120?",
    ],
    validationHypothesis:
      "When presented alongside transparent ride and durability specs, an understated tonal silhouette can unify Everyday (33%) and Style-conscious (21%) demand at $145–$155 without losing functional trust.",
    comparisonSpecs: {
      weightGrams: 242,
      midpointPriceUsd: 148,
      performanceFitPct: 48,
      everydayFitPct: 70,
      styleFitPct: 74,
      beginnerFitPct: 58,
    },
    matrix: {
      targetAudience: "Everyday (32.6%) + Style-conscious (20.9%) crossover (53.5% combined study)",
      consumerAppeal: "Widest multi-context appeal: 74% Style minimal fit + 62% positive versatility",
      comfort: "Balanced all-day cushion & smooth transition from 5K runs to 8-hour standing/travel",
      performance: "Concealed internal heel counter & full rubber tread; less specialized for racing",
      priceSensitivity: "$140–$155 (sits squarely between Everyday $140 & Style-conscious $160 median WTP)",
      weight: "~242 g (M9) — balanced middle ground (+27 g vs. Dir. A, -36 g vs. Dir. B)",
      productDifferentiation: "Architectural tonal ripstop knit with concealed structural engineering",
      evidenceStrength: "Strongest multi-segment overlap; relies on proving performance credibility blindly",
      risks: "May read as a lifestyle sneaker to 68% of Performance runners without cut-away proof",
      unresolvedQuestions: "Does plain-language wear-life proof convert Everyday runners at $148–$155?",
    },
  },
];

export interface MatrixDimension {
  key: keyof OpportunityDirection["matrix"];
  label: string;
  group: "fit" | "product" | "commercial";
  note: string;
}

export const MATRIX_DIMENSIONS: MatrixDimension[] = [
  {
    key: "targetAudience",
    label: "Target audience",
    group: "fit",
    note: "Primary buyer segments and combined study share addressed without heavy repositioning.",
  },
  {
    key: "consumerAppeal",
    label: "Consumer appeal",
    group: "fit",
    note: "How strongly the concept resonates emotionally and functionally across segments.",
  },
  {
    key: "comfort",
    label: "Comfort",
    group: "product",
    note: "How the concept resolves Insight 01 (lightweight vs. plush vs. structured stability).",
  },
  {
    key: "performance",
    label: "Performance",
    group: "product",
    note: "Dynamic running ride capability, turnover, and long-mile outsole reliability.",
  },
  {
    key: "priceSensitivity",
    label: "Price sensitivity",
    group: "commercial",
    note: "Target price alignment against stated segment median willingness to pay (Insight 03).",
  },
  {
    key: "weight",
    label: "Weight",
    group: "product",
    note: "Target sample mass in grams (M9) relative to the 78% Performance lightweight priority.",
  },
  {
    key: "productDifferentiation",
    label: "Product differentiation",
    group: "product",
    note: "Distinct architectural and material cue that separates the concept in the market.",
  },
  {
    key: "evidenceStrength",
    label: "Evidence strength",
    group: "commercial",
    note: "Confidence and coverage of supporting study signals vs. open assumptions.",
  },
  {
    key: "risks",
    label: "Risks",
    group: "commercial",
    note: "Primary commercial, perception, or durability downside documented in the dataset.",
  },
  {
    key: "unresolvedQuestions",
    label: "Unresolved questions",
    group: "fit",
    note: "Specific unknowns requiring monadic colorway, price-choice, or physical wear trials.",
  },
];

export const INITIAL_ACTIVITY_LOG: ActivityLogEntry[] = [
  {
    id: "act-init-1",
    timestamp: "Dec 06, 09:12",
    actor: "AI synthesis",
    kind: "generated",
    title: "Ingested fictional study dataset",
    detail: "Grouped 1,284 responses across 4 audience segments into 6 emerging themes and 3 conflicting signals.",
  },
  {
    id: "act-init-2",
    timestamp: "Dec 06, 09:14",
    actor: "AI synthesis",
    kind: "generated",
    title: "Generated draft insight: Comfort is not one thing",
    detail: "Tagged as strong directional signal (684 mentions). Awaiting human review before advancing.",
    insightId: "ins-comfort",
  },
  {
    id: "act-init-3",
    timestamp: "Dec 06, 09:14",
    actor: "AI synthesis",
    kind: "generated",
    title: "Generated draft insight: Style signals are split",
    detail: "Tagged as moderate polarized signal (519 mentions). Flagged static-render limitation in rationale.",
    insightId: "ins-style",
  },
  {
    id: "act-init-4",
    timestamp: "Dec 06, 09:14",
    actor: "AI synthesis",
    kind: "generated",
    title: "Generated draft insight: Price is a trade-off, not a barrier",
    detail: "Tagged as emerging hypothesis (492 mentions). Requires choice-based pricing verification.",
    insightId: "ins-price",
  },
];

export const INITIAL_NEXT_STEPS: NextResearchStep[] = [
  {
    id: "step-1",
    phase: "Weeks 1–2",
    title: "Run monadic concept & colorway test",
    method: "Quantitative MakerSights-style preference test contrasting tonal vs. contrast technical colorways across realistic 3/4 angles.",
    sampleNote: "n ≈ 600 balanced across Everyday, Style-conscious, and Performance",
    completed: false,
  },
  {
    id: "step-2",
    phase: "Weeks 2–3",
    title: "Validate price elasticity with plain-language framing",
    method: "Gabor-Granger or discrete choice experiment testing $125, $140, $155, and $170 with and without durability / wear-life claims.",
    sampleNote: "Include dedicated Beginner read to decide on separate entry SKU",
    completed: false,
  },
  {
    id: "step-3",
    phase: "Weeks 3–8",
    title: "Conduct blind physical wear trial",
    method: "Unbranded prototypes worn over 100–150 miles to measure step-in feel, late-mile stability, and heel outsole abrasion.",
    sampleNote: "n = 48 runners (Performance + Everyday) + 12 daily commuters",
    completed: false,
  },
  {
    id: "step-4",
    phase: "Week 9",
    title: "Hold merchandising & design gate review",
    method: "Reconcile wear-trial metrics with margin targets before finalizing FW27 tooling commitment.",
    sampleNote: "Product, Industrial Design, Insights, and Merchandising leads",
    completed: false,
  },
];

export function formatCurrentTimestamp(): string {
  const now = new Date();
  const month = now.toLocaleString("en-US", { month: "short" });
  const day = String(now.getDate()).padStart(2, "0");
  const hours = String(now.getHours()).padStart(2, "0");
  const mins = String(now.getMinutes()).padStart(2, "0");
  return `${month} ${day}, ${hours}:${mins}`;
}
