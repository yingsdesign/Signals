import type {
  AiResult,
  AlternativeInterpretationsOutput,
  ContradictionsOutput,
  CopilotIntent,
  CopilotQueryOutput,
  DatasetSummaryOutput,
  ExplainInsightOutput,
  Insight,
  OpportunityDirection,
  RewriteInsightOutput,
  SegmentId,
} from "../types";
import {
  AUDIENCE_SEGMENTS,
  CONFLICTING_SIGNALS,
  EMERGING_THEMES,
  OPPORTUNITIES,
  SEGMENT_MAP,
} from "../data/researchData";

const FALLBACK_NOTICE =
  "Live Gemini synthesis is unavailable right now. Showing deterministic local demo analysis.";

async function postAiAnalyze<T>(
  action: "summarize" | "explain" | "alternatives" | "contradictions" | "rewrite" | "copilot",
  payload: Record<string, unknown>,
  fallback: () => T
): Promise<AiResult<T>> {
  const started = Date.now();
  try {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 22000);
    const response = await fetch("/api/ai/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, payload }),
      signal: controller.signal,
    });
    window.clearTimeout(timeout);

    if (response.ok) {
      const json = (await response.json()) as { mode?: string; data?: T };
      if (json.mode === "live" && json.data) {
        return { source: "live", data: json.data };
      }
    }
  } catch {
    // Handled transparently below using deterministic demo fallback.
  }

  // Keep transition legible and calm when falling back instantaneously.
  const elapsed = Date.now() - started;
  if (elapsed < 550) {
    await new Promise((resolve) => window.setTimeout(resolve, 550 - elapsed));
  }

  return {
    source: "fallback",
    data: fallback(),
    notice: FALLBACK_NOTICE,
  };
}

function buildInsightContext(insight: Insight): string {
  const segments = insight.relevantSegments.map((id) => SEGMENT_MAP[id].name).join(", ");
  const quotes = [...insight.supportingQuotes, ...insight.contradictingQuotes]
    .map((q) => `[${q.stance ?? "evidence"} | ${q.segmentLabel} | ${q.respondentCode}]: "${q.text}"`)
    .join("\n");
  return `Segments: ${segments}\nObserved evidence: ${insight.observedEvidence}\nAI interpretation: ${insight.aiInterpretation}\nHypothesis: ${insight.hypothesis}\nConfidence tier: ${insight.confidenceTier} — ${insight.confidenceRationale}\nQuotes:\n${quotes}`;
}

export async function summarizeDataset(
  segmentFilter: SegmentId | "all"
): Promise<AiResult<DatasetSummaryOutput>> {
  const segment = segmentFilter === "all" ? null : SEGMENT_MAP[segmentFilter];
  const segmentLabel = segment ? `${segment.name} (n = ${segment.count})` : "All 4 segments (n = 1,284)";

  const context = segment
    ? `Segment: ${segment.name}, n=${segment.count} (${segment.sharePct}%), avg ${segment.avgWeeklyMiles} mi/wk, median WTP $${segment.medianWtp}. Sentiment: ${segment.positive} positive, ${segment.neutral} neutral, ${segment.negative} negative. Primary driver: ${segment.primaryDriver}. Priorities (top-2 %): lightweight ${segment.priorities.lightweight}%, cushioning ${segment.priorities.cushioning}%, durability ${segment.priorities.durability}%, minimal style ${segment.priorities.minimalStyle}%, visible tech ${segment.priorities.visibleTech}%, value/price ${segment.priorities.valuePrice}%.`
    : `Total n=1,284 across Performance (342), Everyday (418), Style-conscious (268), Beginner (256). Overall sentiment: 664 positive (51.7%), 306 neutral (23.8%), 314 negative (24.5%). Top themes: ${EMERGING_THEMES.map((t) => `${t.title} (${t.mentions})`).join("; ")}. Conflicts: ${CONFLICTING_SIGNALS.map((c) => c.title).join("; ")}.`;

  return postAiAnalyze<DatasetSummaryOutput>(
    "summarize",
    { segmentLabel, context },
    () => {
      if (segment) {
        const posPct = Math.round((segment.positive / segment.count) * 100);
        const negPct = Math.round((segment.negative / segment.count) * 100);
        const topThemes = [...EMERGING_THEMES]
          .sort((a, b) => b.segmentMentions[segment.id] - a.segmentMentions[segment.id])
          .slice(0, 3);
        return {
          headline: `${segment.name}: ${segment.primaryDriver.toLowerCase()}.`,
          summary: `Across ${segment.count} fictional ${segment.name.toLowerCase()} (${segment.sharePct}% of the study), sentiment leans ${posPct}% positive and ${negPct}% negative, with a median stated willingness to pay of $${segment.medianWtp}. Feedback centers on ${topThemes[0].title.toLowerCase()} and ${topThemes[1].title.toLowerCase()}.`,
          keyPatterns: [
            `Highest theme concentration: ${topThemes[0].title} (${topThemes[0].segmentMentions[segment.id]} mentions in this cohort).`,
            `Style preference split: ${segment.priorities.minimalStyle}% rank minimal styling top-2 vs. ${segment.priorities.visibleTech}% for visible technical cues.`,
            `Value sensitivity: ${segment.priorities.valuePrice}% rank price top-2, anchored around a $${segment.medianWtp} median threshold.`,
          ],
          dominantTension:
            segment.id === "performance"
              ? "Expects both sub-230 g agility (78%) and 300+ mile durability (71%), leaving little tolerance for fragile foam."
              : segment.id === "everyday"
                ? "Largest cohort (n = 418), yet split almost evenly between minimal styling (49%) and visible technical geometry (46%)."
                : segment.id === "style"
                  ? "Willing to pay a healthy $160 median, but only when the silhouette replaces a daily lifestyle sneaker rather than looking tactical."
                  : "High enthusiasm (61% positive) collides with a sharp $115 median price ceiling and frustration over technical foam jargon.",
          caveat:
            "Single-cohort slices highlight sharp preferences, but optimizing exclusively for one group may distort trade-offs for the remaining respondents. Validate physically before committing.",
        };
      }

      return {
        headline: "Shared enthusiasm for comfort masks three structural product splits.",
        summary:
          "Across 1,284 fictional responses, overall sentiment is constructively positive (51.7% positive, 23.8% neutral, 24.5% negative), yet respondents are asking for competing shoes. Comfort vocabulary diverges by mileage, silhouette reactions invert between Performance and Style-conscious cohorts, and stated willingness to pay spans $60 from Beginner to Performance.",
        keyPatterns: [
          "Comfort is the #1 theme (684 mentions, 53.3%), but splits into lightweight agility, plush step-in softness, and long-wear support.",
          "Visual preference inverts sharply: 74% of Style-conscious respondents want minimal silhouettes vs. 68% of Performance runners favoring visible tech.",
          "Everyday runners (n = 418) are the swing cohort—strongly anchored on cushioning (81%) and durability (76%), and undecided on visual styling.",
        ],
        dominantTension:
          "Trying to build one ultra-light, maximally cushioned, visibly technical yet minimalist $120 shoe would dilute every cohort's core expectation.",
        caveat:
          "All figures reflect stated reactions to static concept renders and text prompts. Physical ride feel and checkout-level price elasticity remain untested.",
      };
    }
  );
}

export async function explainInsight(insight: Insight): Promise<AiResult<ExplainInsightOutput>> {
  return postAiAnalyze<ExplainInsightOutput>(
    "explain",
    {
      title: insight.title,
      explanation: insight.explanation,
      context: buildInsightContext(insight),
    },
    () => {
      if (insight.id === "ins-comfort") {
        return {
          reasoningSteps: [
            "Indexed all 684 open-text responses mentioning “comfort”, “comfortable”, “cushion”, or “feel” (53.3% of the study).",
            "Compared co-occurring descriptors by cohort and found distinct clusters: “light / snappy / stable” (Performance) vs. “soft / pillow / knees” (Beginner & Everyday).",
            "Cross-referenced the 438 durability mentions, revealing that softness without rubber longevity drove negative sentiment in Everyday runners.",
            "Synthesized into a directional insight rather than a single comfort specification because physical underfoot testing has not occurred yet.",
          ],
          primaryDrivers: [
            "High cross-segment mention volume (684 of 1,284 responses).",
            "Top-2 priority divergence: 81% Everyday cushioning vs. 78% Performance lightweight.",
            "Recurring disappointment in prior shoes that flattened or lost heel tread early.",
          ],
          evidenceWeightNote:
            "Strong directional grounding in frequency and lexical separation across all four segments, weighted conservatively because respondents did not run in physical prototypes.",
          blindSpot:
            "Survey text captures how consumers remember past discomfort, not how they respond to modern dual-density or lightweight high-stack foams in a blind try-on.",
        };
      }
      if (insight.id === "ins-style") {
        return {
          reasoningSteps: [
            "Isolated 519 responses referencing silhouette, heel hardware, mesh texture, or visual cues alongside 376 day-to-run versatility mentions.",
            "Measured the spread between top-2 rankings for minimal styling and visible technical features across every cohort.",
            "Observed a 50-point gap on minimal styling (74% Style-conscious vs. 29% Performance) and a 44-point inverse gap on visible tech (68% vs. 24%).",
            "Paired numeric spread with verbatim reasons showing that exposed hardware triggers opposite trust judgments.",
          ],
          primaryDrivers: [
            "Style-conscious cohort's wardrobe-pairing criterion (trousers, travel, daily commute).",
            "Performance runners' use of visible midsole layers as a heuristic for structural capability.",
            "Everyday runners sitting nearly at parity (49% minimal vs. 46% visible tech).",
          ],
          evidenceWeightNote:
            "Clear polarization within two cohorts (n = 610 combined), tempered by the largely undecided Everyday cohort (n = 418) and reliance on static 2D concept renders.",
          blindSpot:
            "Colorway contrast (bright neon vs. monochrome tonal) may be driving much of the negative reaction to technical silhouettes, rather than the geometry itself.",
        };
      }
      return {
        reasoningSteps: [
          "Calculated median self-reported willingness to pay per cohort: Performance ($175), Style-conscious ($160), Everyday ($140), Beginner ($115).",
          "Reviewed 492 price-related responses alongside 289 comments citing difficulty decoding foam and specification jargon.",
          "Separated comments citing “unclear value” (higher-mileage and versatile buyers) from comments citing “commitment risk” (Beginners).",
          "Framed as an emerging hypothesis because stated willingness to pay frequently shifts when buyers face real checkout prices.",
        ],
        primaryDrivers: [
          "$60 median WTP gap between Beginner ($115) and Performance ($175).",
          "79% of Beginners placing value/price inside their top two selection priorities.",
          "Cost-per-mile framing among Performance buyers and “replaces two pairs” framing among Style-conscious buyers.",
        ],
        evidenceWeightNote:
          "Moderate volume (492 mentions) with consistent cohort ordering, but lower real-world predictive certainty because no competitive price-choice exercise was run.",
        blindSpot:
          "Promotional conditioning—many Everyday runners report understanding premium materials yet still wait for 20–25% seasonal discounts above $140.",
      };
    }
  );
}

export async function getAlternativeInterpretations(
  insight: Insight
): Promise<AiResult<AlternativeInterpretationsOutput>> {
  return postAiAnalyze<AlternativeInterpretationsOutput>(
    "alternatives",
    {
      title: insight.title,
      explanation: insight.explanation,
      context: buildInsightContext(insight),
    },
    () => {
      if (insight.id === "ins-comfort") {
        return {
          interpretations: [
            {
              title: "One modern foam may actually bridge all three",
              framing:
                "Consumers may assume lightweight, plush, and durable are mutually exclusive only because of older EVA shoes—not because they truly reject a balanced ride.",
              plausibilityNote: "Plausible given recent gains in supercritical foam density; echoed by respondent R-0398.",
              whatWouldProveIt:
                "A blind wear test where Performance and Everyday runners rate the same balanced midsole positively without seeing weight specs.",
            },
            {
              title: "It is a communication gap, not three shoe briefs",
              framing:
                "Instead of building three distinct silhouettes, clearer naming of underfoot feel (e.g., “balanced daily cushion”) could set accurate expectations and cut negative reviews.",
              plausibilityNote: "High leverage for Everyday and Beginner buyers; less likely to satisfy dedicated race-day Performance runners.",
              whatWouldProveIt:
                "A/B messaging tests comparing generic “all-day comfort” copy against specific ride-feel descriptors.",
            },
            {
              title: "Durability anxiety is masquerading as a comfort critique",
              framing:
                "When runners say a shoe feels “mushy” or “unstable,” they may really mean it breaks down after 150 miles rather than disliking softness on day one.",
              plausibilityNote: "Supported by 438 overlapping durability mentions, heavily skewed toward Everyday runners.",
              whatWouldProveIt:
                "Comparing day-1 try-on scores against week-8 follow-up ratings inside the same cohort.",
            },
          ],
        };
      }
      if (insight.id === "ins-style") {
        return {
          interpretations: [
            {
              title: "Colorway, not silhouette, is driving the split",
              framing:
                "Style-conscious consumers may welcome sculptural technical geometry when finished in monochrome bone or matte charcoal, rejecting only bright accent hardware.",
              plausibilityNote: "Directly hinted at by contradicting respondent R-0772 and broader tonal-running trends.",
              whatWouldProveIt:
                "Testing the exact same technical upper in a monochrome tonal colorway versus a high-contrast colorway.",
            },
            {
              title: "Everyday runners actually prefer restrained technical cues",
              framing:
                "The 49% vs. 46% split in Everyday runners may not reflect indifference—it may mean they want one discreet technical marker so the shoe feels credible without shouting.",
              plausibilityNote: "Strong fit for the “Technical, not tactical” direction given Everyday's 32.6% study weight.",
              whatWouldProveIt:
                "Discrete choice testing adding one subtle engineering cue at a time (e.g., tonal heel clip vs. exposed plate).",
            },
            {
              title: "“Younger” is an unsupported age assumption",
              framing:
                "The style-conscious preference for understated silhouettes may correlate more with urban commuting habits and wardrobe context than with respondent age.",
              plausibilityNote: "Important governance catch—age distribution was not explicitly isolated in the summary metrics.",
              whatWouldProveIt:
                "Cross-tabulating minimal vs. technical preference by age bracket and weekly non-running wear days.",
            },
          ],
        };
      }
      return {
        interpretations: [
          {
            title: "Price sensitivity reflects discount conditioning, not confusion",
            framing:
              "Buyers may already understand the technical story and simply anchor on seasonal 20–25% markdowns for any everyday trainer listed above $140.",
            plausibilityNote: "Echoed by Everyday runner R-0905 and common across athletic footwear categories.",
            whatWouldProveIt:
              "Testing full-price conversion intent alongside competitive reference prices and realistic promo framing.",
          },
          {
            title: "Beginners are outside the right addressable tier",
            framing:
              "Rather than lowering margins or simplifying copy to reach $115, the collection may perform better by focusing explicitly on Everyday, Style-conscious, and Performance buyers.",
            plausibilityNote: "Beginners represent 19.9% of the study sample and pull the median WTP down substantially.",
            whatWouldProveIt:
              "Portfolio margin modeling comparing a single $150 flagship against a two-tier $115 / $160 lineup.",
          },
          {
            title: "Stated WTP is inflated by hypothetical bias",
            framing:
              "Performance ($175) and Style-conscious ($160) respondents often state higher ceilings in surveys when they are not spending real money.",
            plausibilityNote: "Well-documented methodological effect in stated-preference concept research.",
            whatWouldProveIt:
              "Choice-based conjoint study or live waitlist/pre-order pricing test prior to full production.",
          },
        ],
      };
    }
  );
}

export async function getContradictoryEvidence(
  insight: Insight
): Promise<AiResult<ContradictionsOutput>> {
  return postAiAnalyze<ContradictionsOutput>(
    "contradictions",
    {
      title: insight.title,
      explanation: insight.explanation,
      context: buildInsightContext(insight),
    },
    () => {
      if (insight.id === "ins-comfort") {
        return {
          contradictions: [
            {
              segment: "Performance runners",
              tension: "Dual-expectation overlap",
              signalSummary:
                "A vocal subset (e.g., R-0398) already expects plushness AND sub-235 g weight simultaneously, refusing the framing that comfort forces a binary pick.",
              implication: "A harsh, overly firm ultralight shoe could still fail with Performance runners.",
            },
            {
              segment: "Style-conscious consumers",
              tension: "Standing comfort over running mechanics",
              signalSummary:
                "118 comfort mentions from Style-conscious buyers focused on 8-hour standing and walking rather than running stride, a fourth definition missing from the headline.",
              implication: "Consider expanding the comfort typology beyond strictly running-focused terms.",
            },
            {
              segment: "Everyday runners",
              tension: "Positive baseline sentiment",
              signalSummary:
                "56% of Everyday runners responded positively overall even without specialized comfort messaging, suggesting tolerance for a well-balanced midpoint.",
              implication: "Avoid over-fragmenting the line before verifying that one balanced recipe falls short.",
            },
          ],
          overallTensionNote:
            "The core insight holds as a warning against vague briefs, but the three-bucket split simplifies away all-day walking comfort and modern lightweight-plush overlap.",
        };
      }
      if (insight.id === "ins-style") {
        return {
          contradictions: [
            {
              segment: "Style-conscious consumers",
              tension: "Tonal-tech exceptions",
              signalSummary:
                "24% of Style-conscious respondents actually ranked visible tech top-2, noting they appreciate sculpted geometry when rendered in matte monochrome tones (R-0772).",
              implication: "Separating shape complexity from color contrast could unlock broader crossover appeal.",
            },
            {
              segment: "Everyday runners",
              tension: "No clear polarization",
              signalSummary:
                "The single largest cohort (n = 418) showed virtually no split (49% minimal vs. 46% visible tech), complicating a neat two-camp narrative.",
              implication: "Do not treat Everyday runners as an afterthought between the two vocal poles.",
            },
            {
              segment: "Performance runners",
              tension: "Minimalist minority",
              signalSummary:
                "29% of Performance runners preferred understated silhouettes, suggesting clean styling does not automatically alienate every serious runner.",
              implication: "Test understated designs with visible spec transparency before assuming rejection.",
            },
          ],
          overallTensionNote:
            "Polarization is real at the extremes, yet nearly a third of Performance runners and a quarter of Style-conscious buyers cross over.",
        };
      }
      return {
        contradictions: [
          {
            segment: "Everyday runners",
            tension: "Informed but promo-sensitive",
            signalSummary:
              "Respondents like R-0905 explicitly said they understand foam benefits yet still wait for a 25% sale above $140—contradicting the idea that explanation alone removes resistance.",
            implication: "Launch pricing needs to account for promotional anchors, not just copy clarity.",
          },
          {
            segment: "Performance runners",
            tension: "Residual price sensitivity",
            signalSummary:
              "28% of Performance runners still placed value/price in their top two priorities, pushing back against frequent $175–$200 replacements for high-mileage training.",
            implication: "Cost-per-mile durability must be physically verified, not merely asserted.",
          },
          {
            segment: "Beginner runners",
            tension: "Injury-prevention willingness",
            signalSummary:
              "A smaller pocket of Beginners expressed willingness to stretch above $130 if given trusted reassurance on knee protection and easy sizing.",
            implication: "Risk reduction—not only discounting—may soften beginner hesitation.",
          },
        ],
        overallTensionNote:
          "Copy clarity helps justify value, but structural budget ceilings and discount habits remain hard barriers for meaningful pockets of buyers.",
      };
    }
  );
}

export async function rewriteInsightWithFeedback(
  insight: Insight,
  feedback: string
): Promise<AiResult<RewriteInsightOutput>> {
  const cleanedFeedback = feedback.trim();
  return postAiAnalyze<RewriteInsightOutput>(
    "rewrite",
    {
      title: insight.title,
      explanation: insight.explanation,
      feedback: cleanedFeedback,
      context: buildInsightContext(insight),
    },
    () => {
      const lower = cleanedFeedback.toLowerCase();
      if (insight.id === "ins-style" && (lower.includes("young") || lower.includes("age") || lower.includes("color"))) {
        return {
          suggestedTitle: "Silhouette trust splits by wear context",
          suggestedExplanation:
            "Style-conscious consumers favor understated, tonal silhouettes suited for all-day wear, while performance-oriented runners look to visible technical structure as proof of capability—though Everyday runners remain largely split.",
          changeRationale:
            "Removed the unverified “younger” age qualifier, acknowledged tonal preference, and anchored the split in Everyday runners' middle-ground posture.",
          preservedEvidenceNote:
            "Retains the 74% vs. 24% Style-conscious and 68% vs. 29% Performance split across 519 mentions.",
        };
      }
      if (insight.id === "ins-comfort" && (lower.includes("walk") || lower.includes("stand") || lower.includes("durab"))) {
        return {
          suggestedTitle: "Comfort splits across four distinct jobs",
          suggestedExplanation:
            "Rather than one shared expectation, respondents use “comfort” to mean lightweight agility, plush step-in cushioning, durable long-mile support, or all-day walking ease—with stability and wear-life determining trust.",
          changeRationale:
            "Expanded the framing to reflect walking/standing wear and connected comfort explicitly to durability expectations.",
          preservedEvidenceNote:
            "Retains the 684 comfort mentions and 438 durability mentions without overstating physical wear-test proof.",
        };
      }
      if (insight.id === "ins-price" && (lower.includes("discount") || lower.includes("sale") || lower.includes("promo") || lower.includes("cautious"))) {
        return {
          suggestedTitle: "Price tolerance depends on proof and tier",
          suggestedExplanation:
            "Some experienced and style-driven consumers report accepting higher prices when durability or versatility is clearly framed, though beginners face a sharper ~$115 ceiling and everyday buyers show markdown sensitivity above $140.",
          changeRationale:
            "Softened the claim with “report accepting” to reflect stated-preference limits and incorporated discount sensitivity alongside beginner constraints.",
          preservedEvidenceNote:
            "Retains the $60 median WTP spread and 492 price mentions while keeping checkout conversion explicitly unverified.",
        };
      }

      const snippet = cleanedFeedback.length > 95 ? `${cleanedFeedback.slice(0, 92)}…` : cleanedFeedback;
      return {
        suggestedTitle: `${insight.title} (refined framing)`,
        suggestedExplanation: `${insight.explanation.replace(/\.$/, "")}, tempered by reviewer focus on ${snippet.toLowerCase().replace(/[.?!]+$/, "")} and pending direct validation.`,
        changeRationale:
          "Incorporated your qualitative direction while preserving a cautious, evidence-bounded phrasing.",
        preservedEvidenceNote: `Anchored to the original ${AUDIENCE_SEGMENTS.length}-segment dataset (n = 1,284); edit wording freely before saving.`,
      };
    }
  );
}

export function detectCopilotIntent(question: string, explicit?: CopilotIntent): CopilotIntent {
  if (explicit && explicit !== "freeform") return explicit;
  const q = question.toLowerCase();
  if (/compar|versus|vs\.?|segment|cohort|performance|everyday|style|beginner/.test(q)) {
    return "compare_segments";
  }
  if (/follow-up|follow up|next research|wear test|validate|validation|study|method/.test(q)) {
    return "follow_up_research";
  }
  if (/trade-off|tradeoff|risk|weight|durability|downside/.test(q)) {
    return "product_tradeoffs";
  }
  if (/opportun|direction|lighter|technical|shoe|concept|recommend|which one/.test(q)) {
    return "opportunity_qa";
  }
  if (/contradict|counter|conflict|pushback|disagree/.test(q)) {
    return "contradictions";
  }
  if (/alternat|other view|bias|reframe/.test(q)) {
    return "alternatives";
  }
  if (/why|reason|how was|evidence behind/.test(q)) {
    return "explain_why";
  }
  if (/summar|overview|key pattern|top theme/.test(q)) {
    return "summarize";
  }
  return "freeform";
}

export async function askShiftCopilot(params: {
  question: string;
  intent?: CopilotIntent;
  activeInsight: Insight;
  allInsights: Insight[];
  selectedSegment: SegmentId | "all";
  selectedOpportunityId: OpportunityDirection["id"] | null;
}): Promise<AiResult<CopilotQueryOutput>> {
  const resolvedIntent = detectCopilotIntent(params.question, params.intent);
  const segObj = params.selectedSegment === "all" ? null : SEGMENT_MAP[params.selectedSegment];
  const oppObj = params.selectedOpportunityId
    ? OPPORTUNITIES.find((o) => o.id === params.selectedOpportunityId) ?? null
    : null;

  const statusLine = params.allInsights
    .map((i) => `${i.code} (${i.title}): status=${i.status}, confidence=${i.confidenceTier}`)
    .join("; ");

  const context = [
    `Active segment filter: ${segObj ? `${segObj.name} (n=${segObj.count}, WTP $${segObj.medianWtp}, ${segObj.avgWeeklyMiles} mi/wk)` : "All 4 segments (n=1,284)"}.`,
    `Active insight: ${params.activeInsight.code} — ${params.activeInsight.title}. Evidence: ${params.activeInsight.observedEvidence} Limitations: ${params.activeInsight.limitations}`,
    `Review states: ${statusLine}.`,
    `Selected product direction: ${oppObj ? `Direction ${oppObj.letter} (${oppObj.title}, ${oppObj.targetPriceBand}, ${oppObj.targetWeight})` : "None selected yet"}.`,
    `Segments: Performance (n=342, $175 WTP, 38 mi/wk, 78% lightweight, 68% visible tech), Everyday (n=418, $140 WTP, 14 mi/wk, 81% cushioning, 76% durability), Style-conscious (n=268, $160 WTP, 4 mi/wk, 74% minimal), Beginner (n=256, $115 WTP, 6 mi/wk, 79% price/value).`,
    `Opportunities: Dir A Lighter (~215g, $145-$160), Dir B Performance (~278g, $165-$180), Dir C Technical not tactical (~242g, $140-$155).`,
  ].join("\n");

  return postAiAnalyze<CopilotQueryOutput>(
    "copilot",
    {
      question: params.question,
      intent: resolvedIntent,
      context,
    },
    () => {
      if (resolvedIntent === "compare_segments") {
        const perf = SEGMENT_MAP.performance;
        const style = SEGMENT_MAP.style;
        const everyday = SEGMENT_MAP.everyday;
        const beg = SEGMENT_MAP.beginner;
        return {
          headline: segObj
            ? `${segObj.name} vs. rest of study (n = ${segObj.count})`
            : "Four segments diverge sharpest on style hardware and price ceiling",
          summary: segObj
            ? `${segObj.name} (${segObj.sharePct}% of respondents, $${segObj.medianWtp} median WTP) prioritizes ${segObj.primaryDriver.toLowerCase()}, averaging ${segObj.avgWeeklyMiles} weekly miles.`
            : `Everyday runners are the largest cohort (n = ${everyday.count}, 32.6%) sitting in the middle on style, while Performance (n = ${perf.count}) and Style-conscious (n = ${style.count}) pull in opposite visual directions.`,
          keyPoints: [
            `Style polarity: ${style.priorities.minimalStyle}% of Style-conscious prioritize minimal silhouettes vs. ${perf.priorities.visibleTech}% of Performance favoring visible tech.`,
            `Willingness to pay spreads $60: Beginner $${beg.medianWtp} → Everyday $${everyday.medianWtp} → Style $${style.medianWtp} → Performance $${perf.medianWtp}.`,
            `Comfort split: Everyday ranks cushioning #1 (${everyday.priorities.cushioning}%) and durability #2 (${everyday.priorities.durability}%); Performance puts lightweight first (${perf.priorities.lightweight}%).`,
          ],
          tradeOffOrRisk:
            "Building a single shoe to please both extreme Performance (visible tech, <220 g) and Style-conscious (tonal minimal) buyers risks looking generic to Everyday swing buyers.",
          recommendedAction:
            "Filter Overview or Insight Engine by Everyday runners to see how the largest swing cohort resolves visual vs. cushioning trade-offs.",
          referencedInsightIds: ["ins-comfort", "ins-style", "ins-price"],
        };
      }

      if (resolvedIntent === "follow_up_research") {
        const openItems = params.allInsights.filter(
          (i) => i.status === "challenged" || i.status === "needs_validation" || i.status === "evidence_requested"
        );
        return {
          headline: "Three prioritized follow-up studies before tooling lock",
          summary:
            openItems.length > 0
              ? `${openItems.length} insight(s) currently have open human flags or evidence requests (${openItems.map((i) => i.code).join(", ")}), pointing directly to monadic colorway, price-choice, and wear-trial validation.`
              : "Because the 1,284-person study relies on static renders and stated WTP, three physical and quantitative follow-ups are needed before committing production molds.",
          keyPoints: [
            "Weeks 1–2 · Monadic colorway A/B test (n = 600): isolate whether matte tonal colorways remove Style-conscious friction on technical silhouettes (INS-02).",
            "Weeks 2–3 · Gabor-Granger price elasticity test ($125–$170): separate true Beginner price ceiling ($115) from plain-language durability framing lift (INS-03).",
            "Weeks 3–8 · 100-mile blind wear trial (n = 48 runners + 12 commuters): measure step-in plushness vs. late-mile stability and heel rubber wear (INS-01).",
          ],
          tradeOffOrRisk:
            "Skipping blind physical wear trials leaves heel abrasion risk (438 durability mentions) unverified prior to factory tooling.",
          recommendedAction:
            "Use 'Request evidence' in Human Review to attach specific study owners or proceed to Decision Brief to track validation milestones.",
          referencedInsightIds: ["ins-comfort", "ins-style", "ins-price"],
        };
      }

      if (resolvedIntent === "product_tradeoffs") {
        return {
          headline: oppObj
            ? `Trade-off profile for Direction ${oppObj.letter}: ${oppObj.title}`
            : "Every footwear direction trades off weight, durability, or visual appeal",
          summary: oppObj
            ? `${oppObj.title} (${oppObj.targetPriceBand}, ${oppObj.targetWeight}) directly serves ${oppObj.targetAudience}, while carrying explicit trade-offs that must be validated.`
            : "Direction A minimizes weight (~215 g) at higher durability risk, Direction B maximizes visible cushion/support (~278 g) at the expense of style crossover, and Direction C balances both (~242 g) while needing ride proof.",
          keyPoints: oppObj
            ? oppObj.keyTradeOffs
            : [
                "Direction A (~215 g, $145–$160): hits Performance lightness (78%) but exposes heel foam to Everyday wear concern (438 mentions).",
                "Direction B (~278 g, $165–$180): solves Everyday cushioning (81%) and visible engineering, yet loses 74% of Style-conscious buyers.",
                "Direction C (~242 g, $140–$155): bridges Everyday ($140 WTP) + Style ($160 WTP), but risks looking too casual to Performance runners.",
              ],
          tradeOffOrRisk:
            "None of the three concepts meets the Beginner $115 median willingness to pay without eroding midsole foam quality.",
          recommendedAction:
            "Inspect the 10-dimension comparison matrix and Product Comparison Chart on Screen 04 Opportunities.",
          referencedInsightIds: ["ins-comfort", "ins-style", "ins-price"],
        };
      }

      if (resolvedIntent === "opportunity_qa") {
        const recommended = oppObj ?? OPPORTUNITIES[2];
        return {
          headline: `Opportunity analysis: ${recommended.letter}. ${recommended.title}`,
          summary: `${recommended.title} targets ${recommended.targetAudience} at ${recommended.targetPriceBand} (${recommended.targetWeight}). ${recommended.consumerNeed}`,
          keyPoints: [
            `Grounded in ${recommended.supportingInsightIds.map((id) => id.replace("ins-", "INS-").toUpperCase()).join(", ")} (inspect human review state before advancing).`,
            `Core differentiation: ${recommended.matrix.productDifferentiation}.`,
            `Validation hypothesis: ${recommended.validationHypothesis}`,
          ],
          tradeOffOrRisk: recommended.keyTradeOffs[0],
          recommendedAction:
            "Compare all three directions on Screen 04 and record human rationale for advancing one candidate to physical testing.",
          referencedInsightIds: recommended.supportingInsightIds,
        };
      }

      if (resolvedIntent === "explain_why") {
        return {
          headline: `${params.activeInsight.code}: Why this insight was synthesized`,
          summary: params.activeInsight.aiReasoningSummary,
          keyPoints: [
            `Observed evidence: ${params.activeInsight.observedEvidence}`,
            `AI interpretation: ${params.activeInsight.aiInterpretation}`,
            `Contextual confidence: ${params.activeInsight.confidenceTier} — ${params.activeInsight.confidenceRationale}`,
          ],
          tradeOffOrRisk: `Limitation: ${params.activeInsight.limitations}`,
          recommendedAction: `Next validation: ${params.activeInsight.recommendedValidation}`,
          referencedInsightIds: [params.activeInsight.id],
        };
      }

      if (resolvedIntent === "contradictions") {
        return {
          headline: `Counter-signals challenging ${params.activeInsight.code}`,
          summary: `Even where directional patterns hold, minority cohorts inside the 1,284-person study push back against oversimplification on "${params.activeInsight.title}".`,
          keyPoints: [
            ...params.activeInsight.contradictingQuotes.map(
              (q) => `${q.respondentCode} (${q.segmentLabel}, ${q.weeklyContext}): "${q.text}"`
            ),
            "Everyday runners (n = 418, 32.6%) consistently sit between extreme poles (49% minimal vs. 46% visible tech) and show 56% baseline positive sentiment.",
            "376 versatility mentions reward crossover utility even when specialized performance cues are understated.",
          ],
          tradeOffOrRisk:
            "Treating polarized extremes as absolute rules risks missing crossover buyers who respond to tonal finishes or balanced modern foams.",
          recommendedAction:
            "Open the 'Contradictions' tab inside Insight Engine or log a formal Challenge in Human Review.",
          referencedInsightIds: [params.activeInsight.id],
        };
      }

      if (resolvedIntent === "alternatives") {
        return {
          headline: `Alternative framings for ${params.activeInsight.code}`,
          summary: `Before locking "${params.activeInsight.title}" into the Decision Brief, test three competing explanations against the same fictional evidence.`,
          keyPoints: [
            "Colorway vs. geometry hypothesis: matte monochrome finishes may neutralize exposed hardware friction (supported by R-0772).",
            "Communication vs. tooling hypothesis: explicit underfoot ride-feel labeling may resolve comfort confusion without splitting SKUs.",
            "Discount-conditioning hypothesis: price resistance above $140 may reflect 25% seasonal sale expectations rather than lack of value comprehension.",
          ],
          tradeOffOrRisk:
            "Advancing only the primary AI framing risks confirmation bias across design and merchandising gates.",
          recommendedAction:
            "Use 'Edit' or 'Challenge' in Screen 03 Human Review to refine the insight wording while preserving the original AI draft.",
          referencedInsightIds: [params.activeInsight.id],
        };
      }

      return {
        headline: "Study synthesis: 1,284 signals across 3 core product tensions",
        summary:
          "Overall sentiment leans 51.7% positive (664 responses), yet segment priorities diverge on comfort definition (684 mentions), visible vs. minimal design (519 mentions), and price ceilings ($115 Beginner to $175 Performance).",
        keyPoints: [
          "Comfort is not one thing (INS-01): Performance wants sub-230 g agility (78%) while Everyday wants plush cushioning (81%) & 300+ mi durability (76%).",
          "Style signals split (INS-02): 74% Style-conscious prefer minimal tonal lines vs. 68% Performance expecting visible technical cues.",
          "Price is tiered (INS-03): Direction C ($140–$155) aligns tightly with Everyday ($140) and Style ($160) WTP, leaving Beginners ($115) as an open portfolio question.",
        ],
        tradeOffOrRisk:
          "All signals come from static concept evaluations and unpriced WTP prompts—physical wear trials and choice-based pricing remain unverified.",
        recommendedAction:
          "Complete human review of all 3 insights on Screen 03, then advance the strongest candidate on Screen 04.",
        referencedInsightIds: ["ins-comfort", "ins-style", "ins-price"],
      };
    }
  );
}

