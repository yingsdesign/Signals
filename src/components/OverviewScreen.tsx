import { useEffect, useState } from "react";
import { ArrowRight, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import type {
  ActivityLogEntry,
  AiResult,
  DatasetSummaryOutput,
  EmergingTheme,
  Insight,
  OpportunityDirection,
  ScreenId,
  SegmentId,
  VisualEdition,
} from "../types";
import { AUDIENCE_SEGMENTS, SEGMENT_MAP } from "../data/researchData";
import { summarizeDataset } from "../services/aiService";
import { AiSourceNotice, SynthesisProgress } from "./StatusIndicator";
import { OverviewEditionC } from "./OverviewEditionC";
import { OverviewEditionD } from "./OverviewEditionD";

interface OverviewScreenProps {
  edition: VisualEdition;
  selectedSegment: SegmentId | "all";
  onSelectSegment: (segment: SegmentId | "all") => void;
  searchQuery: string;
  onClearSearch?: () => void;
  insights: Insight[];
  activityLog: ActivityLogEntry[];
  selectedOpportunityId: OpportunityDirection["id"] | null;
  onNavigate: (screen: ScreenId) => void;
  onJumpToInsight: (insightId: string) => void;
  onLogAiQuery: (title: string, detail: string) => void;
}

export function OverviewScreen({
  edition,
  selectedSegment,
  onSelectSegment,
  searchQuery,
  onClearSearch,
  insights,
  activityLog,
  selectedOpportunityId,
  onNavigate,
  onJumpToInsight,
  onLogAiQuery,
}: OverviewScreenProps) {
  const [activeTheme, setActiveTheme] = useState<EmergingTheme | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [summaryResult, setSummaryResult] = useState<AiResult<DatasetSummaryOutput> | null>(null);
  const [summaryForSegment, setSummaryForSegment] = useState<SegmentId | "all">("all");

  useEffect(() => {
    if (!activeTheme) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveTheme(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeTheme]);

  const activeSegmentObj = selectedSegment === "all" ? null : SEGMENT_MAP[selectedSegment];

  const handleGenerateSummary = async () => {
    setSummaryLoading(true);
    setSummaryForSegment(selectedSegment);
    const result = await summarizeDataset(selectedSegment);
    setSummaryResult(result);
    setSummaryLoading(false);
    onLogAiQuery(
      "Generated dataset synthesis snapshot",
      `Summarized ${
        activeSegmentObj ? `${activeSegmentObj.name} (n = ${activeSegmentObj.count})` : "all 1,284 fictional responses"
      } (${result.source === "live" ? "live Gemini" : "local demo fallback"}).`
    );
  };

  return (
    <div className="space-y-6">
      {/* On-Demand AI Executive Summary Drawer/Banner */}
      <AnimatePresence mode="wait">
        {summaryLoading && (
          <motion.div
            key="summary-loading"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.2 }}
          >
            <SynthesisProgress
              label={`Synthesizing fictional feedback for ${
                activeSegmentObj ? activeSegmentObj.name : "all 4 segments (n = 1,284)"
              }…`}
            />
          </motion.div>
        )}

        {!summaryLoading && summaryResult && (
          <motion.section
            key="summary-result"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="edition-card p-6 space-y-4"
            aria-label="AI dataset synthesis"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-[var(--ss-ink-subtle)]">
                  AI synthesis snapshot ·{" "}
                  {summaryForSegment === "all"
                    ? "All segments (n = 1,284)"
                    : `${SEGMENT_MAP[summaryForSegment].name} (n = ${SEGMENT_MAP[summaryForSegment].count})`}
                </p>
                <h2 className="mt-1 text-xl font-semibold text-[var(--ss-ink)] sm:text-2xl">
                  {summaryResult.data.headline}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSummaryResult(null)}
                aria-label="Dismiss synthesis snapshot"
                className="p-1.5 text-[var(--ss-ink-muted)] hover:bg-[var(--ss-surface-muted)] hover:text-[var(--ss-ink)] rounded-lg cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="max-w-3xl text-sm leading-relaxed text-[var(--ss-ink-muted)]">
              {summaryResult.data.summary}
            </p>

            <div className="grid gap-6 border-t border-[var(--ss-border)] pt-4 md:grid-cols-3">
              <div>
                <p className="text-xs font-semibold text-[var(--ss-ink)]">Observed patterns</p>
                <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-[var(--ss-ink-muted)]">
                  {summaryResult.data.keyPatterns.map((item, i) => (
                    <li key={i} className="flex gap-2">
                      <span className="font-mono text-[var(--ss-ink-subtle)]">{i + 1}.</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="text-xs font-semibold text-[var(--ss-warn-text)]">Dominant tension</p>
                <p className="mt-2 text-xs leading-relaxed text-[var(--ss-ink-muted)]">
                  {summaryResult.data.dominantTension}
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold text-[var(--ss-ink)]">Validation caveat</p>
                <p className="mt-2 text-xs leading-relaxed text-[var(--ss-ink-muted)]">
                  {summaryResult.data.caveat}
                </p>
              </div>
            </div>

            <AiSourceNotice
              source={summaryResult.source}
              notice={summaryResult.notice}
              onRetry={handleGenerateSummary}
            />
          </motion.section>
        )}
      </AnimatePresence>

      {/* Edition-specific Overview Canvas */}
      {edition === "v1" ? (
        <OverviewEditionC
          selectedSegment={selectedSegment}
          onSelectSegment={onSelectSegment}
          searchQuery={searchQuery}
          onClearSearch={onClearSearch}
          insights={insights}
          activityLog={activityLog}
          selectedOpportunityId={selectedOpportunityId}
          onInspectTheme={setActiveTheme}
          onJumpToInsight={onJumpToInsight}
          onNavigate={onNavigate}
          onTriggerSummary={handleGenerateSummary}
          summaryLoading={summaryLoading}
        />
      ) : (
        <OverviewEditionD
          selectedSegment={selectedSegment}
          onSelectSegment={onSelectSegment}
          searchQuery={searchQuery}
          onClearSearch={onClearSearch}
          insights={insights}
          activityLog={activityLog}
          selectedOpportunityId={selectedOpportunityId}
          onInspectTheme={setActiveTheme}
          onJumpToInsight={onJumpToInsight}
          onNavigate={onNavigate}
          onTriggerSummary={handleGenerateSummary}
          summaryLoading={summaryLoading}
        />
      )}

      {/* Shared Theme Detail Slide-Over Drawer (adapts cleanly to Edition C & D) */}
      <AnimatePresence>
        {activeTheme && (
          <div
            className="fixed inset-0 z-50 flex justify-end"
            role="dialog"
            aria-modal="true"
            aria-label={activeTheme.title}
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setActiveTheme(null)}
              className="absolute inset-0 bg-black/50"
            />
            <motion.aside
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className="relative flex h-full w-full max-w-[500px] flex-col border-l border-[var(--ss-border)] bg-[var(--ss-surface)] text-[var(--ss-ink)] shadow-2xl"
            >
              <div className="flex items-start justify-between gap-4 border-b border-[var(--ss-border)] px-6 py-5">
                <div>
                  <p className="font-mono text-[11px] text-[var(--ss-ink-subtle)] tabular-nums">
                    Theme analysis · {activeTheme.mentions} mentions ({activeTheme.shareOfStudyPct}%)
                  </p>
                  <h2 className="mt-1 text-2xl font-semibold text-[var(--ss-ink)]">
                    {activeTheme.title}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTheme(null)}
                  aria-label="Close theme analysis"
                  className="p-1.5 text-[var(--ss-ink-muted)] hover:bg-[var(--ss-surface-muted)] hover:text-[var(--ss-ink)] rounded-lg cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
                <div>
                  <h3 className="text-xs font-semibold text-[var(--ss-ink)]">Observed pattern</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[var(--ss-ink-muted)]">
                    {activeTheme.summary}
                  </p>
                </div>

                <div className="border-t border-b border-[var(--ss-border)] py-4">
                  <h3 className="text-xs font-semibold text-[var(--ss-warn-text)]">Key tension</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--ss-ink-muted)]">
                    {activeTheme.keyTension}
                  </p>
                </div>

                <div>
                  <h3 className="text-xs font-semibold text-[var(--ss-ink)]">Mentions by segment</h3>
                  <div className="mt-3 space-y-2.5">
                    {AUDIENCE_SEGMENTS.map((seg) => {
                      const val = activeTheme.segmentMentions[seg.id];
                      const pctOfSeg = Math.round((val / seg.count) * 100);
                      return (
                        <div key={seg.id}>
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-[var(--ss-ink)]">{seg.name}</span>
                            <span className="font-mono text-[11px] text-[var(--ss-ink-muted)] tabular-nums">
                              {val} / {seg.count} ({pctOfSeg}%)
                            </span>
                          </div>
                          <svg
                            viewBox="0 0 100 6"
                            preserveAspectRatio="none"
                            className="mt-1 h-1.5 w-full rounded-full bg-[var(--ss-surface-muted)]"
                            aria-hidden="true"
                          >
                            <rect
                              x="0"
                              y="0"
                              width={pctOfSeg}
                              height="6"
                              fill="var(--ss-accent)"
                            />
                          </svg>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <h3 className="text-xs font-semibold text-[var(--ss-ink)]">
                    Representative fictional quotes
                  </h3>
                  <div className="mt-3 divide-y divide-[var(--ss-border)]">
                    {activeTheme.quotes.map((q) => (
                      <blockquote key={q.id} className="py-3.5 first:pt-0">
                        <p className="text-[13px] leading-relaxed text-[var(--ss-ink)]">“{q.text}”</p>
                        <footer className="mt-1.5 font-mono text-[11px] text-[var(--ss-ink-subtle)]">
                          {q.respondentCode} · {q.segmentLabel} · {q.weeklyContext}
                        </footer>
                      </blockquote>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 border-t border-[var(--ss-border)] bg-[var(--ss-surface-muted)] px-6 py-4">
                <button
                  type="button"
                  onClick={() => setActiveTheme(null)}
                  className="text-xs font-medium text-[var(--ss-ink-muted)] hover:text-[var(--ss-ink)] cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const target = activeTheme.linkedInsightId;
                    setActiveTheme(null);
                    onJumpToInsight(target);
                  }}
                  className="inline-flex items-center gap-2 rounded-xl bg-[var(--ss-accent)] px-4 py-2 text-xs font-medium text-[var(--ss-accent-ink)] hover:bg-[var(--ss-accent-hover)] cursor-pointer"
                >
                  <span>Inspect linked AI insight</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
