import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  FileSearch,
  Flag,
  HelpCircle,
  Sparkles,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import type {
  AiResult,
  AlternativeInterpretationsOutput,
  ContradictionsOutput,
  ExplainInsightOutput,
  Insight,
  InsightStatus,
  ScreenId,
  SegmentId,
} from "../types";
import { AUDIENCE_SEGMENTS, SEGMENT_MAP } from "../data/researchData";
import {
  explainInsight,
  getAlternativeInterpretations,
  getContradictoryEvidence,
} from "../services/aiService";
import {
  AiSourceNotice,
  ConfidenceMeter,
  InsightStatusBadge,
  ProvenanceLabel,
  SynthesisProgress,
} from "./StatusIndicator";
import { EmptyState } from "./ui/DesignPrimitives";

interface InsightEngineScreenProps {
  insights: Insight[];
  focusedInsightId: string | null;
  onClearFocus: () => void;
  selectedSegment: SegmentId | "all";
  onSelectSegment: (segment: SegmentId | "all") => void;
  searchQuery: string;
  onClearSearch?: () => void;
  onFlagUncertainty: (insightId: string, reason: string) => void;
  onSubmitChallenge: (
    insightId: string,
    challenge: { assumption: string; missingEvidence: string; contradictingSegment: SegmentId | "multiple" }
  ) => void;
  onRequestEvidence: (
    insightId: string,
    req: { topic: string; method: string; ownerSegment: SegmentId | "multiple" }
  ) => void;
  onEditInsight: (insightId: string, title: string, explanation: string, note?: string) => void;
  onOpenInReview: (insightId: string, mode?: "challenge" | "edit") => void;
  onNavigate: (screen: ScreenId) => void;
  onLogAiQuery: (title: string, detail: string, insightId?: string) => void;
}

type InspectorTab = "why" | "alternatives" | "contradictions";
type DrawerState =
  | { kind: "closed" }
  | { kind: "why"; insightId: string; tab: InspectorTab }
  | { kind: "challenge"; insightId: string; mode: "challenge" | "edit" };

export function InsightEngineScreen({
  insights,
  focusedInsightId,
  onClearFocus,
  selectedSegment,
  onSelectSegment,
  searchQuery,
  onClearSearch,
  onFlagUncertainty,
  onSubmitChallenge,
  onRequestEvidence,
  onEditInsight,
  onOpenInReview,
  onNavigate,
  onLogAiQuery,
}: InsightEngineScreenProps) {
  const [statusFilter, setStatusFilter] = useState<InsightStatus | "all">("all");
  const [expandedEvidence, setExpandedEvidence] = useState<Record<string, boolean>>({});
  const [drawer, setDrawer] = useState<DrawerState>({ kind: "closed" });
  const [flaggingId, setFlaggingId] = useState<string | null>(null);
  const [flagNote, setFlagNote] = useState("");
  const [requestingId, setRequestingId] = useState<string | null>(null);
  const [evTopic, setEvTopic] = useState("");
  const [evMethod, setEvMethod] = useState("Monadic quantitative concept test");
  const [evSegment, setEvSegment] = useState<SegmentId | "multiple">("everyday");
  const [highlightId, setHighlightId] = useState<string | null>(null);

  const [explainCache, setExplainCache] = useState<Record<string, AiResult<ExplainInsightOutput>>>({});
  const [altCache, setAltCache] = useState<Record<string, AiResult<AlternativeInterpretationsOutput>>>({});
  const [contraCache, setContraCache] = useState<Record<string, AiResult<ContradictionsOutput>>>({});
  const [aiLoadingKey, setAiLoadingKey] = useState<string | null>(null);

  const [assumption, setAssumption] = useState("");
  const [missingEvidence, setMissingEvidence] = useState("");
  const [contradictingSegment, setContradictingSegment] = useState<SegmentId | "multiple">("everyday");
  const [editTitle, setEditTitle] = useState("");
  const [editExplanation, setEditExplanation] = useState("");
  const [formError, setFormError] = useState("");

  useEffect(() => {
    if (drawer.kind === "closed") return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawer({ kind: "closed" });
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [drawer.kind]);

  useEffect(() => {
    if (!focusedInsightId) return;
    setStatusFilter("all");
    onSelectSegment("all");
    setExpandedEvidence((prev) => ({ ...prev, [focusedInsightId]: true }));
    setHighlightId(focusedInsightId);
    const el = document.getElementById(`engine-${focusedInsightId}`);
    if (el) {
      window.setTimeout(() => el.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
    }
    const timer = window.setTimeout(() => {
      setHighlightId(null);
      onClearFocus();
    }, 2400);
    return () => window.clearTimeout(timer);
  }, [focusedInsightId, onClearFocus, onSelectSegment]);

  const visibleInsights = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return insights.filter((ins) => {
      if (selectedSegment !== "all" && !ins.relevantSegments.includes(selectedSegment)) {
        return false;
      }
      if (statusFilter !== "all" && ins.status !== statusFilter) {
        return false;
      }
      if (q) {
        const haystack = [
          ins.code,
          ins.title,
          ins.explanation,
          ins.observedEvidence,
          ins.aiInterpretation,
          ins.hypothesis,
          ins.limitations,
          ins.businessImplication,
          ins.recommendedValidation,
          ...ins.supportingQuotes.map((qt) => qt.text),
          ...ins.contradictingQuotes.map((qt) => qt.text),
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [insights, selectedSegment, statusFilter, searchQuery]);

  const toggleEvidence = (id: string) => {
    setExpandedEvidence((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const loadInquiryTab = async (insight: Insight, tab: InspectorTab, force = false) => {
    const key = `${insight.id}:${tab}`;
    if (tab === "why" && (force || !explainCache[insight.id])) {
      setAiLoadingKey(key);
      const res = await explainInsight(insight);
      setExplainCache((prev) => ({ ...prev, [insight.id]: res }));
      setAiLoadingKey(null);
      onLogAiQuery(
        `Asked AI why: ${insight.code}`,
        `Inspected reasoning chain for "${insight.title}" (${res.source === "live" ? "live Gemini" : "local demo fallback"}).`,
        insight.id
      );
    } else if (tab === "alternatives" && (force || !altCache[insight.id])) {
      setAiLoadingKey(key);
      const res = await getAlternativeInterpretations(insight);
      setAltCache((prev) => ({ ...prev, [insight.id]: res }));
      setAiLoadingKey(null);
      onLogAiQuery(
        `Generated alternative interpretations: ${insight.code}`,
        `Explored 3 competing framings for "${insight.title}" (${res.source === "live" ? "live Gemini" : "local demo fallback"}).`,
        insight.id
      );
    } else if (tab === "contradictions" && (force || !contraCache[insight.id])) {
      setAiLoadingKey(key);
      const res = await getContradictoryEvidence(insight);
      setContraCache((prev) => ({ ...prev, [insight.id]: res }));
      setAiLoadingKey(null);
      onLogAiQuery(
        `Checked contradictory evidence: ${insight.code}`,
        `Surfaced counter-signals for "${insight.title}" (${res.source === "live" ? "live Gemini" : "local demo fallback"}).`,
        insight.id
      );
    }
  };

  const openWhyDrawer = (insight: Insight, tab: InspectorTab = "why") => {
    setDrawer({ kind: "why", insightId: insight.id, tab });
    void loadInquiryTab(insight, tab);
  };

  const openChallengeDrawer = (insight: Insight, mode: "challenge" | "edit" = "challenge") => {
    setAssumption(insight.challenge?.assumption ?? "");
    setMissingEvidence(insight.challenge?.missingEvidence ?? "");
    setContradictingSegment(insight.challenge?.contradictingSegment ?? insight.relevantSegments[0] ?? "multiple");
    setEditTitle(insight.title);
    setEditExplanation(insight.explanation);
    setFormError("");
    setDrawer({ kind: "challenge", insightId: insight.id, mode });
  };

  const activeDrawerInsight =
    drawer.kind === "closed" ? null : insights.find((i) => i.id === drawer.insightId) ?? null;

  const handleSaveChallenge = () => {
    if (!activeDrawerInsight) return;
    if (!assumption.trim() || !missingEvidence.trim()) {
      setFormError("Please specify both the assumption to challenge and the missing evidence.");
      return;
    }
    onSubmitChallenge(activeDrawerInsight.id, {
      assumption: assumption.trim(),
      missingEvidence: missingEvidence.trim(),
      contradictingSegment,
    });
    setDrawer({ kind: "closed" });
  };

  const handleSaveEdit = () => {
    if (!activeDrawerInsight) return;
    if (!editTitle.trim() || !editExplanation.trim()) {
      setFormError("Insight title and explanation cannot be empty.");
      return;
    }
    onEditInsight(
      activeDrawerInsight.id,
      editTitle.trim(),
      editExplanation.trim(),
      "Edited directly from the AI Insight Engine review panel"
    );
    setDrawer({ kind: "closed" });
  };

  const handleConfirmFlag = (insightId: string) => {
    onFlagUncertainty(
      insightId,
      flagNote.trim() || "Flagged for additional validation before finalizing product direction."
    );
    setFlaggingId(null);
    setFlagNote("");
  };

  const handleConfirmRequestEvidence = (insightId: string) => {
    if (!evTopic.trim()) return;
    onRequestEvidence(insightId, {
      topic: evTopic.trim(),
      method: evMethod,
      ownerSegment: evSegment,
    });
    setRequestingId(null);
    setEvTopic("");
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <section className="flex flex-col gap-6 border-b border-[var(--ss-border)] pb-7 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-[var(--ss-ink-subtle)]">
            02. AI Insight Engine · Epistemic synthesis · Fictional demo data
          </p>
          <h1 className="font-editorial mt-2.5 text-[clamp(2rem,3.6vw,3rem)] font-normal leading-[1.08] tracking-[-0.02em] text-[var(--ss-ink)]">
            Beyond what consumers say.
          </h1>
          <p className="mt-3 max-w-[64ch] text-[15px] leading-relaxed text-[var(--ss-ink-muted)]">
            AI-synthesized claims are never presented as final truth. Every card explicitly separates
            observed signals, AI interpretation, confidence, limitations, business implication, and
            next validation.
          </p>
        </div>

        <div className="edition-card-flat p-4 text-xs text-[var(--ss-ink-muted)] lg:max-w-[320px]">
          <p className="font-semibold text-[var(--ss-ink)]">Six-layer reading model</p>
          <p className="mt-1 leading-relaxed">
            1. Observed evidence · 2. AI interpretation · 3. Contextual confidence · 4.
            Methodological limitations · 5. Business implication · 6. Recommended validation.
          </p>
        </div>
      </section>

      {/* Filters */}
      <section className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between" aria-label="Filter insights">
        <div className="flex flex-wrap items-center gap-1 border border-[var(--ss-border)] bg-[var(--ss-surface)] p-1 rounded-[var(--ss-radius-sm)]">
          <button
            type="button"
            onClick={() => onSelectSegment("all")}
            className={`px-3 py-1.5 text-xs font-medium transition-colors rounded-lg whitespace-nowrap cursor-pointer ${
              selectedSegment === "all"
                ? "bg-[var(--ss-accent)] text-[var(--ss-accent-ink)]"
                : "text-[var(--ss-ink-muted)] hover:text-[var(--ss-ink)]"
            }`}
          >
            All segments
          </button>
          {AUDIENCE_SEGMENTS.map((seg) => (
            <button
              key={seg.id}
              type="button"
              onClick={() => onSelectSegment(seg.id)}
              className={`px-3 py-1.5 text-xs font-medium transition-colors rounded-lg whitespace-nowrap cursor-pointer ${
                selectedSegment === seg.id
                  ? "bg-[var(--ss-accent)] text-[var(--ss-accent-ink)]"
                  : "text-[var(--ss-ink-muted)] hover:text-[var(--ss-ink)]"
              }`}
            >
              {seg.shortName}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 text-xs">
          <label htmlFor="insight-status-filter" className="text-[var(--ss-ink-subtle)] whitespace-nowrap">
            Status
          </label>
          <select
            id="insight-status-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as InsightStatus | "all")}
            className="edition-input px-3 py-1.5 text-xs font-medium cursor-pointer"
          >
            <option value="all">All statuses ({insights.length})</option>
            <option value="pending">Pending review</option>
            <option value="approved">Approved</option>
            <option value="challenged">Challenged</option>
            <option value="needs_validation">Needs validation</option>
            <option value="evidence_requested">Evidence requested</option>
          </select>
        </div>
      </section>

      {/* Insight Cards */}
      {visibleInsights.length === 0 ? (
        <EmptyState
          title="No insights match these filters"
          description={
            searchQuery.trim()
              ? `No insight cards matched "${searchQuery.trim()}". Reset your segment, status, or search filter.`
              : "Reset the segment or status filter to inspect all synthesized insights."
          }
          actionLabel="Reset filters"
          onAction={() => {
            onSelectSegment("all");
            setStatusFilter("all");
            onClearSearch?.();
          }}
        />
      ) : (
        <div className="space-y-6">
          {visibleInsights.map((insight, index) => {
            const isExpanded = Boolean(expandedEvidence[insight.id]);
            const isFlagging = flaggingId === insight.id;
            const isRequesting = requestingId === insight.id;
            const isHighlighted = highlightId === insight.id;

            return (
              <motion.article
                key={insight.id}
                id={`engine-${insight.id}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.28, delay: index * 0.05, ease: [0.16, 1, 0.3, 1] }}
                className={`edition-card overflow-hidden transition-all scroll-mt-24 ${
                  isHighlighted
                    ? "ring-2 ring-[var(--ss-accent)]"
                    : "hover:border-[var(--ss-border-strong)]"
                }`}
              >
                <div className="p-6 sm:p-7">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[var(--ss-ink-subtle)]">
                      <span className="font-mono font-semibold text-[var(--ss-accent)] tabular-nums">
                        {insight.code}
                      </span>
                      <span aria-hidden="true">·</span>
                      <ProvenanceLabel provenance={insight.provenance} />
                      <span aria-hidden="true">·</span>
                      <span>
                        {insight.relevantSegments.map((id) => SEGMENT_MAP[id].shortName).join(", ")}
                      </span>
                    </div>
                    <InsightStatusBadge status={insight.status} />
                  </div>

                  <div className="mt-4 flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                    <div className="max-w-2xl">
                      <h2 className="font-editorial text-2xl font-normal leading-tight text-[var(--ss-ink)] sm:text-[28px]">
                        {insight.title}
                      </h2>
                      <p className="mt-2.5 text-[15px] leading-relaxed text-[var(--ss-ink-muted)]">
                        {insight.explanation}
                      </p>
                    </div>

                    <div className="grid grid-cols-3 gap-4 border-t border-[var(--ss-border)] pt-4 lg:border-t-0 lg:border-l lg:pl-6 lg:pt-0 lg:min-w-[320px] shrink-0">
                      {insight.supportingMetrics.map((m) => (
                        <div key={m.label}>
                          <p className="font-mono text-xl font-semibold text-[var(--ss-ink)] tabular-nums">
                            {m.value}
                          </p>
                          <p className="mt-0.5 text-[11px] font-medium leading-tight text-[var(--ss-ink)]">
                            {m.label}
                          </p>
                          <p className="mt-0.5 text-[10px] leading-tight text-[var(--ss-ink-subtle)]">
                            {m.note}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Six-Layer Epistemic Separation */}
                  <div className="mt-6 grid gap-5 border-t border-[var(--ss-border)] pt-5 md:grid-cols-3">
                    <div>
                      <p className="font-mono text-[11px] font-medium text-[var(--ss-good-text)]">
                        01 · Observed evidence
                      </p>
                      <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--ss-ink-muted)]">
                        {insight.observedEvidence}
                      </p>
                    </div>
                    <div className="border-t border-[var(--ss-border)] pt-4 md:border-t-0 md:border-l md:pl-5 md:pt-0">
                      <p className="font-mono text-[11px] font-medium text-[var(--ss-accent)]">
                        02 · AI interpretation
                      </p>
                      <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--ss-ink-muted)]">
                        {insight.aiInterpretation}
                      </p>
                      <p className="mt-2 text-[11px] leading-relaxed text-[var(--ss-ink-subtle)]">
                        <strong className="font-medium text-[var(--ss-ink)]">Method:</strong>{" "}
                        {insight.aiReasoningSummary}
                      </p>
                    </div>
                    <div className="border-t border-[var(--ss-border)] pt-4 md:border-t-0 md:border-l md:pl-5 md:pt-0">
                      <p className="font-mono text-[11px] font-medium text-[var(--ss-ink)] mb-1.5">
                        03 · Contextual confidence
                      </p>
                      <ConfidenceMeter tier={insight.confidenceTier} />
                      <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--ss-ink-muted)]">
                        {insight.confidenceRationale}
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 grid gap-5 border-t border-[var(--ss-border)] pt-5 md:grid-cols-3">
                    <div>
                      <p className="font-mono text-[11px] font-medium text-[var(--ss-warn-text)]">
                        04 · Methodological limitations
                      </p>
                      <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--ss-ink-muted)]">
                        {insight.limitations}
                      </p>
                    </div>
                    <div className="border-t border-[var(--ss-border)] pt-4 md:border-t-0 md:border-l md:pl-5 md:pt-0">
                      <p className="font-mono text-[11px] font-medium text-[var(--ss-ink-subtle)]">
                        05 · Potential business implication
                      </p>
                      <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--ss-ink-muted)]">
                        {insight.businessImplication}
                      </p>
                    </div>
                    <div className="border-t border-[var(--ss-border)] pt-4 md:border-t-0 md:border-l md:pl-5 md:pt-0">
                      <p className="font-mono text-[11px] font-medium text-[var(--ss-info-text)]">
                        06 · Recommended validation
                      </p>
                      <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--ss-ink-muted)]">
                        {insight.recommendedValidation}
                      </p>
                      <p className="mt-2 text-[11px] leading-relaxed text-[var(--ss-ink-subtle)]">
                        <strong className="font-medium text-[var(--ss-ink)]">Hypothesis:</strong>{" "}
                        {insight.hypothesis}
                      </p>
                    </div>
                  </div>

                  {insight.challenge && (
                    <div className="mt-5 rounded-[var(--ss-radius-sm)] border border-[var(--ss-warn-border)] bg-[var(--ss-warn-bg)] px-4 py-3 text-xs">
                      <p className="font-semibold text-[var(--ss-warn-text)]">
                        Active human challenge ·{" "}
                        <span className="font-mono font-normal">{insight.challenge.submittedAt}</span>
                      </p>
                      <p className="mt-1 text-[var(--ss-ink-muted)]">
                        <strong className="text-[var(--ss-ink)]">Assumption:</strong>{" "}
                        {insight.challenge.assumption}
                      </p>
                      <p className="mt-0.5 text-[var(--ss-ink-muted)]">
                        <strong className="text-[var(--ss-ink)]">Missing evidence:</strong>{" "}
                        {insight.challenge.missingEvidence}
                      </p>
                    </div>
                  )}

                  {insight.evidenceRequest && (
                    <div className="mt-4 rounded-[var(--ss-radius-sm)] border border-[var(--ss-info-border)] bg-[var(--ss-info-bg)] px-4 py-3 text-xs">
                      <p className="font-semibold text-[var(--ss-info-text)]">
                        Additional evidence requested ·{" "}
                        <span className="font-mono font-normal">
                          {insight.evidenceRequest.requestedAt}
                        </span>
                      </p>
                      <p className="mt-1 text-[var(--ss-ink-muted)]">
                        <strong className="text-[var(--ss-ink)]">Question:</strong>{" "}
                        {insight.evidenceRequest.topic}
                      </p>
                      <p className="mt-0.5 text-[var(--ss-ink-muted)]">
                        <strong className="text-[var(--ss-ink)]">Method:</strong>{" "}
                        {insight.evidenceRequest.method} ·{" "}
                        {insight.evidenceRequest.ownerSegment === "multiple"
                          ? "Cross-segment"
                          : SEGMENT_MAP[insight.evidenceRequest.ownerSegment].shortName}
                      </p>
                    </div>
                  )}

                  {insight.status === "needs_validation" && insight.flagReason && (
                    <div className="mt-4 rounded-[var(--ss-radius-sm)] border border-[var(--ss-warn-border)] bg-[var(--ss-warn-bg)] px-4 py-2.5 text-xs">
                      <strong className="font-semibold text-[var(--ss-warn-text)]">
                        Flagged for validation:
                      </strong>{" "}
                      <span className="text-[var(--ss-ink)]">{insight.flagReason}</span>
                    </div>
                  )}
                </div>

                {/* Expandable Evidence */}
                <AnimatePresence initial={false}>
                  {isExpanded && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="border-t border-[var(--ss-border)] bg-[var(--ss-surface-muted)] px-6 py-5 sm:px-7"
                    >
                      <div className="grid gap-6 md:grid-cols-2">
                        <div>
                          <p className="text-xs font-semibold text-[var(--ss-ink)]">
                            Supporting fictional evidence ({insight.supportingQuotes.length})
                          </p>
                          <div className="mt-3 divide-y divide-[var(--ss-border)]">
                            {insight.supportingQuotes.map((q) => (
                              <blockquote key={q.id} className="py-3 first:pt-0 last:pb-0">
                                <p className="text-[13px] leading-relaxed text-[var(--ss-ink)]">
                                  “{q.text}”
                                </p>
                                <footer className="mt-1 font-mono text-[11px] text-[var(--ss-ink-subtle)]">
                                  {q.respondentCode} · {q.segmentLabel} · {q.weeklyContext}
                                </footer>
                              </blockquote>
                            ))}
                          </div>
                        </div>

                        <div>
                          <p className="text-xs font-semibold text-[var(--ss-warn-text)]">
                            Contradicting voice in sample ({insight.contradictingQuotes.length})
                          </p>
                          <div className="mt-3 divide-y divide-[var(--ss-border)]">
                            {insight.contradictingQuotes.map((q) => (
                              <blockquote key={q.id} className="py-3 first:pt-0 last:pb-0">
                                <p className="text-[13px] leading-relaxed text-[var(--ss-ink)]">
                                  “{q.text}”
                                </p>
                                <footer className="mt-1 font-mono text-[11px] text-[var(--ss-ink-subtle)]">
                                  {q.respondentCode} · {q.segmentLabel} · {q.weeklyContext}
                                </footer>
                              </blockquote>
                            ))}
                          </div>
                          <button
                            type="button"
                            onClick={() => openWhyDrawer(insight, "contradictions")}
                            className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ss-accent)] hover:underline underline-offset-4 cursor-pointer"
                          >
                            <span>Probe more contradictory signals</span>
                            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Inline Flag Prompt */}
                <AnimatePresence initial={false}>
                  {isFlagging && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.16 }}
                      className="border-t border-[var(--ss-border)] bg-[var(--ss-warn-bg)] px-6 py-4 sm:px-7"
                    >
                      <label
                        htmlFor={`flag-input-${insight.id}`}
                        className="block text-xs font-semibold text-[var(--ss-ink)]"
                      >
                        Why does this insight need further validation?
                      </label>
                      <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                        <input
                          id={`flag-input-${insight.id}`}
                          type="text"
                          value={flagNote}
                          onChange={(e) => setFlagNote(e.target.value)}
                          placeholder="e.g., Need physical wear-test proof beyond static survey claims"
                          className="edition-input flex-1 px-3 py-2 text-xs"
                        />
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleConfirmFlag(insight.id)}
                            className="rounded-lg bg-[var(--ss-accent)] px-3.5 py-2 text-xs font-medium text-[var(--ss-accent-ink)] hover:bg-[var(--ss-accent-hover)] whitespace-nowrap cursor-pointer"
                          >
                            Mark needs validation
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setFlaggingId(null);
                              setFlagNote("");
                            }}
                            className="px-3 py-2 text-xs font-medium text-[var(--ss-ink-muted)] hover:text-[var(--ss-ink)] cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Inline Request Evidence Prompt */}
                <AnimatePresence initial={false}>
                  {isRequesting && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.16 }}
                      className="border-t border-[var(--ss-border)] bg-[var(--ss-info-bg)] px-6 py-4 sm:px-7 space-y-3"
                    >
                      <p className="text-xs font-semibold text-[var(--ss-info-text)]">
                        Request additional research evidence
                      </p>
                      <div className="grid gap-3 sm:grid-cols-3">
                        <div className="sm:col-span-2">
                          <label
                            htmlFor={`ev-topic-${insight.id}`}
                            className="block text-[11px] font-medium text-[var(--ss-ink)]"
                          >
                            What evidence is needed?
                          </label>
                          <input
                            id={`ev-topic-${insight.id}`}
                            type="text"
                            value={evTopic}
                            onChange={(e) => setEvTopic(e.target.value)}
                            placeholder="e.g., 100-mile heel outsole abrasion comparison vs. rubber tread"
                            className="edition-input mt-1 w-full px-3 py-2 text-xs"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor={`ev-seg-${insight.id}`}
                            className="block text-[11px] font-medium text-[var(--ss-ink)]"
                          >
                            Target segment
                          </label>
                          <select
                            id={`ev-seg-${insight.id}`}
                            value={evSegment}
                            onChange={(e) => setEvSegment(e.target.value as SegmentId | "multiple")}
                            className="edition-input mt-1 w-full px-3 py-2 text-xs"
                          >
                            {AUDIENCE_SEGMENTS.map((seg) => (
                              <option key={seg.id} value={seg.id}>
                                {seg.shortName}
                              </option>
                            ))}
                            <option value="multiple">Multiple segments</option>
                          </select>
                        </div>
                      </div>
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-center gap-2">
                          <label
                            htmlFor={`ev-method-${insight.id}`}
                            className="text-[11px] font-medium text-[var(--ss-ink)] whitespace-nowrap"
                          >
                            Method
                          </label>
                          <select
                            id={`ev-method-${insight.id}`}
                            value={evMethod}
                            onChange={(e) => setEvMethod(e.target.value)}
                            className="edition-input px-3 py-1.5 text-xs"
                          >
                            <option value="Monadic quantitative concept test">
                              Monadic quantitative concept test
                            </option>
                            <option value="Gabor-Granger price elasticity study">
                              Gabor-Granger price elasticity study
                            </option>
                            <option value="6-week blind physical wear trial">
                              6-week blind physical wear trial
                            </option>
                            <option value="Moderated qualitative follow-up">
                              Moderated qualitative follow-up
                            </option>
                          </select>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleConfirmRequestEvidence(insight.id)}
                            disabled={!evTopic.trim()}
                            className="rounded-lg bg-[var(--ss-accent)] px-3.5 py-2 text-xs font-medium text-[var(--ss-accent-ink)] hover:bg-[var(--ss-accent-hover)] disabled:opacity-50 whitespace-nowrap cursor-pointer"
                          >
                            Log evidence request
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setRequestingId(null);
                              setEvTopic("");
                            }}
                            className="px-3 py-2 text-xs font-medium text-[var(--ss-ink-muted)] hover:text-[var(--ss-ink)] cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Card Action Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--ss-border)] bg-[var(--ss-surface-elevated)] px-6 py-3.5 sm:px-7">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => toggleEvidence(insight.id)}
                      aria-expanded={isExpanded}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--ss-border-strong)] bg-[var(--ss-surface)] px-3 py-1.5 text-xs font-medium text-[var(--ss-ink)] transition-colors hover:border-[var(--ss-accent)] whitespace-nowrap cursor-pointer"
                    >
                      {isExpanded ? (
                        <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>{isExpanded ? "Hide evidence" : "Expand evidence"}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => openWhyDrawer(insight, "why")}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--ss-border-strong)] bg-[var(--ss-surface)] px-3 py-1.5 text-xs font-medium text-[var(--ss-ink)] transition-colors hover:border-[var(--ss-accent)] hover:text-[var(--ss-accent)] whitespace-nowrap cursor-pointer"
                    >
                      <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Ask why?</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => openChallengeDrawer(insight, "challenge")}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--ss-border-strong)] bg-[var(--ss-surface)] px-3 py-1.5 text-xs font-medium text-[var(--ss-ink)] transition-colors hover:border-[var(--ss-warn-border)] hover:text-[var(--ss-warn-text)] whitespace-nowrap cursor-pointer"
                    >
                      <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Challenge insight</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setFlaggingId(isFlagging ? null : insight.id);
                        setRequestingId(null);
                        setFlagNote(insight.flagReason ?? "");
                      }}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                        insight.status === "needs_validation"
                          ? "border-[var(--ss-warn-border)] bg-[var(--ss-warn-bg)] text-[var(--ss-warn-text)]"
                          : "border-[var(--ss-border-strong)] bg-[var(--ss-surface)] text-[var(--ss-ink-muted)] hover:text-[var(--ss-ink)]"
                      }`}
                    >
                      <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {insight.status === "needs_validation" ? "Update flag" : "Flag uncertainty"}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setRequestingId(isRequesting ? null : insight.id);
                        setFlaggingId(null);
                        setEvTopic(insight.evidenceRequest?.topic ?? "");
                        setEvMethod(insight.evidenceRequest?.method ?? "Monadic quantitative concept test");
                        setEvSegment(
                          insight.evidenceRequest?.ownerSegment ??
                            insight.relevantSegments[0] ??
                            "everyday"
                        );
                      }}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                        insight.status === "evidence_requested"
                          ? "border-[var(--ss-info-border)] bg-[var(--ss-info-bg)] text-[var(--ss-info-text)]"
                          : "border-[var(--ss-border-strong)] bg-[var(--ss-surface)] text-[var(--ss-ink-muted)] hover:text-[var(--ss-ink)]"
                      }`}
                    >
                      <FileSearch className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {insight.status === "evidence_requested"
                          ? "Update request"
                          : "Request evidence"}
                      </span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenInReview(insight.id)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ss-accent)] hover:underline underline-offset-4 whitespace-nowrap cursor-pointer"
                  >
                    <span>Review & decide</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </motion.article>
            );
          })}
        </div>
      )}

      {/* Next Step Footer */}
      <div className="flex flex-col gap-3 border-t border-[var(--ss-border)] pt-6 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-[var(--ss-ink-subtle)]">
          Ready to formally accept, rewrite, or challenge these draft insights with an audit trail?
        </p>
        <button
          type="button"
          onClick={() => onNavigate("review")}
          className="inline-flex items-center gap-2 self-start rounded-xl bg-[var(--ss-accent)] px-4 py-2.5 text-xs font-medium text-[var(--ss-accent-ink)] hover:bg-[var(--ss-accent-hover)] whitespace-nowrap cursor-pointer"
        >
          <span>Continue to Human Review</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      {/* Right-Side Contextual Drawer */}
      <AnimatePresence>
        {drawer.kind !== "closed" && activeDrawerInsight && (
          <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setDrawer({ kind: "closed" })}
              className="absolute inset-0 bg-black/50"
            />
            <motion.aside
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className="relative flex h-full w-full max-w-[540px] flex-col border-l border-[var(--ss-border)] bg-[var(--ss-surface)] text-[var(--ss-ink)] shadow-2xl"
            >
              <div className="flex items-start justify-between gap-4 border-b border-[var(--ss-border)] px-6 py-5">
                <div>
                  <p className="font-mono text-[11px] text-[var(--ss-ink-subtle)]">
                    {activeDrawerInsight.code} ·{" "}
                    {drawer.kind === "why" ? "Reasoning & inquiry" : "Editable review panel"}
                  </p>
                  <h2 className="font-editorial mt-1 text-2xl font-normal text-[var(--ss-ink)]">
                    {activeDrawerInsight.title}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawer({ kind: "closed" })}
                  aria-label="Close panel"
                  className="p-1.5 text-[var(--ss-ink-muted)] hover:bg-[var(--ss-surface-muted)] hover:text-[var(--ss-ink)] rounded-lg cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {drawer.kind === "why" ? (
                <>
                  <div className="flex border-b border-[var(--ss-border)] bg-[var(--ss-surface-muted)] px-6">
                    {(
                      [
                        { id: "why", label: "Why this insight" },
                        { id: "alternatives", label: "Alternative views" },
                        { id: "contradictions", label: "Contradictions" },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => {
                          setDrawer({ kind: "why", insightId: activeDrawerInsight.id, tab: tab.id });
                          void loadInquiryTab(activeDrawerInsight, tab.id);
                        }}
                        className={`border-b-2 px-3 py-3 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                          drawer.tab === tab.id
                            ? "border-[var(--ss-accent)] text-[var(--ss-ink)]"
                            : "border-transparent text-[var(--ss-ink-subtle)] hover:text-[var(--ss-ink)]"
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex-1 overflow-y-auto px-6 py-6 space-y-5">
                    {aiLoadingKey === `${activeDrawerInsight.id}:${drawer.tab}` ? (
                      <SynthesisProgress
                        label={
                          drawer.tab === "why"
                            ? "Tracing AI reasoning steps…"
                            : drawer.tab === "alternatives"
                              ? "Generating alternative interpretations…"
                              : "Scanning for contradictory signals…"
                        }
                      />
                    ) : drawer.tab === "why" && explainCache[activeDrawerInsight.id] ? (
                      (() => {
                        const res = explainCache[activeDrawerInsight.id];
                        return (
                          <div className="space-y-5">
                            <div>
                              <h3 className="text-xs font-semibold text-[var(--ss-ink)]">
                                Step-by-step synthesis chain
                              </h3>
                              <ol className="mt-3 space-y-3 text-[13px] leading-relaxed text-[var(--ss-ink-muted)]">
                                {res.data.reasoningSteps.map((step, i) => (
                                  <li key={i} className="flex gap-3">
                                    <span className="font-mono text-xs text-[var(--ss-accent)] shrink-0 mt-0.5 tabular-nums">
                                      0{i + 1}
                                    </span>
                                    <span>{step}</span>
                                  </li>
                                ))}
                              </ol>
                            </div>
                            <div className="border-t border-[var(--ss-border)] pt-4">
                              <h3 className="text-xs font-semibold text-[var(--ss-ink)]">
                                Primary empirical drivers
                              </h3>
                              <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-[var(--ss-ink-muted)] list-disc pl-4">
                                {res.data.primaryDrivers.map((d, i) => (
                                  <li key={i}>{d}</li>
                                ))}
                              </ul>
                            </div>
                            <div className="border-t border-[var(--ss-border)] pt-4">
                              <h3 className="text-xs font-semibold text-[var(--ss-ink)]">
                                Evidence weight note
                              </h3>
                              <p className="mt-1.5 text-xs leading-relaxed text-[var(--ss-ink-muted)]">
                                {res.data.evidenceWeightNote}
                              </p>
                            </div>
                            <div className="border-t border-[var(--ss-border)] pt-4">
                              <h3 className="text-xs font-semibold text-[var(--ss-warn-text)]">
                                Potential blind spot
                              </h3>
                              <p className="mt-1.5 text-xs leading-relaxed text-[var(--ss-ink-muted)]">
                                {res.data.blindSpot}
                              </p>
                            </div>
                            <AiSourceNotice
                              source={res.source}
                              notice={res.notice}
                              onRetry={() => void loadInquiryTab(activeDrawerInsight, "why", true)}
                            />
                          </div>
                        );
                      })()
                    ) : drawer.tab === "alternatives" && altCache[activeDrawerInsight.id] ? (
                      (() => {
                        const res = altCache[activeDrawerInsight.id];
                        return (
                          <div className="space-y-5">
                            <p className="text-xs leading-relaxed text-[var(--ss-ink-subtle)]">
                              Competing explanations built from the same fictional dataset to help
                              your team guard against confirmation bias.
                            </p>
                            <div className="divide-y divide-[var(--ss-border)]">
                              {res.data.interpretations.map((alt, i) => (
                                <div key={i} className="py-4 first:pt-0">
                                  <p className="font-mono text-[11px] text-[var(--ss-accent)]">
                                    Alternative 0{i + 1}
                                  </p>
                                  <h3 className="mt-1 text-sm font-semibold text-[var(--ss-ink)]">
                                    {alt.title}
                                  </h3>
                                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--ss-ink-muted)]">
                                    {alt.framing}
                                  </p>
                                  <p className="mt-2 text-[11px] text-[var(--ss-ink-subtle)]">
                                    <strong className="text-[var(--ss-ink)]">Plausibility:</strong>{" "}
                                    {alt.plausibilityNote}
                                  </p>
                                  <p className="mt-1 text-[11px] text-[var(--ss-ink-subtle)]">
                                    <strong className="text-[var(--ss-ink)]">Test that would confirm:</strong>{" "}
                                    {alt.whatWouldProveIt}
                                  </p>
                                </div>
                              ))}
                            </div>
                            <AiSourceNotice
                              source={res.source}
                              notice={res.notice}
                              onRetry={() =>
                                void loadInquiryTab(activeDrawerInsight, "alternatives", true)
                              }
                            />
                          </div>
                        );
                      })()
                    ) : drawer.tab === "contradictions" && contraCache[activeDrawerInsight.id] ? (
                      (() => {
                        const res = contraCache[activeDrawerInsight.id];
                        return (
                          <div className="space-y-5">
                            <p className="text-xs leading-relaxed text-[var(--ss-ink-muted)]">
                              {res.data.overallTensionNote}
                            </p>
                            <div className="divide-y divide-[var(--ss-border)]">
                              {res.data.contradictions.map((c, i) => (
                                <div key={i} className="py-4 first:pt-0">
                                  <p className="font-mono text-[11px] text-[var(--ss-warn-text)]">
                                    {c.segment} · {c.tension}
                                  </p>
                                  <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--ss-ink)]">
                                    {c.signalSummary}
                                  </p>
                                  <p className="mt-1.5 text-xs text-[var(--ss-ink-subtle)]">
                                    <strong className="text-[var(--ss-ink)]">Implication:</strong>{" "}
                                    {c.implication}
                                  </p>
                                </div>
                              ))}
                            </div>
                            <AiSourceNotice
                              source={res.source}
                              notice={res.notice}
                              onRetry={() =>
                                void loadInquiryTab(activeDrawerInsight, "contradictions", true)
                              }
                            />
                          </div>
                        );
                      })()
                    ) : null}
                  </div>

                  <div className="flex items-center justify-between gap-3 border-t border-[var(--ss-border)] bg-[var(--ss-surface-muted)] px-6 py-4">
                    <button
                      type="button"
                      onClick={() => openChallengeDrawer(activeDrawerInsight, "challenge")}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ss-warn-text)] hover:underline underline-offset-4 cursor-pointer"
                    >
                      <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Challenge this insight</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const id = activeDrawerInsight.id;
                        setDrawer({ kind: "closed" });
                        onOpenInReview(id, "edit");
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--ss-accent)] px-3.5 py-2 text-xs font-medium text-[var(--ss-accent-ink)] hover:bg-[var(--ss-accent-hover)] cursor-pointer"
                    >
                      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Edit in Human Review</span>
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex border-b border-[var(--ss-border)] bg-[var(--ss-surface-muted)] px-6">
                    <button
                      type="button"
                      onClick={() =>
                        setDrawer({
                          kind: "challenge",
                          insightId: activeDrawerInsight.id,
                          mode: "challenge",
                        })
                      }
                      className={`border-b-2 px-3 py-3 text-xs font-medium transition-colors cursor-pointer ${
                        drawer.mode === "challenge"
                          ? "border-[var(--ss-accent)] text-[var(--ss-ink)]"
                          : "border-transparent text-[var(--ss-ink-subtle)] hover:text-[var(--ss-ink)]"
                      }`}
                    >
                      Structured challenge
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setDrawer({
                          kind: "challenge",
                          insightId: activeDrawerInsight.id,
                          mode: "edit",
                        })
                      }
                      className={`border-b-2 px-3 py-3 text-xs font-medium transition-colors cursor-pointer ${
                        drawer.mode === "edit"
                          ? "border-[var(--ss-accent)] text-[var(--ss-ink)]"
                          : "border-transparent text-[var(--ss-ink-subtle)] hover:text-[var(--ss-ink)]"
                      }`}
                    >
                      Edit wording
                    </button>
                  </div>

                  <div className="flex-1 overflow-y-auto px-6 py-6 space-y-5">
                    {formError && (
                      <p className="rounded-lg border border-[var(--ss-warn-border)] bg-[var(--ss-warn-bg)] px-3 py-2 text-xs text-[var(--ss-warn-text)]">
                        {formError}
                      </p>
                    )}

                    {drawer.mode === "challenge" ? (
                      <>
                        <div>
                          <label
                            htmlFor="drawer-assumption"
                            className="block text-xs font-semibold text-[var(--ss-ink)]"
                          >
                            What assumption should be challenged?
                          </label>
                          <textarea
                            id="drawer-assumption"
                            rows={3}
                            value={assumption}
                            onChange={(e) => {
                              setAssumption(e.target.value);
                              setFormError("");
                            }}
                            placeholder="e.g., Assumes negative reactions to exposed hardware are about silhouette rather than bright accent colors."
                            className="edition-input mt-1.5 w-full p-3 text-xs leading-relaxed"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="drawer-missing"
                            className="block text-xs font-semibold text-[var(--ss-ink)]"
                          >
                            What evidence is missing?
                          </label>
                          <textarea
                            id="drawer-missing"
                            rows={3}
                            value={missingEvidence}
                            onChange={(e) => {
                              setMissingEvidence(e.target.value);
                              setFormError("");
                            }}
                            placeholder="e.g., Side-by-side monochrome tonal test and age-bracket cross-tabulation."
                            className="edition-input mt-1.5 w-full p-3 text-xs leading-relaxed"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="drawer-segment"
                            className="block text-xs font-semibold text-[var(--ss-ink)]"
                          >
                            Which audience segment might contradict this insight?
                          </label>
                          <select
                            id="drawer-segment"
                            value={contradictingSegment}
                            onChange={(e) =>
                              setContradictingSegment(e.target.value as SegmentId | "multiple")
                            }
                            className="edition-input mt-1.5 w-full px-3 py-2 text-xs"
                          >
                            {AUDIENCE_SEGMENTS.map((seg) => (
                              <option key={seg.id} value={seg.id}>
                                {seg.name}
                              </option>
                            ))}
                            <option value="multiple">Multiple / cross-segment</option>
                          </select>
                        </div>
                      </>
                    ) : (
                      <>
                        <div>
                          <label
                            htmlFor="drawer-edit-title"
                            className="block text-xs font-semibold text-[var(--ss-ink)]"
                          >
                            Insight title
                          </label>
                          <input
                            id="drawer-edit-title"
                            type="text"
                            value={editTitle}
                            onChange={(e) => {
                              setEditTitle(e.target.value);
                              setFormError("");
                            }}
                            className="edition-input mt-1.5 w-full px-3 py-2 text-sm font-medium"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="drawer-edit-explanation"
                            className="block text-xs font-semibold text-[var(--ss-ink)]"
                          >
                            Concise explanation
                          </label>
                          <textarea
                            id="drawer-edit-explanation"
                            rows={4}
                            value={editExplanation}
                            onChange={(e) => {
                              setEditExplanation(e.target.value);
                              setFormError("");
                            }}
                            className="edition-input mt-1.5 w-full p-3 text-xs leading-relaxed"
                          />
                        </div>
                        <p className="text-[11px] text-[var(--ss-ink-subtle)]">
                          Saving marks this insight as <strong className="text-[var(--ss-ink)]">Human-edited</strong>{" "}
                          while preserving the original AI draft for side-by-side comparison.
                        </p>
                      </>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-3 border-t border-[var(--ss-border)] bg-[var(--ss-surface-muted)] px-6 py-4">
                    <button
                      type="button"
                      onClick={() => {
                        const id = activeDrawerInsight.id;
                        const m = drawer.mode;
                        setDrawer({ kind: "closed" });
                        onOpenInReview(id, m);
                      }}
                      className="text-xs font-medium text-[var(--ss-ink-muted)] hover:text-[var(--ss-ink)] underline underline-offset-4 cursor-pointer"
                    >
                      Open full workspace
                    </button>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setDrawer({ kind: "closed" })}
                        className="px-3 py-2 text-xs font-medium text-[var(--ss-ink-muted)] hover:text-[var(--ss-ink)] cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={drawer.mode === "challenge" ? handleSaveChallenge : handleSaveEdit}
                        className="rounded-xl bg-[var(--ss-accent)] px-4 py-2 text-xs font-medium text-[var(--ss-accent-ink)] hover:bg-[var(--ss-accent-hover)] cursor-pointer"
                      >
                        {drawer.mode === "challenge" ? "Submit challenge" : "Save edit"}
                      </button>
                    </div>
                  </div>
                </>
              )}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
