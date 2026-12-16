import { useMemo, useState } from "react";
import { ArrowRight, MoreHorizontal, Search, Sparkles } from "lucide-react";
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
import type { EmergingTheme, Insight, InsightStatus, ScreenId, SegmentId } from "../types";
import {
  AUDIENCE_SEGMENTS,
  EMERGING_THEMES,
  OPPORTUNITIES,
  SEGMENT_MAP,
  STUDY_META,
} from "../data/researchData";
import { InsightStatusBadge } from "./StatusIndicator";

interface OverviewEditionDProps {
  selectedSegment: SegmentId | "all";
  onSelectSegment: (segment: SegmentId | "all") => void;
  insights: Insight[];
  onInspectTheme: (theme: EmergingTheme) => void;
  onJumpToInsight: (insightId: string) => void;
  onNavigate: (screen: ScreenId) => void;
  onTriggerSummary: () => void;
  summaryLoading: boolean;
}

export function OverviewEditionD({
  selectedSegment,
  onSelectSegment,
  insights,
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

  const activeSegmentObj = selectedSegment === "all" ? null : SEGMENT_MAP[selectedSegment];

  const filteredThemes = useMemo(() => {
    const q = tableSearch.trim().toLowerCase();
    return EMERGING_THEMES.filter((t) => {
      if (explorerTheme !== "all" && t.id !== explorerTheme) return false;
      if (q && !t.title.toLowerCase().includes(q) && !t.summary.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [tableSearch, explorerTheme]);

  // Smooth wave chart data matching Image 2 "Information Updated"
  const momentumData = useMemo(
    () =>
      AUDIENCE_SEGMENTS.map((seg) => ({
        name: seg.shortName,
        wtp: seg.medianWtp,
        positivePct: Math.round((seg.positive / seg.count) * 100),
      })),
    []
  );

  // Overlapping dual wave chart data matching Image 2 "Data Chart"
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
          { pct: "53.3%", label: "Comfort split", filled: 10 },
          { pct: "40.4%", label: "Style polarization", filled: 8 },
        ]
      : [
          { pct: "22.5%", label: "Foam jargon", filled: 5 },
          { pct: "24.5%", label: "Negative voice", filled: 5 },
        ];

  const matchingInsightCount = useMemo(() => {
    return insights.filter((ins) => {
      if (selectedSegment !== "all" && !ins.relevantSegments.includes(selectedSegment)) return false;
      if (explorerConfidence !== "all" && ins.confidenceTier !== explorerConfidence) return false;
      if (explorerStatus !== "all" && ins.status !== explorerStatus) return false;
      return true;
    }).length;
  }, [insights, selectedSegment, explorerConfidence, explorerStatus]);

  return (
    <div className="grid gap-6 xl:grid-cols-12 items-start">
      {/* Left Main Column (8 cols) matching Image 2 */}
      <div className="space-y-6 xl:col-span-8">
        {/* Top White Card: Research Activity + Dual Gradient Hero Cards + Last Signals Table */}
        <section className="rounded-[20px] border border-[#E7EAF2] bg-white p-6 shadow-[0_12px_32px_rgba(24,30,56,0.05)]">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-xl font-bold tracking-tight text-[#1E2235]">
                Research Activity
              </h1>
              <p className="mt-0.5 text-xs text-[#8890A6]">
                {STUDY_META.projectName} · Fictional demo study · 1,284 responses
              </p>
            </div>

            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8890A6]" />
                <input
                  type="search"
                  value={tableSearch}
                  onChange={(e) => setTableSearch(e.target.value)}
                  placeholder="Find theme or insight..."
                  className="w-full sm:w-[210px] rounded-full border border-[#E7EAF2] bg-[#F6F7FA] py-1.5 pl-8 pr-3 text-xs text-[#1E2235] placeholder:text-[#8890A6]"
                />
              </div>
              <button
                type="button"
                onClick={onTriggerSummary}
                disabled={summaryLoading}
                title="Generate AI summary"
                className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#E7EAF2] bg-[#F6F7FA] px-3 text-xs font-medium text-[#1E2235] hover:border-[#DF3B67] hover:text-[#DF3B67] cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5 text-[#DF3B67]" aria-hidden="true" />
                <span className="hidden sm:inline">{summaryLoading ? "Running…" : "AI Brief"}</span>
              </button>
            </div>
          </div>

          {/* Dual Luminous Gradient Hero Cards matching Image 2 */}
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => onNavigate("insights")}
              className="edition-d-grad-1 group relative overflow-hidden rounded-[18px] p-5 text-left text-white shadow-[0_14px_30px_rgba(155,136,245,0.22)] transition-transform hover:-translate-y-0.5 cursor-pointer"
            >
              <div className="flex items-center justify-between text-xs font-medium text-white/90">
                <span>Consumer Signals</span>
                <span className="font-mono text-[11px] opacity-90">Fictional sample</span>
              </div>
              <p className="mt-1 text-[11px] text-white/85">
                {activeSegmentObj ? activeSegmentObj.name : "4 audience segments analyzed"}
              </p>
              <p className="mt-4 font-mono text-3xl font-bold tracking-tight tabular-nums sm:text-[34px]">
                {activeSegmentObj
                  ? activeSegmentObj.count.toLocaleString()
                  : STUDY_META.totalResponses.toLocaleString()}
              </p>
              <p className="mt-2 text-[11px] text-white/90">
                51.7% positive · 6 emerging themes →
              </p>
            </button>

            <button
              type="button"
              onClick={() => onNavigate("opportunities")}
              className="edition-d-grad-2 group relative overflow-hidden rounded-[18px] p-5 text-left text-white shadow-[0_14px_30px_rgba(243,113,152,0.22)] transition-transform hover:-translate-y-0.5 cursor-pointer"
            >
              <div className="flex items-center justify-between text-xs font-medium text-white/90">
                <span>Core WTP Band</span>
                <span className="font-mono text-[11px] opacity-90">{OPPORTUNITIES.length} concepts</span>
              </div>
              <p className="mt-1 text-[11px] text-white/85">
                {activeSegmentObj
                  ? `Median WTP for ${activeSegmentObj.shortName}`
                  : "Beginner $115 to Performance $175"}
              </p>
              <p className="mt-4 font-mono text-3xl font-bold tracking-tight tabular-nums sm:text-[34px]">
                {activeSegmentObj ? `$${activeSegmentObj.medianWtp}` : "$140 – $175"}
              </p>
              <p className="mt-2 text-[11px] text-white/90">
                3 conflicting signals mapped →
              </p>
            </button>
          </div>

          {/* Embedded Clean Activity / Themes Table matching Image 2 */}
          <div className="mt-6">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#1E2235]">Emerging Signals</h2>
              <button
                type="button"
                onClick={() => onNavigate("insights")}
                className="text-xs font-medium text-[#8890A6] hover:text-[#DF3B67] cursor-pointer"
              >
                <MoreHorizontal className="h-4 w-4" aria-label="View insights" />
              </button>
            </div>

            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[540px] border-collapse text-left">
                <thead>
                  <tr className="bg-[#FDF4F6] text-[10px] font-semibold uppercase tracking-wider text-[#8890A6]">
                    <th className="rounded-l-lg px-3 py-2.5">Theme & Segments</th>
                    <th className="px-3 py-2.5 text-right">Mentions</th>
                    <th className="px-3 py-2.5">Study Share</th>
                    <th className="px-3 py-2.5 text-right">Positive</th>
                    <th className="rounded-r-lg px-3 py-2.5 text-right">Signal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F3F8] text-xs">
                  {filteredThemes.map((theme) => {
                    const count =
                      selectedSegment === "all"
                        ? theme.mentions
                        : theme.segmentMentions[selectedSegment];
                    return (
                      <tr
                        key={theme.id}
                        onClick={() => onInspectTheme(theme)}
                        className="group transition-colors hover:bg-[#FAFBFD] cursor-pointer"
                      >
                        <td className="px-3 py-3">
                          <div className="flex items-center gap-3">
                            {/* Overlapping circular segment badges matching Image 2 */}
                            <div className="flex -space-x-1.5 shrink-0" aria-hidden="true">
                              <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#3B82F6] text-[9px] font-bold text-white ring-2 ring-white">
                                P
                              </span>
                              <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#DF3B67] text-[9px] font-bold text-white ring-2 ring-white">
                                E
                              </span>
                              {theme.isConflicting && (
                                <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#10B981] text-[9px] font-bold text-white ring-2 ring-white">
                                  S
                                </span>
                              )}
                            </div>
                            <span className="font-medium text-[#1E2235] group-hover:text-[#DF3B67]">
                              {theme.title}
                            </span>
                          </div>
                        </td>
                        <td className="px-3 py-3 text-right font-mono text-[#5D647A] tabular-nums">
                          {count}
                        </td>
                        <td className="px-3 py-3 font-mono text-[#8890A6] tabular-nums">
                          {theme.shareOfStudyPct}% of sample
                        </td>
                        <td className="px-3 py-3 text-right font-mono font-medium text-[#1E2235] tabular-nums">
                          {theme.sentiment.positivePct}%
                        </td>
                        <td className="px-3 py-3 text-right">
                          <span
                            className={`inline-block rounded-md px-2.5 py-1 text-[10px] font-semibold ${
                              theme.isConflicting
                                ? "bg-[#FEF2DA] text-[#A14B0C]"
                                : "bg-[#E5F7EE] text-[#16794C]"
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

            <div className="mt-4 border-t border-[#F1F3F8] pt-3 text-center">
              <button
                type="button"
                onClick={() => onNavigate("insights")}
                className="text-[11px] font-semibold uppercase tracking-wider text-[#DF3B67] hover:underline cursor-pointer"
              >
                View all synthesized insights →
              </button>
            </div>
          </div>
        </section>

        {/* Bottom Row: Signal Gauge (Max/Min) + Sentiment Wave Chart */}
        <div className="grid gap-6 md:grid-cols-2">
          {/* Gauge Card matching Image 2 "Data Activity Max/Min" */}
          <section className="rounded-[20px] border border-[#E7EAF2] bg-white p-6 shadow-[0_12px_32px_rgba(24,30,56,0.05)] flex flex-col justify-between">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-[#1E2235]">Signal Intensity</h2>
                <p className="mt-0.5 text-[11px] text-[#8890A6]">
                  {gaugeMode === "max"
                    ? "Peak comfort mentions vs. total"
                    : "Foam jargon & friction mentions"}
                </p>
              </div>
              <div className="inline-flex rounded-lg bg-[#F4F5F9] p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setGaugeMode("max")}
                  className={`rounded-md px-2.5 py-1 font-medium transition-colors cursor-pointer ${
                    gaugeMode === "max"
                      ? "bg-[#DF3B67] text-white"
                      : "text-[#8890A6] hover:text-[#1E2235]"
                  }`}
                >
                  Max
                </button>
                <button
                  type="button"
                  onClick={() => setGaugeMode("min")}
                  className={`rounded-md px-2.5 py-1 font-medium transition-colors cursor-pointer ${
                    gaugeMode === "min"
                      ? "bg-[#DF3B67] text-white"
                      : "text-[#8890A6] hover:text-[#1E2235]"
                  }`}
                >
                  Min
                </button>
              </div>
            </div>

            {/* Semi-circular Gradient Arc Gauge */}
            <div className="my-4 flex flex-col items-center">
              <svg viewBox="0 0 220 125" className="w-full max-w-[210px]" role="img" aria-label={`Signal count ${gaugeValue} out of ${gaugeMax}`}>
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
                <text x="110" y="88" textAnchor="middle" fill="#DF3B67" fontSize="28" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
                  {gaugeValue}
                </text>
                <text x="110" y="106" textAnchor="middle" fill="#8890A6" fontSize="10">
                  {gaugeMode === "max" ? "Comfort mentions" : "Jargon friction"}
                </text>
                <text x="24" y="122" textAnchor="middle" fill="#8890A6" fontSize="10" fontFamily="IBM Plex Mono, monospace">
                  0
                </text>
                <text x="196" y="122" textAnchor="middle" fill="#8890A6" fontSize="10" fontFamily="IBM Plex Mono, monospace">
                  {gaugeMax}
                </text>
              </svg>
            </div>

            {/* Segmented Vertical Tick-Bar Meters matching Image 2 */}
            <div className="space-y-3 border-t border-[#F1F3F8] pt-3">
              {tickBars.map((row) => (
                <div key={row.label} className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[#1E2235] tabular-nums">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#1E2235]" />
                      {row.pct}
                    </p>
                    <p className="text-[11px] text-[#8890A6] truncate">{row.label}</p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0" aria-hidden="true">
                    {Array.from({ length: 16 }).map((_, idx) => (
                      <span
                        key={idx}
                        className={`h-4 w-[3px] rounded-full ${
                          idx < row.filled ? "bg-[#DF3B67]" : "bg-[#EBEDF4]"
                        }`}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Rose-Pink Smooth Area Chart matching Image 2 "Information Updated" */}
          <section className="rounded-[20px] border border-[#E7EAF2] bg-white p-6 shadow-[0_12px_32px_rgba(24,30,56,0.05)] flex flex-col justify-between">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-[#1E2235]">Cohort Sentiment & WTP</h2>
                <p className="mt-0.5 text-[11px] text-[#8890A6]">
                  Click a cohort label below to inspect marker
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate("insights")}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#8890A6] hover:text-[#DF3B67] whitespace-nowrap cursor-pointer"
              >
                <span>View More</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="mt-4 h-[195px] w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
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
                    tick={{ fill: "#8890A6", fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    domain={[20, 80]}
                    tickFormatter={(v) => `${v}%`}
                    tick={{ fill: "#8890A6", fontSize: 10, fontFamily: "IBM Plex Mono, monospace" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const d = payload[0].payload as (typeof momentumData)[number];
                      return (
                        <div className="rounded-xl border border-[#E7EAF2] bg-white px-3 py-2 text-xs shadow-md">
                          <p className="font-semibold text-[#1E2235]">{d.name}</p>
                          <p className="font-mono text-[11px] text-[#DF3B67]">
                            {d.positivePct}% positive · ${d.wtp} WTP
                          </p>
                        </div>
                      );
                    }}
                  />
                  <ReferenceLine
                    x={selectedPoint.name}
                    stroke="#DF3B67"
                    strokeDasharray="3 3"
                  />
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

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#F1F3F8] pt-3">
              <div className="flex flex-wrap gap-1">
                {momentumData.map((pt) => (
                  <button
                    key={pt.name}
                    type="button"
                    onClick={() => setActiveWavePoint(pt.name)}
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                      selectedPoint.name === pt.name
                        ? "bg-[#DF3B67] text-white"
                        : "bg-[#F4F5F9] text-[#5D647A] hover:text-[#1E2235]"
                    }`}
                  >
                    {pt.name}
                  </button>
                ))}
              </div>
              <span className="font-mono text-xs font-semibold text-[#DF3B67] tabular-nums">
                {selectedPoint.positivePct}% · ${selectedPoint.wtp}
              </span>
            </div>
          </section>
        </div>
      </div>

      {/* Right Column (4 cols) matching Image 2 "Data Chart" + "Data Explorer" */}
      <div className="space-y-6 xl:col-span-4">
        {/* Top Card: Overlapping Pastel Wave Chart matching Image 2 "Data Chart" */}
        <section className="rounded-[20px] border border-[#E7EAF2] bg-white p-6 shadow-[0_12px_32px_rgba(24,30,56,0.05)]">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#1E2235]">Theme Wave</h2>
            <span className="font-mono text-[11px] text-[#8890A6]">6 themes</span>
          </div>

          <div className="mt-4 flex items-center justify-between px-2">
            {themeWaveData.map((item) => (
              <div key={item.name} className="flex flex-col items-center gap-1.5">
                <span className="text-[10px] font-medium text-[#8890A6]">{item.name}</span>
                <span className="h-2 w-2 rounded-full border-2 border-[#EAB308] bg-white" />
              </div>
            ))}
          </div>

          <div className="mt-2 h-[145px] w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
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
                      <div className="rounded-xl border border-[#E7EAF2] bg-white px-3 py-2 text-xs shadow-md">
                        <p className="font-semibold text-[#1E2235]">{d.fullTitle}</p>
                        <p className="font-mono text-[11px] text-[#5D647A]">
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

          <div className="mt-4 flex items-center justify-between gap-3 border-t border-[#F1F3F8] pt-3.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#FDF1F4] text-xs font-bold text-[#DF3B67] shrink-0">
                52%
              </span>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#1E2235] truncate">Positive Signal</p>
                <p className="text-[10px] text-[#8890A6] truncate">664 / 1,284 responses</p>
              </div>
            </div>
            <div className="text-right shrink-0">
              <p className="font-mono text-xs font-semibold text-[#1E2235] tabular-nums">
                51.7% <span className="font-normal text-[#8890A6]">Targeted</span>
              </p>
              <div className="mt-1 h-1 w-16 rounded-full bg-[#EEF0F6] overflow-hidden ml-auto">
                <div className="h-full w-1/2 rounded-full bg-[#6CD4EB]" />
              </div>
            </div>
          </div>
        </section>

        {/* Bottom Card: Signal Explorer matching Image 2 "Data Explorer" */}
        <section className="rounded-[20px] border border-[#E7EAF2] bg-white p-6 shadow-[0_12px_32px_rgba(24,30,56,0.05)] space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-[#1E2235]">Signal Explorer</h2>
              <p className="mt-0.5 text-[11px] text-[#8890A6]">
                Filter cohort & insights live ({matchingInsightCount} insights match)
              </p>
            </div>
          </div>

          <div className="space-y-3.5">
            <div>
              <label htmlFor="d-exp-seg" className="block text-[11px] text-[#8890A6]">
                Audience segment
              </label>
              <select
                id="d-exp-seg"
                value={selectedSegment}
                onChange={(e) => onSelectSegment(e.target.value as SegmentId | "all")}
                className="mt-1 w-full border-b border-[#E7EAF2] bg-transparent py-2 text-xs font-medium text-[#1E2235] cursor-pointer"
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
              <label htmlFor="d-exp-theme" className="block text-[11px] text-[#8890A6]">
                Emerging theme
              </label>
              <select
                id="d-exp-theme"
                value={explorerTheme}
                onChange={(e) => setExplorerTheme(e.target.value)}
                className="mt-1 w-full border-b border-[#E7EAF2] bg-transparent py-2 text-xs font-medium text-[#1E2235] cursor-pointer"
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
              <label htmlFor="d-exp-conf" className="block text-[11px] text-[#8890A6]">
                Contextual confidence
              </label>
              <select
                id="d-exp-conf"
                value={explorerConfidence}
                onChange={(e) => setExplorerConfidence(e.target.value)}
                className="mt-1 w-full border-b border-[#E7EAF2] bg-transparent py-2 text-xs font-medium text-[#1E2235] cursor-pointer"
              >
                <option value="all">All confidence levels</option>
                <option value="Strong directional signal">Strong directional signal</option>
                <option value="Moderate polarized signal">Moderate polarized signal</option>
                <option value="Emerging hypothesis">Emerging hypothesis</option>
              </select>
            </div>

            <div>
              <label htmlFor="d-exp-status" className="block text-[11px] text-[#8890A6]">
                Review status
              </label>
              <select
                id="d-exp-status"
                value={explorerStatus}
                onChange={(e) => setExplorerStatus(e.target.value as InsightStatus | "all")}
                className="mt-1 w-full border-b border-[#E7EAF2] bg-transparent py-2 text-xs font-medium text-[#1E2235] cursor-pointer"
              >
                <option value="all">All statuses</option>
                <option value="pending">Pending review</option>
                <option value="approved">Approved</option>
                <option value="challenged">Challenged</option>
                <option value="needs_validation">Needs validation</option>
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
              className="rounded-xl border border-[#E7EAF2] bg-white py-2.5 text-xs font-medium text-[#5D647A] hover:border-[#1E2235] hover:text-[#1E2235] cursor-pointer"
            >
              Reset
            </button>
            <button
              type="button"
              onClick={() => {
                const match = insights.find((ins) => {
                  if (selectedSegment !== "all" && !ins.relevantSegments.includes(selectedSegment))
                    return false;
                  if (explorerConfidence !== "all" && ins.confidenceTier !== explorerConfidence)
                    return false;
                  if (explorerStatus !== "all" && ins.status !== explorerStatus) return false;
                  return true;
                });
                if (match) onJumpToInsight(match.id);
                else onNavigate("insights");
              }}
              className="rounded-xl bg-[#DF3B67] py-2.5 text-xs font-semibold text-white shadow-[0_8px_18px_rgba(223,59,103,0.28)] hover:bg-[#C92D57] cursor-pointer"
            >
              Inspect ({matchingInsightCount})
            </button>
          </div>
        </section>

        {/* Compact Insights Queue Card */}
        <section className="rounded-[20px] border border-[#E7EAF2] bg-white p-5 shadow-[0_12px_32px_rgba(24,30,56,0.05)] space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-[#1E2235]">Insight Review Status</h3>
            <button
              type="button"
              onClick={() => onNavigate("review")}
              className="text-[11px] font-semibold text-[#DF3B67] hover:underline cursor-pointer"
            >
              Review →
            </button>
          </div>
          <div className="divide-y divide-[#F1F3F8]">
            {insights.map((ins) => (
              <div key={ins.id} className="py-2 first:pt-0 last:pb-0 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onJumpToInsight(ins.id)}
                  className="text-left min-w-0 hover:text-[#DF3B67] cursor-pointer"
                >
                  <p className="text-xs font-medium text-[#1E2235] truncate">{ins.title}</p>
                </button>
                <InsightStatusBadge status={ins.status} />
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
