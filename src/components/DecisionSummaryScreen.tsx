import { useMemo, useState } from "react";
import { AlertCircle, ArrowRight, Check, Copy, Download, Printer } from "lucide-react";
import type {
  ActivityLogEntry,
  Insight,
  NextResearchStep,
  OpportunityDirection,
  ScreenId,
} from "../types";
import {
  AUDIENCE_SEGMENTS,
  CONFLICTING_SIGNALS,
  OPPORTUNITIES,
  SEGMENT_MAP,
  STUDY_META,
} from "../data/researchData";
import { ConceptImage } from "./ConceptImage";
import { InsightStatusBadge, ProvenanceLabel } from "./StatusIndicator";

interface DecisionSummaryScreenProps {
  insights: Insight[];
  selectedOpportunityId: OpportunityDirection["id"] | null;
  decisionRationale: string;
  onChangeRationale: (value: string) => void;
  nextSteps: NextResearchStep[];
  onToggleStep: (stepId: string) => void;
  activityLog: ActivityLogEntry[];
  onNavigate: (screen: ScreenId) => void;
  onPrintReport: () => void;
}

export function DecisionSummaryScreen({
  insights,
  selectedOpportunityId,
  decisionRationale,
  onChangeRationale,
  nextSteps,
  onToggleStep,
  activityLog,
  onNavigate,
  onPrintReport,
}: DecisionSummaryScreenProps) {
  const [copied, setCopied] = useState(false);
  const [actionFeedback, setActionFeedback] = useState<{
    tone: "good" | "warn";
    text: string;
  } | null>(null);

  const selectedOpp = OPPORTUNITIES.find((o) => o.id === selectedOpportunityId) ?? null;

  const stats = useMemo(() => {
    const reviewed = insights.filter((i) => i.status !== "pending").length;
    const approved = insights.filter((i) => i.status === "approved").length;
    const challenged = insights.filter((i) => i.status === "challenged").length;
    const flagged = insights.filter((i) => i.status === "needs_validation").length;
    const evidenceRequested = insights.filter((i) => i.status === "evidence_requested").length;
    const humanEvents = activityLog.filter((e) => e.actor === "Human reviewer").length;
    return { reviewed, approved, challenged, flagged, evidenceRequested, humanEvents };
  }, [insights, activityLog]);

  const approvedInsights = insights.filter((i) => i.status === "approved");
  const otherInsights = insights.filter((i) => i.status !== "approved");

  const unresolvedQuestions = useMemo(() => {
    const items: { source: string; question: string }[] = [];
    for (const ins of insights) {
      if (ins.status === "needs_validation" && ins.flagReason) {
        items.push({ source: `${ins.code} · Flagged uncertainty`, question: ins.flagReason });
      }
      if (ins.challenge) {
        const seg =
          ins.challenge.contradictingSegment === "multiple"
            ? "multiple segments"
            : SEGMENT_MAP[ins.challenge.contradictingSegment].shortName;
        items.push({
          source: `${ins.code} · Challenged (${seg})`,
          question: `${ins.challenge.assumption} — Missing: ${ins.challenge.missingEvidence}`,
        });
      }
      if (ins.evidenceRequest) {
        const seg =
          ins.evidenceRequest.ownerSegment === "multiple"
            ? "Cross-segment"
            : SEGMENT_MAP[ins.evidenceRequest.ownerSegment].shortName;
        items.push({
          source: `${ins.code} · Evidence requested (${seg})`,
          question: `${ins.evidenceRequest.topic} [${ins.evidenceRequest.method}]`,
        });
      }
    }
    if (selectedOpp) {
      for (const q of selectedOpp.openQuestions) {
        items.push({ source: `Direction ${selectedOpp.letter} · Open question`, question: q });
      }
    }
    return items;
  }, [insights, selectedOpp]);

  const showFeedback = (tone: "good" | "warn", text: string) => {
    setActionFeedback({ tone, text });
    window.setTimeout(() => {
      setActionFeedback((curr) => (curr?.text === text ? null : curr));
    }, 3200);
  };

  const buildMarkdownBrief = () => {
    const lines: string[] = [
      `# SIGNAL / SHIFT — Decision Validation Brief`,
      `**Project:** ${STUDY_META.projectName} (${STUDY_META.season})`,
      `**Sample:** ${STUDY_META.totalResponses.toLocaleString()} fictional consumer responses across 4 segments`,
      `**Notice:** ${STUDY_META.disclaimer}`,
      ``,
      `## Executive Summary`,
      `- Reviewed insights: ${stats.reviewed} / ${insights.length}`,
      `- Approved insights: ${stats.approved}`,
      `- Challenged: ${stats.challenged} | Flagged: ${stats.flagged} | Evidence requested: ${stats.evidenceRequested}`,
      `- Selected candidate: ${
        selectedOpp
          ? `Direction ${selectedOpp.letter} — ${selectedOpp.title} (Recommended for further validation)`
          : "Not yet selected"
      }`,
      ``,
      `## Key Consumer Evidence Snapshot`,
      ...AUDIENCE_SEGMENTS.map(
        (seg) =>
          `- **${seg.name}** (${seg.count} responses, ${seg.sharePct}% share, median WTP $${seg.medianWtp}): ${seg.primaryDriver}`
      ),
      ``,
      `## Recommended Direction for Further Validation`,
      selectedOpp
        ? [
            `**${selectedOpp.letter}. ${selectedOpp.title}** (${selectedOpp.targetPriceBand} · ${selectedOpp.targetWeight})`,
            `Focus: ${selectedOpp.focus}`,
            `Target audience: ${selectedOpp.targetAudience}`,
            `Product direction: ${selectedOpp.productDirection}`,
            ``,
            `### Human Rationale`,
            decisionRationale.trim() || "No custom rationale recorded yet.",
            ``,
            `### Product Trade-offs`,
            ...selectedOpp.keyTradeOffs.map((t) => `- ${t}`),
            ``,
            `### Validation Hypothesis`,
            selectedOpp.validationHypothesis,
          ].join("\n")
        : "No direction has been recommended yet.",
      ``,
      `## Insights Review Record`,
      ...insights.map(
        (i) =>
          `- **${i.code} — ${i.title}** [${i.status} | ${i.provenance}]: ${i.explanation} (Limitation: ${i.limitations})`
      ),
      ``,
      `## Unresolved Questions & Evidence Requests`,
      ...(unresolvedQuestions.length > 0
        ? unresolvedQuestions.map((u) => `- **${u.source}:** ${u.question}`)
        : ["- No unresolved questions currently logged."]),
      ``,
      `## Risks & Methodological Limitations`,
      ...insights.map((i) => `- **${i.code} limitation:** ${i.limitations}`),
      `- **Static-concept limitation:** Findings reflect stated reactions to static concepts rather than blind physical wear trials.`,
      ``,
      `## Recommended Next Research Steps`,
      ...nextSteps.map(
        (s) => `- [${s.completed ? "x" : " "}] **${s.phase} — ${s.title}:** ${s.method} (${s.sampleNote})`
      ),
      ``,
      `---`,
      `*AI should not replace human judgment. It should make better judgment possible.*`,
    ];
    return lines.join("\n");
  };

  const handleCopyBrief = async () => {
    const markdown = buildMarkdownBrief();
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(markdown);
      } else {
        throw new Error("Clipboard API unavailable");
      }
      setCopied(true);
      showFeedback("good", "Decision brief copied to clipboard as Markdown.");
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      try {
        const ta = document.createElement("textarea");
        ta.value = markdown;
        ta.setAttribute("readonly", "");
        ta.className = "fixed -left-[9999px] top-0 opacity-0";
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand("copy");
        document.body.removeChild(ta);
        if (ok) {
          setCopied(true);
          showFeedback("good", "Decision brief copied to clipboard as Markdown.");
          window.setTimeout(() => setCopied(false), 2200);
          return;
        }
      } catch {
        // Fall through to error banner
      }
      setCopied(false);
      showFeedback(
        "warn",
        "Clipboard access was blocked by the browser frame. Use Export .md instead."
      );
    }
  };

  const handleDownloadMarkdown = () => {
    try {
      const blob = new Blob([buildMarkdownBrief()], { type: "text/markdown;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "signal-shift-decision-brief.md";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      showFeedback("good", "Downloaded signal-shift-decision-brief.md.");
    } catch {
      showFeedback("warn", "Could not generate .md download in this browser context.");
    }
  };

  const handleTriggerPrint = () => {
    try {
      onPrintReport();
      showFeedback("good", "Print dialog opened for executive brief.");
    } catch {
      showFeedback("warn", "Unable to open the print dialog in this window.");
    }
  };

  const completedSteps = nextSteps.filter((s) => s.completed).length;

  return (
    <div className="space-y-8">
      {/* Print-only letterhead */}
      <div className="print-only hidden border-b border-[#171917] pb-3 mb-6">
        <div className="flex items-baseline justify-between">
          <span className="text-sm font-bold tracking-[0.12em]">SIGNAL / SHIFT</span>
          <span className="font-mono text-[10px] text-[#4A4E49]">
            {STUDY_META.projectName} · {STUDY_META.season} · Fictional demo data
          </span>
        </div>
      </div>

      {/* Header */}
      <section className="flex flex-col gap-6 border-b border-[var(--ss-border)] pb-7 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-[var(--ss-ink-subtle)]">
            05. Decision Summary · Validation brief · {STUDY_META.projectName}
          </p>
          <h1 className="font-editorial mt-2.5 text-[clamp(2rem,3.6vw,3rem)] font-normal leading-[1.08] tracking-[-0.02em] text-[var(--ss-ink)]">
            From 1,284 signals to one clear direction.
          </h1>
          <p className="mt-3 max-w-[64ch] text-[15px] leading-relaxed text-[var(--ss-ink-muted)]">
            A concise, export-ready record connecting fictional consumer evidence, AI synthesis,
            human edits and challenges, and the recommended candidate for further validation.
          </p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopyBrief}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--ss-border-strong)] bg-[var(--ss-surface)] px-3.5 py-2 text-xs font-medium text-[var(--ss-ink)] hover:border-[var(--ss-accent)] whitespace-nowrap cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-[var(--ss-good-text)]" aria-hidden="true" />
                <span>Copied brief</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Copy summary</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleDownloadMarkdown}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--ss-border-strong)] bg-[var(--ss-surface)] px-3.5 py-2 text-xs font-medium text-[var(--ss-ink)] hover:border-[var(--ss-accent)] whitespace-nowrap cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Export .md</span>
          </button>
          <button
            type="button"
            onClick={handleTriggerPrint}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--ss-accent)] px-4 py-2 text-xs font-medium text-[var(--ss-accent-ink)] hover:bg-[var(--ss-accent-hover)] whitespace-nowrap cursor-pointer"
          >
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Print report</span>
          </button>
        </div>
      </section>

      {actionFeedback && (
        <div
          role="status"
          className={`no-print flex items-center gap-2 rounded-[var(--ss-radius-sm)] border px-4 py-2.5 text-xs font-medium ${
            actionFeedback.tone === "good"
              ? "border-[var(--ss-good-border)] bg-[var(--ss-good-bg)] text-[var(--ss-good-text)]"
              : "border-[var(--ss-warn-border)] bg-[var(--ss-warn-bg)] text-[var(--ss-warn-text)]"
          }`}
        >
          {actionFeedback.tone === "good" ? (
            <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          ) : (
            <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          )}
          <span>{actionFeedback.text}</span>
        </div>
      )}

      {/* Draft Prompt */}
      {(stats.reviewed < insights.length || !selectedOpp) && (
        <div className="no-print flex flex-col gap-3 rounded-[var(--ss-radius)] border border-[var(--ss-warn-border)] bg-[var(--ss-warn-bg)] px-5 py-4 text-xs sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-semibold text-[var(--ss-warn-text)]">Draft brief in progress</p>
            <p className="mt-0.5 text-[var(--ss-ink-muted)]">
              {stats.reviewed < insights.length
                ? `${insights.length - stats.reviewed} insight${
                    insights.length - stats.reviewed === 1 ? "" : "s"
                  } still await human review. `
                : ""}
              {!selectedOpp
                ? "No product direction has been recommended for validation yet."
                : ""}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {stats.reviewed < insights.length && (
              <button
                type="button"
                onClick={() => onNavigate("review")}
                className="font-medium text-[var(--ss-ink)] underline underline-offset-4 cursor-pointer"
              >
                Finish review
              </button>
            )}
            {!selectedOpp && (
              <button
                type="button"
                onClick={() => onNavigate("opportunities")}
                className="font-medium text-[var(--ss-ink)] underline underline-offset-4 cursor-pointer"
              >
                Select direction
              </button>
            )}
          </div>
        </div>
      )}

      {/* Summary Tally */}
      <section className="print-card grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="edition-card p-5">
          <p className="text-xs text-[var(--ss-ink-subtle)]">Reviewed insights</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-[var(--ss-ink)] tabular-nums">
            {stats.reviewed} / {insights.length}
          </p>
          <p className="mt-1 text-[11px] text-[var(--ss-ink-muted)]">
            {stats.humanEvents} logged human action{stats.humanEvents === 1 ? "" : "s"}
          </p>
        </div>
        <div className="edition-card p-5">
          <p className="text-xs text-[var(--ss-ink-subtle)]">Approved insights</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-[var(--ss-good-text)] tabular-nums">
            {stats.approved}
          </p>
          <p className="mt-1 text-[11px] text-[var(--ss-ink-muted)]">Cleared by human reviewer</p>
        </div>
        <div className="edition-card p-5">
          <p className="text-xs text-[var(--ss-ink-subtle)]">Open questions</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-[var(--ss-warn-text)] tabular-nums">
            {unresolvedQuestions.length}
          </p>
          <p className="mt-1 text-[11px] text-[var(--ss-ink-muted)]">
            {stats.challenged} challenged · {stats.flagged} flagged · {stats.evidenceRequested} ev. req.
          </p>
        </div>
        <div className="edition-card p-5">
          <p className="text-xs text-[var(--ss-ink-subtle)]">Selected candidate</p>
          <p className="mt-1.5 text-base font-semibold leading-snug text-[var(--ss-ink)]">
            {selectedOpp ? `${selectedOpp.letter}. ${selectedOpp.title}` : "Pending selection"}
          </p>
          <p className="mt-1 text-[11px] text-[var(--ss-ink-muted)]">
            {selectedOpp ? "For further validation" : "Choose on Screen 04"}
          </p>
        </div>
      </section>

      {/* Key Consumer Evidence Snapshot */}
      <section className="print-card edition-card p-6 space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-[var(--ss-ink)]">
              Key consumer evidence snapshot
            </h2>
            <p className="mt-0.5 text-xs text-[var(--ss-ink-subtle)]">
              {STUDY_META.totalResponses.toLocaleString()} fictional responses across 4 cohorts ·{" "}
              {CONFLICTING_SIGNALS.length} structural trade-offs ({STUDY_META.fieldWindow})
            </p>
          </div>
          <span className="font-mono text-[11px] text-[var(--ss-ink-subtle)]">
            Fictional demo dataset
          </span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {AUDIENCE_SEGMENTS.map((seg) => (
            <div
              key={seg.id}
              className="rounded-[var(--ss-radius-sm)] border border-[var(--ss-border)] bg-[var(--ss-surface-muted)] p-3.5 text-xs"
            >
              <div className="flex items-baseline justify-between gap-2">
                <p className="font-semibold text-[var(--ss-ink)]">{seg.shortName}</p>
                <span className="font-mono text-[11px] text-[var(--ss-accent)] tabular-nums">
                  {seg.sharePct}%
                </span>
              </div>
              <p className="mt-1 font-mono text-[11px] text-[var(--ss-ink-subtle)] tabular-nums">
                n = {seg.count} · WTP ${seg.medianWtp}
              </p>
              <p className="mt-1.5 text-[11px] leading-relaxed text-[var(--ss-ink-muted)]">
                {seg.primaryDriver}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Selected Opportunity Showcase */}
      <section className="print-card edition-card overflow-hidden border-[var(--ss-accent)]/50">
        {selectedOpp ? (
          <div className="grid lg:grid-cols-12 items-stretch">
            <div className="border-b border-[var(--ss-border)] bg-[var(--ss-surface-muted)] lg:col-span-5 lg:border-b-0 lg:border-r">
              <ConceptImage
                src={selectedOpp.imageUrl}
                alt={selectedOpp.imageAlt}
                label={`Direction ${selectedOpp.letter}`}
                title={selectedOpp.title}
                meta={`${selectedOpp.targetPriceBand} · ${selectedOpp.targetWeight}`}
                className="h-full w-full min-h-[240px]"
                imgClassName="h-full w-full object-cover"
              />
            </div>
            <div className="p-6 sm:p-7 lg:col-span-7 flex flex-col justify-between space-y-5">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--ss-accent)] px-3 py-0.5 text-[11px] font-medium text-[var(--ss-accent-ink)]">
                    <Check className="h-3 w-3" strokeWidth={2.2} aria-hidden="true" />
                    <span>Recommended for further validation</span>
                  </span>
                  <span className="font-mono text-xs text-[var(--ss-ink-subtle)] tabular-nums">
                    Direction {selectedOpp.letter} · {selectedOpp.targetPriceBand} ·{" "}
                    {selectedOpp.targetWeight}
                  </span>
                </div>

                <h2 className="font-editorial mt-3 text-3xl font-normal text-[var(--ss-ink)]">
                  {selectedOpp.title}
                </h2>
                <p className="mt-1.5 text-sm text-[var(--ss-ink-muted)]">{selectedOpp.focus}</p>
                <p className="mt-3 text-xs leading-relaxed text-[var(--ss-ink-muted)]">
                  {selectedOpp.productDirection}
                </p>

                <div className="mt-5 border-t border-[var(--ss-border)] pt-4">
                  <label
                    htmlFor="summary-rationale"
                    className="block text-xs font-semibold text-[var(--ss-ink)]"
                  >
                    Reasons for selection (human judgment)
                  </label>
                  <textarea
                    id="summary-rationale"
                    rows={3}
                    value={decisionRationale}
                    onChange={(e) => onChangeRationale(e.target.value)}
                    placeholder="Summarize why this direction should advance to concept and wear testing…"
                    className="no-print edition-input mt-1.5 w-full p-3 text-xs leading-relaxed"
                  />
                  <p className="print-only hidden mt-1.5 text-xs leading-relaxed text-[#171917]">
                    {decisionRationale.trim() || "No custom rationale recorded."}
                  </p>
                </div>
              </div>

              <div className="border-t border-[var(--ss-border)] pt-3.5 text-xs text-[var(--ss-ink-muted)]">
                <strong className="font-semibold text-[var(--ss-ink)]">
                  Primary validation hypothesis:
                </strong>{" "}
                {selectedOpp.validationHypothesis}
              </div>
            </div>
          </div>
        ) : (
          <div className="p-8 text-center">
            <h2 className="font-editorial text-2xl text-[var(--ss-ink)]">
              No product direction selected yet.
            </h2>
            <p className="mt-1.5 text-xs text-[var(--ss-ink-subtle)] max-w-md mx-auto">
              Compare the three candidate footwear directions and mark one as recommended for
              further validation to populate this section of the brief.
            </p>
            <button
              type="button"
              onClick={() => onNavigate("opportunities")}
              className="no-print mt-4 inline-flex items-center gap-2 rounded-xl bg-[var(--ss-accent)] px-4 py-2 text-xs font-medium text-[var(--ss-accent-ink)] hover:bg-[var(--ss-accent-hover)] cursor-pointer"
            >
              <span>Compare opportunities</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        )}
      </section>

      {/* Reviewed & Approved Insights */}
      <section className="grid gap-6 lg:grid-cols-2 items-start">
        <div className="print-card edition-card p-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-[var(--ss-ink)]">Approved insights</h2>
            <span className="font-mono text-xs text-[var(--ss-ink-subtle)] tabular-nums">
              {approvedInsights.length}
            </span>
          </div>
          {approvedInsights.length === 0 ? (
            <p className="mt-4 text-xs leading-relaxed text-[var(--ss-ink-subtle)]">
              No insights have been formally approved yet.{" "}
              <button
                type="button"
                onClick={() => onNavigate("review")}
                className="no-print font-medium text-[var(--ss-accent)] underline underline-offset-4 cursor-pointer"
              >
                Review drafts
              </button>
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-[var(--ss-border)]">
              {approvedInsights.map((ins) => (
                <li key={ins.id} className="py-3.5 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-[11px] text-[var(--ss-ink-subtle)]">
                      <span className="font-mono font-semibold text-[var(--ss-accent)]">
                        {ins.code}
                      </span>
                      <span aria-hidden="true">·</span>
                      <ProvenanceLabel provenance={ins.provenance} />
                    </div>
                    <InsightStatusBadge status={ins.status} />
                  </div>
                  <p className="mt-1.5 text-sm font-semibold text-[var(--ss-ink)]">{ins.title}</p>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--ss-ink-muted)]">
                    {ins.explanation}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="print-card edition-card p-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-[var(--ss-ink)]">
              Pending, challenged, flagged & evidence-requested
            </h2>
            <span className="font-mono text-xs text-[var(--ss-ink-subtle)] tabular-nums">
              {otherInsights.length}
            </span>
          </div>
          {otherInsights.length === 0 ? (
            <p className="mt-4 text-xs leading-relaxed text-[var(--ss-good-text)]">
              All three synthesized insights have been reviewed and approved.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-[var(--ss-border)]">
              {otherInsights.map((ins) => (
                <li key={ins.id} className="py-3.5 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-[11px] text-[var(--ss-ink-subtle)]">
                      <span className="font-mono font-semibold text-[var(--ss-accent)]">
                        {ins.code}
                      </span>
                      <span aria-hidden="true">·</span>
                      <ProvenanceLabel provenance={ins.provenance} />
                    </div>
                    <InsightStatusBadge status={ins.status} />
                  </div>
                  <p className="mt-1.5 text-sm font-semibold text-[var(--ss-ink)]">{ins.title}</p>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--ss-ink-muted)]">
                    {ins.explanation}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* Unresolved Questions + Risks & Assumptions */}
      <section className="grid gap-6 lg:grid-cols-2 items-start">
        <div className="print-card edition-card p-6">
          <h2 className="text-sm font-semibold text-[var(--ss-ink)]">
            Unresolved questions & flagged uncertainties
          </h2>
          {unresolvedQuestions.length === 0 ? (
            <p className="mt-3 text-xs leading-relaxed text-[var(--ss-ink-subtle)]">
              No open uncertainties logged yet. Flagging or challenging insights on Screen 03 or
              selecting a direction on Screen 04 automatically captures open questions here.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-[var(--ss-border)] text-xs">
              {unresolvedQuestions.map((item, idx) => (
                <li key={idx} className="py-3 first:pt-0 last:pb-0">
                  <p className="font-mono text-[10px] text-[var(--ss-warn-text)]">{item.source}</p>
                  <p className="mt-1 leading-relaxed text-[var(--ss-ink)]">{item.question}</p>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="print-card edition-card p-6 space-y-4">
          <h2 className="text-sm font-semibold text-[var(--ss-ink)]">
            Product trade-offs & methodological limitations
          </h2>
          <ul className="space-y-2.5 text-xs leading-relaxed text-[var(--ss-ink-muted)]">
            {selectedOpp?.keyTradeOffs.map((risk, i) => (
              <li key={i} className="flex gap-2.5">
                <span className="font-mono text-[var(--ss-warn-text)] shrink-0">0{i + 1}</span>
                <span>{risk}</span>
              </li>
            ))}
            {insights.map((ins, idx) => (
              <li
                key={ins.id}
                className={`flex gap-2.5 ${idx === 0 ? "border-t border-[var(--ss-border)] pt-2.5" : ""}`}
              >
                <span className="font-mono text-[var(--ss-ink-subtle)] shrink-0">{ins.code}</span>
                <span>{ins.limitations}</span>
              </li>
            ))}
            <li className="flex gap-2.5 border-t border-[var(--ss-border)] pt-2.5">
              <span className="font-mono text-[var(--ss-ink-subtle)] shrink-0">Study</span>
              <span>
                <strong className="text-[var(--ss-ink)]">Static-concept & WTP bias:</strong> All
                1,284 fictional responses reflect stated reactions to renders rather than blind
                physical wear trials or checkout-level price choice tests.
              </span>
            </li>
          </ul>
        </div>
      </section>

      {/* Recommended Next Research Steps */}
      <section className="print-card edition-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-[var(--ss-ink)]">
              Recommended next research steps
            </h2>
            <p className="mt-0.5 text-xs text-[var(--ss-ink-subtle)]">
              Sequence of quantitative and physical validation milestones before tooling commitment.
            </p>
          </div>
          <span className="font-mono text-xs text-[var(--ss-ink-subtle)] tabular-nums">
            {completedSteps} / {nextSteps.length} checked
          </span>
        </div>

        <ol className="mt-5 divide-y divide-[var(--ss-border)]">
          {nextSteps.map((step) => (
            <li key={step.id} className="py-4 first:pt-0 last:pb-0">
              <label className="flex items-start gap-3.5 cursor-pointer group">
                <input
                  type="checkbox"
                  checked={step.completed}
                  onChange={() => onToggleStep(step.id)}
                  className="mt-1 h-4 w-4 accent-[var(--ss-accent)] shrink-0 cursor-pointer"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span
                      className={`text-sm font-semibold transition-colors ${
                        step.completed
                          ? "line-through text-[var(--ss-ink-subtle)]"
                          : "text-[var(--ss-ink)]"
                      }`}
                    >
                      {step.title}
                    </span>
                    <span className="font-mono text-[11px] text-[var(--ss-ink-subtle)] tabular-nums shrink-0">
                      {step.phase}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--ss-ink-muted)]">
                    {step.method}
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-[var(--ss-ink-subtle)]">
                    {step.sampleNote}
                  </p>
                </div>
              </label>
            </li>
          ))}
        </ol>
      </section>

      {/* Editorial Closing Statement */}
      <footer className="border-t border-[var(--ss-border)] pt-6 pb-4 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-editorial italic text-xl text-[var(--ss-ink)]">
            “AI should not replace human judgment. It should make better judgment possible.”
          </p>
          <p className="mt-1.5 text-[11px] text-[var(--ss-ink-subtle)] max-w-2xl">
            {STUDY_META.disclaimer}
          </p>
        </div>
        <span className="font-mono text-[11px] text-[var(--ss-ink-subtle)] whitespace-nowrap shrink-0">
          SIGNAL / SHIFT · Portfolio Prototype
        </span>
      </footer>
    </div>
  );
}
