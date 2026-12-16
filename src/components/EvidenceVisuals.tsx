import {
  Bar,
  BarChart,
  CartesianGrid,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AUDIENCE_SEGMENTS, EMERGING_THEMES, STUDY_META } from "../data/researchData";

interface EvidenceVisualsProps {
  showDriverHoldback?: boolean;
  showSignalGauge?: boolean;
}

// Clearly synthetic regional values for the fictional portfolio demo.
// They are intentionally separated from the core study dataset.
const REGIONAL_DEMO = [
  { region: "Pacific", index: 64 },
  { region: "Mountain", index: 58 },
  { region: "Central", index: 55 },
  { region: "Great Lakes", index: 52 },
  { region: "Northeast", index: 61 },
  { region: "Southeast", index: 57 },
];

const AUDIT_COVERAGE = [
  { dimension: "Sample inventory", coverage: 100 },
  { dimension: "Segment coverage", coverage: 100 },
  { dimension: "Theme coverage", coverage: 100 },
  { dimension: "Conflict visibility", coverage: 100 },
  { dimension: "Regional evidence", coverage: 0 },
  { dimension: "Physical validation", coverage: 0 },
];

export function EvidenceVisuals({
  showDriverHoldback = false,
  showSignalGauge = false,
}: EvidenceVisualsProps) {
  const topTheme = [...EMERGING_THEMES].sort((a, b) => b.shareOfStudyPct - a.shareOfStudyPct)[0];
  const driverHoldbackData = AUDIENCE_SEGMENTS.map((segment) => ({
    segment: segment.shortName,
    Driver: Math.round((segment.positive / segment.count) * 100),
    Holdback: Math.round((segment.negative / segment.count) * 100),
  }));

  return (
    <section className="space-y-4" aria-label="Additional evidence visualizations">
      <div className="flex flex-col gap-1 border-b border-[var(--ss-border)] pb-3">
        <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--ss-ink-subtle)]">
          Evidence coverage · {STUDY_META.season}
        </p>
        <h2 className="font-editorial text-2xl font-normal text-[var(--ss-ink)]">
          Signals worth validating
        </h2>
        <p className="max-w-3xl text-xs leading-relaxed text-[var(--ss-ink-muted)]">
          A clearer view of where signals cluster, what drives or holds back intent, and which
          evidence gaps remain before a product decision.
        </p>
      </div>

      {showDriverHoldback && (
        <section className="edition-card min-w-0 p-5 sm:p-6" aria-label="Driver versus holdback by audience segment">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h3 className="text-sm font-semibold text-[var(--ss-ink)]">Driver vs. Holdback</h3>
              <p className="mt-1 text-[11px] text-[var(--ss-ink-subtle)]">
                Positive purchase signals vs. negative friction signals by cohort
              </p>
            </div>
            <span className="font-mono text-[10px] text-[var(--ss-ink-subtle)]">
              Share of each segment · %
            </span>
          </div>
          <div className="mt-4 h-[230px] w-full min-w-0" role="img" aria-label="Horizontal bar chart comparing positive driver and negative holdback response shares across four audience segments">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={driverHoldbackData} layout="vertical" margin={{ top: 4, right: 18, bottom: 4, left: 8 }}>
                <CartesianGrid stroke="var(--ss-border)" strokeDasharray="3 3" horizontal={false} />
                <XAxis type="number" domain={[0, 100]} unit="%" tick={{ fill: "var(--ss-ink-subtle)", fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="segment" width={104} tick={{ fill: "var(--ss-ink-muted)", fontSize: 10 }} axisLine={false} tickLine={false} />
                <Tooltip
                  formatter={(value, name) => [`${value}%`, name === "Driver" ? "Positive driver" : "Negative holdback"]}
                  contentStyle={{ backgroundColor: "var(--ss-surface)", borderColor: "var(--ss-border-strong)", borderRadius: 10, fontSize: 11, color: "var(--ss-ink)" }}
                />
                <Bar dataKey="Driver" name="Driver" fill="var(--ss-chart-1)" radius={[0, 4, 4, 0]} barSize={10} />
                <Bar dataKey="Holdback" name="Holdback" fill="var(--ss-chart-2)" radius={[0, 4, 4, 0]} barSize={10} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 flex flex-wrap gap-4 border-t border-[var(--ss-border)] pt-3 text-[10px] text-[var(--ss-ink-subtle)]">
            <span className="inline-flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-[var(--ss-chart-1)]" /> Driver · positive responses</span>
            <span className="inline-flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-[var(--ss-chart-2)]" /> Holdback · negative responses</span>
          </div>
        </section>
      )}

      {showSignalGauge && (
        <section className="edition-card p-5 sm:p-6" aria-label="Signal intensity gauge">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-[var(--ss-ink)]">Signal Intensity Gauge</h3>
              <p className="mt-1 text-[11px] text-[var(--ss-ink-subtle)]">
                Highest theme prevalence in the current fictional response set
              </p>
            </div>
            <span className="rounded-md border border-[var(--ss-border)] px-2 py-1 font-mono text-[10px] text-[var(--ss-ink-subtle)]">
              {topTheme.mentions.toLocaleString()} mentions
            </span>
          </div>
          <div className="mx-auto mt-3 max-w-[320px]">
            <svg viewBox="0 0 240 142" className="w-full" role="img" aria-label={`${topTheme.title}: ${topTheme.shareOfStudyPct}% of the study`}>
              <path d="M 28 112 A 92 92 0 0 1 212 112" fill="none" stroke="var(--ss-border)" strokeWidth="14" strokeLinecap="round" />
              <path d="M 28 112 A 92 92 0 0 1 212 112" fill="none" stroke="var(--ss-accent)" strokeWidth="14" strokeLinecap="round" strokeDasharray={`${Math.PI * 92 * (topTheme.shareOfStudyPct / 100)} ${Math.PI * 92}`} />
              <text x="120" y="88" textAnchor="middle" fill="var(--ss-ink)" fontSize="29" fontWeight="700" fontFamily="IBM Plex Mono, monospace">{topTheme.shareOfStudyPct}%</text>
              <text x="120" y="108" textAnchor="middle" fill="var(--ss-ink-subtle)" fontSize="9">OF RESPONSES</text>
              <text x="28" y="132" textAnchor="middle" fill="var(--ss-ink-subtle)" fontSize="9">0%</text>
              <text x="212" y="132" textAnchor="middle" fill="var(--ss-ink-subtle)" fontSize="9">100%</text>
            </svg>
            <p className="text-center text-xs font-medium text-[var(--ss-ink)]">{topTheme.title}</p>
            <p className="mt-1 text-center text-[10px] leading-relaxed text-[var(--ss-ink-subtle)]">
              Intensity is defined here as share of respondents mentioning the theme—not AI confidence or purchase intent.
            </p>
          </div>
        </section>
      )}

      <div className="grid gap-4 xl:grid-cols-2">
        <section className="edition-card min-w-0 p-5 sm:p-6" aria-label="Regional test signal map">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-[var(--ss-ink)]">Regional Test Signal Map</h3>
              <p className="mt-1 text-[11px] text-[var(--ss-ink-subtle)]">Regional tile-map visualization</p>
            </div>
            <span className="rounded-md border border-[var(--ss-warn-border)] bg-[var(--ss-warn-bg)] px-2 py-1 text-[9px] font-semibold uppercase tracking-wide text-[var(--ss-warn-text)]">
              Synthetic demo
            </span>
          </div>
          <div className="mt-5 grid grid-cols-3 gap-2" role="img" aria-label="Illustrative regional signal index tile map. Values are synthetic demo data, not collected regional results.">
            {REGIONAL_DEMO.map((item) => (
              <div
                key={item.region}
                className="flex min-h-[88px] flex-col justify-between rounded-lg border border-[var(--ss-border)] p-3"
                style={{ backgroundColor: `color-mix(in srgb, var(--ss-accent) ${item.index * 0.42}%, var(--ss-surface))` }}
              >
                <span className="text-[10px] font-medium text-[var(--ss-ink-muted)]">{item.region}</span>
                <span className="font-mono text-xl font-semibold text-[var(--ss-ink)] tabular-nums">{item.index}</span>
                <span className="text-[9px] uppercase tracking-wide text-[var(--ss-ink-subtle)]">Signal index</span>
              </div>
            ))}
          </div>
          <div className="mt-3 flex items-start gap-2 border-t border-[var(--ss-border)] pt-3 text-[10px] leading-relaxed text-[var(--ss-ink-subtle)]">
            <span className="mt-0.5 h-2 w-2 shrink-0 rounded-full bg-[var(--ss-warn-text)]" />
            <p>Illustrative regional values added for interface demonstration only. The supplied study dataset contains no respondent geography; do not interpret these as observed market results.</p>
          </div>
        </section>

        <section className="edition-card min-w-0 p-5 sm:p-6" aria-label="Evidence audit radar">
          <div>
            <h3 className="text-sm font-semibold text-[var(--ss-ink)]">Audit Radar</h3>
            <p className="mt-1 text-[11px] text-[var(--ss-ink-subtle)]">
              Evidence coverage checklist · not a confidence score
            </p>
          </div>
          <div className="mt-3 h-[245px] w-full min-w-0" role="img" aria-label="Radar chart of dataset coverage: sample inventory, segment coverage, theme coverage, conflict visibility, regional evidence and physical validation">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={AUDIT_COVERAGE} outerRadius="68%">
                <PolarGrid stroke="var(--ss-border)" />
                <PolarAngleAxis dataKey="dimension" tick={{ fill: "var(--ss-ink-muted)", fontSize: 9 }} />
                <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
                <Tooltip
                  formatter={(value) => [`${value}%`, "Coverage"]}
                  contentStyle={{ backgroundColor: "var(--ss-surface)", borderColor: "var(--ss-border-strong)", borderRadius: 10, fontSize: 11, color: "var(--ss-ink)" }}
                />
                <Radar dataKey="coverage" name="Coverage" stroke="var(--ss-accent)" fill="var(--ss-accent)" fillOpacity={0.22} strokeWidth={2} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
          <p className="border-t border-[var(--ss-border)] pt-3 text-[10px] leading-relaxed text-[var(--ss-ink-subtle)]">
            Regional evidence and physical wear validation are absent from the source dataset. The radar makes these gaps visible instead of implying the study is complete.
          </p>
        </section>
      </div>
    </section>
  );
}
