import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  FileSearch,
  Flag,
  History,
  PenLine,
  RotateCcw,
  Sparkles,
  Undo2,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import type {
  ActivityLogEntry,
  AiResult,
  Insight,
  InsightStatus,
  RewriteInsightOutput,
  ScreenId,
  SegmentId,
} from "../types";
import { AUDIENCE_SEGMENTS, OPPORTUNITIES, SEGMENT_MAP } from "../data/researchData";
import { rewriteInsightWithFeedback } from "../services/aiService";
import {
  AiSourceNotice,
  ConfidenceMeter,
  InsightStatusBadge,
  ProvenanceLabel,
  SynthesisProgress,
} from "./StatusIndicator";
import { EmptyState } from "./ui/DesignPrimitives";

interface HumanReviewScreenProps {
  insights: Insight[];
  activityLog: ActivityLogEntry[];
  searchQuery: string;
  onClearSearch?: () => void;
  focusTarget: { insightId: string; mode?: "challenge" | "edit" } | null;
  onClearFocusTarget: () => void;
  onApprove: (insightId: string) => void;
  onReopen: (insightId: string) => void;
  onEdit: (insightId: string, title: string, explanation: string, note?: string) => void;
  onChallenge: (
    insightId: string,
    challenge: {
      assumption: string;
      missingEvidence: string;
      contradictingSegment: SegmentId | "multiple";
    }
  ) => void;
  onFlagUncertainty: (insightId: string, reason: string) => void;
  onRequestEvidence: (
    insightId: string,
    req: { topic: string; method: string; ownerSegment: SegmentId | "multiple" }
  ) => void;
  onRestoreOriginal: (insightId: string) => void;
  undoBanner: { label: string } | null;
  onUndoLastAction: () => void;
  onDismissUndo: () => void;
  onNavigate: (screen: ScreenId) => void;
  onLogAiQuery: (title: string, detail: string, insightId?: string) => void;
}

type QueueFilter = "all" | InsightStatus;

export function HumanReviewScreen({
  insights,
  activityLog,
  searchQuery,
  onClearSearch,
  focusTarget,
  onClearFocusTarget,
  onApprove,
  onReopen,
  onEdit,
  onChallenge,
  onFlagUncertainty,
  onRequestEvidence,
  onRestoreOriginal,
  undoBanner,
  onUndoLastAction,
  onDismissUndo,
  onNavigate,
  onLogAiQuery,
}: HumanReviewScreenProps) {
  const [queueFilter, setQueueFilter] = useState<QueueFilter>("all");
  const [activeEditor, setActiveEditor] = useState<{
    insightId: string;
    mode: "edit" | "challenge" | "flag" | "evidence";
  } | null>(null);
  const [compareOriginalId, setCompareOriginalId] = useState<Record<string, boolean>>({});
  const [highlightId, setHighlightId] = useState<string | null>(null);

  const [draftTitle, setDraftTitle] = useState("");
  const [draftExplanation, setDraftExplanation] = useState("");
  const [editNote, setEditNote] = useState("");
  const [rewritePrompt, setRewritePrompt] = useState("");
  const [rewriteLoading, setRewriteLoading] = useState(false);
  const [rewriteSuggestion, setRewriteSuggestion] = useState<AiResult<RewriteInsightOutput> | null>(
    null
  );

  const [assumption, setAssumption] = useState("");
  const [missingEvidence, setMissingEvidence] = useState("");
  const [contradictingSegment, setContradictingSegment] = useState<SegmentId | "multiple">("everyday");

  const [flagReason, setFlagReason] = useState("");
  const [evTopic, setEvTopic] = useState("");
  const [evMethod, setEvMethod] = useState("Monadic quantitative concept test");
  const [evSegment, setEvSegment] = useState<SegmentId | "multiple">("everyday");
  const [formError, setFormError] = useState("");

  const startEdit = (insight: Insight) => {
    setDraftTitle(insight.title);
    setDraftExplanation(insight.explanation);
    setEditNote("");
    setRewritePrompt("");
    setRewriteSuggestion(null);
    setFormError("");
    setActiveEditor({ insightId: insight.id, mode: "edit" });
  };

  const startChallenge = (insight: Insight) => {
    setAssumption(insight.challenge?.assumption ?? "");
    setMissingEvidence(insight.challenge?.missingEvidence ?? "");
    setContradictingSegment(
      insight.challenge?.contradictingSegment ?? insight.relevantSegments[0] ?? "multiple"
    );
    setFormError("");
    setActiveEditor({ insightId: insight.id, mode: "challenge" });
  };

  const startFlag = (insight: Insight) => {
    setFlagReason(insight.flagReason ?? "");
    setFormError("");
    setActiveEditor({ insightId: insight.id, mode: "flag" });
  };

  const startEvidenceRequest = (insight: Insight) => {
    setEvTopic(insight.evidenceRequest?.topic ?? "");
    setEvMethod(insight.evidenceRequest?.method ?? "Monadic quantitative concept test");
    setEvSegment(
      insight.evidenceRequest?.ownerSegment ?? insight.relevantSegments[0] ?? "everyday"
    );
    setFormError("");
    setActiveEditor({ insightId: insight.id, mode: "evidence" });
  };

  useEffect(() => {
    if (!focusTarget) return;
    const target = insights.find((i) => i.id === focusTarget.insightId);
    if (!target) return;
    setQueueFilter("all");
    if (focusTarget.mode === "edit") startEdit(target);
    else if (focusTarget.mode === "challenge") startChallenge(target);
    setHighlightId(target.id);
    const el = document.getElementById(`review-${target.id}`);
    if (el) {
      window.setTimeout(() => el.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
    }
    const timer = window.setTimeout(() => {
      setHighlightId(null);
      onClearFocusTarget();
    }, 2200);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusTarget]);

  const counts = useMemo(() => {
    return {
      all: insights.length,
      pending: insights.filter((i) => i.status === "pending").length,
      approved: insights.filter((i) => i.status === "approved").length,
      challenged: insights.filter((i) => i.status === "challenged").length,
      needs_validation: insights.filter((i) => i.status === "needs_validation").length,
      evidence_requested: insights.filter((i) => i.status === "evidence_requested").length,
    };
  }, [insights]);

  const validationQueue = useMemo(
    () =>
      insights.filter(
        (i) =>
          i.status === "needs_validation" ||
          i.status === "challenged" ||
          i.status === "evidence_requested"
      ),
    [insights]
  );

  const visibleInsights = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return insights.filter((i) => {
      if (queueFilter !== "all" && i.status !== queueFilter) return false;
      if (q) {
        const hay = [
          i.code,
          i.title,
          i.explanation,
          i.limitations,
          i.recommendedValidation,
          i.flagReason ?? "",
          i.challenge?.assumption ?? "",
          i.evidenceRequest?.topic ?? "",
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [insights, queueFilter, searchQuery]);

  const insightMap = useMemo(
    () => Object.fromEntries(insights.map((i) => [i.id, i])) as Record<string, Insight>,
    [insights]
  );

  const handleRequestAiRewrite = async (insight: Insight) => {
    if (!rewritePrompt.trim()) {
      setFormError("Describe how you would like AI to refine this insight.");
      return;
    }
    setFormError("");
    setRewriteLoading(true);
    const result = await rewriteInsightWithFeedback(
      { ...insight, title: draftTitle, explanation: draftExplanation },
      rewritePrompt.trim()
    );
    setRewriteSuggestion(result);
    setRewriteLoading(false);
    onLogAiQuery(
      `Requested AI rewrite suggestion: ${insight.code}`,
      `Feedback: "${rewritePrompt.trim()}" (${result.source === "live" ? "live Gemini" : "local demo fallback"}).`,
      insight.id
    );
  };

  const handleSaveEdit = (insight: Insight) => {
    if (!draftTitle.trim() || !draftExplanation.trim()) {
      setFormError("Title and explanation are required.");
      return;
    }
    onEdit(insight.id, draftTitle.trim(), draftExplanation.trim(), editNote.trim() || undefined);
    setActiveEditor(null);
    setRewriteSuggestion(null);
    setFormError("");
  };

  const handleSaveChallenge = (insight: Insight) => {
    if (!assumption.trim() || !missingEvidence.trim()) {
      setFormError("Please complete both the assumption and missing evidence fields.");
      return;
    }
    onChallenge(insight.id, {
      assumption: assumption.trim(),
      missingEvidence: missingEvidence.trim(),
      contradictingSegment,
    });
    setActiveEditor(null);
    setFormError("");
  };

  const handleSaveFlag = (insight: Insight) => {
    onFlagUncertainty(
      insight.id,
      flagReason.trim() || "Flagged during human review — requires additional validation."
    );
    setActiveEditor(null);
    setFormError("");
  };

  const handleSaveEvidenceRequest = (insight: Insight) => {
    if (!evTopic.trim()) {
      setFormError("Please describe what evidence is needed before logging.");
      return;
    }
    onRequestEvidence(insight.id, {
      topic: evTopic.trim(),
      method: evMethod,
      ownerSegment: evSegment,
    });
    setActiveEditor(null);
    setFormError("");
  };

  const focusCard = (insightId: string) => {
    setQueueFilter("all");
    setHighlightId(insightId);
    window.setTimeout(() => {
      document.getElementById(`review-${insightId}`)?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }, 40);
    window.setTimeout(() => setHighlightId(null), 1800);
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <section className="flex flex-col gap-6 border-b border-[var(--ss-border)] pb-7 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-[var(--ss-ink-subtle)]">
            03. Human Review Workspace · Governance & decision trail
          </p>
          <h1 className="font-editorial mt-2.5 text-[clamp(2rem,3.6vw,3rem)] font-normal leading-[1.08] tracking-[-0.02em] text-[var(--ss-ink)]">
            AI proposes. People decide.
          </h1>
          <p className="mt-3 max-w-[64ch] text-[15px] leading-relaxed text-[var(--ss-ink-muted)]">
            Approve sound interpretations, rewrite wording inline (with optional AI-assisted
            drafting), challenge shaky assumptions, or request new research evidence. Every decision
            is reversible and updates the downstream opportunity readiness.
          </p>
        </div>

        <div className="edition-card-flat grid grid-cols-5 gap-3 px-4 py-4 text-xs shrink-0">
          <div>
            <p className="font-mono text-2xl font-semibold text-[var(--ss-ink)] tabular-nums">
              {counts.pending}
            </p>
            <p className="text-[11px] text-[var(--ss-ink-subtle)]">Pending</p>
          </div>
          <div>
            <p className="font-mono text-2xl font-semibold text-[var(--ss-good-text)] tabular-nums">
              {counts.approved}
            </p>
            <p className="text-[11px] text-[var(--ss-ink-subtle)]">Approved</p>
          </div>
          <div>
            <p className="font-mono text-2xl font-semibold text-[var(--ss-warn-text)] tabular-nums">
              {counts.challenged}
            </p>
            <p className="text-[11px] text-[var(--ss-ink-subtle)]">Challenged</p>
          </div>
          <div>
            <p className="font-mono text-2xl font-semibold text-[var(--ss-warn-text)] tabular-nums">
              {counts.needs_validation}
            </p>
            <p className="text-[11px] text-[var(--ss-ink-subtle)]">Flagged</p>
          </div>
          <div>
            <p className="font-mono text-2xl font-semibold text-[var(--ss-info-text)] tabular-nums">
              {counts.evidence_requested}
            </p>
            <p className="text-[11px] text-[var(--ss-ink-subtle)]">Evidence</p>
          </div>
        </div>
      </section>

      {/* Reversible Action Undo Banner */}
      <AnimatePresence>
        {undoBanner && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--ss-radius-sm)] border border-[var(--ss-border-strong)] bg-[var(--ss-surface-elevated)] px-4 py-2.5 text-xs"
            role="status"
          >
            <span className="text-[var(--ss-ink-muted)]">
              <strong className="font-semibold text-[var(--ss-ink)]">Recorded:</strong>{" "}
              {undoBanner.label}
            </span>
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={onUndoLastAction}
                className="inline-flex items-center gap-1.5 font-semibold text-[var(--ss-accent)] hover:underline underline-offset-4 cursor-pointer"
              >
                <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Undo last action</span>
              </button>
              <button
                type="button"
                onClick={onDismissUndo}
                aria-label="Dismiss undo notice"
                className="p-0.5 text-[var(--ss-ink-subtle)] hover:text-[var(--ss-ink)] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Queue Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          className="flex flex-wrap items-center gap-1 border border-[var(--ss-border)] bg-[var(--ss-surface)] p-1 rounded-[var(--ss-radius-sm)]"
          role="tablist"
          aria-label="Filter review queue"
        >
          {(
            [
              { id: "all", label: `All (${counts.all})` },
              { id: "pending", label: `Pending (${counts.pending})` },
              { id: "needs_validation", label: `Needs validation (${counts.needs_validation})` },
              { id: "evidence_requested", label: `Evidence req. (${counts.evidence_requested})` },
              { id: "challenged", label: `Challenged (${counts.challenged})` },
              { id: "approved", label: `Approved (${counts.approved})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={queueFilter === tab.id}
              onClick={() => setQueueFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium transition-colors rounded-lg whitespace-nowrap cursor-pointer ${
                queueFilter === tab.id
                  ? "bg-[var(--ss-accent)] text-[var(--ss-accent-ink)]"
                  : "text-[var(--ss-ink-muted)] hover:text-[var(--ss-ink)]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <p className="text-xs text-[var(--ss-ink-subtle)]">
          {counts.pending === 0
            ? "All insights have received human review."
            : `${counts.pending} AI draft${counts.pending === 1 ? "" : "s"} awaiting your judgment.`}
        </p>
      </div>

      {/* Main Split */}
      <div className="grid gap-7 lg:grid-cols-12 items-start">
        <div className="space-y-5 lg:col-span-8 min-w-0">
          {visibleInsights.length === 0 ? (
            <EmptyState
              title="No insights match this review queue"
              description={
                searchQuery.trim()
                  ? `No insights matched "${searchQuery.trim()}". Reset your queue or search filter to review all items.`
                  : "Switch back to “All” to review, edit, or challenge the remaining insights."
              }
              actionLabel="Show all insights"
              onAction={() => {
                setQueueFilter("all");
                onClearSearch?.();
              }}
            />
          ) : (
            visibleInsights.map((insight) => {
              const editorMode =
                activeEditor?.insightId === insight.id ? activeEditor.mode : null;
              const isModified =
                insight.title !== insight.originalTitle ||
                insight.explanation !== insight.originalExplanation;
              const showingDiff = Boolean(compareOriginalId[insight.id]);
              const isHighlighted = highlightId === insight.id;

              return (
                <article
                  key={insight.id}
                  id={`review-${insight.id}`}
                  className={`edition-card overflow-hidden transition-all scroll-mt-24 ${
                    isHighlighted
                      ? "ring-2 ring-[var(--ss-accent)]"
                      : insight.status === "approved"
                        ? "border-[var(--ss-good-border)]"
                        : insight.status === "evidence_requested"
                          ? "border-[var(--ss-info-border)]"
                          : insight.status === "challenged" || insight.status === "needs_validation"
                            ? "border-[var(--ss-warn-border)]"
                            : ""
                  }`}
                >
                  <div className="p-6">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[var(--ss-ink-subtle)]">
                        <span className="font-mono font-semibold text-[var(--ss-accent)]">
                          {insight.code}
                        </span>
                        <span aria-hidden="true">·</span>
                        <ProvenanceLabel provenance={insight.provenance} />
                        <span aria-hidden="true">·</span>
                        <span className="font-mono text-[11px] tabular-nums">
                          Updated {insight.lastUpdatedAt}
                        </span>
                      </div>
                      <InsightStatusBadge status={insight.status} />
                    </div>

                    <h2 className="font-editorial mt-4 text-2xl font-normal leading-tight text-[var(--ss-ink)]">
                      {insight.title}
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-[var(--ss-ink-muted)]">
                      {insight.explanation}
                    </p>

                    <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[var(--ss-border)] pt-3.5 text-xs text-[var(--ss-ink-subtle)]">
                      <ConfidenceMeter tier={insight.confidenceTier} compact />
                      <span>
                        Segments:{" "}
                        <span className="text-[var(--ss-ink)]">
                          {insight.relevantSegments.map((s) => SEGMENT_MAP[s].shortName).join(", ")}
                        </span>
                      </span>
                      {isModified && (
                        <button
                          type="button"
                          onClick={() =>
                            setCompareOriginalId((prev) => ({
                              ...prev,
                              [insight.id]: !prev[insight.id],
                            }))
                          }
                          className="inline-flex items-center gap-1 font-medium text-[var(--ss-accent)] underline underline-offset-4 cursor-pointer"
                        >
                          <History className="h-3 w-3" aria-hidden="true" />
                          <span>{showingDiff ? "Hide original AI draft" : "Compare with AI draft"}</span>
                        </button>
                      )}
                    </div>

                    {/* Original AI Draft Comparison */}
                    <AnimatePresence initial={false}>
                      {isModified && showingDiff && (
                        <motion.div
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.16 }}
                          className="mt-4 rounded-[var(--ss-radius-sm)] border border-[var(--ss-border)] bg-[var(--ss-surface-muted)] px-4 py-3 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <p className="font-semibold text-[var(--ss-ink-muted)]">
                              Original AI-proposed draft
                            </p>
                            <button
                              type="button"
                              onClick={() => onRestoreOriginal(insight.id)}
                              className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--ss-accent)] hover:underline underline-offset-2 cursor-pointer"
                            >
                              <RotateCcw className="h-3 w-3" aria-hidden="true" />
                              <span>Restore original</span>
                            </button>
                          </div>
                          <p className="mt-1.5 font-medium text-[var(--ss-ink-muted)] line-through">
                            {insight.originalTitle}
                          </p>
                          <p className="mt-1 text-[var(--ss-ink-subtle)] leading-relaxed">
                            {insight.originalExplanation}
                          </p>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {insight.challenge && editorMode !== "challenge" && (
                      <div className="mt-4 rounded-[var(--ss-radius-sm)] border border-[var(--ss-warn-border)] bg-[var(--ss-warn-bg)] p-4 text-xs space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-semibold text-[var(--ss-warn-text)]">
                            Structured challenge logged
                          </p>
                          <span className="font-mono text-[11px] text-[var(--ss-warn-text)] tabular-nums">
                            {insight.challenge.submittedAt}
                          </span>
                        </div>
                        <p className="text-[var(--ss-ink-muted)]">
                          <strong className="text-[var(--ss-ink)]">Assumption:</strong>{" "}
                          {insight.challenge.assumption}
                        </p>
                        <p className="text-[var(--ss-ink-muted)]">
                          <strong className="text-[var(--ss-ink)]">Missing evidence:</strong>{" "}
                          {insight.challenge.missingEvidence}
                        </p>
                        <p className="text-[var(--ss-ink-muted)]">
                          <strong className="text-[var(--ss-ink)]">Contradicting segment:</strong>{" "}
                          {insight.challenge.contradictingSegment === "multiple"
                            ? "Multiple / cross-segment"
                            : SEGMENT_MAP[insight.challenge.contradictingSegment].name}
                        </p>
                      </div>
                    )}

                    {insight.status === "needs_validation" && insight.flagReason && editorMode !== "flag" && (
                      <div className="mt-4 rounded-[var(--ss-radius-sm)] border border-[var(--ss-warn-border)] bg-[var(--ss-warn-bg)] px-4 py-3 text-xs">
                        <strong className="font-semibold text-[var(--ss-warn-text)]">
                          In validation queue:
                        </strong>{" "}
                        <span className="text-[var(--ss-ink)]">{insight.flagReason}</span>
                      </div>
                    )}

                    {insight.evidenceRequest && editorMode !== "evidence" && (
                      <div className="mt-4 rounded-[var(--ss-radius-sm)] border border-[var(--ss-info-border)] bg-[var(--ss-info-bg)] px-4 py-3 text-xs space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-semibold text-[var(--ss-info-text)]">
                            Additional evidence requested
                          </p>
                          <span className="font-mono text-[11px] text-[var(--ss-info-text)] tabular-nums">
                            {insight.evidenceRequest.requestedAt}
                          </span>
                        </div>
                        <p className="text-[var(--ss-ink)]">{insight.evidenceRequest.topic}</p>
                        <p className="text-[11px] text-[var(--ss-ink-muted)]">
                          {insight.evidenceRequest.method} ·{" "}
                          {insight.evidenceRequest.ownerSegment === "multiple"
                            ? "Cross-segment"
                            : SEGMENT_MAP[insight.evidenceRequest.ownerSegment].name}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Inline Editors */}
                  <AnimatePresence initial={false}>
                    {editorMode === "edit" && (
                      <motion.div
                        key="inline-edit"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.18 }}
                        className="border-t border-[var(--ss-border)] bg-[var(--ss-surface-muted)] p-6 space-y-4"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-xs font-semibold text-[var(--ss-ink)]">
                            Edit insight interpretation
                          </h3>
                          <span className="text-[11px] text-[var(--ss-ink-subtle)]">
                            Original AI draft stays archived
                          </span>
                        </div>

                        {formError && (
                          <p className="rounded-lg border border-[var(--ss-warn-border)] bg-[var(--ss-warn-bg)] px-3 py-2 text-xs text-[var(--ss-warn-text)]">
                            {formError}
                          </p>
                        )}

                        <div>
                          <label
                            htmlFor={`edit-title-${insight.id}`}
                            className="block text-[11px] font-medium text-[var(--ss-ink-muted)]"
                          >
                            Insight title
                          </label>
                          <input
                            id={`edit-title-${insight.id}`}
                            type="text"
                            value={draftTitle}
                            onChange={(e) => {
                              setDraftTitle(e.target.value);
                              setFormError("");
                            }}
                            className="edition-input mt-1 w-full px-3 py-2 text-sm font-medium"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor={`edit-exp-${insight.id}`}
                            className="block text-[11px] font-medium text-[var(--ss-ink-muted)]"
                          >
                            Explanation
                          </label>
                          <textarea
                            id={`edit-exp-${insight.id}`}
                            rows={3}
                            value={draftExplanation}
                            onChange={(e) => {
                              setDraftExplanation(e.target.value);
                              setFormError("");
                            }}
                            className="edition-input mt-1 w-full p-3 text-xs leading-relaxed"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor={`edit-note-${insight.id}`}
                            className="block text-[11px] font-medium text-[var(--ss-ink-muted)]"
                          >
                            Optional edit note (recorded in activity log)
                          </label>
                          <input
                            id={`edit-note-${insight.id}`}
                            type="text"
                            value={editNote}
                            onChange={(e) => setEditNote(e.target.value)}
                            placeholder="e.g., Removed unsupported age claim; emphasized Everyday split"
                            className="edition-input mt-1 w-full px-3 py-2 text-xs"
                          />
                        </div>

                        <div className="border-t border-[var(--ss-border)] pt-4 space-y-2.5">
                          <label
                            htmlFor={`rewrite-prompt-${insight.id}`}
                            className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--ss-ink)]"
                          >
                            <Sparkles className="h-3.5 w-3.5 text-[var(--ss-accent)]" aria-hidden="true" />
                            <span>Optional: ask AI to rewrite based on your feedback</span>
                          </label>
                          <div className="flex flex-col gap-2 sm:flex-row">
                            <input
                              id={`rewrite-prompt-${insight.id}`}
                              type="text"
                              value={rewritePrompt}
                              onChange={(e) => {
                                setRewritePrompt(e.target.value);
                                setFormError("");
                              }}
                              placeholder={
                                insight.id === "ins-style"
                                  ? "e.g., Remove 'younger' age assumption and mention tonal colorways"
                                  : insight.id === "ins-price"
                                    ? "e.g., Make wording more cautious and note discount sensitivity"
                                    : "e.g., Include all-day walking comfort and durability"
                              }
                              className="edition-input flex-1 px-3 py-2 text-xs"
                            />
                            <button
                              type="button"
                              onClick={() => void handleRequestAiRewrite(insight)}
                              disabled={rewriteLoading}
                              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[var(--ss-accent)] bg-[var(--ss-surface)] px-3.5 py-2 text-xs font-medium text-[var(--ss-accent)] hover:bg-[var(--ss-accent-soft)] disabled:opacity-60 whitespace-nowrap cursor-pointer"
                            >
                              <span>{rewriteLoading ? "Drafting…" : "Suggest rewrite"}</span>
                            </button>
                          </div>

                          {rewriteLoading && (
                            <SynthesisProgress label="Drafting alternative wording from your feedback…" />
                          )}

                          {!rewriteLoading && rewriteSuggestion && (
                            <div className="edition-card-flat p-4 space-y-2.5 text-xs">
                              <p className="font-semibold text-[var(--ss-ink)]">
                                Suggested rewrite (review before applying)
                              </p>
                              <p className="font-editorial text-lg text-[var(--ss-ink)]">
                                {rewriteSuggestion.data.suggestedTitle}
                              </p>
                              <p className="leading-relaxed text-[var(--ss-ink-muted)]">
                                {rewriteSuggestion.data.suggestedExplanation}
                              </p>
                              <p className="text-[11px] text-[var(--ss-ink-subtle)]">
                                <strong className="text-[var(--ss-ink)]">What changed:</strong>{" "}
                                {rewriteSuggestion.data.changeRationale}
                              </p>
                              <div className="flex flex-wrap items-center gap-2 pt-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setDraftTitle(rewriteSuggestion.data.suggestedTitle);
                                    setDraftExplanation(rewriteSuggestion.data.suggestedExplanation);
                                    setEditNote(
                                      editNote || `Refined using feedback: ${rewritePrompt.trim()}`
                                    );
                                    setRewriteSuggestion(null);
                                  }}
                                  className="rounded-lg bg-[var(--ss-accent)] px-3 py-1.5 text-xs font-medium text-[var(--ss-accent-ink)] hover:bg-[var(--ss-accent-hover)] cursor-pointer"
                                >
                                  Apply into draft
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setRewriteSuggestion(null)}
                                  className="px-2.5 py-1.5 text-xs font-medium text-[var(--ss-ink-muted)] hover:text-[var(--ss-ink)] cursor-pointer"
                                >
                                  Discard
                                </button>
                              </div>
                              <AiSourceNotice
                                source={rewriteSuggestion.source}
                                notice={rewriteSuggestion.notice}
                              />
                            </div>
                          )}
                        </div>

                        <div className="flex items-center justify-end gap-2 border-t border-[var(--ss-border)] pt-4">
                          <button
                            type="button"
                            onClick={() => {
                              setActiveEditor(null);
                              setFormError("");
                            }}
                            className="px-3.5 py-2 text-xs font-medium text-[var(--ss-ink-muted)] hover:text-[var(--ss-ink)] cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSaveEdit(insight)}
                            className="rounded-xl bg-[var(--ss-accent)] px-4 py-2 text-xs font-medium text-[var(--ss-accent-ink)] hover:bg-[var(--ss-accent-hover)] cursor-pointer"
                          >
                            Save human edit
                          </button>
                        </div>
                      </motion.div>
                    )}

                    {editorMode === "challenge" && (
                      <motion.div
                        key="inline-challenge"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.18 }}
                        className="border-t border-[var(--ss-border)] bg-[var(--ss-warn-bg)] p-6 space-y-4"
                      >
                        <h3 className="text-xs font-semibold text-[var(--ss-warn-text)]">
                          Structured challenge panel
                        </h3>

                        {formError && (
                          <p className="rounded-lg border border-[var(--ss-warn-border)] bg-[var(--ss-surface)] px-3 py-2 text-xs text-[var(--ss-warn-text)]">
                            {formError}
                          </p>
                        )}

                        <div>
                          <label
                            htmlFor={`ch-assumption-${insight.id}`}
                            className="block text-[11px] font-medium text-[var(--ss-ink)]"
                          >
                            What assumption should be challenged?
                          </label>
                          <textarea
                            id={`ch-assumption-${insight.id}`}
                            rows={2}
                            value={assumption}
                            onChange={(e) => {
                              setAssumption(e.target.value);
                              setFormError("");
                            }}
                            placeholder="Identify the underlying leap the AI is making…"
                            className="edition-input mt-1 w-full p-2.5 text-xs leading-relaxed"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor={`ch-missing-${insight.id}`}
                            className="block text-[11px] font-medium text-[var(--ss-ink)]"
                          >
                            What evidence is missing?
                          </label>
                          <textarea
                            id={`ch-missing-${insight.id}`}
                            rows={2}
                            value={missingEvidence}
                            onChange={(e) => {
                              setMissingEvidence(e.target.value);
                              setFormError("");
                            }}
                            placeholder="What test, slice, or physical proof would resolve this?"
                            className="edition-input mt-1 w-full p-2.5 text-xs leading-relaxed"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor={`ch-seg-${insight.id}`}
                            className="block text-[11px] font-medium text-[var(--ss-ink)]"
                          >
                            Which audience segment might contradict this insight?
                          </label>
                          <select
                            id={`ch-seg-${insight.id}`}
                            value={contradictingSegment}
                            onChange={(e) =>
                              setContradictingSegment(e.target.value as SegmentId | "multiple")
                            }
                            className="edition-input mt-1 w-full px-3 py-2 text-xs"
                          >
                            {AUDIENCE_SEGMENTS.map((seg) => (
                              <option key={seg.id} value={seg.id}>
                                {seg.name}
                              </option>
                            ))}
                            <option value="multiple">Multiple / cross-segment</option>
                          </select>
                        </div>

                        <div className="flex items-center justify-end gap-2 pt-2">
                          <button
                            type="button"
                            onClick={() => {
                              setActiveEditor(null);
                              setFormError("");
                            }}
                            className="px-3.5 py-2 text-xs font-medium text-[var(--ss-ink-muted)] hover:text-[var(--ss-ink)] cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSaveChallenge(insight)}
                            className="rounded-xl bg-[var(--ss-accent)] px-4 py-2 text-xs font-medium text-[var(--ss-accent-ink)] hover:bg-[var(--ss-accent-hover)] cursor-pointer"
                          >
                            Log challenge
                          </button>
                        </div>
                      </motion.div>
                    )}

                    {editorMode === "flag" && (
                      <motion.div
                        key="inline-flag"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.16 }}
                        className="border-t border-[var(--ss-border)] bg-[var(--ss-warn-bg)] p-5 space-y-3"
                      >
                        <label
                          htmlFor={`flag-r-${insight.id}`}
                          className="block text-xs font-semibold text-[var(--ss-ink)]"
                        >
                          Validation question (adds insight to the review queue)
                        </label>
                        <div className="flex flex-col gap-2 sm:flex-row">
                          <input
                            id={`flag-r-${insight.id}`}
                            type="text"
                            value={flagReason}
                            onChange={(e) => setFlagReason(e.target.value)}
                            placeholder="e.g., Verify price elasticity with real checkout choice options"
                            className="edition-input flex-1 px-3 py-2 text-xs"
                          />
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleSaveFlag(insight)}
                              className="rounded-lg bg-[var(--ss-accent)] px-3.5 py-2 text-xs font-medium text-[var(--ss-accent-ink)] hover:bg-[var(--ss-accent-hover)] whitespace-nowrap cursor-pointer"
                            >
                              Add to queue
                            </button>
                            <button
                              type="button"
                              onClick={() => setActiveEditor(null)}
                              className="px-3 py-2 text-xs font-medium text-[var(--ss-ink-muted)] hover:text-[var(--ss-ink)] cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      </motion.div>
                    )}
                    {editorMode === "evidence" && (
                      <motion.div
                        key="inline-evidence"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.16 }}
                        className="border-t border-[var(--ss-border)] bg-[var(--ss-info-bg)] p-6 space-y-3"
                      >
                        <h3 className="text-xs font-semibold text-[var(--ss-info-text)]">
                          Request additional research evidence
                        </h3>

                        {formError && (
                          <p className="rounded-lg border border-[var(--ss-warn-border)] bg-[var(--ss-surface)] px-3 py-2 text-xs text-[var(--ss-warn-text)]">
                            {formError}
                          </p>
                        )}

                        <div className="grid gap-3 sm:grid-cols-3">
                          <div className="sm:col-span-2">
                            <label
                              htmlFor={`rev-ev-topic-${insight.id}`}
                              className="block text-[11px] font-medium text-[var(--ss-ink)]"
                            >
                              Specific evidence question
                            </label>
                            <input
                              id={`rev-ev-topic-${insight.id}`}
                              type="text"
                              value={evTopic}
                              onChange={(e) => {
                                setEvTopic(e.target.value);
                                setFormError("");
                              }}
                              placeholder="e.g., Test whether monochrome colorways lift Style-conscious conversion"
                              className="edition-input mt-1 w-full px-3 py-2 text-xs"
                            />
                          </div>
                          <div>
                            <label
                              htmlFor={`rev-ev-seg-${insight.id}`}
                              className="block text-[11px] font-medium text-[var(--ss-ink)]"
                            >
                              Segment scope
                            </label>
                            <select
                              id={`rev-ev-seg-${insight.id}`}
                              value={evSegment}
                              onChange={(e) => setEvSegment(e.target.value as SegmentId | "multiple")}
                              className="edition-input mt-1 w-full px-3 py-2 text-xs"
                            >
                              {AUDIENCE_SEGMENTS.map((seg) => (
                                <option key={seg.id} value={seg.id}>
                                  {seg.name}
                                </option>
                              ))}
                              <option value="multiple">Multiple / cross-segment</option>
                            </select>
                          </div>
                        </div>

                        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between pt-1">
                          <div className="flex items-center gap-2">
                            <label
                              htmlFor={`rev-ev-method-${insight.id}`}
                              className="text-[11px] font-medium text-[var(--ss-ink)] whitespace-nowrap"
                            >
                              Method
                            </label>
                            <select
                              id={`rev-ev-method-${insight.id}`}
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
                              onClick={() => handleSaveEvidenceRequest(insight)}
                              className="rounded-lg bg-[var(--ss-accent)] px-3.5 py-2 text-xs font-medium text-[var(--ss-accent-ink)] hover:bg-[var(--ss-accent-hover)] whitespace-nowrap cursor-pointer"
                            >
                              Log evidence request
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setActiveEditor(null);
                                setFormError("");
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

                  {/* Action Controls */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--ss-border)] bg-[var(--ss-surface-elevated)] px-6 py-3.5">
                    <div className="flex flex-wrap items-center gap-2">
                      {insight.status === "approved" ? (
                        <button
                          type="button"
                          onClick={() => onReopen(insight.id)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--ss-good-border)] bg-[var(--ss-good-bg)] px-3.5 py-1.5 text-xs font-medium text-[var(--ss-good-text)] whitespace-nowrap cursor-pointer"
                        >
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Approved · Reopen</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            if (activeEditor?.insightId === insight.id) setActiveEditor(null);
                            onApprove(insight.id);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--ss-accent)] px-3.5 py-1.5 text-xs font-medium text-[var(--ss-accent-ink)] transition-colors hover:bg-[var(--ss-accent-hover)] whitespace-nowrap cursor-pointer"
                        >
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Accept</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() =>
                          editorMode === "edit" ? setActiveEditor(null) : startEdit(insight)
                        }
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                          editorMode === "edit"
                            ? "border-[var(--ss-accent)] bg-[var(--ss-accent-soft)] text-[var(--ss-accent)]"
                            : "border-[var(--ss-border-strong)] bg-[var(--ss-surface)] text-[var(--ss-ink)] hover:border-[var(--ss-accent)]"
                        }`}
                      >
                        <PenLine className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Edit</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          editorMode === "challenge"
                            ? setActiveEditor(null)
                            : startChallenge(insight)
                        }
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                          editorMode === "challenge"
                            ? "border-[var(--ss-warn-border)] bg-[var(--ss-warn-bg)] text-[var(--ss-warn-text)]"
                            : "border-[var(--ss-border-strong)] bg-[var(--ss-surface)] text-[var(--ss-ink)] hover:border-[var(--ss-warn-border)] hover:text-[var(--ss-warn-text)]"
                        }`}
                      >
                        <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Challenge</span>
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          editorMode === "evidence"
                            ? setActiveEditor(null)
                            : startEvidenceRequest(insight)
                        }
                        className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap cursor-pointer ${
                          editorMode === "evidence" || insight.status === "evidence_requested"
                            ? "text-[var(--ss-info-text)]"
                            : "text-[var(--ss-ink-muted)] hover:text-[var(--ss-info-text)]"
                        }`}
                      >
                        <FileSearch className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>
                          {insight.status === "evidence_requested"
                            ? "Update request"
                            : "Request evidence"}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          editorMode === "flag" ? setActiveEditor(null) : startFlag(insight)
                        }
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ss-ink-muted)] hover:text-[var(--ss-warn-text)] whitespace-nowrap cursor-pointer"
                      >
                        <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>
                          {insight.status === "needs_validation"
                            ? "Edit flag"
                            : "Flag uncertainty"}
                        </span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>

        {/* Sticky Right Rail: Validation Queue + Activity Log */}
        <aside className="space-y-5 lg:col-span-4 lg:sticky lg:top-24">
          <section className="edition-card p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xs font-semibold text-[var(--ss-ink)]">Validation queue</h2>
              <span className="font-mono text-[11px] text-[var(--ss-ink-subtle)] tabular-nums">
                {validationQueue.length} open
              </span>
            </div>
            {validationQueue.length === 0 ? (
              <p className="mt-3 text-xs leading-relaxed text-[var(--ss-ink-subtle)]">
                No flagged or challenged insights right now. Use “Flag uncertainty” or “Challenge”
                on any card to track unresolved questions here.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-[var(--ss-border)]">
                {validationQueue.map((item) => (
                  <li key={item.id} className="py-3 first:pt-0 last:pb-0">
                    <button
                      type="button"
                      onClick={() => focusCard(item.id)}
                      className="w-full text-left group cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] text-[var(--ss-warn-text)]">
                          {item.code}
                        </span>
                        <InsightStatusBadge status={item.status} />
                      </div>
                      <p className="mt-1 text-xs font-semibold text-[var(--ss-ink)] group-hover:underline underline-offset-4">
                        {item.title}
                      </p>
                      <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--ss-ink-muted)] line-clamp-2">
                        {item.status === "challenged" && item.challenge
                          ? item.challenge.missingEvidence
                          : item.status === "evidence_requested" && item.evidenceRequest
                            ? item.evidenceRequest.topic
                            : item.flagReason}
                      </p>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Downstream Opportunity Impact */}
          <section className="edition-card p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xs font-semibold text-[var(--ss-ink)]">
                Downstream opportunity impact
              </h2>
              <button
                type="button"
                onClick={() => onNavigate("opportunities")}
                className="text-[11px] font-medium text-[var(--ss-accent)] hover:underline underline-offset-4 cursor-pointer"
              >
                Compare A/B/C
              </button>
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-[var(--ss-ink-subtle)]">
              Live governance readiness of each candidate direction based on its supporting insights.
            </p>
            <ul className="mt-3 divide-y divide-[var(--ss-border)]">
              {OPPORTUNITIES.map((opp) => {
                const deps = opp.supportingInsightIds
                  .map((id) => insightMap[id])
                  .filter(Boolean);
                const approvedDeps = deps.filter((d) => d.status === "approved").length;
                const blockedDeps = deps.filter(
                  (d) =>
                    d.status === "challenged" ||
                    d.status === "needs_validation" ||
                    d.status === "evidence_requested"
                ).length;

                return (
                  <li key={opp.id} className="py-2.5 first:pt-0 last:pb-0 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[var(--ss-ink)]">
                        {opp.letter}. {opp.title}
                      </span>
                      <span
                        className={`font-mono text-[10px] font-medium tabular-nums ${
                          blockedDeps > 0
                            ? "text-[var(--ss-warn-text)]"
                            : approvedDeps === deps.length
                              ? "text-[var(--ss-good-text)]"
                              : "text-[var(--ss-ink-subtle)]"
                        }`}
                      >
                        {approvedDeps}/{deps.length} approved
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-[var(--ss-ink-muted)]">
                      {blockedDeps > 0
                        ? `${blockedDeps} supporting insight${blockedDeps > 1 ? "s" : ""} flagged or challenged`
                        : approvedDeps === deps.length
                          ? "All supporting insights human-verified"
                          : "Awaiting final human sign-off"}
                    </p>
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="edition-card p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xs font-semibold text-[var(--ss-ink)]">Review activity log</h2>
              <span className="font-mono text-[11px] text-[var(--ss-ink-subtle)] tabular-nums">
                {activityLog.length} events
              </span>
            </div>
            <ol className="mt-4 max-h-[360px] space-y-3.5 overflow-y-auto pr-1 divide-y divide-[var(--ss-border)]">
              {activityLog.map((entry) => (
                <li key={entry.id} className="pt-3.5 first:pt-0">
                  <div className="flex items-center justify-between gap-2 text-[10px] text-[var(--ss-ink-subtle)]">
                    <span
                      className={
                        entry.actor === "Human reviewer"
                          ? "font-semibold text-[var(--ss-accent)]"
                          : "font-medium text-[var(--ss-ink-subtle)]"
                      }
                    >
                      {entry.actor}
                    </span>
                    <span className="font-mono tabular-nums">{entry.timestamp}</span>
                  </div>
                  <p className="mt-0.5 text-xs font-medium text-[var(--ss-ink)]">{entry.title}</p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--ss-ink-muted)]">
                    {entry.detail}
                  </p>
                </li>
              ))}
            </ol>
          </section>

          <button
            type="button"
            onClick={() => onNavigate("opportunities")}
            className="flex w-full items-center justify-between rounded-xl bg-[var(--ss-accent)] px-4 py-3 text-xs font-medium text-[var(--ss-accent-ink)] transition-colors hover:bg-[var(--ss-accent-hover)] cursor-pointer"
          >
            <span>Proceed to opportunity mapping</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </aside>
      </div>
    </div>
  );
}
