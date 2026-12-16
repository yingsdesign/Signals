import { useMemo, useState } from "react";
import { ArrowRight, Check, MoreHorizontal, Sparkles } from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type {
  ActivityLogEntry,
  EmergingTheme,
  Insight,
  InsightStatus,
  OpportunityDirection,
  ScreenId,
  SegmentId,
} from "../types";
import {
  AUDIENCE_SEGMENTS,
  CONFLICTING_SIGNALS,
  EMERGING_THEMES,
  OPPORTUNITIES,
  SEGMENT_MAP,
  STUDY_META,
} from "../data/researchData";
import { InsightStatusBadge } from "./StatusIndicator";
import { EvidenceVisuals } from "./EvidenceVisuals";
import { EmptyState, SearchInput, SortButton } from "./ui/DesignPrimitives";

interface OverviewEditionDProps {
  selectedSegment: SegmentId | "all";
  onSelectSegment: (segment: SegmentId | "all") => void;
  searchQuery: string;
  onClearSearch?: () => void;
  insights: Insight[];
  activityLog: ActivityLogEntry[];
  selectedOpportunityId: OpportunityDirection["id"] | null;
  onInspectTheme: (theme: EmergingTheme) => void;
  onJumpToInsight: (insightId: string) => void;
  onNavigate: (screen: ScreenId) => void;
  onTriggerSummary: () => void;
  summaryLoading: boolean;
}

const SEGMENT_BADGE_META: Record<SegmentId, { letter: string; bg: string }> = {
  performance: { letter: "P", bg: "bg-[#3B82F6]" },
  everyday: { letter: "E", bg: "bg-[#DF3B67]" },
  style: { letter: "S", bg: "bg-[#7C6CF0]" },
  beginner: { letter: "B", bg: "bg-[#10B981]" },
};

type ThemeSortKey = "title" | "mentions" | "share" | "positive";

export function OverviewEditionD({
  selectedSegment,
  onSelectSegment,
  searchQuery,
  onClearSearch,
  insights,
  activityLog,
  selectedOpportunityId,
  onInspectTheme,
  onJumpToInsight,
  onNavigate,
  onTriggerSummary,
  summaryLoading,
}: OverviewEditionDProps) {
  const [tableSearch, setTableSearch] = useState("");
  const [gaugeMode, setGaugeMode] = useState<"max" | "min">("max");
  const [explorerTheme, setExplorerTheme] = useState<string>("all");
  const [explorerConfidence, setExplorerConfidence] = useState<string>("all");
  const [explorerStatus, setExplorerStatus] = useState<InsightStatus | "all">("all");
  const [activeWavePoint, setActiveWavePoint] = useState<string>("Everyday");
  const [sortKey, setSortKey] = useState<ThemeSortKey>("mentions");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

  const activeSegmentObj = selectedSegment === "all" ? null : SEGMENT_MAP[selectedSegment];

  const studyStats = useMemo(() => {
    const pool = activeSegmentObj ? [activeSegmentObj] : AUDIENCE_SEGMENTS;
    const total = pool.reduce((acc, s) => acc + s.count, 0);
    const positive = pool.reduce((acc, s) => acc + s.positive, 0);
    const neutral = pool.reduce((acc, s) => acc + s.neutral, 0);
    const negative = pool.reduce((acc, s) => acc + s.negative, 0);
    return {
      total,
      positive,
      neutral,
      negative,
      positivePct: Number(((positive / total) * 100).toFixed(1)),
      neutralPct: Number(((neutral / total) * 100).toFixed(1)),
      negativePct: Number(((negative / total) * 100).toFixed(1)),
    };
  }, [activeSegmentObj]);

  const toggleSort = (nextKey: ThemeSortKey) => {
    if (sortKey === nextKey) {
      setSortDir((d) => (d === "desc" ? "asc" : "desc"));
    } else {
      setSortKey(nextKey);
      setSortDir(nextKey === "title" ? "asc" : "desc");
    }
  };

  const filteredThemes = useMemo(() => {
    const q = (tableSearch || searchQuery).trim().toLowerCase();
    const list = EMERGING_THEMES.filter((t) => {
      if (explorerTheme !== "all" && t.id !== explorerTheme) return false;
      if (
        q &&
        !t.title.toLowerCase().includes(q) &&
        !t.summary.toLowerCase().includes(q) &&
        !t.keyTension.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      let cmp = 0;
      if (sortKey === "title") cmp = a.title.localeCompare(b.title);
      else if (sortKey === "mentions") {
        const av = selectedSegment === "all" ? a.mentions : a.segmentMentions[selectedSegment];
        const bv = selectedSegment === "all" ? b.mentions : b.segmentMentions[selectedSegment];
        cmp = av - bv;
      } else if (sortKey === "share") cmp = a.shareOfStudyPct - b.shareOfStudyPct;
      else cmp = a.sentiment.positivePct - b.sentiment.positivePct;
      return sortDir === "asc" ? cmp : -cmp;
    });
  }, [tableSearch, searchQuery, explorerTheme, sortKey, sortDir, selectedSegment]);

  const momentumData = useMemo(
    () =>
      AUDIENCE_SEGMENTS.map((seg) => ({
        id: seg.id,
        name: seg.shortName,
        wtp: seg.medianWtp,
        positivePct: Math.round((seg.positive / seg.count) * 100),
      })),
    []
  );

  const themeWaveData = useMemo(
    () =>
      EMERGING_THEMES.map((t) => ({
        name: t.title.split(" ")[0],
        fullTitle: t.title,
        positive: t.sentiment.positivePct,
        mentionsShare: Math.round(t.shareOfStudyPct),
      })),
    []
  );

  const selectedPoint =
    momentumData.find((d) => d.name === activeWavePoint) ?? momentumData[1];

  const gaugeValue =
    gaugeMode === "max"
      ? activeSegmentObj
        ? EMERGING_THEMES[0].segmentMentions[activeSegmentObj.id]
        : 684
      : activeSegmentObj
        ? EMERGING_THEMES[5].segmentMentions[activeSegmentObj.id]
        : 289;

  const gaugeMax = activeSegmentObj ? activeSegmentObj.count : STUDY_META.totalResponses;
  const gaugePct = Math.min(1, gaugeValue / gaugeMax);

  const tickBars =
    gaugeMode === "max"
      ? [
          {
            pct: `${studyStats.positivePct}%`,
            label: `Positive (${studyStats.positive})`,
            filled: Math.max(2, Math.round((studyStats.positivePct / 100) * 16)),
          },
          {
            pct: "53.3%",
            label: "Comfort mentions (684)",
            filled: 9,
          },
        ]
      : [
          {
            pct: `${studyStats.negativePct}%`,
            label: `Negative (${studyStats.negative})`,
            filled: Math.max(2, Math.round((studyStats.negativePct / 100) * 16)),
          },
          {
            pct: `${studyStats.neutralPct}%`,
            label: `Neutral (${studyStats.neutral})`,
            filled: Math.max(2, Math.round((studyStats.neutralPct / 100) * 16)),
          },
        ];

  const filteredInsights = useMemo(() => {
    const q = (tableSearch || searchQuery).trim().toLowerCase();
    return insights.filter((ins) => {
      if (selectedSegment !== "all" && !ins.relevantSegments.includes(selectedSegment)) return false;
      if (explorerConfidence !== "all" && ins.confidenceTier !== explorerConfidence) return false;
      if (explorerStatus !== "all" && ins.status !== explorerStatus) return false;
      if (
        q &&
        !ins.title.toLowerCase().includes(q) &&
        !ins.explanation.toLowerCase().includes(q) &&
        !ins.code.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [insights, selectedSegment, explorerConfidence, explorerStatus, tableSearch, searchQuery]);

  return (
    <div className="grid gap-6 xl:grid-cols-12 items-start">
      <div className="space-y-6 xl:col-span-8 min-w-0">
        <section className="edition-card p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-[11px] font-medium text-[var(--ss-ink-subtle)]">
                01 · Intelligence Overview · {STUDY_META.projectName} ({STUDY_META.season})
              </p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-[var(--ss-ink)]">
                Your next product decision starts here.
              </h1>
              <p className="mt-1 text-[11px] text-[var(--ss-ink-muted)]">{STUDY_META.disclaimer}</p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <SearchInput
                value={tableSearch}
                onChange={setTableSearch}
                placeholder="Filter themes..."
                ariaLabel="Filter emerging themes"
                className="w-full sm:w-[180px]"
              />
              <button
                type="button"
                onClick={onTriggerSummary}
                disabled={summaryLoading}
                title="Generate AI summary"
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--ss-border-strong)] bg-[var(--ss-surface-muted)] px-3 text-xs font-medium text-[var(--ss-ink)] hover:border-[var(--ss-accent)] hover:text-[var(--ss-accent)] whitespace-nowrap cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5 text-[var(--ss-accent)]" aria-hidden="true" />
                <span>{summaryLoading ? "Running…" : "AI Summary"}</span>
              </button>
            </div>
          </div>

          {/* Dual Gradient Hero Cards */}
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => onNavigate("insights")}
              className="edition-d-grad-1 group relative overflow-hidden rounded-[18px] p-5 text-left text-white shadow-[0_14px_30px_rgba(37,99,235,0.22)] transition-transform hover:-translate-y-0.5 cursor-pointer"
            >
              <div className="flex items-center justify-between text-xs font-medium text-white/95">
                <span>Fictional Consumer Responses</span>
                <span className="font-mono text-[11px] opacity-95">
                  {STUDY_META.segmentCount} segments
                </span>
              </div>
              <p className="mt-1 text-[11px] text-white/90">
                {activeSegmentObj ? activeSegmentObj.name : "All 4 audience segments"}
              </p>
              <p className="mt-4 font-mono text-3xl font-bold tracking-tight tabular-nums sm:text-[34px]">
                {studyStats.total.toLocaleString()}
              </p>
              <p className="mt-2 text-[11px] text-white/95 tabular-nums">
                {studyStats.positivePct}% pos · {studyStats.neutralPct}% neu · {studyStats.negativePct}% neg →
              </p>
            </button>

            <button
              type="button"
              onClick={() => onNavigate("opportunities")}
              className="edition-d-grad-2 group relative overflow-hidden rounded-[18px] p-5 text-left text-white shadow-[0_14px_30px_rgba(225,29,72,0.22)] transition-transform hover:-translate-y-0.5 cursor-pointer"
            >
              <div className="flex items-center justify-between text-xs font-medium text-white/95">
                <span>Themes & Conflicting Signals</span>
                <span className="font-mono text-[11px] opacity-95">
                  {OPPORTUNITIES.length} directions
                </span>
              </div>
              <p className="mt-1 text-[11px] text-white/90">
                {activeSegmentObj
                  ? `Median WTP $${activeSegmentObj.medianWtp} · ${activeSegmentObj.avgWeeklyMiles} mi/wk`
                  : "Median WTP $115 Beginner to $175 Performance"}
              </p>
              <p className="mt-4 font-mono text-3xl font-bold tracking-tight tabular-nums sm:text-[34px]">
                {STUDY_META.themeCount} Themes · {STUDY_META.conflictCount} Conflicts
              </p>
              <p className="mt-2 text-[11px] text-white/95">
                Inspect Comfort, Style & Price trade-offs →
              </p>
            </button>
          </div>

          {/* Segment Filter Strip */}
          <div className="mt-5">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-xs font-bold text-[var(--ss-ink)]">
                4 Audience Segments (click to filter study)
              </h2>
              {selectedSegment !== "all" && (
                <button
                  type="button"
                  onClick={() => onSelectSegment("all")}
                  className="text-[11px] font-semibold text-[var(--ss-accent)] hover:underline cursor-pointer"
                >
                  Clear filter (1,284)
                </button>
              )}
            </div>
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              {AUDIENCE_SEGMENTS.map((seg) => {
                const isSelected = selectedSegment === seg.id;
                const posPct = Math.round((seg.positive / seg.count) * 100);
                return (
                  <button
                    key={seg.id}
                    type="button"
                    onClick={() => onSelectSegment(isSelected ? "all" : seg.id)}
                    aria-pressed={isSelected}
                    className={`rounded-xl border p-3 text-left transition-all cursor-pointer ${
                      isSelected
                        ? "border-[var(--ss-accent)] bg-[var(--ss-accent-soft)] ring-1 ring-[var(--ss-accent)]"
                        : "border-[var(--ss-border)] bg-[var(--ss-surface-elevated)] hover:border-[var(--ss-border-strong)]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-semibold text-[var(--ss-ink)] truncate">
                        {seg.shortName}
                      </span>
                      <span className="font-mono text-[10px] text-[var(--ss-ink-subtle)] tabular-nums">
                        {seg.sharePct}%
                      </span>
                    </div>
                    <p className="mt-1 font-mono text-lg font-bold text-[var(--ss-ink)] tabular-nums">
                      {seg.count}
                    </p>
                    <p className="mt-0.5 font-mono text-[10px] text-[var(--ss-ink-muted)] tabular-nums">
                      ${seg.medianWtp} WTP · {seg.avgWeeklyMiles} mi/wk · {posPct}% pos
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Sortable Emerging Themes Table */}
          <div className="mt-6">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[var(--ss-ink)]">
                What themes emerge across consumer responses? ({filteredThemes.length})
              </h2>
              <button
                type="button"
                onClick={() => onNavigate("insights")}
                aria-label="View insights"
                className="text-xs font-medium text-[var(--ss-ink-subtle)] hover:text-[var(--ss-accent)] cursor-pointer"
              >
                <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {filteredThemes.length === 0 ? (
              <div className="mt-3">
                <EmptyState
                  title="No themes match your filter."
                  description="Clear the search input or reset Signal Explorer to inspect all 6 themes."
                  actionLabel="Reset filters"
                  onAction={() => {
                    setTableSearch("");
                    setExplorerTheme("all");
                    onClearSearch?.();
                  }}
                />
              </div>
            ) : (
              <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[540px] border-collapse text-left">
                  <thead>
                    <tr className="bg-[var(--ss-accent-soft)]/50 text-[10px] font-semibold uppercase tracking-wider text-[var(--ss-ink-subtle)]">
                      <th className="rounded-l-lg px-3 py-2.5">
                        <SortButton
                          label="Theme & Top Segments"
                          active={sortKey === "title"}
                          direction={sortDir}
                          onClick={() => toggleSort("title")}
                        />
                      </th>
                      <th className="px-3 py-2.5 text-right">
                        <SortButton
                          label="Mentions"
                          active={sortKey === "mentions"}
                          direction={sortDir}
                          onClick={() => toggleSort("mentions")}
                          align="right"
                        />
                      </th>
                      <th className="px-3 py-2.5">
                        <SortButton
                          label="Study Share"
                          active={sortKey === "share"}
                          direction={sortDir}
                          onClick={() => toggleSort("share")}
                        />
                      </th>
                      <th className="px-3 py-2.5 text-right">
                        <SortButton
                          label="Positive"
                          active={sortKey === "positive"}
                          direction={sortDir}
                          onClick={() => toggleSort("positive")}
                          align="right"
                        />
                      </th>
                      <th className="rounded-r-lg px-3 py-2.5 text-right">Signal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--ss-border)] text-xs">
                    {filteredThemes.map((theme) => {
                      const count =
                        selectedSegment === "all"
                          ? theme.mentions
                          : theme.segmentMentions[selectedSegment];
                      const topSegs = (Object.entries(theme.segmentMentions) as [SegmentId, number][])
                        .sort((a, b) => b[1] - a[1])
                        .slice(0, 3)
                        .map(([id]) => id);

                      return (
                        <tr
                          key={theme.id}
                          onClick={() => onInspectTheme(theme)}
                          className="group transition-colors hover:bg-[var(--ss-surface-elevated)] cursor-pointer"
                        >
                          <td className="px-3 py-3">
                            <div className="flex items-center gap-3">
                              <div className="flex -space-x-1.5 shrink-0" aria-hidden="true">
                                {topSegs.map((segId) => {
                                  const badge = SEGMENT_BADGE_META[segId];
                                  return (
                                    <span
                                      key={segId}
                                      className={`inline-flex h-5 w-5 items-center justify-center rounded-full ${badge.bg} text-[9px] font-bold text-white ring-2 ring-white`}
                                    >
                                      {badge.letter}
                                    </span>
                                  );
                                })}
                              </div>
                              <span className="font-medium text-[var(--ss-ink)] group-hover:text-[var(--ss-accent)]">
                                {theme.title}
                              </span>
                            </div>
                          </td>
                          <td className="px-3 py-3 text-right font-mono text-[var(--ss-ink-muted)] tabular-nums">
                            {count}
                          </td>
                          <td className="px-3 py-3 font-mono text-[var(--ss-ink-subtle)] tabular-nums">
                            {theme.shareOfStudyPct}% of sample
                          </td>
                          <td className="px-3 py-3 text-right font-mono font-medium text-[var(--ss-ink)] tabular-nums">
                            {theme.sentiment.positivePct}%
                          </td>
                          <td className="px-3 py-3 text-right">
                            <span
                              className={`inline-block rounded-md px-2.5 py-1 text-[10px] font-semibold ${
                                theme.isConflicting
                                  ? "bg-[var(--ss-warn-bg)] text-[var(--ss-warn-text)]"
                                  : "bg-[var(--ss-good-bg)] text-[var(--ss-good-text)]"
                              }`}
                            >
                              {theme.isConflicting ? "Conflicting" : "Directional"}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            <div className="mt-4 border-t border-[var(--ss-border)] pt-3 text-center">
              <button
                type="button"
                onClick={() => onNavigate("insights")}
                className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ss-accent)] hover:underline cursor-pointer"
              >
                Open 02 AI Insight Engine →
              </button>
            </div>
          </div>
        </section>

        {/* Bottom Row: Signal Intensity Gauge + Cohort Sentiment Area Chart */}
        <div className="grid gap-6 md:grid-cols-2">
          <section className="edition-card p-6 flex flex-col justify-between min-w-0">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-[var(--ss-ink)]">
                  Signal Intensity Gauge
                </h2>
                <p className="mt-0.5 text-[11px] text-[var(--ss-ink-subtle)]">
                  {gaugeMode === "max"
                    ? "Peak comfort mentions vs. cohort"
                    : "Foam jargon mentions vs. cohort"}
                </p>
              </div>
              <div className="inline-flex rounded-lg bg-[var(--ss-surface-muted)] p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setGaugeMode("max")}
                  className={`rounded-md px-2.5 py-1 font-medium transition-colors cursor-pointer ${
                    gaugeMode === "max"
                      ? "bg-[var(--ss-accent)] text-white"
                      : "text-[var(--ss-ink-subtle)] hover:text-[var(--ss-ink)]"
                  }`}
                >
                  Max
                </button>
                <button
                  type="button"
                  onClick={() => setGaugeMode("min")}
                  className={`rounded-md px-2.5 py-1 font-medium transition-colors cursor-pointer ${
                    gaugeMode === "min"
                      ? "bg-[var(--ss-accent)] text-white"
                      : "text-[var(--ss-ink-subtle)] hover:text-[var(--ss-ink)]"
                  }`}
                >
                  Min
                </button>
              </div>
            </div>

            <div className="my-4 flex flex-col items-center">
              <svg
                viewBox="0 0 220 125"
                className="w-full max-w-[210px]"
                role="img"
                aria-label={`Signal intensity ${gaugeValue} out of ${gaugeMax}`}
              >
                <defs>
                  <linearGradient id="gaugeGradD" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#86D3F5" />
                    <stop offset="50%" stopColor="#DF3B67" />
                    <stop offset="100%" stopColor="#F5D370" />
                  </linearGradient>
                </defs>
                <path
                  d="M 24 106 A 86 86 0 0 1 196 106"
                  fill="none"
                  stroke="#EEF0F6"
                  strokeWidth="16"
                  strokeLinecap="round"
                />
                <path
                  d="M 24 106 A 86 86 0 0 1 196 106"
                  fill="none"
                  stroke="url(#gaugeGradD)"
                  strokeWidth="16"
                  strokeLinecap="round"
                  strokeDasharray={`${Math.round(270 * gaugePct)} 270`}
                />
                <text
                  x="110"
                  y="88"
                  textAnchor="middle"
                  fill="var(--ss-accent)"
                  fontSize="28"
                  fontWeight="700"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  {gaugeValue}
                </text>
                <text x="110" y="106" textAnchor="middle" fill="var(--ss-ink-subtle)" fontSize="10">
                  {gaugeMode === "max" ? "Comfort mentions" : "Jargon friction"}
                </text>
                <text
                  x="24"
                  y="122"
                  textAnchor="middle"
                  fill="var(--ss-ink-subtle)"
                  fontSize="10"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  0
                </text>
                <text
                  x="196"
                  y="122"
                  textAnchor="middle"
                  fill="var(--ss-ink-subtle)"
                  fontSize="10"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  {gaugeMax}
                </text>
              </svg>
            </div>

            <div className="space-y-3 border-t border-[var(--ss-border)] pt-3">
              {tickBars.map((row) => (
                <div key={row.label} className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[var(--ss-ink)] tabular-nums">
                      <span className="h-1.5 w-1.5 rounded-full bg-[var(--ss-ink)]" />
                      {row.pct}
                    </p>
                    <p className="text-[11px] text-[var(--ss-ink-subtle)] truncate">{row.label}</p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0" aria-hidden="true">
                    {Array.from({ length: 16 }).map((_, idx) => (
                      <span
                        key={idx}
                        className={`h-4 w-[3px] rounded-full ${
                          idx < row.filled ? "bg-[var(--ss-accent)]" : "bg-[var(--ss-border)]"
                        }`}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="edition-card p-6 flex flex-col justify-between min-w-0">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-[var(--ss-ink)]">
                  How do sentiment and WTP align by segment?
                </h2>
                <p className="mt-0.5 text-[11px] text-[var(--ss-ink-subtle)]">
                  Positive sentiment % & median WTP across cohorts
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate("insights")}
                className="inline-flex items-center gap-1 text-xs font-medium text-[var(--ss-ink-subtle)] hover:text-[var(--ss-accent)] whitespace-nowrap cursor-pointer"
              >
                <span>View More</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            <div
              className="mt-4 h-[195px] w-full min-w-0"
              role="img"
              aria-label="Segment comparison chart of positive sentiment percent and median willingness to pay"
            >
              <ResponsiveContainer width="100%" height={195}>
                <AreaChart
                  data={momentumData}
                  margin={{ top: 26, right: 12, left: -18, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="roseWaveD" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#DF3B67" stopOpacity={0.38} />
                      <stop offset="100%" stopColor="#DF3B67" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="#EEF0F6" strokeDasharray="3 3" vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fill: "#666E87", fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    domain={[20, 80]}
                    tickFormatter={(v) => `${v}%`}
                    tick={{ fill: "#666E87", fontSize: 10, fontFamily: "IBM Plex Mono, monospace" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const d = payload[0].payload as (typeof momentumData)[number];
                      return (
                        <div className="rounded-xl border border-[var(--ss-border)] bg-[var(--ss-surface)] px-3 py-2 text-xs shadow-md">
                          <p className="font-semibold text-[var(--ss-ink)]">{d.name}</p>
                          <p className="font-mono text-[11px] text-[var(--ss-accent)] tabular-nums">
                            {d.positivePct}% positive · ${d.wtp} WTP
                          </p>
                        </div>
                      );
                    }}
                  />
                  <ReferenceLine x={selectedPoint.name} stroke="#DF3B67" strokeDasharray="3 3" />
                  <Area
                    type="monotone"
                    dataKey="positivePct"
                    stroke="#DF3B67"
                    strokeWidth={2.2}
                    fill="url(#roseWaveD)"
                  />
                  <ReferenceDot
                    x={selectedPoint.name}
                    y={selectedPoint.positivePct}
                    r={5}
                    fill="#FFFFFF"
                    stroke="#DF3B67"
                    strokeWidth={2.5}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--ss-border)] pt-3">
              <div className="flex flex-wrap gap-1">
                {momentumData.map((pt) => (
                  <button
                    key={pt.name}
                    type="button"
                    onClick={() => {
                      setActiveWavePoint(pt.name);
                      onSelectSegment(selectedSegment === pt.id ? "all" : pt.id);
                    }}
                    className={`rounded-md px-2.5 py-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                      selectedPoint.name === pt.name
                        ? "bg-[var(--ss-accent)] text-white"
                        : "bg-[var(--ss-surface-muted)] text-[var(--ss-ink-muted)] hover:text-[var(--ss-ink)]"
                    }`}
                  >
                    {pt.name}
                  </button>
                ))}
              </div>
              <span className="font-mono text-xs font-semibold text-[var(--ss-accent)] tabular-nums">
                {selectedPoint.positivePct}% · ${selectedPoint.wtp}
              </span>
            </div>
          </section>
        </div>

        {/* 3 Conflicting Signals */}
        <section className="edition-card p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-[var(--ss-ink)]">3 Conflicting Signals</h2>
              <p className="text-[11px] text-[var(--ss-ink-subtle)]">
                Polarized consumer needs that require explicit product trade-offs
              </p>
            </div>
            <span className="rounded-md bg-[var(--ss-warn-bg)] px-2.5 py-1 font-mono text-[10px] font-semibold text-[var(--ss-warn-text)]">
              3 core tensions
            </span>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {CONFLICTING_SIGNALS.map((c) => (
              <div
                key={c.id}
                className="rounded-2xl border border-[var(--ss-border)] bg-[var(--ss-surface-elevated)] p-4 flex flex-col justify-between space-y-3"
              >
                <div>
                  <h3 className="text-xs font-bold text-[var(--ss-ink)]">{c.title}</h3>
                  <div className="mt-2.5 space-y-1.5 text-[11px]">
                    <div className="rounded-lg bg-[var(--ss-surface)] border border-[var(--ss-border)] px-2.5 py-1.5">
                      <p className="font-semibold text-[var(--ss-accent)]">{c.poleA.label}</p>
                      <p className="text-[var(--ss-ink-subtle)]">{c.poleA.segments}</p>
                    </div>
                    <div className="rounded-lg bg-[var(--ss-surface)] border border-[var(--ss-border)] px-2.5 py-1.5">
                      <p className="font-semibold text-[var(--ss-secondary)]">{c.poleB.label}</p>
                      <p className="text-[var(--ss-ink-subtle)]">{c.poleB.segments}</p>
                    </div>
                  </div>
                  <p className="mt-2.5 text-[11px] leading-relaxed text-[var(--ss-ink-muted)]">{c.summary}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onJumpToInsight(c.linkedInsightId)}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--ss-accent)] hover:underline cursor-pointer"
                >
                  <span>Inspect insight</span>
                  <ArrowRight className="h-3 w-3" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* Opportunity Preview + Activity */}
        <div className="grid gap-6 md:grid-cols-12">
          <section className="edition-card p-6 md:col-span-7 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-[var(--ss-ink)]">
                  AI-Generated Opportunity Preview
                </h2>
                <p className="text-[11px] text-[var(--ss-ink-subtle)]">
                  Candidate footwear directions derived from the 3 synthesized insights
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate("opportunities")}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--ss-accent)] hover:underline whitespace-nowrap cursor-pointer"
              >
                <span>Compare all</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            <div className="divide-y divide-[var(--ss-border)]">
              {OPPORTUNITIES.map((opp) => {
                const isSel = selectedOpportunityId === opp.id;
                return (
                  <div
                    key={opp.id}
                    className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[10px] font-bold text-[var(--ss-accent)]">
                          Direction {opp.letter}
                        </span>
                        <span className="font-mono text-[10px] text-[var(--ss-ink-subtle)] tabular-nums">
                          {opp.targetPriceBand} · {opp.targetWeight}
                        </span>
                        {isSel && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-[var(--ss-good-bg)] px-2 py-0.5 text-[10px] font-semibold text-[var(--ss-good-text)]">
                            <Check className="h-2.5 w-2.5" aria-hidden="true" />
                            Recommended
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs font-bold text-[var(--ss-ink)]">{opp.title}</p>
                      <p className="mt-0.5 text-[11px] text-[var(--ss-ink-muted)]">{opp.focus}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigate("opportunities")}
                      className="shrink-0 rounded-lg border border-[var(--ss-border)] bg-[var(--ss-surface-elevated)] px-2.5 py-1 text-[11px] font-medium text-[var(--ss-ink-muted)] hover:border-[var(--ss-accent)] hover:text-[var(--ss-accent)] cursor-pointer"
                    >
                      Inspect
                    </button>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="edition-card p-6 md:col-span-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[var(--ss-ink)]">Recent Activity</h2>
              <button
                type="button"
                onClick={() => onNavigate("review")}
                className="text-xs font-semibold text-[var(--ss-accent)] hover:underline cursor-pointer"
              >
                Review log
              </button>
            </div>
            <ol className="divide-y divide-[var(--ss-border)]">
              {activityLog.slice(0, 4).map((entry) => (
                <li key={entry.id} className="py-2.5 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between gap-2 text-[10px]">
                    <span
                      className={
                        entry.actor === "Human reviewer"
                          ? "font-semibold text-[var(--ss-accent)]"
                          : "font-medium text-[var(--ss-ink-subtle)]"
                      }
                    >
                      {entry.actor}
                    </span>
                    <span className="font-mono text-[var(--ss-ink-subtle)] tabular-nums">
                      {entry.timestamp}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs font-semibold text-[var(--ss-ink)] truncate">
                    {entry.title}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[var(--ss-ink-muted)] line-clamp-2">{entry.detail}</p>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>

      {/* Right Column (4 cols) */}
      <div className="space-y-6 xl:col-span-4 min-w-0">
        <section className="edition-card p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[var(--ss-ink)]">Theme Sentiment Wave</h2>
            <span className="font-mono text-[11px] text-[var(--ss-ink-subtle)]">6 themes</span>
          </div>

          <div className="mt-4 flex items-center justify-between px-2">
            {themeWaveData.map((item) => (
              <div key={item.name} className="flex flex-col items-center gap-1.5">
                <span className="text-[10px] font-medium text-[var(--ss-ink-subtle)]">{item.name}</span>
                <span className="h-2 w-2 rounded-full border-2 border-[#EAB308] bg-white" />
              </div>
            ))}
          </div>

          <div
            className="mt-2 h-[145px] w-full min-w-0"
            role="img"
            aria-label="Wave chart of positive sentiment and sample share across 6 themes"
          >
            <ResponsiveContainer width="100%" height={145}>
              <AreaChart data={themeWaveData} margin={{ top: 8, right: 6, left: 6, bottom: 0 }}>
                <defs>
                  <linearGradient id="pastelRoseD" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#F49CB8" stopOpacity={0.55} />
                    <stop offset="100%" stopColor="#F49CB8" stopOpacity={0.05} />
                  </linearGradient>
                  <linearGradient id="pastelCyanD" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#94DCF7" stopOpacity={0.6} />
                    <stop offset="100%" stopColor="#94DCF7" stopOpacity={0.05} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#F1F3F8" horizontal={false} />
                <XAxis dataKey="name" hide />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const d = payload[0].payload as (typeof themeWaveData)[number];
                    return (
                      <div className="rounded-xl border border-[var(--ss-border)] bg-[var(--ss-surface)] px-3 py-2 text-xs shadow-md">
                        <p className="font-semibold text-[var(--ss-ink)]">{d.fullTitle}</p>
                        <p className="font-mono text-[11px] text-[var(--ss-ink-muted)] tabular-nums">
                          {d.positive}% positive · {d.mentionsShare}% share
                        </p>
                      </div>
                    );
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="positive"
                  stroke="#F08EAE"
                  strokeWidth={1.5}
                  fill="url(#pastelRoseD)"
                />
                <Area
                  type="monotone"
                  dataKey="mentionsShare"
                  stroke="#7CCEEB"
                  strokeWidth={1.5}
                  fill="url(#pastelCyanD)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-4 flex items-center justify-between gap-3 border-t border-[var(--ss-border)] pt-3.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--ss-accent-soft)] text-xs font-bold text-[var(--ss-accent)] shrink-0 tabular-nums">
                {Math.round(studyStats.positivePct)}%
              </span>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[var(--ss-ink)] truncate">Positive Signal</p>
                <p className="text-[10px] text-[var(--ss-ink-subtle)] truncate tabular-nums">
                  {studyStats.positive} / {studyStats.total.toLocaleString()} responses
                </p>
              </div>
            </div>
            <div className="text-right shrink-0">
              <p className="font-mono text-xs font-semibold text-[var(--ss-ink)] tabular-nums">
                {studyStats.positivePct}% <span className="font-normal text-[var(--ss-ink-subtle)]">Positive</span>
              </p>
              <div className="mt-1 h-1 w-16 rounded-full bg-[var(--ss-surface-muted)] overflow-hidden ml-auto">
                <div className="h-full w-1/2 rounded-full bg-[#6CD4EB]" />
              </div>
            </div>
          </div>
        </section>

        {/* Signal Explorer */}
        <section className="edition-card p-6 space-y-4">
          <div>
            <h2 className="text-base font-bold text-[var(--ss-ink)]">Signal Explorer</h2>
            <p className="mt-0.5 text-[11px] text-[var(--ss-ink-subtle)]">
              Filter cohort & insights live ({filteredInsights.length} of {insights.length} insights match)
            </p>
          </div>

          <div className="space-y-3.5">
            <div>
              <label htmlFor="d-exp-seg" className="block text-[11px] text-[var(--ss-ink-subtle)]">
                Audience segment
              </label>
              <select
                id="d-exp-seg"
                value={selectedSegment}
                onChange={(e) => onSelectSegment(e.target.value as SegmentId | "all")}
                className="mt-1 w-full border-b border-[var(--ss-border)] bg-transparent py-2 text-xs font-medium text-[var(--ss-ink)] cursor-pointer"
              >
                <option value="all">All 4 segments (1,284)</option>
                {AUDIENCE_SEGMENTS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.count})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="d-exp-theme" className="block text-[11px] text-[var(--ss-ink-subtle)]">
                Emerging theme
              </label>
              <select
                id="d-exp-theme"
                value={explorerTheme}
                onChange={(e) => setExplorerTheme(e.target.value)}
                className="mt-1 w-full border-b border-[var(--ss-border)] bg-transparent py-2 text-xs font-medium text-[var(--ss-ink)] cursor-pointer"
              >
                <option value="all">All 6 themes</option>
                {EMERGING_THEMES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="d-exp-conf" className="block text-[11px] text-[var(--ss-ink-subtle)]">
                Contextual confidence
              </label>
              <select
                id="d-exp-conf"
                value={explorerConfidence}
                onChange={(e) => setExplorerConfidence(e.target.value)}
                className="mt-1 w-full border-b border-[var(--ss-border)] bg-transparent py-2 text-xs font-medium text-[var(--ss-ink)] cursor-pointer"
              >
                <option value="all">All confidence levels</option>
                <option value="Strong directional signal">Strong directional signal</option>
                <option value="Moderate polarized signal">Moderate polarized signal</option>
                <option value="Emerging hypothesis">Emerging hypothesis</option>
              </select>
            </div>

            <div>
              <label htmlFor="d-exp-status" className="block text-[11px] text-[var(--ss-ink-subtle)]">
                Review status
              </label>
              <select
                id="d-exp-status"
                value={explorerStatus}
                onChange={(e) => setExplorerStatus(e.target.value as InsightStatus | "all")}
                className="mt-1 w-full border-b border-[var(--ss-border)] bg-transparent py-2 text-xs font-medium text-[var(--ss-ink)] cursor-pointer"
              >
                <option value="all">All statuses</option>
                <option value="pending">Pending review</option>
                <option value="approved">Approved</option>
                <option value="challenged">Challenged</option>
                <option value="needs_validation">Needs validation</option>
                <option value="evidence_requested">Evidence requested</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                onSelectSegment("all");
                setExplorerTheme("all");
                setExplorerConfidence("all");
                setExplorerStatus("all");
                setTableSearch("");
              }}
              className="rounded-xl border border-[var(--ss-border)] bg-[var(--ss-surface)] py-2.5 text-xs font-medium text-[var(--ss-ink-muted)] hover:border-[var(--ss-ink)] hover:text-[var(--ss-ink)] cursor-pointer"
            >
              Reset
            </button>
            <button
              type="button"
              onClick={() => {
                const match = filteredInsights[0];
                if (match) onJumpToInsight(match.id);
                else onNavigate("insights");
              }}
              className="rounded-xl bg-[var(--ss-accent)] py-2.5 text-xs font-semibold text-white shadow-[0_8px_18px_rgba(223,59,103,0.28)] hover:bg-[var(--ss-accent-hover)] cursor-pointer"
            >
              Inspect ({filteredInsights.length})
            </button>
          </div>
        </section>

        {/* Relevant Insights */}
        <section className="edition-card p-5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-bold text-[var(--ss-ink)]">
                {activeSegmentObj ? `${activeSegmentObj.shortName} Relevant Insights` : "AI Synthesized Insights"}
              </h3>
              <p className="text-[10px] text-[var(--ss-ink-subtle)]">
                Showing {filteredInsights.length} of {insights.length}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("review")}
              className="text-[11px] font-semibold text-[var(--ss-accent)] hover:underline cursor-pointer"
            >
              Review →
            </button>
          </div>
          <div className="divide-y divide-[var(--ss-border)]">
            {filteredInsights.map((ins) => (
              <div
                key={ins.id}
                className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-2"
              >
                <button
                  type="button"
                  onClick={() => onJumpToInsight(ins.id)}
                  className="text-left min-w-0 hover:text-[var(--ss-accent)] cursor-pointer"
                >
                  <p className="font-mono text-[10px] text-[var(--ss-ink-subtle)]">{ins.code}</p>
                  <p className="text-xs font-medium text-[var(--ss-ink)] truncate">{ins.title}</p>
                </button>
                <InsightStatusBadge status={ins.status} />
              </div>
            ))}
          </div>
        </section>
      </div>
      <EvidenceVisuals showDriverHoldback />

    </div>
  );
}
