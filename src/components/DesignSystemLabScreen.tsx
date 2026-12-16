import { useMemo, useState } from "react";
import { ArrowLeft, Check, Layers, ShieldCheck, SlidersHorizontal, Sparkles } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { InsightStatus, ScreenId, VisualEdition } from "../types";
import {
  ConfidenceMeter,
  InsightStatusBadge,
  ProvenanceLabel,
} from "./StatusIndicator";
import {
  Button,
  Card,
  FilterBar,
  SearchInput,
  SectionHeader,
  SortButton,
} from "./ui/DesignPrimitives";

interface DesignSystemLabScreenProps {
  edition: VisualEdition;
  onChangeEdition: (edition: VisualEdition) => void;
  onNavigate: (screen: ScreenId) => void;
}

type LabTab = "foundations" | "components" | "ai-guidelines";

const COLOR_TOKENS: {
  name: string;
  token: string;
  swatchClass: string;
  role: string;
}[] = [
  { name: "Canvas", token: "--ss-bg", swatchClass: "bg-[var(--ss-bg)]", role: "App backdrop" },
  { name: "Surface", token: "--ss-surface", swatchClass: "bg-[var(--ss-surface)]", role: "Primary card" },
  {
    name: "Elevated",
    token: "--ss-surface-elevated",
    swatchClass: "bg-[var(--ss-surface-elevated)]",
    role: "Action footer & hover",
  },
  { name: "Muted", token: "--ss-surface-muted", swatchClass: "bg-[var(--ss-surface-muted)]", role: "Inset controls" },
  { name: "Accent", token: "--ss-accent", swatchClass: "bg-[var(--ss-accent)]", role: "Primary interactive" },
  { name: "Secondary", token: "--ss-secondary", swatchClass: "bg-[var(--ss-secondary)]", role: "Polarized contrast" },
  { name: "Chart 1", token: "--ss-chart-1", swatchClass: "bg-[var(--ss-chart-1)]", role: "Primary series" },
  { name: "Chart 2", token: "--ss-chart-2", swatchClass: "bg-[var(--ss-chart-2)]", role: "Comparison series" },
  { name: "Chart 3", token: "--ss-chart-3", swatchClass: "bg-[var(--ss-chart-3)]", role: "Supporting series" },
  { name: "Chart 4", token: "--ss-chart-4", swatchClass: "bg-[var(--ss-chart-4)]", role: "Positive signal" },
];

const SEMANTIC_TOKENS: {
  name: string;
  boxClass: string;
  textClass: string;
  meaning: string;
}[] = [
  {
    name: "Good / Approved",
    boxClass: "border-[var(--ss-good-border)] bg-[var(--ss-good-bg)]",
    textClass: "text-[var(--ss-good-text)]",
    meaning: "Human-verified claims and aligned directional metrics",
  },
  {
    name: "Warning / Challenged",
    boxClass: "border-[var(--ss-warn-border)] bg-[var(--ss-warn-bg)]",
    textClass: "text-[var(--ss-warn-text)]",
    meaning: "Challenged assumptions, uncertainty flags, and product trade-offs",
  },
  {
    name: "Info / Evidence Req.",
    boxClass: "border-[var(--ss-info-border)] bg-[var(--ss-info-bg)]",
    textClass: "text-[var(--ss-info-text)]",
    meaning: "Follow-up research requests and validation protocol milestones",
  },
  {
    name: "Danger / Negative",
    boxClass: "border-[var(--ss-danger-border)] bg-[var(--ss-danger-bg)]",
    textClass: "text-[var(--ss-danger-text)]",
    meaning: "Holdback drivers and critical friction states",
  },
];

const SAMPLE_CHART_DATA = [
  { label: "Lightness", performance: 78, everyday: 54 },
  { label: "Cushion", performance: 64, everyday: 81 },
  { label: "Durability", performance: 71, everyday: 76 },
  { label: "Min. style", performance: 29, everyday: 49 },
];

const ALL_STATUSES: InsightStatus[] = [
  "pending",
  "approved",
  "challenged",
  "needs_validation",
  "evidence_requested",
];

export function DesignSystemLabScreen({
  edition,
  onChangeEdition,
  onNavigate,
}: DesignSystemLabScreenProps) {
  const [activeTab, setActiveTab] = useState<LabTab>("foundations");
  const [demoFilter, setDemoFilter] = useState<"all" | "verified" | "open">("all");
  const [demoQuery, setDemoQuery] = useState("");
  const [demoStatus, setDemoStatus] = useState<InsightStatus>("pending");
  const [sortCol, setSortCol] = useState<"token" | "share">("share");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

  const sortedRows = useMemo(() => {
    const base = [
      { token: "Everyday runners", count: 418, share: 32.6 },
      { token: "Performance runners", count: 342, share: 26.6 },
      { token: "Style-conscious", count: 268, share: 20.9 },
      { token: "Beginner runners", count: 256, share: 19.9 },
    ].filter((row) =>
      demoQuery.trim() ? row.token.toLowerCase().includes(demoQuery.trim().toLowerCase()) : true
    );

    return [...base].sort((a, b) => {
      const cmp = sortCol === "token" ? a.token.localeCompare(b.token) : a.share - b.share;
      return sortDir === "asc" ? cmp : -cmp;
    });
  }, [demoQuery, sortCol, sortDir]);

  const toggleSort = (col: "token" | "share") => {
    if (sortCol === col) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortCol(col);
      setSortDir(col === "token" ? "asc" : "desc");
    }
  };

  return (
    <div className="space-y-8">
      <SectionHeader
        eyebrow="Design System Lab · Live token & component workbench"
        title="One token architecture, two visual editions."
        description="Inspect the live CSS custom properties, typography rhythm, reusable UI primitives, and AI-UX epistemic rules powering both Dark V1 (/v1) and Light V2 (/v2)."
        rightSlot={
          <div className="flex items-center gap-2 rounded-[var(--ss-radius-sm)] border border-[var(--ss-border)] bg-[var(--ss-surface)] p-1">
            <button
              type="button"
              onClick={() => onChangeEdition("v1")}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer whitespace-nowrap ${
                edition === "v1"
                  ? "bg-[var(--ss-accent)] text-[var(--ss-accent-ink)]"
                  : "text-[var(--ss-ink-muted)] hover:text-[var(--ss-ink)]"
              }`}
            >
              Dark V1
            </button>
            <button
              type="button"
              onClick={() => onChangeEdition("v2")}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer whitespace-nowrap ${
                edition === "v2"
                  ? "bg-[var(--ss-accent)] text-[var(--ss-accent-ink)]"
                  : "text-[var(--ss-ink-muted)] hover:text-[var(--ss-ink)]"
              }`}
            >
              Light V2
            </button>
          </div>
        }
        actions={
          <Button variant="secondary" onClick={() => onNavigate("overview")}>
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to workspace</span>
          </Button>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <FilterBar
          ariaLabel="Design system sections"
          value={activeTab}
          onChange={setActiveTab}
          options={[
            { id: "foundations", label: "A. Foundations & tokens" },
            { id: "components", label: "B. Component playground" },
            { id: "ai-guidelines", label: "C. AI-UX guidelines" },
          ]}
        />
        <span className="font-mono text-xs text-[var(--ss-ink-subtle)]">
          Active theme: {edition === "v1" ? "data-edition=\"v1\"" : "data-edition=\"v2\""}
        </span>
      </div>

      {/* SECTION A: FOUNDATIONS */}
      {activeTab === "foundations" && (
        <div className="space-y-6">
          <Card className="p-6 space-y-5">
            <div>
              <h2 className="text-sm font-semibold text-[var(--ss-ink)]">
                Live surface, accent & chart color tokens
              </h2>
              <p className="mt-0.5 text-xs text-[var(--ss-ink-subtle)]">
                Swatches below update automatically when toggling between V1 and V2 above. Zero
                hardcoded colors appear in feature screens.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-5">
              {COLOR_TOKENS.map((item) => (
                <div
                  key={item.token}
                  className="rounded-[var(--ss-radius-sm)] border border-[var(--ss-border)] bg-[var(--ss-surface-muted)] p-3"
                >
                  <div
                    className={`h-10 w-full rounded-md border border-[var(--ss-border-strong)] ${item.swatchClass}`}
                  />
                  <p className="mt-2.5 text-xs font-semibold text-[var(--ss-ink)]">{item.name}</p>
                  <p className="font-mono text-[10px] text-[var(--ss-accent)]">{item.token}</p>
                  <p className="mt-0.5 text-[11px] text-[var(--ss-ink-subtle)]">{item.role}</p>
                </div>
              ))}
            </div>

            <div className="border-t border-[var(--ss-border)] pt-5">
              <h3 className="text-xs font-semibold text-[var(--ss-ink)]">
                Semantic status & governance pairs
              </h3>
              <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {SEMANTIC_TOKENS.map((st) => (
                  <div
                    key={st.name}
                    className={`rounded-[var(--ss-radius-sm)] border p-3.5 ${st.boxClass}`}
                  >
                    <p className={`text-xs font-semibold ${st.textClass}`}>{st.name}</p>
                    <p className="mt-1 text-[11px] leading-relaxed text-[var(--ss-ink-muted)]">
                      {st.meaning}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </Card>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="p-6 space-y-4">
              <h2 className="text-sm font-semibold text-[var(--ss-ink)]">Typography hierarchy</h2>
              <div className="divide-y divide-[var(--ss-border)]">
                <div className="pb-4">
                  <p className="font-mono text-[10px] text-[var(--ss-ink-subtle)]">
                    Display Serif · Fraunces · --font-display
                  </p>
                  <p className="font-editorial mt-1 text-3xl font-normal text-[var(--ss-ink)]">
                    Comfort is not one thing.
                  </p>
                </div>
                <div className="py-4">
                  <p className="font-mono text-[10px] text-[var(--ss-ink-subtle)]">
                    UI Sans · Plus Jakarta Sans · --font-sans
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-[var(--ss-ink-muted)]">
                    Clear, high-contrast prose engineered for scanning dense consumer research,
                    trade-off matrices, and governance checklists.
                  </p>
                </div>
                <div className="pt-4">
                  <p className="font-mono text-[10px] text-[var(--ss-ink-subtle)]">
                    Tabular Mono · IBM Plex Mono · --font-mono · tabular-nums
                  </p>
                  <p className="mt-1 font-mono text-lg font-semibold text-[var(--ss-ink)] tabular-nums">
                    1,284 signals · 53.3% · $140–$175 · 242 g
                  </p>
                </div>
              </div>
            </Card>

            <Card className="p-6 space-y-4">
              <h2 className="text-sm font-semibold text-[var(--ss-ink)]">
                Spacing, radius & motion tokens
              </h2>
              <div className="space-y-3 text-xs">
                <div className="flex items-center justify-between border-b border-[var(--ss-border)] pb-2.5">
                  <span className="text-[var(--ss-ink-muted)]">Primary container radius</span>
                  <span className="font-mono text-[var(--ss-ink)]">
                    --ss-radius ({edition === "v1" ? "14px" : "20px"})
                  </span>
                </div>
                <div className="flex items-center justify-between border-b border-[var(--ss-border)] pb-2.5">
                  <span className="text-[var(--ss-ink-muted)]">Inset control radius</span>
                  <span className="font-mono text-[var(--ss-ink)]">
                    --ss-radius-sm ({edition === "v1" ? "10px" : "12px"})
                  </span>
                </div>
                <div className="flex items-center justify-between border-b border-[var(--ss-border)] pb-2.5">
                  <span className="text-[var(--ss-ink-muted)]">Easing curve</span>
                  <span className="font-mono text-[var(--ss-ink)]">cubic-bezier(0.16, 1, 0.3, 1)</span>
                </div>
                <div className="flex items-center justify-between border-b border-[var(--ss-border)] pb-2.5">
                  <span className="text-[var(--ss-ink-muted)]">Reduced motion</span>
                  <span className="font-mono text-[var(--ss-good-text)]">
                    prefers-reduced-motion + MotionConfig
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[var(--ss-ink-muted)]">Focus ring</span>
                  <span className="font-mono text-[var(--ss-ink)]">2px solid var(--ss-accent)</span>
                </div>
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* SECTION B: COMPONENT PLAYGROUND */}
      {activeTab === "components" && (
        <div className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="p-6 space-y-5">
              <div>
                <h2 className="text-sm font-semibold text-[var(--ss-ink)]">
                  Buttons, filters & search primitives
                </h2>
                <p className="mt-0.5 text-xs text-[var(--ss-ink-subtle)]">
                  Live interactive primitives from <code className="font-mono">DesignPrimitives.tsx</code>.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button variant="primary">
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Primary action</span>
                </Button>
                <Button variant="secondary">Secondary</Button>
                <Button variant="warn">Flag / Warn</Button>
                <Button variant="ghost">Ghost</Button>
              </div>

              <div className="space-y-2 border-t border-[var(--ss-border)] pt-4">
                <p className="text-[11px] font-medium text-[var(--ss-ink-subtle)]">FilterBar & SearchInput</p>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <FilterBar
                    ariaLabel="Sample filter bar"
                    value={demoFilter}
                    onChange={setDemoFilter}
                    options={[
                      { id: "all", label: "All", count: 4 },
                      { id: "verified", label: "Verified", count: 2 },
                      { id: "open", label: "Open", count: 2 },
                    ]}
                  />
                  <SearchInput
                    value={demoQuery}
                    onChange={setDemoQuery}
                    placeholder="Filter cohort table..."
                    className="sm:w-[190px]"
                  />
                </div>
              </div>
            </Card>

            <Card className="p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-[var(--ss-ink)]">
                  Epistemic status & confidence indicators
                </h2>
                <select
                  aria-label="Preview active status"
                  value={demoStatus}
                  onChange={(e) => setDemoStatus(e.target.value as InsightStatus)}
                  className="edition-input px-2.5 py-1 text-xs"
                >
                  {ALL_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {ALL_STATUSES.map((st) => (
                  <InsightStatusBadge key={st} status={st} />
                ))}
              </div>

              <div className="space-y-2.5 border-t border-[var(--ss-border)] pt-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <ProvenanceLabel provenance="ai_generated" />
                  <ProvenanceLabel provenance="human_edited" />
                  <ProvenanceLabel provenance="human_approved" />
                </div>
                <div className="flex flex-col gap-2 pt-2">
                  <ConfidenceMeter tier="Strong directional signal" compact />
                  <ConfidenceMeter tier="Moderate polarized signal" compact />
                  <ConfidenceMeter tier="Emerging hypothesis" compact />
                </div>
              </div>

              <div className="rounded-[var(--ss-radius-sm)] border border-[var(--ss-border)] bg-[var(--ss-surface-muted)] p-3 flex items-center justify-between text-xs">
                <span className="text-[var(--ss-ink-muted)]">Live badge state preview:</span>
                <InsightStatusBadge status={demoStatus} />
              </div>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="p-6 space-y-4">
              <h2 className="text-sm font-semibold text-[var(--ss-ink)]">
                Sortable data table specimen
              </h2>
              <div className="overflow-x-auto border border-[var(--ss-border)] rounded-[var(--ss-radius-sm)]">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[var(--ss-border)] bg-[var(--ss-surface-muted)]">
                      <th className="px-4 py-2.5">
                        <SortButton
                          label="Audience segment"
                          active={sortCol === "token"}
                          direction={sortDir}
                          onClick={() => toggleSort("token")}
                        />
                      </th>
                      <th className="px-4 py-2.5 text-right text-[var(--ss-ink-subtle)] font-medium">
                        Count
                      </th>
                      <th className="px-4 py-2.5">
                        <SortButton
                          label="Share"
                          align="right"
                          active={sortCol === "share"}
                          direction={sortDir}
                          onClick={() => toggleSort("share")}
                        />
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--ss-border)]">
                    {sortedRows.map((row) => (
                      <tr key={row.token} className="hover:bg-[var(--ss-surface-muted)]">
                        <td className="px-4 py-2.5 font-medium text-[var(--ss-ink)]">{row.token}</td>
                        <td className="px-4 py-2.5 text-right font-mono text-[var(--ss-ink-muted)] tabular-nums">
                          {row.count}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono text-[var(--ss-accent)] tabular-nums">
                          {row.share}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>

            <Card className="p-6 space-y-4">
              <div>
                <h2 className="text-sm font-semibold text-[var(--ss-ink)]">
                  Tokenized chart pattern
                </h2>
                <p className="mt-0.5 text-xs text-[var(--ss-ink-subtle)]">
                  Every chart opens with a business question, binds series fills to{" "}
                  <code className="font-mono">--ss-chart-*</code>, and renders inside a{" "}
                  <code className="font-mono">min-w-0</code> container.
                </p>
              </div>

              <div className="h-[190px] w-full min-w-0" role="img" aria-label="Tokenized bar chart specimen">
                <ResponsiveContainer width="100%" height={185}>
                  <BarChart data={SAMPLE_CHART_DATA} margin={{ top: 6, right: 8, left: -18, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--ss-border)" vertical={false} />
                    <XAxis
                      dataKey="label"
                      tick={{ fill: "var(--ss-ink-muted)", fontSize: 11 }}
                      axisLine={{ stroke: "var(--ss-border)" }}
                      tickLine={false}
                    />
                    <YAxis
                      domain={[0, 100]}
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
                    <Bar dataKey="performance" name="Performance" fill="var(--ss-chart-1)" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="everyday" name="Everyday" fill="var(--ss-chart-2)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* SECTION C: AI DESIGN GUIDELINES */}
      {activeTab === "ai-guidelines" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="p-6 space-y-3">
            <div className="flex items-center gap-2 text-[var(--ss-accent)]">
              <Layers className="h-4 w-4" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-[var(--ss-ink)]">
                1. Six-layer epistemic separation
              </h2>
            </div>
            <p className="text-xs leading-relaxed text-[var(--ss-ink-muted)]">
              Never collapse consumer evidence and AI synthesis into one authoritative paragraph.
              Every insight separates: (1) Observed evidence, (2) AI interpretation, (3) Contextual
              confidence, (4) Methodological limitations, (5) Business implication, and (6)
              Recommended validation.
            </p>
          </Card>

          <Card className="p-6 space-y-3">
            <div className="flex items-center gap-2 text-[var(--ss-good-text)]">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-[var(--ss-ink)]">
                2. Non-fabricated confidence & honest fallback
              </h2>
            </div>
            <p className="text-xs leading-relaxed text-[var(--ss-ink-muted)]">
              Avoid spurious decimals like “91.4% confidence”. SIGNAL / SHIFT uses qualitative
              strength tiers paired with explicit rationales. When live Gemini inference falls back
              to local deterministic analysis, the UI discloses that state inline.
            </p>
          </Card>

          <Card className="p-6 space-y-3">
            <div className="flex items-center gap-2 text-[var(--ss-warn-text)]">
              <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-[var(--ss-ink)]">
                3. Human judgment & full reversibility
              </h2>
            </div>
            <p className="text-xs leading-relaxed text-[var(--ss-ink-muted)]">
              Reviewers can approve, rewrite (while archiving the original AI draft for diffing),
              challenge specific assumptions, flag uncertainty, or request new primary research—with
              one-click Undo and downstream impact tracking on product concepts.
            </p>
          </Card>

          <Card className="p-6 space-y-3">
            <div className="flex items-center gap-2 text-[var(--ss-info-text)]">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-[var(--ss-ink)]">
                4. Dual-edition parity (/v1 & /v2)
              </h2>
            </div>
            <p className="text-xs leading-relaxed text-[var(--ss-ink-muted)]">
              Both visual editions share identical research data, state persistence, keyboard
              navigation, and AI copilot capabilities. Switching between Dark V1 and Light V2 swaps
              only CSS variables under <code className="font-mono">[data-edition]</code> and shell
              chrome.
            </p>
          </Card>
        </div>
      )}
    </div>
  );
}
