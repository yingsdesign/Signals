import { useMemo, useState } from "react";
import { ArrowRight, SlidersHorizontal, Sparkles } from "lucide-react";
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import type { EmergingTheme, Insight, ScreenId, SegmentId } from "../types";
import {
  AUDIENCE_SEGMENTS,
  CONFLICTING_SIGNALS,
  EMERGING_THEMES,
  OPPORTUNITIES,
  SEGMENT_MAP,
  STUDY_META,
} from "../data/researchData";
import { InsightStatusBadge } from "./StatusIndicator";

interface OverviewEditionCProps {
  selectedSegment: SegmentId | "all";
  onSelectSegment: (segment: SegmentId | "all") => void;
  searchQuery: string;
  insights: Insight[];
  onInspectTheme: (theme: EmergingTheme) => void;
  onJumpToInsight: (insightId: string) => void;
  onNavigate: (screen: ScreenId) => void;
  onTriggerSummary: () => void;
  summaryLoading: boolean;
}

const REGION_MARKETS = [
  { id: "west", label: "West Coast", wtp: 168, share: 31, d: "M12,24 L62,14 L74,64 L54,96 L18,86 Z" },
  { id: "mountain", label: "Mountain", wtp: 156, share: 16, d: "M64,14 L118,22 L112,86 L74,78 Z" },
  { id: "midwest", label: "Midwest", wtp: 138, share: 21, d: "M120,22 L182,26 L176,78 L114,82 Z" },
  { id: "south", label: "South", wtp: 134, share: 18, d: "M112,84 L190,80 L198,118 L126,122 Z" },
  { id: "northeast", label: "Northeast", wtp: 164, share: 14, d: "M184,26 L234,12 L242,66 L186,76 Z" },
];

export function OverviewEditionC({
  selectedSegment,
  onSelectSegment,
  searchQuery,
  insights,
  onInspectTheme,
  onJumpToInsight,
  onNavigate,
  onTriggerSummary,
  summaryLoading,
}: OverviewEditionCProps) {
  const [radarPrimary, setRadarPrimary] = useState<SegmentId>("performance");
  const [radarCompare, setRadarCompare] = useState<SegmentId>("style");
  const [geoScale, setGeoScale] = useState<"region" | "tier" | "cohort">("region");
  const [showWtpLayer, setShowWtpLayer] = useState(true);
  const [showMileageLayer, setShowMileageLayer] = useState(true);
  const [hoveredCell, setHoveredCell] = useState<{ theme: string; seg: string; count: number } | null>(null);

  const activeSegmentObj = selectedSegment === "all" ? null : SEGMENT_MAP[selectedSegment];

  const kpiStats = useMemo(() => {
    const pool = activeSegmentObj ? [activeSegmentObj] : AUDIENCE_SEGMENTS;
    const total = pool.reduce((acc, s) => acc + s.count, 0);
    const comfortMentions = activeSegmentObj
      ? EMERGING_THEMES[0].segmentMentions[activeSegmentObj.id]
      : EMERGING_THEMES[0].mentions;
    const comfortPct = Math.round((comfortMentions / total) * 100);
    const topSeg = activeSegmentObj ?? AUDIENCE_SEGMENTS[1];
    return { total, comfortMentions, comfortPct, topSeg };
  }, [activeSegmentObj]);

  // Driver vs Holdback split semicircle metrics
  const driverHoldback = useMemo(() => {
    const seg = activeSegmentObj;
    const positiveShare = seg
      ? Math.round((seg.positive / seg.count) * 100)
      : Math.round((664 / 1284) * 100);
    const tensionShare = 100 - positiveShare;
    return {
      driverLabel: seg ? `${seg.shortName} Drivers` : "Comfort & Versatility",
      holdbackLabel: seg ? "Friction & Price" : "Price & Wear Risk",
      driverPct: positiveShare,
      holdbackPct: tensionShare,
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

  const filteredThemes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return EMERGING_THEMES.filter(
      (t) =>
        !q ||
        t.title.toLowerCase().includes(q) ||
        t.summary.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  const maxMatrixVal = 242;

  return (
    <div className="space-y-6">
      {/* Subtle Edition C Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-medium text-[#8C95B4]">
            01 · Intelligence Overview · {STUDY_META.projectName} · Fictional demo dataset (n = 1,284)
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#F1F4FB] sm:text-[28px]">
            Your next product decision starts here.
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onTriggerSummary}
            disabled={summaryLoading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#3C4466] bg-[#191E32] px-3 py-1.5 text-xs font-medium text-[#F1F4FB] hover:border-[#6C6AF2] hover:bg-[#222842] disabled:opacity-60 cursor-pointer"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#6C6AF2]" aria-hidden="true" />
            <span>{summaryLoading ? "Synthesizing…" : "AI summary"}</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate("insights")}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#6C6AF2] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#5B58E6] cursor-pointer"
          >
            <span>Open Insight Engine</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Segment Filter Pills */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => onSelectSegment("all")}
          className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
            selectedSegment === "all"
              ? "bg-[#6C6AF2] text-white"
              : "border border-[#252A3F] bg-[#131726] text-[#A6AEC6] hover:text-white"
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
              onClick={() => onSelectSegment(active ? "all" : seg.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                active
                  ? "bg-[#E6A47E] text-[#11131D]"
                  : "border border-[#252A3F] bg-[#131726] text-[#A6AEC6] hover:text-white"
              }`}
            >
              {seg.shortName} ({seg.count})
            </button>
          );
        })}
      </div>

      {/* Image 1 Spatial Grid: Left Analytical Stack + Right Market Map & Legend */}
      <div className="grid gap-4 xl:grid-cols-12 items-start">
        {/* Left/Center Main Analytical Grid (8 cols) */}
        <div className="space-y-4 xl:col-span-8">
          {/* Row 1: 3 Compact KPI Cards matching Image 1 */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-[14px] border border-[#252A3F] bg-[#131726]/95 p-4 shadow-[0_14px_34px_rgba(3,5,14,0.45)]">
              <div className="flex items-center justify-between text-xs text-[#A6AEC6]">
                <span>Responses</span>
                <SlidersHorizontal className="h-3.5 w-3.5 text-[#767F9C]" aria-hidden="true" />
              </div>
              <p className="mt-2.5 font-mono text-3xl font-semibold text-[#F1F4FB] tabular-nums">
                {kpiStats.total.toLocaleString()}
              </p>
              <p className="mt-1 text-[11px] text-[#767F9C]">
                {activeSegmentObj ? `${activeSegmentObj.sharePct}% of study` : "Total fictional sample"}
              </p>
            </div>

            <div className="rounded-[14px] border border-[#252A3F] bg-[#131726]/95 p-4 shadow-[0_14px_34px_rgba(3,5,14,0.45)]">
              <div className="flex items-center justify-between text-xs text-[#A6AEC6]">
                <span>Comfort mentions</span>
                <SlidersHorizontal className="h-3.5 w-3.5 text-[#767F9C]" aria-hidden="true" />
              </div>
              <p className="mt-2.5 font-mono text-3xl font-semibold text-[#F1F4FB] tabular-nums">
                {kpiStats.comfortPct}%
              </p>
              <p className="mt-1 text-[11px] text-[#767F9C] tabular-nums">
                {kpiStats.comfortMentions} mentions · #1 theme
              </p>
            </div>

            <div className="rounded-[14px] border border-[#252A3F] bg-[#131726]/95 p-4 shadow-[0_14px_34px_rgba(3,5,14,0.45)]">
              <div className="flex items-center justify-between text-xs text-[#A6AEC6]">
                <span>{activeSegmentObj ? "Selected cohort" : "Top segment"}</span>
                <SlidersHorizontal className="h-3.5 w-3.5 text-[#767F9C]" aria-hidden="true" />
              </div>
              <p className="mt-2.5 text-2xl font-semibold tracking-tight text-[#F1F4FB]">
                {kpiStats.topSeg.shortName}
              </p>
              <p className="mt-1 font-mono text-[11px] text-[#767F9C] tabular-nums">
                {kpiStats.topSeg.avgWeeklyMiles} mi/wk · WTP ${kpiStats.topSeg.medianWtp}
              </p>
            </div>
          </div>

          {/* Row 2: Driver vs Holdback (Split Semicircle) + Priorities Radar Chart */}
          <div className="grid gap-4 md:grid-cols-12">
            {/* Driver vs Holdback Card */}
            <div className="rounded-[14px] border border-[#252A3F] bg-[#131726]/95 p-5 shadow-[0_14px_34px_rgba(3,5,14,0.45)] md:col-span-5 flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-[#F1F4FB]">Driver vs Holdback</h2>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#242942] px-2 py-0.5 font-mono text-[10px] text-[#A5A8FF]">
                  2 signals
                </span>
              </div>

              <div className="my-4 flex items-center justify-center">
                <svg viewBox="0 0 240 165" className="w-full max-w-[230px]" role="img" aria-label={`Driver ${driverHoldback.driverPct}% vs Holdback ${driverHoldback.holdbackPct}%`}>
                  {/* Concentric target grid rings matching Image 1 */}
                  <circle cx="120" cy="82" r="66" fill="none" stroke="#262C44" strokeWidth="1" />
                  <circle cx="120" cy="82" r="46" fill="none" stroke="#262C44" strokeWidth="1" />
                  <circle cx="120" cy="82" r="24" fill="none" stroke="#262C44" strokeWidth="1" />
                  <line x1="120" y1="8" x2="120" y2="156" stroke="#2F3654" strokeWidth="1" />

                  {/* Left Warm Peach Half-Disc (Drivers) */}
                  <path
                    d="M 120,40 A 42,42 0 0,0 120,124 Z"
                    fill="#E6A47E"
                    opacity="0.92"
                  />
                  {/* Right Indigo-Lavender Half-Disc (Holdbacks) */}
                  <path
                    d={`M 120,30 A 52,52 0 0,1 120,134 Z`}
                    fill="#9D9BF8"
                    opacity="0.86"
                  />

                  <text x="26" y="85" fill="#A6AEC6" fontSize="10" textAnchor="middle">
                    Driver
                  </text>
                  <text x="210" y="85" fill="#A6AEC6" fontSize="10" textAnchor="middle">
                    Holdback
                  </text>
                </svg>
              </div>

              <div className="grid grid-cols-2 gap-3 border-t border-[#252A3F] pt-3 text-[11px]">
                <div>
                  <span className="inline-flex items-center gap-1.5 text-[#E6A47E] font-medium">
                    <span className="h-2 w-2 rounded-full bg-[#E6A47E]" />
                    {driverHoldback.driverPct}% Drivers
                  </span>
                  <p className="mt-0.5 text-[#767F9C] truncate">{driverHoldback.driverLabel}</p>
                </div>
                <div className="text-right">
                  <span className="inline-flex items-center gap-1.5 text-[#A5A8FF] font-medium">
                    <span className="h-2 w-2 rounded-full bg-[#9D9BF8]" />
                    {driverHoldback.holdbackPct}% Holdback
                  </span>
                  <p className="mt-0.5 text-[#767F9C] truncate">{driverHoldback.holdbackLabel}</p>
                </div>
              </div>
            </div>

            {/* Radar Chart Card matching Image 1 "Comments by Age and Sex" */}
            <div className="rounded-[14px] border border-[#252A3F] bg-[#131726]/95 p-5 shadow-[0_14px_34px_rgba(3,5,14,0.45)] md:col-span-7 flex flex-col justify-between">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-[#F1F4FB]">Priorities by Segment</h2>
                <div className="flex items-center gap-1.5 text-[11px]">
                  <select
                    aria-label="Primary radar segment"
                    value={radarPrimary}
                    onChange={(e) => setRadarPrimary(e.target.value as SegmentId)}
                    className="rounded-md border border-[#2B314A] bg-[#191E32] px-2 py-1 text-[11px] text-[#A5A8FF] cursor-pointer"
                  >
                    {AUDIENCE_SEGMENTS.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.shortName}
                      </option>
                    ))}
                  </select>
                  <span className="text-[#767F9C]">vs</span>
                  <select
                    aria-label="Comparison radar segment"
                    value={radarCompare}
                    onChange={(e) => setRadarCompare(e.target.value as SegmentId)}
                    className="rounded-md border border-[#2B314A] bg-[#191E32] px-2 py-1 text-[11px] text-[#E6A47E] cursor-pointer"
                  >
                    {AUDIENCE_SEGMENTS.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.shortName}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="mt-2 h-[205px] w-full min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart data={radarData} outerRadius="70%">
                    <PolarGrid stroke="#2A304A" />
                    <PolarAngleAxis
                      dataKey="metric"
                      tick={{ fill: "#A6AEC6", fontSize: 10 }}
                    />
                    <PolarRadiusAxis
                      domain={[0, 100]}
                      tick={false}
                      axisLine={false}
                    />
                    <Tooltip
                      content={({ active, payload, label }) => {
                        if (!active || !payload?.length) return null;
                        return (
                          <div className="rounded-lg border border-[#3C4466] bg-[#131726] px-3 py-2 text-xs shadow-lg">
                            <p className="font-semibold text-[#F1F4FB]">{label}</p>
                            {payload.map((item) => (
                              <p key={String(item.name)} className="mt-0.5 font-mono text-[11px] text-[#A6AEC6]">
                                {item.name}: <span className="text-white">{item.value}%</span>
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

              <div className="flex items-center justify-between text-[11px] text-[#A6AEC6]">
                <div className="flex items-center gap-4">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[#7B78F2]" />
                    {SEGMENT_MAP[radarPrimary].shortName}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[#E6A47E]" />
                    {SEGMENT_MAP[radarCompare].shortName}
                  </span>
                </div>
                <span className="font-mono text-[10px] text-[#767F9C]">Top-2 priority %</span>
              </div>
            </div>
          </div>

          {/* Row 3: Bubble Matrix ("Signals by Theme and Segment") matching Image 1 */}
          <div className="rounded-[14px] border border-[#252A3F] bg-[#131726]/95 p-5 shadow-[0_14px_34px_rgba(3,5,14,0.45)]">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="text-sm font-semibold text-[#F1F4FB]">
                  Signals by Theme and Segment
                </h2>
                <p className="mt-0.5 text-[11px] text-[#767F9C]">
                  Click any theme row to inspect full verbatim evidence · Indigo = directional · Peach = conflicting
                </p>
              </div>
              {hoveredCell && (
                <span className="font-mono text-[11px] text-[#A5A8FF] tabular-nums">
                  {hoveredCell.theme} · {hoveredCell.seg}: {hoveredCell.count}
                </span>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] border-collapse">
                <thead>
                  <tr className="text-[11px] font-medium text-[#767F9C]">
                    <th className="py-2 pr-4 text-left font-medium">Theme</th>
                    {AUDIENCE_SEGMENTS.map((seg) => (
                      <th key={seg.id} className="px-2 py-2 text-center font-medium">
                        <button
                          type="button"
                          onClick={() =>
                            onSelectSegment(selectedSegment === seg.id ? "all" : seg.id)
                          }
                          className={`hover:text-white cursor-pointer ${
                            selectedSegment === seg.id ? "text-[#E6A47E] underline underline-offset-4" : ""
                          }`}
                        >
                          {seg.shortName}
                        </button>
                      </th>
                    ))}
                    <th className="px-2 py-2 text-center font-medium">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1E2338]">
                  {filteredThemes.map((theme) => (
                    <tr
                      key={theme.id}
                      onClick={() => onInspectTheme(theme)}
                      className="group transition-colors hover:bg-[#191E32] cursor-pointer"
                    >
                      <td className="py-3 pr-4">
                        <span className="block text-xs font-medium text-[#F1F4FB] group-hover:text-[#A5A8FF]">
                          {theme.title}
                        </span>
                        <span className="font-mono text-[10px] text-[#767F9C]">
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
                                    ? "border-[#E6A47E]/80 bg-[#E6A47E]/15 text-[#F4C2A3]"
                                    : "border-[#7B78F2]/80 bg-[#6C6AF2]/20 text-[#D4D6FF]"
                                }`}
                              >
                                {count}
                              </span>
                            </div>
                          </td>
                        );
                      })}
                      <td className="px-2 py-2.5 text-center font-mono text-xs text-[#F1F4FB] tabular-nums">
                        {theme.mentions}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right Column inside Main Canvas (4 cols): Regional Market Choropleth Backdrop + Floating Legend + Conflicts */}
        <div className="space-y-4 xl:col-span-4">
          {/* Choropleth Market Signal Card + Legend matching Image 1 */}
          <div className="relative overflow-hidden rounded-[14px] border border-[#252A3F] bg-[#111524] p-5 shadow-[0_14px_34px_rgba(3,5,14,0.45)]">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-[#F1F4FB]">Regional test signal</p>
                <p className="text-[11px] text-[#767F9C]">Fictional US field coverage</p>
              </div>
              <div className="inline-flex rounded-md border border-[#2A304A] bg-[#0B0E18] p-0.5 text-[10px]">
                {(["region", "tier", "cohort"] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setGeoScale(mode)}
                    className={`rounded px-2 py-0.5 capitalize cursor-pointer ${
                      geoScale === mode ? "bg-[#6C6AF2] text-white" : "text-[#8C95B4]"
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>

            {/* Stylized dark choropleth SVG */}
            <div className="mt-3 rounded-xl border border-[#1E2338] bg-[#0B0E18] p-3">
              <svg viewBox="0 0 256 135" className="w-full h-[132px]" role="img" aria-label="Fictional US regional test market distribution">
                {REGION_MARKETS.map((r, idx) => {
                  const fills = ["#394B9E", "#5A58D6", "#4273A8", "#2E547E", "#6C6AF2"];
                  const activeOpacity = showWtpLayer ? 0.85 : 0.35;
                  return (
                    <g key={r.id}>
                      <path
                        d={r.d}
                        fill={fills[idx]}
                        fillOpacity={activeOpacity}
                        stroke="#14192C"
                        strokeWidth="1.5"
                      />
                    </g>
                  );
                })}
                {/* Pin markers */}
                <circle cx="44" cy="48" r="3" fill="#E6A47E" />
                <circle cx="152" cy="48" r="3" fill="#7B78F2" />
                <circle cx="212" cy="38" r="3" fill="#E6A47E" />
              </svg>
            </div>

            {/* Legend Block matching Image 1 bottom-right Legend */}
            <div className="mt-3 space-y-3 rounded-xl border border-[#252A3F] bg-[#15192B] p-3.5 text-xs">
              <label className="flex items-center justify-between cursor-pointer">
                <span className="inline-flex items-center gap-2 text-[#F1F4FB] font-medium">
                  <input
                    type="checkbox"
                    checked={showWtpLayer}
                    onChange={(e) => setShowWtpLayer(e.target.checked)}
                    className="accent-[#6C6AF2]"
                  />
                  <span>Audience WTP</span>
                </span>
                <span className="font-mono text-[11px] text-[#A6AEC6] tabular-nums">$115–$175</span>
              </label>

              <div>
                <div className="h-2 w-full rounded-full bg-gradient-to-r from-[#2D3D88] via-[#6C6AF2] to-[#E6A47E]" />
                <div className="mt-1 flex justify-between font-mono text-[10px] text-[#767F9C] tabular-nums">
                  <span>$115</span>
                  <span>$140</span>
                  <span>$160</span>
                  <span>$175</span>
                </div>
              </div>

              <label className="flex items-center justify-between border-t border-[#252A3F] pt-2.5 cursor-pointer">
                <span className="inline-flex items-center gap-2 text-[#F1F4FB] font-medium">
                  <input
                    type="checkbox"
                    checked={showMileageLayer}
                    onChange={(e) => setShowMileageLayer(e.target.checked)}
                    className="accent-[#6C6AF2]"
                  />
                  <span>Weekly mileage curve</span>
                </span>
                <span className="font-mono text-[10px] text-[#767F9C]">4–38 mi</span>
              </label>

              {showMileageLayer && (
                <svg viewBox="0 0 220 44" className="w-full h-10" aria-hidden="true">
                  <path
                    d="M0,40 L25,32 L45,14 L65,36 L95,28 L125,8 L155,34 L185,18 L220,38"
                    fill="none"
                    stroke="#6C6AF2"
                    strokeWidth="1.5"
                  />
                  <path
                    d="M0,40 L25,32 L45,14 L65,36 L95,28 L125,8 L155,34 L185,18 L220,38 L220,44 L0,44 Z"
                    fill="#6C6AF2"
                    fillOpacity="0.16"
                  />
                </svg>
              )}
            </div>
          </div>

          {/* Three Conflicting Signals */}
          <div className="rounded-[14px] border border-[#252A3F] bg-[#131726]/95 p-5 shadow-[0_14px_34px_rgba(3,5,14,0.45)] space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#F1F4FB]">Conflicting signals</h2>
              <span className="font-mono text-[11px] text-[#E6A47E]">3 tensions</span>
            </div>
            <div className="divide-y divide-[#252A3F]">
              {CONFLICTING_SIGNALS.map((c) => (
                <div key={c.id} className="py-3 first:pt-0 last:pb-0">
                  <p className="text-xs font-semibold text-[#F1F4FB]">{c.title}</p>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#A6AEC6]">{c.summary}</p>
                  <button
                    type="button"
                    onClick={() => onJumpToInsight(c.linkedInsightId)}
                    className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium text-[#A5A8FF] hover:underline cursor-pointer"
                  >
                    <span>Inspect insight</span>
                    <ArrowRight className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Insight Status Quick Preview */}
          <div className="rounded-[14px] border border-[#252A3F] bg-[#131726]/95 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#F1F4FB]">AI insight queue</h2>
              <button
                type="button"
                onClick={() => onNavigate("review")}
                className="text-[11px] font-medium text-[#A5A8FF] hover:underline cursor-pointer"
              >
                Open review
              </button>
            </div>
            <ul className="divide-y divide-[#252A3F]">
              {insights.map((ins) => (
                <li key={ins.id} className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onJumpToInsight(ins.id)}
                    className="min-w-0 text-left hover:text-[#A5A8FF] cursor-pointer"
                  >
                    <p className="font-mono text-[10px] text-[#767F9C]">{ins.code}</p>
                    <p className="text-xs font-medium text-[#F1F4FB] truncate">{ins.title}</p>
                  </button>
                  <InsightStatusBadge status={ins.status} />
                </li>
              ))}
            </ul>

            <div className="border-t border-[#252A3F] pt-3 flex items-center justify-between text-[11px] text-[#767F9C]">
              <span>{OPPORTUNITIES.length} opportunity concepts mapped</span>
              <button
                type="button"
                onClick={() => onNavigate("opportunities")}
                className="text-[#E6A47E] font-medium hover:underline cursor-pointer"
              >
                Compare →
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
