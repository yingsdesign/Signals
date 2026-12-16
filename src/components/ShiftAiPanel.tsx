import { useState } from "react";
import { Check, ChevronLeft, ChevronRight, Send, Sparkles, Trash2, X } from "lucide-react";
import type {
  CopilotIntent,
  CopilotQueryOutput,
  Insight,
  OpportunityDirection,
  ScreenId,
  SegmentId,
} from "../types";
import { EMERGING_THEMES, SEGMENT_MAP, STUDY_META } from "../data/researchData";
import { askShiftCopilot } from "../services/aiService";
import { AiSourceNotice, SynthesisProgress } from "./StatusIndicator";

interface ShiftAiPanelProps {
  insights: Insight[];
  selectedSegment: SegmentId | "all";
  selectedOpportunityId: OpportunityDirection["id"] | null;
  onJumpToInsight: (insightId: string) => void;
  onNavigate: (screen: ScreenId) => void;
  onLogAiQuery: (title: string, detail: string, insightId?: string) => void;
  onClose?: () => void;
}

interface CopilotMessage {
  id: string;
  prompt: string;
  intent: CopilotIntent;
  output: CopilotQueryOutput;
  source: "live" | "fallback";
  notice?: string;
}

const COPILOT_QUICK_ACTIONS: { label: string; prompt: string; intent: CopilotIntent }[] = [
  { label: "Summarize signals", prompt: "Summarize the 1,284 consumer signals", intent: "summarize" },
  { label: "Explain insight", prompt: "Why was the active insight generated?", intent: "explain_why" },
  { label: "Compare segments", prompt: "Compare the 4 audience segments", intent: "compare_segments" },
  { label: "Contradictions", prompt: "Surface contradictory signals in the study", intent: "contradictions" },
  { label: "Alternative views", prompt: "Suggest alternative interpretations", intent: "alternatives" },
  { label: "Follow-up research", prompt: "Recommend follow-up research studies", intent: "follow_up_research" },
  { label: "Product trade-offs", prompt: "Explain product trade-offs across directions", intent: "product_tradeoffs" },
  { label: "Opportunity Q&A", prompt: "Which product opportunity best fits the evidence?", intent: "opportunity_qa" },
];

export function ShiftAiPanel({
  insights,
  selectedSegment,
  selectedOpportunityId,
  onJumpToInsight,
  onNavigate,
  onLogAiQuery,
  onClose,
}: ShiftAiPanelProps) {
  const [cardIndex, setCardIndex] = useState(0);
  const [viewMode, setViewMode] = useState<"summary" | "recommendations">("summary");
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<CopilotMessage[]>([]);
  const [showSuggestionCard, setShowSuggestionCard] = useState(true);

  const activeInsight = insights[cardIndex] ?? insights[0];
  const segmentLabel =
    selectedSegment === "all" ? "All 1,284 responses" : `${SEGMENT_MAP[selectedSegment].name}`;

  const runPrompt = async (promptText: string, intent: CopilotIntent = "freeform") => {
    const clean = promptText.trim();
    if (!clean) return;
    setLoading(true);

    const res = await askShiftCopilot({
      question: clean,
      intent,
      activeInsight,
      allInsights: insights,
      selectedSegment,
      selectedOpportunityId,
    });

    setMessages((prev) => [
      {
        id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        prompt: clean,
        intent,
        output: res.data,
        source: res.source,
        notice: res.notice,
      },
      ...prev.slice(0, 4),
    ]);

    onLogAiQuery(
      `Shift AI: ${clean.slice(0, 48)}`,
      `${res.data.headline} (${res.source === "live" ? "live Gemini" : "local demo fallback"}).`,
      res.data.referencedInsightIds[0]
    );

    setLoading(false);
    setQuestion("");
  };

  return (
    <aside
      aria-label="Shift AI Copilot"
      className="flex h-full flex-col justify-between bg-[var(--ss-shell)] text-[var(--ss-ink)] border-l border-[var(--ss-border)]"
    >
      {/* Header */}
      <div>
        <div className="flex items-center justify-between border-b border-[var(--ss-border)] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[var(--ss-accent-soft)] text-[var(--ss-accent)]">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <span className="text-sm font-semibold">Shift AI Copilot</span>
          </div>
          <div className="flex items-center gap-1">
            {messages.length > 0 && (
              <button
                type="button"
                onClick={() => setMessages([])}
                aria-label="Clear Shift AI thread"
                title="Clear thread"
                className="rounded-md p-1 text-[var(--ss-ink-subtle)] hover:bg-[var(--ss-surface-elevated)] hover:text-[var(--ss-ink)] cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close AI assistant"
                className="rounded-md p-1 text-[var(--ss-ink-muted)] hover:bg-[var(--ss-surface-elevated)] hover:text-[var(--ss-ink)] cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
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
              Signal matrix
            </button>
            <span className="text-[var(--ss-border-strong)]" aria-hidden="true">
              ·
            </span>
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
                  {viewMode === "summary" ? "Signal matrix preview" : `${activeInsight.code}: ${activeInsight.title}`}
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
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            <div className="rounded-lg border border-[var(--ss-border)] bg-[var(--ss-surface-muted)] p-3">
              <p className="text-[11px] font-medium text-[var(--ss-ink)] mb-2">
                Themes × Segments (Perf · Day · Style · Beg)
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
                              title={`${SEGMENT_MAP[segId].shortName}: ${v}`}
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
                  <span>Inspect</span>
                  <Check className="h-3 w-3" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="flex items-center justify-center gap-2 text-[11px] text-[var(--ss-ink-muted)]">
              <button
                type="button"
                onClick={() => setCardIndex((i) => (i - 1 + insights.length) % insights.length)}
                aria-label="Previous insight"
                className="p-1 hover:text-[var(--ss-ink)] cursor-pointer"
              >
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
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
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {/* Loading */}
        {loading && <SynthesisProgress label="Querying fictional study evidence…" />}

        {/* Conversation Thread */}
        {messages.map((msg) => (
          <div
            key={msg.id}
            className="rounded-[12px] border border-[var(--ss-border)] bg-[var(--ss-surface)] p-4 space-y-2.5 text-xs"
          >
            <p className="font-mono text-[10px] text-[var(--ss-ink-subtle)]">Q: {msg.prompt}</p>
            <p className="font-semibold text-[var(--ss-ink)]">{msg.output.headline}</p>
            <p className="text-[11px] leading-relaxed text-[var(--ss-ink-muted)]">
              {msg.output.summary}
            </p>
            <ul className="space-y-1 text-[11px] leading-relaxed text-[var(--ss-ink-muted)] list-disc pl-4">
              {msg.output.keyPoints.map((b, idx) => (
                <li key={idx}>{b}</li>
              ))}
            </ul>
            <div className="rounded-lg border border-[var(--ss-warn-border)] bg-[var(--ss-warn-bg)] px-2.5 py-2 text-[11px] leading-relaxed text-[var(--ss-warn-text)]">
              <strong>Limitation / trade-off:</strong> {msg.output.tradeOffOrRisk}
            </div>
            <p className="text-[11px] leading-relaxed text-[var(--ss-ink)]">
              <strong className="font-semibold">Next step:</strong> {msg.output.recommendedAction}
            </p>
            {msg.output.referencedInsightIds.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                {msg.output.referencedInsightIds.map((id) => {
                  const found = insights.find((i) => i.id === id);
                  if (!found) return null;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onJumpToInsight(id)}
                      className="font-mono text-[10px] font-medium text-[var(--ss-accent)] underline underline-offset-2 hover:opacity-80 cursor-pointer"
                    >
                      Open {found.code}
                    </button>
                  );
                })}
              </div>
            )}
            <AiSourceNotice source={msg.source} notice={msg.notice} />
          </div>
        ))}

        {/* Quick Copilot Actions (all 8 capabilities) */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-medium text-[var(--ss-ink-muted)]">Copilot capabilities</p>
            {!showSuggestionCard && (
              <button
                type="button"
                onClick={() => setShowSuggestionCard(true)}
                className="text-[10px] font-medium text-[var(--ss-accent)] hover:underline cursor-pointer"
              >
                Show matrix
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {COPILOT_QUICK_ACTIONS.map((item) => (
              <button
                key={item.intent}
                type="button"
                disabled={loading}
                onClick={() => void runPrompt(item.prompt, item.intent)}
                className="rounded-lg border border-[var(--ss-border)] bg-[var(--ss-surface)] px-2.5 py-1.5 text-left text-[11px] text-[var(--ss-ink)] hover:border-[var(--ss-accent)] disabled:opacity-50 cursor-pointer truncate"
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Ask Input */}
      <div className="border-t border-[var(--ss-border)] p-4 space-y-2">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void runPrompt(question, "freeform");
          }}
          className="flex items-center gap-2 rounded-xl border border-[var(--ss-border-strong)] bg-[var(--ss-surface)] px-3 py-2"
        >
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask about segments, risks, shoes..."
            aria-label="Ask Shift AI Copilot"
            className="min-w-0 flex-1 bg-transparent text-xs text-[var(--ss-ink)] placeholder:text-[var(--ss-ink-subtle)] focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading || !question.trim()}
            aria-label="Send AI prompt"
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--ss-accent)] text-white disabled:opacity-40 cursor-pointer"
          >
            <Send className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </form>
        <div className="flex items-center justify-between text-[10px] text-[var(--ss-ink-subtle)]">
          <span>Fictional demo dataset · Human judgment stays central</span>
          <button
            type="button"
            onClick={() => onNavigate("review")}
            className="font-medium text-[var(--ss-accent)] hover:underline cursor-pointer"
          >
            Review →
          </button>
        </div>
      </div>
    </aside>
  );
}
