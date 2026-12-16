import { useState } from "react";
import { Check, ChevronLeft, ChevronRight, Send, Sparkles, X } from "lucide-react";
import type { Insight, ScreenId, SegmentId } from "../types";
import { EMERGING_THEMES, SEGMENT_MAP, STUDY_META } from "../data/researchData";
import {
  explainInsight,
  getAlternativeInterpretations,
  getContradictoryEvidence,
  summarizeDataset,
} from "../services/aiService";
import { AiSourceNotice, SynthesisProgress } from "./StatusIndicator";

interface ShiftAiPanelProps {
  insights: Insight[];
  selectedSegment: SegmentId | "all";
  onJumpToInsight: (insightId: string) => void;
  onNavigate: (screen: ScreenId) => void;
  onLogAiQuery: (title: string, detail: string, insightId?: string) => void;
  onClose?: () => void;
}

interface AiReply {
  prompt: string;
  headline: string;
  bullets: string[];
  caveat: string;
  source: "live" | "fallback";
  notice?: string;
}

export function ShiftAiPanel({
  insights,
  selectedSegment,
  onJumpToInsight,
  onNavigate,
  onLogAiQuery,
  onClose,
}: ShiftAiPanelProps) {
  const [cardIndex, setCardIndex] = useState(0);
  const [viewMode, setViewMode] = useState<"summary" | "recommendations">("summary");
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [reply, setReply] = useState<AiReply | null>(null);
  const [showSuggestionCard, setShowSuggestionCard] = useState(true);

  const activeInsight = insights[cardIndex] ?? insights[0];
  const segmentLabel =
    selectedSegment === "all" ? "All 1,284 responses" : `${SEGMENT_MAP[selectedSegment].name}`;

  const runPrompt = async (promptText: string, preset?: "summary" | "why" | "contradictions" | "alternatives") => {
    const clean = promptText.trim();
    if (!clean) return;
    setLoading(true);

    if (preset === "why" || /why|reason/i.test(clean)) {
      const res = await explainInsight(activeInsight);
      setReply({
        prompt: clean,
        headline: `${activeInsight.code}: Why this insight was generated`,
        bullets: res.data.reasoningSteps.slice(0, 3),
        caveat: res.data.blindSpot,
        source: res.source,
        notice: res.notice,
      });
      onLogAiQuery(`Shift AI inquiry: ${activeInsight.code}`, clean, activeInsight.id);
    } else if (preset === "contradictions" || /contradict|counter|risk|tension/i.test(clean)) {
      const res = await getContradictoryEvidence(activeInsight);
      setReply({
        prompt: clean,
        headline: `Contradictory signals on "${activeInsight.title}"`,
        bullets: res.data.contradictions.map((c) => `${c.segment}: ${c.signalSummary}`),
        caveat: res.data.overallTensionNote,
        source: res.source,
        notice: res.notice,
      });
      onLogAiQuery(`Shift AI contradiction scan: ${activeInsight.code}`, clean, activeInsight.id);
    } else if (preset === "alternatives" || /alternat|other|interpret/i.test(clean)) {
      const res = await getAlternativeInterpretations(activeInsight);
      setReply({
        prompt: clean,
        headline: `Alternative framings for ${activeInsight.code}`,
        bullets: res.data.interpretations.map((i) => `${i.title} — ${i.framing}`),
        caveat: "Compare competing hypotheses before locking product tooling.",
        source: res.source,
        notice: res.notice,
      });
      onLogAiQuery(`Shift AI alternatives: ${activeInsight.code}`, clean, activeInsight.id);
    } else {
      const res = await summarizeDataset(selectedSegment);
      setReply({
        prompt: clean,
        headline: res.data.headline,
        bullets: res.data.keyPatterns,
        caveat: res.data.caveat,
        source: res.source,
        notice: res.notice,
      });
      onLogAiQuery("Shift AI study summary", clean);
    }

    setLoading(false);
    setQuestion("");
  };

  return (
    <aside className="flex h-full flex-col justify-between bg-[var(--ss-shell)] text-[var(--ss-ink)] border-l border-[var(--ss-border)]">
      {/* Header matching Image 1 Fuse AI */}
      <div>
        <div className="flex items-center justify-between border-b border-[var(--ss-border)] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[var(--ss-accent-soft)] text-[var(--ss-accent)]">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <span className="text-sm font-semibold">Shift AI</span>
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close AI assistant"
              className="rounded-md p-1 text-[var(--ss-ink-muted)] hover:bg-[var(--ss-surface-elevated)] hover:text-[var(--ss-ink)] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="border-b border-[var(--ss-border)] px-5 py-3">
          <p className="text-xs font-medium text-[var(--ss-accent)] truncate">
            {STUDY_META.projectName}: {segmentLabel}
          </p>
          <div className="mt-1.5 flex items-center gap-3 text-xs">
            <button
              type="button"
              onClick={() => setViewMode("summary")}
              className={`font-medium cursor-pointer ${
                viewMode === "summary" ? "text-[var(--ss-ink)]" : "text-[var(--ss-ink-subtle)]"
              }`}
            >
              Summary
            </button>
            <span className="text-[var(--ss-border-strong)]">·</span>
            <button
              type="button"
              onClick={() => setViewMode("recommendations")}
              className={`font-medium cursor-pointer ${
                viewMode === "recommendations"
                  ? "text-[var(--ss-ink)]"
                  : "text-[var(--ss-ink-subtle)]"
              }`}
            >
              Insight deck ({insights.length})
            </button>
          </div>
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
        {showSuggestionCard && (
          <div className="rounded-[12px] border border-[var(--ss-border)] bg-[var(--ss-surface)] p-4 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-[var(--ss-ink)]">
                  {viewMode === "summary" ? "Recommended signal matrix" : activeInsight.title}
                </p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--ss-ink-muted)]">
                  {viewMode === "summary"
                    ? "Compare theme intensity across segments before approving insights."
                    : activeInsight.explanation}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowSuggestionCard(false)}
                aria-label="Hide suggestion card"
                className="text-[var(--ss-ink-subtle)] hover:text-[var(--ss-ink)] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Miniature Bubble Matrix matching Image 1 right sidebar widget */}
            <div className="rounded-lg border border-[var(--ss-border)] bg-[var(--ss-surface-muted)] p-3">
              <p className="text-[11px] font-medium text-[var(--ss-ink)] mb-2">
                Themes × Segments
              </p>
              <div className="space-y-1.5">
                {EMERGING_THEMES.slice(0, 4).map((t) => (
                  <div key={t.id} className="flex items-center justify-between gap-2 text-[10px]">
                    <span className="w-[92px] truncate text-[var(--ss-ink-muted)]">
                      {t.title.split(" ").slice(0, 2).join(" ")}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {(["performance", "everyday", "style", "beginner"] as SegmentId[]).map(
                        (segId) => {
                          const v = t.segmentMentions[segId];
                          const isBig = v >= 150;
                          return (
                            <span
                              key={segId}
                              className={`inline-flex h-5 w-5 items-center justify-center rounded-full border font-mono text-[9px] tabular-nums ${
                                t.isConflicting && segId === "style"
                                  ? "border-[var(--ss-secondary)] bg-[var(--ss-secondary-soft)] text-[var(--ss-secondary-ink)]"
                                  : isBig
                                    ? "border-[var(--ss-accent)] bg-[var(--ss-accent-soft)] text-[var(--ss-ink)]"
                                    : "border-[var(--ss-border-strong)] text-[var(--ss-ink-subtle)]"
                              }`}
                            >
                              {v}
                            </span>
                          );
                        }
                      )}
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-3 flex items-center justify-between gap-2 border-t border-[var(--ss-border)] pt-2.5">
                <span className="text-[10px] leading-tight text-[var(--ss-ink-muted)]">
                  {activeInsight.confidenceTier}
                </span>
                <button
                  type="button"
                  onClick={() => onJumpToInsight(activeInsight.id)}
                  className="inline-flex items-center gap-1 rounded-md bg-[var(--ss-accent)] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[var(--ss-accent-hover)] shrink-0 cursor-pointer"
                >
                  <span>Use</span>
                  <Check className="h-3 w-3" />
                </button>
              </div>
            </div>

            {/* Pager < 1 2 3 > matching Image 1 */}
            <div className="flex items-center justify-center gap-2 text-[11px] text-[var(--ss-ink-muted)]">
              <button
                type="button"
                onClick={() => setCardIndex((i) => (i - 1 + insights.length) % insights.length)}
                aria-label="Previous insight"
                className="p-1 hover:text-[var(--ss-ink)] cursor-pointer"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              {insights.map((ins, i) => (
                <button
                  key={ins.id}
                  type="button"
                  onClick={() => setCardIndex(i)}
                  className={`h-5 w-5 rounded text-center font-mono text-[11px] cursor-pointer ${
                    i === cardIndex
                      ? "bg-[var(--ss-surface-elevated)] font-semibold text-[var(--ss-ink)]"
                      : "text-[var(--ss-ink-subtle)] hover:text-[var(--ss-ink)]"
                  }`}
                >
                  {i + 1}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setCardIndex((i) => (i + 1) % insights.length)}
                aria-label="Next insight"
                className="p-1 hover:text-[var(--ss-ink)] cursor-pointer"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* AI Response / Synthesis Stream */}
        {loading && <SynthesisProgress label="Analyzing fictional study responses…" />}

        {!loading && reply && (
          <div className="rounded-[12px] border border-[var(--ss-border)] bg-[var(--ss-surface)] p-4 space-y-2.5 text-xs">
            <p className="font-mono text-[10px] text-[var(--ss-ink-subtle)]">Q: {reply.prompt}</p>
            <p className="font-semibold text-[var(--ss-ink)]">{reply.headline}</p>
            <ul className="space-y-1.5 text-[11px] leading-relaxed text-[var(--ss-ink-muted)] list-disc pl-4">
              {reply.bullets.map((b, idx) => (
                <li key={idx}>{b}</li>
              ))}
            </ul>
            <p className="text-[11px] leading-relaxed text-[var(--ss-secondary-ink)]">
              <strong>Caveat:</strong> {reply.caveat}
            </p>
            <AiSourceNotice source={reply.source} notice={reply.notice} />
          </div>
        )}

        <p className="text-center text-[10px] text-[var(--ss-ink-subtle)]">
          AI proposes patterns. Human reviewers verify and decide.
        </p>

        {/* Suggested Prompts */}
        <div className="space-y-2">
          <p className="text-[11px] text-[var(--ss-ink-muted)]">Suggested prompts</p>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => void runPrompt("Summarize 1,284 signals", "summary")}
              className="rounded-lg border border-[var(--ss-border)] bg-[var(--ss-surface)] px-2.5 py-1.5 text-[11px] text-[var(--ss-ink)] hover:border-[var(--ss-accent)] cursor-pointer"
            >
              Summarize signals
            </button>
            <button
              type="button"
              onClick={() => void runPrompt(`Why ${activeInsight.code}?`, "why")}
              className="rounded-lg border border-[var(--ss-border)] bg-[var(--ss-surface)] px-2.5 py-1.5 text-[11px] text-[var(--ss-ink)] hover:border-[var(--ss-accent)] cursor-pointer"
            >
              Ask why ({activeInsight.code})
            </button>
            <button
              type="button"
              onClick={() => void runPrompt("Contradictions in data", "contradictions")}
              className="rounded-lg border border-[var(--ss-border)] bg-[var(--ss-surface)] px-2.5 py-1.5 text-[11px] text-[var(--ss-ink)] hover:border-[var(--ss-accent)] cursor-pointer"
            >
              Contradictions
            </button>
            <button
              type="button"
              onClick={() => void runPrompt("Alternative framings", "alternatives")}
              className="rounded-lg border border-[var(--ss-border)] bg-[var(--ss-surface)] px-2.5 py-1.5 text-[11px] text-[var(--ss-ink)] hover:border-[var(--ss-accent)] cursor-pointer"
            >
              Alternative views
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Ask Input */}
      <div className="border-t border-[var(--ss-border)] p-4 space-y-2">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void runPrompt(question);
          }}
          className="flex items-center gap-2 rounded-xl border border-[var(--ss-border-strong)] bg-[var(--ss-surface)] px-3 py-2"
        >
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask about comfort, style, price..."
            className="min-w-0 flex-1 bg-transparent text-xs text-[var(--ss-ink)] placeholder:text-[var(--ss-ink-subtle)] focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading || !question.trim()}
            aria-label="Send AI prompt"
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--ss-accent)] text-white disabled:opacity-40 cursor-pointer"
          >
            <Send className="h-3.5 w-3.5" />
          </button>
        </form>
        <div className="flex items-center justify-between text-[10px] text-[var(--ss-ink-subtle)]">
          <span>Fictional demo data</span>
          <button
            type="button"
            onClick={() => onNavigate("review")}
            className="font-medium text-[var(--ss-accent)] hover:underline cursor-pointer"
          >
            Human Review →
          </button>
        </div>
      </div>
    </aside>
  );
}
