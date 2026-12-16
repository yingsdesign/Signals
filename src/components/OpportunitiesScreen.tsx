import { useMemo, useState } from "react";
import { AlertTriangle, ArrowRight, Check, Info } from "lucide-react";
import { motion } from "motion/react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { Insight, OpportunityDirection, ScreenId } from "../types";
import { MATRIX_DIMENSIONS, OPPORTUNITIES } from "../data/researchData";
import { ConceptImage } from "./ConceptImage";
import { InsightStatusBadge } from "./StatusIndicator";

interface OpportunitiesScreenProps {
  insights: Insight[];
  selectedOpportunityId: OpportunityDirection["id"] | null;
  onSelectOpportunity: (id: OpportunityDirection["id"]) => void;
  decisionRationale: string;
  onChangeRationale: (value: string) => void;
  onNavigate: (screen: ScreenId) => void;
}

type MatrixFilter = "all" | "fit" | "product" | "commercial";
type ChartMetricMode = "fit" | "specs";

export function OpportunitiesScreen({
  insights,
  selectedOpportunityId,
  onSelectOpportunity,
  decisionRationale,
  onChangeRationale,
  onNavigate,
}: OpportunitiesScreenProps) {
  const [inspectedId, setInspectedId] = useState<OpportunityDirection["id"]>(
    selectedOpportunityId ?? "technical"
  );
  const [matrixFilter, setMatrixFilter] = useState<MatrixFilter>("all");
  const [chartMode, setChartMode] = useState<ChartMetricMode>("fit");
  const [activeRowKey, setActiveRowKey] = useState<string | null>(null);

  const insightMap = useMemo(
    () => Object.fromEntries(insights.map((i) => [i.id, i])) as Record<string, Insight>,
    [insights]
  );

  const inspectedOpp =
    OPPORTUNITIES.find((o) => o.id === inspectedId) ?? OPPORTUNITIES[2];
  const selectedOpp = OPPORTUNITIES.find((o) => o.id === selectedOpportunityId) ?? null;

  const visibleDimensions = useMemo(() => {
    if (matrixFilter === "all") return MATRIX_DIMENSIONS;
    return MATRIX_DIMENSIONS.filter((d) => d.group === matrixFilter);
  }, [matrixFilter]);

  const segmentChartData = useMemo(
    () => [
      {
        segment: "Performance",
        "A · Lighter": OPPORTUNITIES[0].comparisonSpecs.performanceFitPct,
        "B · Performance": OPPORTUNITIES[1].comparisonSpecs.performanceFitPct,
        "C · Technical": OPPORTUNITIES[2].comparisonSpecs.performanceFitPct,
      },
      {
        segment: "Everyday",
        "A · Lighter": OPPORTUNITIES[0].comparisonSpecs.everydayFitPct,
        "B · Performance": OPPORTUNITIES[1].comparisonSpecs.everydayFitPct,
        "C · Technical": OPPORTUNITIES[2].comparisonSpecs.everydayFitPct,
      },
      {
        segment: "Style",
        "A · Lighter": OPPORTUNITIES[0].comparisonSpecs.styleFitPct,
        "B · Performance": OPPORTUNITIES[1].comparisonSpecs.styleFitPct,
        "C · Technical": OPPORTUNITIES[2].comparisonSpecs.styleFitPct,
      },
      {
        segment: "Beginner",
        "A · Lighter": OPPORTUNITIES[0].comparisonSpecs.beginnerFitPct,
        "B · Performance": OPPORTUNITIES[1].comparisonSpecs.beginnerFitPct,
        "C · Technical": OPPORTUNITIES[2].comparisonSpecs.beginnerFitPct,
      },
    ],
    []
  );

  const specChartData = useMemo(
    () =>
      OPPORTUNITIES.map((opp) => ({
        concept: `${opp.letter}. ${opp.title.split(" ")[0]}`,
        "Target Weight (g)": opp.comparisonSpecs.weightGrams,
        "Midpoint Price ($)": opp.comparisonSpecs.midpointPriceUsd,
      })),
    []
  );

  const approvedCount = insights.filter((i) => i.status === "approved").length;
  const inspectedGovernanceAlerts = inspectedOpp.supportingInsightIds
    .map((id) => insightMap[id])
    .filter((ins): ins is Insight => Boolean(ins && ins.status !== "approved"));

  return (
    <div className="space-y-9">
      {/* Header */}
      <section className="flex flex-col gap-6 border-b border-[var(--ss-border)] pb-7 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-[var(--ss-ink-subtle)]">
            04. Product Opportunity Mapping · Candidate concepts
          </p>
          <h1 className="font-editorial mt-2.5 text-[clamp(2rem,3.6vw,3rem)] font-normal leading-[1.08] tracking-[-0.02em] text-[var(--ss-ink)]">
            Turn insight into opportunity.
          </h1>
          <p className="mt-3 max-w-[64ch] text-[15px] leading-relaxed text-[var(--ss-ink-muted)]">
            Compare three distinct footwear directions translated from the reviewed insights.
            Selecting a direction marks it as{" "}
            <strong className="font-medium text-[var(--ss-ink)]">
              recommended for further validation
            </strong>{" "}
            — not a final commercial launch commitment.
          </p>
        </div>

        <div className="edition-card-flat p-4 text-xs text-[var(--ss-ink-muted)] lg:max-w-[270px]">
          <p className="font-mono text-[11px] text-[var(--ss-ink-subtle)] tabular-nums">
            {approvedCount} of {insights.length} insights approved
          </p>
          <p className="mt-1 leading-relaxed">
            {approvedCount < insights.length ? (
              <>
                Unreviewed or flagged insights remain visible below.{" "}
                <button
                  type="button"
                  onClick={() => onNavigate("review")}
                  className="font-medium text-[var(--ss-accent)] underline underline-offset-4 cursor-pointer"
                >
                  Return to review
                </button>
              </>
            ) : (
              "All synthesized insights are approved and linked to the candidates below."
            )}
          </p>
        </div>
      </section>

      {/* Three Product Direction Cards */}
      <section aria-label="Three product directions" className="grid gap-5 lg:grid-cols-3 items-stretch">
        {OPPORTUNITIES.map((opp, idx) => {
          const isSelected = selectedOpportunityId === opp.id;
          const isInspected = inspectedId === opp.id;
          const alerts = opp.supportingInsightIds
            .map((id) => insightMap[id])
            .filter(
              (ins): ins is Insight =>
                Boolean(
                  ins &&
                    (ins.status === "challenged" ||
                      ins.status === "needs_validation" ||
                      ins.status === "evidence_requested")
                )
            );
          const pendingDeps = opp.supportingInsightIds
            .map((id) => insightMap[id])
            .filter((ins): ins is Insight => Boolean(ins && ins.status === "pending"));

          return (
            <motion.article
              key={opp.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, delay: idx * 0.05, ease: [0.16, 1, 0.3, 1] }}
              className={`edition-card group flex flex-col justify-between overflow-hidden transition-all ${
                isSelected
                  ? "ring-2 ring-[var(--ss-accent)] border-[var(--ss-accent)]"
                  : isInspected
                    ? "border-[var(--ss-border-strong)]"
                    : "hover:border-[var(--ss-border-strong)]"
              }`}
            >
              <div>
                <div
                  onClick={() => setInspectedId(opp.id)}
                  className="border-b border-[var(--ss-border)] cursor-pointer"
                >
                  <ConceptImage
                    src={opp.imageUrl}
                    alt={opp.imageAlt}
                    label={`Direction ${opp.letter}`}
                    title={opp.title}
                    meta={`${opp.targetPriceBand} · ${opp.targetWeight}`}
                    className="aspect-[4/3] w-full"
                    imgClassName="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                  />
                </div>

                <div className="p-5 sm:p-6">
                  <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-[var(--ss-ink-subtle)] tabular-nums">
                    <span className="font-semibold text-[var(--ss-accent)]">
                      Direction {opp.letter}
                    </span>
                    <span>
                      {opp.targetPriceBand} · {opp.targetWeight}
                    </span>
                  </div>

                  <h2 className="font-editorial mt-2 text-2xl font-normal leading-tight text-[var(--ss-ink)]">
                    {opp.title}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--ss-ink-muted)]">{opp.focus}</p>

                  <div className="mt-4 space-y-2 border-t border-[var(--ss-border)] pt-3.5 text-xs">
                    <p className="text-[var(--ss-ink-muted)]">
                      <span className="font-medium text-[var(--ss-ink)]">Audience:</span>{" "}
                      {opp.targetAudience}
                    </p>
                    <p className="text-[var(--ss-ink-muted)]">
                      <span className="font-medium text-[var(--ss-ink)]">Key tension:</span>{" "}
                      {opp.keyTradeOffs[0]}
                    </p>
                  </div>

                  {(alerts.length > 0 || pendingDeps.length > 0) && (
                    <div className="mt-3.5 rounded-[var(--ss-radius-sm)] border border-[var(--ss-warn-border)] bg-[var(--ss-warn-bg)] px-3 py-2 text-[11px] text-[var(--ss-warn-text)]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 font-semibold">
                          <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
                          <span>
                            {alerts.length > 0
                              ? `${alerts.length} supporting insight${alerts.length > 1 ? "s" : ""} flagged/challenged`
                              : `${pendingDeps.length} supporting insight${pendingDeps.length > 1 ? "s" : ""} pending review`}
                          </span>
                        </span>
                        <button
                          type="button"
                          onClick={() => onNavigate("review")}
                          className="underline underline-offset-2 font-medium cursor-pointer shrink-0"
                        >
                          Review
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-2 border-t border-[var(--ss-border)] bg-[var(--ss-surface-elevated)] p-5">
                <button
                  type="button"
                  onClick={() => {
                    onSelectOpportunity(opp.id);
                    setInspectedId(opp.id);
                  }}
                  aria-pressed={isSelected}
                  className={`flex w-full items-center justify-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-medium transition-colors cursor-pointer ${
                    isSelected
                      ? "border-[var(--ss-accent)] bg-[var(--ss-accent)] text-[var(--ss-accent-ink)]"
                      : "border-[var(--ss-border-strong)] bg-[var(--ss-surface)] text-[var(--ss-ink)] hover:border-[var(--ss-accent)] hover:text-[var(--ss-accent)]"
                  }`}
                >
                  {isSelected && <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={2.2} aria-hidden="true" />}
                  <span className="truncate">
                    {isSelected
                      ? "Recommended for further validation"
                      : "Recommend for further validation"}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setInspectedId(opp.id)}
                  className={`w-full py-1.5 text-center text-xs font-medium transition-colors cursor-pointer ${
                    isInspected
                      ? "text-[var(--ss-accent)] underline underline-offset-4"
                      : "text-[var(--ss-ink-subtle)] hover:text-[var(--ss-ink)]"
                  }`}
                >
                  {isInspected ? "Viewing full dossier below" : "Inspect full dossier"}
                </button>
              </div>
            </motion.article>
          );
        })}
      </section>

      {/* Product Comparison Chart */}
      <section className="edition-card p-6 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-mono text-[11px] text-[var(--ss-ink-subtle)]">
              Quantitative positioning · Grounded in segment top-2 priorities & target specs
            </p>
            <h2 className="font-editorial mt-1 text-2xl font-normal text-[var(--ss-ink)]">
              {chartMode === "fit"
                ? "Which audience segments align with each concept?"
                : "How do target weight (g) and midpoint price ($) trade off?"}
            </h2>
          </div>

          <div className="inline-flex items-center gap-1 border border-[var(--ss-border)] bg-[var(--ss-surface-muted)] p-1 rounded-[var(--ss-radius-sm)] self-start">
            <button
              type="button"
              onClick={() => setChartMode("fit")}
              className={`px-3 py-1 text-[11px] font-medium rounded-lg whitespace-nowrap cursor-pointer transition-colors ${
                chartMode === "fit"
                  ? "bg-[var(--ss-accent)] text-[var(--ss-accent-ink)]"
                  : "text-[var(--ss-ink-muted)] hover:text-[var(--ss-ink)]"
              }`}
            >
              Segment alignment (%)
            </button>
            <button
              type="button"
              onClick={() => setChartMode("specs")}
              className={`px-3 py-1 text-[11px] font-medium rounded-lg whitespace-nowrap cursor-pointer transition-colors ${
                chartMode === "specs"
                  ? "bg-[var(--ss-accent)] text-[var(--ss-accent-ink)]"
                  : "text-[var(--ss-ink-muted)] hover:text-[var(--ss-ink)]"
              }`}
            >
              Weight (g) vs. Price ($)
            </button>
          </div>
        </div>

        <div
          className="h-[250px] w-full min-w-0"
          role="img"
          aria-label={
            chartMode === "fit"
              ? "Bar chart comparing segment alignment percentages across Directions A, B, and C"
              : "Bar chart comparing target weight in grams and midpoint price in dollars across Directions A, B, and C"
          }
        >
          <ResponsiveContainer width="100%" height={240}>
            {chartMode === "fit" ? (
              <BarChart data={segmentChartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--ss-border)" vertical={false} />
                <XAxis
                  dataKey="segment"
                  tick={{ fill: "var(--ss-ink-muted)", fontSize: 11 }}
                  axisLine={{ stroke: "var(--ss-border)" }}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 100]}
                  unit="%"
                  tick={{ fill: "var(--ss-ink-subtle)", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--ss-surface)",
                    borderColor: "var(--ss-border-strong)",
                    borderRadius: "10px",
                    fontSize: "12px",
                    color: "var(--ss-ink)",
                  }}
                />
                <Legend wrapperStyle={{ fontSize: "11px" }} />
                <Bar dataKey="A · Lighter" fill="var(--ss-chart-3)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="B · Performance" fill="var(--ss-chart-2)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="C · Technical" fill="var(--ss-chart-1)" radius={[4, 4, 0, 0]} />
              </BarChart>
            ) : (
              <BarChart data={specChartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--ss-border)" vertical={false} />
                <XAxis
                  dataKey="concept"
                  tick={{ fill: "var(--ss-ink-muted)", fontSize: 11 }}
                  axisLine={{ stroke: "var(--ss-border)" }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: "var(--ss-ink-subtle)", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--ss-surface)",
                    borderColor: "var(--ss-border-strong)",
                    borderRadius: "10px",
                    fontSize: "12px",
                    color: "var(--ss-ink)",
                  }}
                />
                <Legend wrapperStyle={{ fontSize: "11px" }} />
                <Bar dataKey="Target Weight (g)" fill="var(--ss-chart-2)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Midpoint Price ($)" fill="var(--ss-chart-1)" radius={[4, 4, 0, 0]} />
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>
      </section>

      {/* Detailed Direction Dossier */}
      <section
        aria-label={`Detailed dossier for ${inspectedOpp.title}`}
        className="edition-card overflow-hidden"
      >
        <div className="flex flex-col gap-3 border-b border-[var(--ss-border)] bg-[var(--ss-surface-muted)] px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-mono text-[11px] text-[var(--ss-ink-subtle)]">
              Direction dossier · Concept {inspectedOpp.letter}
            </p>
            <h2 className="font-editorial text-xl font-normal text-[var(--ss-ink)]">
              {inspectedOpp.title}
            </h2>
          </div>
          <div className="inline-flex items-center border border-[var(--ss-border)] bg-[var(--ss-surface)] p-0.5 rounded-[var(--ss-radius-sm)] self-start">
            {OPPORTUNITIES.map((opp) => (
              <button
                key={opp.id}
                type="button"
                onClick={() => setInspectedId(opp.id)}
                className={`px-3 py-1.5 text-xs font-medium transition-colors rounded-lg whitespace-nowrap cursor-pointer ${
                  inspectedId === opp.id
                    ? "bg-[var(--ss-accent)] text-[var(--ss-accent-ink)]"
                    : "text-[var(--ss-ink-muted)] hover:text-[var(--ss-ink)]"
                }`}
              >
                {opp.letter}. {opp.title.split(",")[0].split(" ")[0]}
              </button>
            ))}
          </div>
        </div>

        {inspectedGovernanceAlerts.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--ss-warn-border)] bg-[var(--ss-warn-bg)] px-6 py-3 text-xs">
            <span className="text-[var(--ss-warn-text)]">
              <strong className="font-semibold">Downstream governance note:</strong>{" "}
              {inspectedGovernanceAlerts.length} supporting insight
              {inspectedGovernanceAlerts.length > 1 ? "s" : ""} for Direction {inspectedOpp.letter}{" "}
              ({inspectedGovernanceAlerts.map((i) => i.code).join(", ")}) not yet approved.
            </span>
            <button
              type="button"
              onClick={() => onNavigate("review")}
              className="font-semibold text-[var(--ss-warn-text)] underline underline-offset-4 cursor-pointer shrink-0"
            >
              Resolve in Human Review
            </button>
          </div>
        )}

        <div className="grid gap-6 p-6 md:grid-cols-2 lg:grid-cols-3">
          <div className="space-y-4">
            <div>
              <h3 className="text-xs font-semibold text-[var(--ss-ink)]">Target audience</h3>
              <p className="mt-1 text-xs leading-relaxed text-[var(--ss-ink-muted)]">
                {inspectedOpp.targetAudience}
              </p>
            </div>
            <div className="border-t border-[var(--ss-border)] pt-4">
              <h3 className="text-xs font-semibold text-[var(--ss-ink)]">Consumer need</h3>
              <p className="mt-1 text-xs leading-relaxed text-[var(--ss-ink-muted)]">
                {inspectedOpp.consumerNeed}
              </p>
            </div>
            <div className="border-t border-[var(--ss-border)] pt-4">
              <h3 className="text-xs font-semibold text-[var(--ss-ink)]">
                Potential product direction
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[var(--ss-ink-muted)]">
                {inspectedOpp.productDirection}
              </p>
            </div>
          </div>

          <div className="space-y-4 border-t border-[var(--ss-border)] pt-4 md:border-t-0 md:border-l md:pl-6 md:pt-0">
            <div>
              <h3 className="text-xs font-semibold text-[var(--ss-ink)]">Supporting insights</h3>
              <ul className="mt-2.5 divide-y divide-[var(--ss-border)]">
                {inspectedOpp.supportingInsightIds.map((id) => {
                  const ins = insightMap[id];
                  if (!ins) return null;
                  return (
                    <li key={id} className="py-2.5 first:pt-0 last:pb-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] text-[var(--ss-accent)]">
                          {ins.code}
                        </span>
                        <InsightStatusBadge status={ins.status} />
                      </div>
                      <p className="mt-1 text-xs font-medium text-[var(--ss-ink)]">{ins.title}</p>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="border-t border-[var(--ss-border)] pt-4">
              <h3 className="text-xs font-semibold text-[var(--ss-ink)]">Validation hypothesis</h3>
              <p className="mt-1 text-xs leading-relaxed text-[var(--ss-ink-muted)]">
                {inspectedOpp.validationHypothesis}
              </p>
            </div>
          </div>

          <div className="space-y-4 border-t border-[var(--ss-border)] pt-4 md:col-span-2 lg:col-span-1 lg:border-t-0 lg:border-l lg:pl-6 lg:pt-0">
            <div>
              <h3 className="text-xs font-semibold text-[var(--ss-warn-text)]">Key trade-offs</h3>
              <ul className="mt-2 space-y-2 text-xs leading-relaxed text-[var(--ss-ink-muted)]">
                {inspectedOpp.keyTradeOffs.map((item, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="font-mono text-[var(--ss-warn-text)] shrink-0">0{i + 1}</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="border-t border-[var(--ss-border)] pt-4">
              <h3 className="text-xs font-semibold text-[var(--ss-ink)]">Open questions</h3>
              <ul className="mt-2 space-y-2 text-xs leading-relaxed text-[var(--ss-ink-muted)] list-disc pl-4">
                {inspectedOpp.openQuestions.map((q, i) => (
                  <li key={i}>{q}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Comparison Matrix */}
      <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-editorial text-2xl font-normal text-[var(--ss-ink)]">
              Side-by-side comparison matrix
            </h2>
            <p className="mt-1 text-xs text-[var(--ss-ink-subtle)]">
              Grounded qualitative trade-offs rather than arbitrary numeric scores. Click any row to
              read why it matters.
            </p>
          </div>
          <div className="inline-flex flex-wrap items-center gap-1 border border-[var(--ss-border)] bg-[var(--ss-surface)] p-1 rounded-[var(--ss-radius-sm)] self-start">
            {(
              [
                { id: "all", label: "All dimensions (10)" },
                { id: "fit", label: "Audience & appeal" },
                { id: "product", label: "Product & specs" },
                { id: "commercial", label: "Risk & commercial" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMatrixFilter(tab.id)}
                className={`px-2.5 py-1 text-[11px] font-medium transition-colors rounded-lg whitespace-nowrap cursor-pointer ${
                  matrixFilter === tab.id
                    ? "bg-[var(--ss-accent)] text-[var(--ss-accent-ink)]"
                    : "text-[var(--ss-ink-muted)] hover:text-[var(--ss-ink)]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="edition-card overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--ss-border)] bg-[var(--ss-surface-muted)]">
                <th className="w-[190px] px-5 py-3.5 font-semibold text-[var(--ss-ink)]">
                  Dimension
                </th>
                {OPPORTUNITIES.map((opp) => {
                  const isSel = selectedOpportunityId === opp.id;
                  return (
                    <th
                      key={opp.id}
                      className={`px-5 py-3.5 font-semibold ${
                        isSel
                          ? "bg-[var(--ss-accent-soft)] text-[var(--ss-ink)]"
                          : "text-[var(--ss-ink)]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span>
                          {opp.letter}. {opp.title}
                        </span>
                        {isSel && (
                          <span className="font-mono text-[10px] font-medium text-[var(--ss-accent)]">
                            Selected
                          </span>
                        )}
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--ss-border)]">
              {visibleDimensions.map((dim) => {
                const isOpen = activeRowKey === dim.key;
                return (
                  <tr
                    key={dim.key}
                    onClick={() => setActiveRowKey(isOpen ? null : dim.key)}
                    className="transition-colors hover:bg-[var(--ss-surface-muted)] cursor-pointer"
                  >
                    <td className="px-5 py-3.5 align-top font-medium text-[var(--ss-ink)]">
                      <span className="inline-flex items-center gap-1.5">
                        <span>{dim.label}</span>
                        <Info className="h-3 w-3 text-[var(--ss-ink-subtle)] shrink-0" aria-hidden="true" />
                      </span>
                      {isOpen && (
                        <p className="mt-1.5 text-[11px] font-normal leading-relaxed text-[var(--ss-ink-subtle)]">
                          {dim.note}
                        </p>
                      )}
                    </td>
                    {OPPORTUNITIES.map((opp) => {
                      const isSel = selectedOpportunityId === opp.id;
                      return (
                        <td
                          key={opp.id}
                          className={`px-5 py-3.5 align-top leading-relaxed ${
                            isSel
                              ? "bg-[var(--ss-accent-soft)]/40 text-[var(--ss-ink)]"
                              : "text-[var(--ss-ink-muted)]"
                          }`}
                        >
                          {opp.matrix[dim.key]}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Selection Rationale Note */}
      <section className="edition-card border-[var(--ss-accent)]/60 p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-2xl flex-1 space-y-2.5">
            <p className="font-mono text-[11px] text-[var(--ss-accent)]">
              {selectedOpp
                ? `Recommended for further validation · Direction ${selectedOpp.letter}`
                : "Pending selection"}
            </p>
            <h2 className="font-editorial text-2xl font-normal text-[var(--ss-ink)]">
              {selectedOpp
                ? `${selectedOpp.title} — why advance this candidate?`
                : "Select one direction above to record your rationale."}
            </h2>
            {selectedOpp && (
              <div>
                <label htmlFor="decision-rationale" className="sr-only">
                  Reasons for selection
                </label>
                <textarea
                  id="decision-rationale"
                  rows={3}
                  value={decisionRationale}
                  onChange={(e) => onChangeRationale(e.target.value)}
                  placeholder="Write your human judgment on why this direction merits the next round of validation (appears in the Decision Brief)…"
                  className="edition-input mt-1 w-full p-3 text-xs leading-relaxed"
                />
              </div>
            )}
          </div>

          <div className="flex flex-col gap-2 shrink-0 lg:pt-6">
            <button
              type="button"
              onClick={() => onNavigate("summary")}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--ss-accent)] px-5 py-2.5 text-xs font-medium text-[var(--ss-accent-ink)] hover:bg-[var(--ss-accent-hover)] whitespace-nowrap cursor-pointer"
            >
              <span>Open Decision Brief</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <p className="text-[11px] text-[var(--ss-ink-subtle)] text-center lg:text-right">
              Prototype note: informs validation only
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
