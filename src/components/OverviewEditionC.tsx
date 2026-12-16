import { useMemo, useState } from "react";
import { ArrowRight, Check, SlidersHorizontal, Sparkles } from "lucide-react";
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import type {
  ActivityLogEntry,
  EmergingTheme,
  Insight,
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
import { EmptyState, SortButton } from "./ui/DesignPrimitives";

interface OverviewEditionCProps {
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

type ThemeSortKey = "title" | "mentions" | "share" | "positive";

export function OverviewEditionC({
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
}: OverviewEditionCProps) {
  const [radarPrimary, setRadarPrimary] = useState<SegmentId>("performance");
  const [radarCompare, setRadarCompare] = useState<SegmentId>("style");
  const [cohortMetric, setCohortMetric] = useState<"wtp" | "mileage" | "share">("wtp");
  const [showWtpScale, setShowWtpScale] = useState(true);
  const [showMileageCurve, setShowMileageCurve] = useState(true);
  const [sentimentHover, setSentimentHover] = useState<"positive" | "neutral" | "negative" | null>(null);
  const [sortKey, setSortKey] = useState<ThemeSortKey>("mentions");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [hoveredCell, setHoveredCell] = useState<{
    theme: string;
    seg: string;
    count: number;
  } | null>(null);

  const activeSegmentObj = selectedSegment === "all" ? null : SEGMENT_MAP[selectedSegment];

  const studyStats = useMemo(() => {
    const pool = activeSegmentObj ? [activeSegmentObj] : AUDIENCE_SEGMENTS;
    const total = pool.reduce((acc, s) => acc + s.count, 0);
    const positive = pool.reduce((acc, s) => acc + s.positive, 0);
    const neutral = pool.reduce((acc, s) => acc + s.neutral, 0);
    const negative = pool.reduce((acc, s) => acc + s.negative, 0);
    const positivePct = Number(((positive / total) * 100).toFixed(1));
    const neutralPct = Number(((neutral / total) * 100).toFixed(1));
    const negativePct = Number(((negative / total) * 100).toFixed(1));
    const topThemeMentions = activeSegmentObj
      ? EMERGING_THEMES[0].segmentMentions[activeSegmentObj.id]
      : EMERGING_THEMES[0].mentions;
    const topThemePct = Number(((topThemeMentions / total) * 100).toFixed(1));
    return {
      total,
      positive,
      neutral,
      negative,
      positivePct,
      neutralPct,
      negativePct,
      topThemeMentions,
      topThemePct,
    };
  }, [activeSegmentObj]);

  const radarData = useMemo(() => {
    const p = SEGMENT_MAP[radarPrimary].priorities;
    const c = SEGMENT_MAP[radarCompare].priorities;
    return [
      { metric: "Lightweight", primary: p.lightweight, compare: c.lightweight },
      { metric: "Cushioning", primary: p.cushioning, compare: c.cushioning },
      { metric: "Durability", primary: p.durability, compare: c.durability },
      { metric: "Minimal Style", primary: p.minimalStyle, compare: c.minimalStyle },
      { metric: "Visible Tech", primary: p.visibleTech, compare: c.visibleTech },
      { metric: "Value / Price", primary: p.valuePrice, compare: c.valuePrice },
    ];
  }, [radarPrimary, radarCompare]);

  const toggleSort = (nextKey: ThemeSortKey) => {
    if (sortKey === nextKey) {
      setSortDir((d) => (d === "desc" ? "asc" : "desc"));
    } else {
      setSortKey(nextKey);
      setSortDir(nextKey === "title" ? "asc" : "desc");
    }
  };

  const filteredThemes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = EMERGING_THEMES.filter(
      (t) =>
        !q ||
        t.title.toLowerCase().includes(q) ||
        t.summary.toLowerCase().includes(q) ||
        t.keyTension.toLowerCase().includes(q)
    );

    return [...list].sort((a, b) => {
      let cmp = 0;
      if (sortKey === "title") {
        cmp = a.title.localeCompare(b.title);
      } else if (sortKey === "mentions") {
        const av = selectedSegment === "all" ? a.mentions : a.segmentMentions[selectedSegment];
        const bv = selectedSegment === "all" ? b.mentions : b.segmentMentions[selectedSegment];
        cmp = av - bv;
      } else if (sortKey === "share") {
        cmp = a.shareOfStudyPct - b.shareOfStudyPct;
      } else {
        cmp = a.sentiment.positivePct - b.sentiment.positivePct;
      }
      return sortDir === "asc" ? cmp : -cmp;
    });
  }, [searchQuery, sortKey, sortDir, selectedSegment]);

  const filteredInsights = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return insights.filter((ins) => {
      if (selectedSegment !== "all" && !ins.relevantSegments.includes(selectedSegment)) return false;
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
  }, [insights, selectedSegment, searchQuery]);

  const mileagePath = useMemo(() => {
    const pts = AUDIENCE_SEGMENTS.map((s, idx) => {
      const x = 16 + idx * 62;
      const y = Math.round(38 - (s.avgWeeklyMiles / 40) * 30);
      return `${x},${y}`;
    });
    return `M${pts.join(" L")}`;
  }, []);

  const maxMatrixVal = 242;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-medium text-[var(--ss-ink-subtle)]">
            01 · Intelligence Overview · {STUDY_META.projectName} ({STUDY_META.season}) ·{" "}
            {STUDY_META.totalResponses.toLocaleString()} fictional consumer responses ·{" "}
            {STUDY_META.segmentCount} audience segments · {STUDY_META.themeCount} emerging themes ·{" "}
            {STUDY_META.conflictCount} conflicting signals
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[var(--ss-ink)] sm:text-[28px]">
            Your next product decision starts here.
          </h1>
          <p className="mt-1 text-xs text-[var(--ss-ink-muted)]">{STUDY_META.disclaimer}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onTriggerSummary}
            disabled={summaryLoading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--ss-border-strong)] bg-[var(--ss-surface-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--ss-ink)] hover:border-[var(--ss-accent)] disabled:opacity-60 cursor-pointer"
          >
            <Sparkles className="h-3.5 w-3.5 text-[var(--ss-accent)]" aria-hidden="true" />
            <span>{summaryLoading ? "Synthesizing…" : "AI summary"}</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate("insights")}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--ss-accent)] px-3.5 py-1.5 text-xs font-medium text-[var(--ss-accent-ink)] hover:bg-[var(--ss-accent-hover)] cursor-pointer"
          >
            <span>Open Insight Engine</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Segment Filter Bar */}
      <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by audience segment">
        <button
          type="button"
          onClick={() => onSelectSegment("all")}
          aria-pressed={selectedSegment === "all"}
          className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
            selectedSegment === "all"
              ? "bg-[var(--ss-accent)] text-[var(--ss-accent-ink)]"
              : "border border-[var(--ss-border)] bg-[var(--ss-surface)] text-[var(--ss-ink-muted)] hover:text-[var(--ss-ink)]"
          }`}
        >
          All segments (1,284)
        </button>
        {AUDIENCE_SEGMENTS.map((seg) => {
          const active = selectedSegment === seg.id;
          return (
            <button
              key={seg.id}
              type="button"
              aria-pressed={active}
              onClick={() => onSelectSegment(active ? "all" : seg.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                active
                  ? "bg-[var(--ss-secondary)] text-[#11131D]"
                  : "border border-[var(--ss-border)] bg-[var(--ss-surface)] text-[var(--ss-ink-muted)] hover:text-[var(--ss-ink)]"
              }`}
            >
              {seg.name} ({seg.count} · {seg.sharePct}%)
            </button>
          );
        })}
      </div>

      {/* Main Analytical Grid */}
      <div className="grid gap-4 xl:grid-cols-12 items-start">
        <div className="space-y-4 xl:col-span-8 min-w-0">
          {/* Row 1: 4 Study KPI Cards */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="edition-card p-4">
              <div className="flex items-center justify-between text-[11px] text-[var(--ss-ink-muted)]">
                <span>Fictional responses</span>
                <SlidersHorizontal className="h-3.5 w-3.5 text-[var(--ss-ink-subtle)]" aria-hidden="true" />
              </div>
              <p className="mt-2 font-mono text-2xl font-semibold text-[var(--ss-ink)] tabular-nums">
                {studyStats.total.toLocaleString()}
              </p>
              <p className="mt-1 text-[11px] text-[var(--ss-ink-subtle)]">
                {activeSegmentObj ? `${activeSegmentObj.sharePct}% of study` : STUDY_META.fieldWindow}
              </p>
            </div>

            <div className="edition-card p-4">
              <div className="flex items-center justify-between text-[11px] text-[var(--ss-ink-muted)]">
                <span>Audience segments</span>
                <SlidersHorizontal className="h-3.5 w-3.5 text-[var(--ss-ink-subtle)]" aria-hidden="true" />
              </div>
              <p className="mt-2 font-mono text-2xl font-semibold text-[var(--ss-ink)] tabular-nums">
                {STUDY_META.segmentCount}
              </p>
              <p className="mt-1 text-[11px] text-[var(--ss-ink-subtle)] truncate">
                {activeSegmentObj ? activeSegmentObj.shortName : "Perf · Everyday · Style · Beg."}
              </p>
            </div>

            <div className="edition-card p-4">
              <div className="flex items-center justify-between text-[11px] text-[var(--ss-ink-muted)]">
                <span>Emerging themes</span>
                <SlidersHorizontal className="h-3.5 w-3.5 text-[var(--ss-ink-subtle)]" aria-hidden="true" />
              </div>
              <p className="mt-2 font-mono text-2xl font-semibold text-[var(--ss-ink)] tabular-nums">
                {STUDY_META.themeCount}
              </p>
              <p className="mt-1 text-[11px] text-[var(--ss-ink-subtle)] tabular-nums">
                #1 Comfort ({studyStats.topThemePct}%)
              </p>
            </div>

            <div className="edition-card p-4">
              <div className="flex items-center justify-between text-[11px] text-[var(--ss-ink-muted)]">
                <span>Conflicting signals</span>
                <SlidersHorizontal className="h-3.5 w-3.5 text-[var(--ss-ink-subtle)]" aria-hidden="true" />
              </div>
              <p className="mt-2 font-mono text-2xl font-semibold text-[var(--ss-secondary)] tabular-nums">
                {STUDY_META.conflictCount}
              </p>
              <p className="mt-1 text-[11px] text-[var(--ss-ink-subtle)]">Comfort · Style · Price</p>
            </div>
          </div>

          {/* Row 2: Driver vs Holdback + Segment Comparison Radar */}
          <div className="grid gap-4 md:grid-cols-12">
            {/* Driver vs Holdback (Consumer Sentiment) */}
            <div className="edition-card p-5 md:col-span-5 flex flex-col justify-between min-w-0">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-[var(--ss-ink)]">
                    What drives purchase vs. creates friction?
                  </h2>
                  <p className="mt-0.5 text-[11px] text-[var(--ss-ink-subtle)]">
                    Driver vs. Holdback sentiment split (n = {studyStats.total.toLocaleString()})
                  </p>
                </div>
              </div>

              <div className="my-3 flex flex-col items-center justify-center">
                <svg
                  viewBox="0 0 240 165"
                  className="w-full max-w-[230px]"
                  role="img"
                  aria-label={`Driver vs Holdback: Positive ${studyStats.positivePct}%, Neutral ${studyStats.neutralPct}%, Negative ${studyStats.negativePct}%`}
                >
                  <title>
                    Consumer sentiment split: {studyStats.positivePct}% positive drivers vs{" "}
                    {studyStats.negativePct}% friction holdbacks
                  </title>
                  <circle cx="120" cy="82" r="66" fill="none" stroke="var(--ss-border)" strokeWidth="1" />
                  <circle cx="120" cy="82" r="46" fill="none" stroke="var(--ss-border)" strokeWidth="1" />
                  <circle cx="120" cy="82" r="24" fill="none" stroke="var(--ss-border)" strokeWidth="1" />
                  <line x1="120" y1="8" x2="120" y2="156" stroke="var(--ss-border-strong)" strokeWidth="1" />

                  <path
                    d="M 120,26 A 56,56 0 0,0 120,138 Z"
                    fill="var(--ss-chart-1)"
                    opacity={sentimentHover && sentimentHover !== "positive" ? 0.35 : 0.9}
                    onMouseEnter={() => setSentimentHover("positive")}
                    onMouseLeave={() => setSentimentHover(null)}
                    className="transition-opacity cursor-pointer"
                  />
                  <path
                    d="M 120,40 A 42,42 0 0,1 120,124 Z"
                    fill="var(--ss-chart-2)"
                    opacity={sentimentHover && sentimentHover !== "negative" ? 0.35 : 0.92}
                    onMouseEnter={() => setSentimentHover("negative")}
                    onMouseLeave={() => setSentimentHover(null)}
                    className="transition-opacity cursor-pointer"
                  />

                  <text x="28" y="85" fill="var(--ss-ink-muted)" fontSize="10" textAnchor="middle">
                    Driver
                  </text>
                  <text x="210" y="85" fill="var(--ss-ink-muted)" fontSize="10" textAnchor="middle">
                    Holdback
                  </text>
                </svg>

                <p className="h-4 font-mono text-[10px] text-[var(--ss-info-text)] tabular-nums">
                  {sentimentHover === "positive"
                    ? `${studyStats.positive} positive driver responses (${studyStats.positivePct}%)`
                    : sentimentHover === "negative"
                      ? `${studyStats.negative} holdback responses (${studyStats.negativePct}%)`
                      : sentimentHover === "neutral"
                        ? `${studyStats.neutral} neutral / conditional (${studyStats.neutralPct}%)`
                        : "Hover arcs or stats below to inspect counts"}
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2 border-t border-[var(--ss-border)] pt-3 text-[11px]">
                <button
                  type="button"
                  onMouseEnter={() => setSentimentHover("positive")}
                  onMouseLeave={() => setSentimentHover(null)}
                  className="text-left cursor-pointer"
                >
                  <span className="inline-flex items-center gap-1 text-[var(--ss-info-text)] font-semibold tabular-nums">
                    <span className="h-2 w-2 rounded-full bg-[var(--ss-chart-1)]" />
                    {studyStats.positivePct}%
                  </span>
                  <p className="mt-0.5 text-[var(--ss-ink-subtle)] tabular-nums">Pos ({studyStats.positive})</p>
                </button>
                <button
                  type="button"
                  onMouseEnter={() => setSentimentHover("neutral")}
                  onMouseLeave={() => setSentimentHover(null)}
                  className="text-center cursor-pointer"
                >
                  <span className="font-semibold text-[var(--ss-ink-muted)] tabular-nums">
                    {studyStats.neutralPct}%
                  </span>
                  <p className="mt-0.5 text-[var(--ss-ink-subtle)] tabular-nums">Neu ({studyStats.neutral})</p>
                </button>
                <button
                  type="button"
                  onMouseEnter={() => setSentimentHover("negative")}
                  onMouseLeave={() => setSentimentHover(null)}
                  className="text-right cursor-pointer"
                >
                  <span className="inline-flex items-center gap-1 text-[var(--ss-warn-text)] font-semibold tabular-nums">
                    <span className="h-2 w-2 rounded-full bg-[var(--ss-chart-2)]" />
                    {studyStats.negativePct}%
                  </span>
                  <p className="mt-0.5 text-[var(--ss-ink-subtle)] tabular-nums">Neg ({studyStats.negative})</p>
                </button>
              </div>
            </div>

            {/* Segment Comparison Radar Chart */}
            <div className="edition-card p-5 md:col-span-7 flex flex-col justify-between min-w-0">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-[var(--ss-ink)]">
                    How do segment priorities diverge?
                  </h2>
                  <p className="mt-0.5 text-[11px] text-[var(--ss-ink-subtle)]">
                    Top-2 priority share across 6 footwear attributes
                  </p>
                </div>
                <div className="flex items-center gap-1.5 text-[11px]">
                  <select
                    aria-label="Primary radar segment"
                    value={radarPrimary}
                    onChange={(e) => setRadarPrimary(e.target.value as SegmentId)}
                    className="edition-input px-2 py-1 text-[11px] font-medium text-[var(--ss-info-text)] cursor-pointer"
                  >
                    {AUDIENCE_SEGMENTS.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.shortName}
                      </option>
                    ))}
                  </select>
                  <span className="text-[var(--ss-ink-subtle)]">vs</span>
                  <select
                    aria-label="Comparison radar segment"
                    value={radarCompare}
                    onChange={(e) => setRadarCompare(e.target.value as SegmentId)}
                    className="edition-input px-2 py-1 text-[11px] font-medium text-[var(--ss-warn-text)] cursor-pointer"
                  >
                    {AUDIENCE_SEGMENTS.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.shortName}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div
                className="mt-2 h-[210px] w-full min-w-0"
                role="img"
                aria-label={`Radar priority comparison between ${SEGMENT_MAP[radarPrimary].name} and ${SEGMENT_MAP[radarCompare].name}`}
              >
                <ResponsiveContainer width="100%" height={210}>
                  <RadarChart data={radarData} outerRadius="68%">
                    <PolarGrid stroke="#2A304A" />
                    <PolarAngleAxis dataKey="metric" tick={{ fill: "#A6AEC6", fontSize: 10 }} />
                    <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
                    <Tooltip
                      content={({ active, payload, label }) => {
                        if (!active || !payload?.length) return null;
                        return (
                          <div className="rounded-lg border border-[var(--ss-border-strong)] bg-[var(--ss-surface)] px-3 py-2 text-xs shadow-lg">
                            <p className="font-semibold text-[var(--ss-ink)]">{label}</p>
                            {payload.map((item) => (
                              <p
                                key={String(item.name)}
                                className="mt-0.5 font-mono text-[11px] text-[var(--ss-ink-muted)] tabular-nums"
                              >
                                {item.name}: <span className="text-[var(--ss-ink)]">{item.value}%</span>
                              </p>
                            ))}
                          </div>
                        );
                      }}
                    />
                    <Radar
                      name={SEGMENT_MAP[radarPrimary].shortName}
                      dataKey="primary"
                      stroke="#7B78F2"
                      fill="#7B78F2"
                      fillOpacity={0.28}
                      strokeWidth={2}
                    />
                    <Radar
                      name={SEGMENT_MAP[radarCompare].shortName}
                      dataKey="compare"
                      stroke="#E6A47E"
                      fill="#E6A47E"
                      fillOpacity={0.22}
                      strokeWidth={2}
                    />
                  </RadarChart>
                </ResponsiveContainer>
              </div>

              <div className="flex items-center justify-between text-[11px] text-[var(--ss-ink-muted)]">
                <div className="flex items-center gap-4">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[var(--ss-chart-1)]" />
                    {SEGMENT_MAP[radarPrimary].name}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[var(--ss-chart-2)]" />
                    {SEGMENT_MAP[radarCompare].name}
                  </span>
                </div>
                <span className="font-mono text-[10px] text-[var(--ss-ink-subtle)]">Top-2 priority %</span>
              </div>
            </div>
          </div>

          {/* Row 3: Sortable Bubble Matrix ("Emerging Themes × Audience Segments") */}
          <div className="edition-card p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="text-sm font-semibold text-[var(--ss-ink)]">
                  Where do consumer themes concentrate by cohort?
                </h2>
                <p className="mt-0.5 text-[11px] text-[var(--ss-ink-subtle)]">
                  Click any theme row to inspect quotes · Sort columns or click a segment to filter
                </p>
              </div>
              {hoveredCell && (
                <span className="font-mono text-[11px] text-[var(--ss-info-text)] tabular-nums">
                  {hoveredCell.theme} · {hoveredCell.seg}: {hoveredCell.count}
                </span>
              )}
            </div>

            {filteredThemes.length === 0 ? (
              <EmptyState
                title="No themes match your search."
                description={`No emerging themes matched "${searchQuery}". Clear the search box to inspect all 6 themes.`}
                actionLabel={onClearSearch ? "Clear search" : undefined}
                onAction={onClearSearch}
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[600px] border-collapse">
                  <thead>
                    <tr className="border-b border-[var(--ss-border)] text-[11px] font-medium text-[var(--ss-ink-subtle)]">
                      <th className="py-2 pr-4 text-left">
                        <SortButton
                          label={`Theme (${filteredThemes.length})`}
                          active={sortKey === "title"}
                          direction={sortDir}
                          onClick={() => toggleSort("title")}
                        />
                      </th>
                      {AUDIENCE_SEGMENTS.map((seg) => (
                        <th key={seg.id} className="px-2 py-2 text-center font-medium">
                          <button
                            type="button"
                            onClick={() =>
                              onSelectSegment(selectedSegment === seg.id ? "all" : seg.id)
                            }
                            className={`hover:text-[var(--ss-ink)] cursor-pointer ${
                              selectedSegment === seg.id
                                ? "text-[var(--ss-secondary)] underline underline-offset-4"
                                : ""
                            }`}
                          >
                            {seg.shortName}
                          </button>
                        </th>
                      ))}
                      <th className="px-2 py-2 text-center">
                        <SortButton
                          label="Mentions"
                          active={sortKey === "mentions"}
                          direction={sortDir}
                          onClick={() => toggleSort("mentions")}
                          align="center"
                        />
                      </th>
                      <th className="px-2 py-2 text-right">
                        <SortButton
                          label="Pos %"
                          active={sortKey === "positive"}
                          direction={sortDir}
                          onClick={() => toggleSort("positive")}
                          align="right"
                        />
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--ss-border)]">
                    {filteredThemes.map((theme) => (
                      <tr
                        key={theme.id}
                        onClick={() => onInspectTheme(theme)}
                        className="group transition-colors hover:bg-[var(--ss-surface-elevated)] cursor-pointer"
                      >
                        <td className="py-3 pr-4">
                          <span className="block text-xs font-medium text-[var(--ss-ink)] group-hover:text-[var(--ss-info-text)]">
                            {theme.title}
                          </span>
                          <span className="font-mono text-[10px] text-[var(--ss-ink-subtle)] tabular-nums">
                            {theme.shareOfStudyPct}% of study ·{" "}
                            {theme.isConflicting ? "Conflicting signal" : "Directional theme"}
                          </span>
                        </td>
                        {AUDIENCE_SEGMENTS.map((seg) => {
                          const count = theme.segmentMentions[seg.id];
                          const ratio = count / maxMatrixVal;
                          const sizeClass =
                            ratio >= 0.78
                              ? "h-10 w-10"
                              : ratio >= 0.58
                                ? "h-9 w-9"
                                : ratio >= 0.38
                                  ? "h-8 w-8"
                                  : ratio >= 0.22
                                    ? "h-7 w-7"
                                    : "h-6 w-6";
                          const isConflictTone =
                            theme.isConflicting && (seg.id === "style" || seg.id === "beginner");
                          return (
                            <td
                              key={seg.id}
                              className="px-2 py-2.5 text-center"
                              onMouseEnter={() =>
                                setHoveredCell({ theme: theme.title, seg: seg.shortName, count })
                              }
                              onMouseLeave={() => setHoveredCell(null)}
                            >
                              <div className="flex items-center justify-center">
                                <span
                                  className={`${sizeClass} inline-flex items-center justify-center rounded-full border font-mono text-[10px] tabular-nums transition-transform group-hover:scale-105 ${
                                    isConflictTone
                                      ? "border-[var(--ss-warn-border)] bg-[var(--ss-warn-bg)] text-[var(--ss-warn-text)]"
                                      : "border-[var(--ss-info-border)] bg-[var(--ss-info-bg)] text-[var(--ss-info-text)]"
                                  }`}
                                >
                                  {count}
                                </span>
                              </div>
                            </td>
                          );
                        })}
                        <td className="px-2 py-2.5 text-center font-mono text-xs text-[var(--ss-ink)] tabular-nums">
                          {selectedSegment === "all"
                            ? theme.mentions
                            : theme.segmentMentions[selectedSegment]}
                        </td>
                        <td className="px-2 py-2.5 text-right font-mono text-xs text-[var(--ss-ink-muted)] tabular-nums">
                          {theme.sentiment.positivePct}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Row 4: Opportunity Preview + Recent Research Activity */}
          <div className="grid gap-4 md:grid-cols-12">
            <div className="edition-card p-5 md:col-span-7 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-[var(--ss-ink)]">
                    AI-generated opportunity preview
                  </h2>
                  <p className="text-[11px] text-[var(--ss-ink-subtle)]">
                    3 candidate running footwear directions synthesized from feedback
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate("opportunities")}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--ss-info-text)] hover:underline whitespace-nowrap cursor-pointer"
                >
                  <span>Compare all</span>
                  <ArrowRight className="h-3 w-3" aria-hidden="true" />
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
                          <span className="font-mono text-[10px] font-semibold text-[var(--ss-secondary)]">
                            Direction {opp.letter}
                          </span>
                          <span className="font-mono text-[10px] text-[var(--ss-ink-subtle)] tabular-nums">
                            {opp.targetPriceBand} · {opp.targetWeight}
                          </span>
                          {isSel && (
                            <span className="inline-flex items-center gap-1 rounded-md bg-[var(--ss-accent-soft)] px-2 py-0.5 text-[10px] font-medium text-[var(--ss-info-text)]">
                              <Check className="h-2.5 w-2.5" aria-hidden="true" />
                              Recommended
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-xs font-semibold text-[var(--ss-ink)]">{opp.title}</p>
                        <p className="mt-0.5 text-[11px] text-[var(--ss-ink-muted)]">{opp.focus}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onNavigate("opportunities")}
                        className="shrink-0 rounded-md border border-[var(--ss-border-strong)] bg-[var(--ss-surface-elevated)] px-2.5 py-1 text-[11px] text-[var(--ss-ink-muted)] hover:border-[var(--ss-accent)] hover:text-[var(--ss-ink)] cursor-pointer"
                      >
                        Inspect
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="edition-card p-5 md:col-span-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-[var(--ss-ink)]">Recent research activity</h2>
                <button
                  type="button"
                  onClick={() => onNavigate("review")}
                  className="text-[11px] font-medium text-[var(--ss-info-text)] hover:underline cursor-pointer"
                >
                  Audit log
                </button>
              </div>
              <ol className="divide-y divide-[var(--ss-border)]">
                {activityLog.slice(0, 4).map((entry) => (
                  <li key={entry.id} className="py-2.5 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between gap-2 text-[10px]">
                      <span
                        className={
                          entry.actor === "Human reviewer"
                            ? "font-semibold text-[var(--ss-secondary)]"
                            : "text-[var(--ss-ink-subtle)]"
                        }
                      >
                        {entry.actor}
                      </span>
                      <span className="font-mono text-[var(--ss-ink-subtle)] tabular-nums">
                        {entry.timestamp}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs font-medium text-[var(--ss-ink)] truncate">
                      {entry.title}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[var(--ss-ink-muted)] line-clamp-2">
                      {entry.detail}
                    </p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>

        {/* Right Column (4 cols): Cohort Distribution + Conflicts + Filtered Insights */}
        <div className="space-y-4 xl:col-span-4 min-w-0">
          <div className="edition-card p-5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-xs font-semibold text-[var(--ss-ink)]">
                  How do cohorts vary on WTP & mileage?
                </h2>
                <p className="text-[11px] text-[var(--ss-ink-subtle)]">Click any segment to filter insights</p>
              </div>
              <div className="inline-flex rounded-md border border-[var(--ss-border-strong)] bg-[var(--ss-surface-muted)] p-0.5 text-[10px]">
                {(["wtp", "mileage", "share"] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setCohortMetric(mode)}
                    className={`rounded px-2 py-0.5 uppercase cursor-pointer ${
                      cohortMetric === mode
                        ? "bg-[var(--ss-accent)] text-white"
                        : "text-[var(--ss-ink-muted)]"
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl border border-[var(--ss-border)] bg-[var(--ss-surface-muted)] p-2.5">
              {AUDIENCE_SEGMENTS.map((seg, idx) => {
                const isActive = selectedSegment === seg.id;
                const tileTone =
                  idx === 0
                    ? "bg-[#6C6AF2]/20 border-[#6C6AF2]/55"
                    : idx === 1
                      ? "bg-[#4B58B8]/20 border-[#4B58B8]/55"
                      : idx === 2
                        ? "bg-[#E6A47E]/18 border-[#E6A47E]/50"
                        : "bg-[#2D3D88]/22 border-[#3C4F9E]/55";
                const metricVal =
                  cohortMetric === "wtp"
                    ? `$${seg.medianWtp} WTP`
                    : cohortMetric === "mileage"
                      ? `${seg.avgWeeklyMiles} mi/wk`
                      : `${seg.sharePct}% share`;

                return (
                  <button
                    key={seg.id}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => onSelectSegment(isActive ? "all" : seg.id)}
                    className={`rounded-lg border p-2.5 text-left transition-all cursor-pointer ${
                      isActive
                        ? "border-[var(--ss-secondary)] bg-[var(--ss-secondary-soft)] ring-1 ring-[var(--ss-secondary)]"
                        : `${tileTone} hover:border-[var(--ss-info-text)]`
                    }`}
                  >
                    <p className="text-[11px] font-semibold text-[var(--ss-ink)] truncate">
                      {seg.shortName}
                    </p>
                    <p className="mt-1 font-mono text-sm font-semibold text-[var(--ss-ink)] tabular-nums">
                      {seg.count}
                    </p>
                    <p className="mt-0.5 font-mono text-[10px] text-[var(--ss-ink-muted)] tabular-nums">
                      {metricVal}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="mt-3 space-y-3 rounded-xl border border-[var(--ss-border)] bg-[var(--ss-surface-elevated)] p-3.5 text-xs">
              <label className="flex items-center justify-between cursor-pointer">
                <span className="inline-flex items-center gap-2 text-[var(--ss-ink)] font-medium">
                  <input
                    type="checkbox"
                    checked={showWtpScale}
                    onChange={(e) => setShowWtpScale(e.target.checked)}
                    className="accent-[var(--ss-accent)]"
                  />
                  <span>Median WTP range</span>
                </span>
                <span className="font-mono text-[11px] text-[var(--ss-ink-muted)] tabular-nums">$115–$175</span>
              </label>

              {showWtpScale && (
                <div>
                  <div className="h-2 w-full rounded-full bg-gradient-to-r from-[#2D3D88] via-[#6C6AF2] to-[#E6A47E]" />
                  <div className="mt-1 flex justify-between font-mono text-[10px] text-[var(--ss-ink-subtle)] tabular-nums">
                    <span>Beg $115</span>
                    <span>Day $140</span>
                    <span>Style $160</span>
                    <span>Perf $175</span>
                  </div>
                </div>
              )}

              <label className="flex items-center justify-between border-t border-[var(--ss-border)] pt-2.5 cursor-pointer">
                <span className="inline-flex items-center gap-2 text-[var(--ss-ink)] font-medium">
                  <input
                    type="checkbox"
                    checked={showMileageCurve}
                    onChange={(e) => setShowMileageCurve(e.target.checked)}
                    className="accent-[var(--ss-accent)]"
                  />
                  <span>Weekly mileage (4 segments)</span>
                </span>
                <span className="font-mono text-[10px] text-[var(--ss-ink-subtle)] tabular-nums">4–38 mi</span>
              </label>

              {showMileageCurve && (
                <div>
                  <svg
                    viewBox="0 0 220 44"
                    className="w-full h-10"
                    role="img"
                    aria-label="Weekly mileage curve: Performance 38, Everyday 14, Style 4, Beginner 6"
                  >
                    <path d={mileagePath} fill="none" stroke="var(--ss-accent)" strokeWidth="1.75" />
                    <path d={`${mileagePath} L202,44 L16,44 Z`} fill="var(--ss-accent)" fillOpacity="0.16" />
                    {AUDIENCE_SEGMENTS.map((s, idx) => {
                      const cx = 16 + idx * 62;
                      const cy = Math.round(38 - (s.avgWeeklyMiles / 40) * 30);
                      return (
                        <circle
                          key={s.id}
                          cx={cx}
                          cy={cy}
                          r={selectedSegment === s.id ? "4" : "2.5"}
                          fill={selectedSegment === s.id ? "var(--ss-secondary)" : "var(--ss-info-text)"}
                        />
                      );
                    })}
                  </svg>
                  <div className="flex justify-between font-mono text-[9px] text-[var(--ss-ink-subtle)] tabular-nums">
                    <span>Perf 38m</span>
                    <span>Day 14m</span>
                    <span>Style 4m</span>
                    <span>Beg 6m</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="edition-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[var(--ss-ink)]">3 Conflicting signals</h2>
              <span className="font-mono text-[11px] text-[var(--ss-secondary)]">Core trade-offs</span>
            </div>
            <div className="divide-y divide-[var(--ss-border)]">
              {CONFLICTING_SIGNALS.map((c) => (
                <div key={c.id} className="py-3 first:pt-0 last:pb-0 space-y-1.5">
                  <p className="text-xs font-semibold text-[var(--ss-ink)]">{c.title}</p>
                  <div className="grid grid-cols-2 gap-2 text-[10px]">
                    <div className="rounded-md bg-[var(--ss-surface-elevated)] p-2">
                      <p className="font-semibold text-[var(--ss-info-text)]">{c.poleA.label}</p>
                      <p className="mt-0.5 text-[var(--ss-ink-subtle)]">{c.poleA.segments}</p>
                    </div>
                    <div className="rounded-md bg-[var(--ss-surface-elevated)] p-2">
                      <p className="font-semibold text-[var(--ss-warn-text)]">{c.poleB.label}</p>
                      <p className="mt-0.5 text-[var(--ss-ink-subtle)]">{c.poleB.segments}</p>
                    </div>
                  </div>
                  <p className="text-[11px] leading-relaxed text-[var(--ss-ink-muted)]">{c.summary}</p>
                  <button
                    type="button"
                    onClick={() => onJumpToInsight(c.linkedInsightId)}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--ss-info-text)] hover:underline cursor-pointer"
                  >
                    <span>Inspect linked insight</span>
                    <ArrowRight className="h-3 w-3" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="edition-card p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-[var(--ss-ink)]">
                  {activeSegmentObj ? `${activeSegmentObj.shortName} insights` : "AI insight queue"}
                </h2>
                <p className="text-[10px] text-[var(--ss-ink-subtle)]">
                  Showing {filteredInsights.length} of {insights.length} insights
                </p>
              </div>
              {activeSegmentObj ? (
                <button
                  type="button"
                  onClick={() => onSelectSegment("all")}
                  className="text-[11px] font-medium text-[var(--ss-secondary)] hover:underline cursor-pointer"
                >
                  Show all
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onNavigate("review")}
                  className="text-[11px] font-medium text-[var(--ss-info-text)] hover:underline cursor-pointer"
                >
                  Open review
                </button>
              )}
            </div>
            <ul className="divide-y divide-[var(--ss-border)]">
              {filteredInsights.map((ins) => (
                <li
                  key={ins.id}
                  className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-2"
                >
                  <button
                    type="button"
                    onClick={() => onJumpToInsight(ins.id)}
                    className="min-w-0 text-left hover:text-[var(--ss-info-text)] cursor-pointer"
                  >
                    <p className="font-mono text-[10px] text-[var(--ss-ink-subtle)]">
                      {ins.code} · {ins.confidenceTier}
                    </p>
                    <p className="text-xs font-medium text-[var(--ss-ink)] truncate">{ins.title}</p>
                  </button>
                  <InsightStatusBadge status={ins.status} />
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
      <EvidenceVisuals showSignalGauge />

    </div>
  );
}
