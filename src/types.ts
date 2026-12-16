export type VisualEdition = "v1" | "v2";

export type ScreenId =
  | "overview"
  | "insights"
  | "review"
  | "opportunities"
  | "summary"
  | "design-system";

export type SegmentId = "performance" | "everyday" | "style" | "beginner";

export type InsightStatus =
  | "pending"
  | "approved"
  | "challenged"
  | "needs_validation"
  | "evidence_requested";

export type InsightProvenance = "ai_generated" | "human_edited" | "human_approved";

export type ConfidenceTier =
  | "Strong directional signal"
  | "Moderate polarized signal"
  | "Emerging hypothesis";

export interface AudienceSegment {
  id: SegmentId;
  name: string;
  shortName: string;
  count: number;
  sharePct: number;
  avgWeeklyMiles: number;
  medianWtp: number;
  positive: number;
  neutral: number;
  negative: number;
  primaryDriver: string;
  summary: string;
  /** Share of respondents ranking each attribute among their top 2 priorities (0–100) */
  priorities: {
    lightweight: number;
    cushioning: number;
    durability: number;
    minimalStyle: number;
    visibleTech: number;
    valuePrice: number;
  };
}

export interface VerbatimQuote {
  id: string;
  respondentCode: string;
  segmentId: SegmentId;
  segmentLabel: string;
  weeklyContext: string;
  sentiment: "positive" | "neutral" | "negative";
  text: string;
  stance?: "supporting" | "contradicting";
}

export interface EmergingTheme {
  id: string;
  title: string;
  mentions: number;
  shareOfStudyPct: number;
  isConflicting: boolean;
  linkedInsightId: string;
  summary: string;
  keyTension: string;
  segmentMentions: Record<SegmentId, number>;
  sentiment: {
    positivePct: number;
    neutralPct: number;
    negativePct: number;
  };
  quotes: VerbatimQuote[];
}

export interface ConflictingSignal {
  id: string;
  title: string;
  poleA: { label: string; segments: string; shareNote: string };
  poleB: { label: string; segments: string; shareNote: string };
  summary: string;
  linkedInsightId: string;
}

export interface ChallengeRecord {
  assumption: string;
  missingEvidence: string;
  contradictingSegment: SegmentId | "multiple";
  submittedAt: string;
}

export interface EvidenceRequestRecord {
  topic: string;
  method: string;
  ownerSegment: SegmentId | "multiple";
  requestedAt: string;
}

export interface InsightEditRecord {
  previousTitle: string;
  previousExplanation: string;
  editedAt: string;
  note?: string;
}

export interface Insight {
  id: string;
  code: string;
  title: string;
  originalTitle: string;
  explanation: string;
  originalExplanation: string;
  /** Layer 1: Directly observed counts, themes, and verbatim signals */
  observedEvidence: string;
  /** Layer 2: Model's structured synthesis of what the evidence means */
  aiInterpretation: string;
  /** Layer 3: Untested causal or strategic hypothesis */
  hypothesis: string;
  /** Layer 4: Explicit methodological boundaries and sample caveats */
  limitations: string;
  /** Layer 5: Strategic consequence for collection architecture */
  businessImplication: string;
  /** Layer 6: Specific next test required before tooling commitment */
  recommendedValidation: string;
  supportingMetrics: { label: string; value: string; note: string }[];
  relevantSegments: SegmentId[];
  confidenceTier: ConfidenceTier;
  confidenceRationale: string;
  aiReasoningSummary: string;
  supportingQuotes: VerbatimQuote[];
  contradictingQuotes: VerbatimQuote[];
  status: InsightStatus;
  provenance: InsightProvenance;
  flagReason?: string;
  challenge?: ChallengeRecord;
  evidenceRequest?: EvidenceRequestRecord;
  editHistory: InsightEditRecord[];
  lastUpdatedAt: string;
}

export interface ActivityLogEntry {
  id: string;
  timestamp: string;
  actor: "AI synthesis" | "Human reviewer";
  kind:
    | "generated"
    | "reviewed"
    | "edited"
    | "challenged"
    | "flagged"
    | "evidence_requested"
    | "approved"
    | "selected"
    | "ai_query";
  title: string;
  detail: string;
  insightId?: string;
}

export interface OpportunityDirection {
  id: "lighter" | "performance" | "technical";
  letter: "A" | "B" | "C";
  title: string;
  focus: string;
  imageUrl: string;
  imageAlt: string;
  targetPriceBand: string;
  targetWeight: string;
  targetAudience: string;
  primarySegments: SegmentId[];
  consumerNeed: string;
  supportingInsightIds: string[];
  productDirection: string;
  keyTradeOffs: string[];
  openQuestions: string[];
  validationHypothesis: string;
  /** Grounded specification & segment priority alignment metrics for Product Comparison Chart */
  comparisonSpecs: {
    weightGrams: number;
    midpointPriceUsd: number;
    performanceFitPct: number;
    everydayFitPct: number;
    styleFitPct: number;
    beginnerFitPct: number;
  };
  /** 10 structured comparison dimensions */
  matrix: {
    targetAudience: string;
    consumerAppeal: string;
    comfort: string;
    performance: string;
    priceSensitivity: string;
    weight: string;
    productDifferentiation: string;
    evidenceStrength: string;
    risks: string;
    unresolvedQuestions: string;
  };
}

export interface NextResearchStep {
  id: string;
  phase: string;
  title: string;
  method: string;
  sampleNote: string;
  completed: boolean;
}

/* AI API structured response contracts */
export type AiResponseSource = "live" | "fallback";

export interface AiResult<T> {
  source: AiResponseSource;
  data: T;
  notice?: string;
}

export interface DatasetSummaryOutput {
  headline: string;
  summary: string;
  keyPatterns: string[];
  dominantTension: string;
  caveat: string;
}

export interface ExplainInsightOutput {
  reasoningSteps: string[];
  primaryDrivers: string[];
  evidenceWeightNote: string;
  blindSpot: string;
}

export interface AlternativeInterpretationsOutput {
  interpretations: {
    title: string;
    framing: string;
    plausibilityNote: string;
    whatWouldProveIt: string;
  }[];
}

export interface ContradictionsOutput {
  contradictions: {
    segment: string;
    tension: string;
    signalSummary: string;
    implication: string;
  }[];
  overallTensionNote: string;
}

export interface RewriteInsightOutput {
  suggestedTitle: string;
  suggestedExplanation: string;
  changeRationale: string;
  preservedEvidenceNote: string;
}

export type CopilotIntent =
  | "summarize"
  | "explain_why"
  | "compare_segments"
  | "contradictions"
  | "alternatives"
  | "follow_up_research"
  | "product_tradeoffs"
  | "opportunity_qa"
  | "freeform";

export interface CopilotQueryOutput {
  headline: string;
  summary: string;
  keyPoints: string[];
  tradeOffOrRisk: string;
  recommendedAction: string;
  referencedInsightIds: string[];
}

export interface WorkspaceState {
  insights: Insight[];
  activityLog: ActivityLogEntry[];
  selectedOpportunityId: OpportunityDirection["id"] | null;
  decisionRationale: string;
  nextSteps: NextResearchStep[];
}
