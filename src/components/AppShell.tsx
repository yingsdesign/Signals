import { useState, type ReactNode } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  FileCheck2,
  GitBranch,
  Layers,
  Menu,
  Palette,
  Printer,
  RotateCcw,
  Sparkles,
  UserCheck,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import type { Insight, OpportunityDirection, ScreenId, SegmentId, VisualEdition } from "../types";
import { STUDY_META } from "../data/researchData";
import { ShiftAiPanel } from "./ShiftAiPanel";
import { SearchInput } from "./ui/DesignPrimitives";

interface NavItem {
  id: ScreenId;
  index: string;
  label: string;
  stage: string;
  icon: typeof BarChart3;
}

export const NAV_ITEMS: NavItem[] = [
  { id: "overview", index: "01", label: "Overview", stage: "Consumer signals", icon: BarChart3 },
  { id: "insights", index: "02", label: "Insight Engine", stage: "AI synthesis", icon: Sparkles },
  { id: "review", index: "03", label: "Human Review", stage: "Review & decide", icon: UserCheck },
  { id: "opportunities", index: "04", label: "Opportunities", stage: "Product directions", icon: GitBranch },
  { id: "summary", index: "05", label: "Decision Brief", stage: "Final summary", icon: FileCheck2 },
];

interface AppShellProps {
  edition: VisualEdition;
  onChangeEdition: (edition: VisualEdition) => void;
  activeScreen: ScreenId;
  onNavigate: (screen: ScreenId) => void;
  searchQuery: string;
  onChangeSearchQuery: (q: string) => void;
  pendingCount: number;
  attentionCount: number;
  approvedCount: number;
  totalInsights: number;
  selectedDirectionLabel: string | null;
  selectedOpportunityId: OpportunityDirection["id"] | null;
  insights: Insight[];
  selectedSegment: SegmentId | "all";
  onJumpToInsight: (insightId: string) => void;
  onLogAiQuery: (title: string, detail: string, insightId?: string) => void;
  onResetWorkspace: () => void;
  onPrintReport: () => void;
  children: ReactNode;
}

export function AppShell({
  edition,
  onChangeEdition,
  activeScreen,
  onNavigate,
  searchQuery,
  onChangeSearchQuery,
  pendingCount,
  attentionCount,
  approvedCount,
  totalInsights,
  selectedDirectionLabel,
  selectedOpportunityId,
  insights,
  selectedSegment,
  onJumpToInsight,
  onLogAiQuery,
  onResetWorkspace,
  onPrintReport,
  children,
}: AppShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [aiPanelOpen, setAiPanelOpen] = useState(edition === "v1");
  const [confirmReset, setConfirmReset] = useState(false);

  const currentNav =
    activeScreen === "design-system"
      ? { id: "design-system" as const, index: "DS", label: "Design System", stage: "Lab", icon: Palette }
      : NAV_ITEMS.find((item) => item.id === activeScreen) ?? NAV_ITEMS[0];

  const reviewedCount = totalInsights - pendingCount;

  const renderEditionToggle = () => (
    <div
      className="inline-flex items-center rounded-lg border border-[var(--ss-border)] bg-[var(--ss-surface-muted)] p-0.5 text-[11px]"
      role="group"
      aria-label="Visual edition switcher"
    >
      <button
        type="button"
        onClick={() => onChangeEdition("v1")}
        aria-pressed={edition === "v1"}
        className={`rounded-md px-2.5 py-1 font-medium transition-colors whitespace-nowrap cursor-pointer ${
          edition === "v1"
            ? "bg-[var(--ss-accent)] text-[var(--ss-accent-ink)]"
            : "text-[var(--ss-ink-muted)] hover:text-[var(--ss-ink)]"
        }`}
      >
        V1
      </button>
      <button
        type="button"
        onClick={() => onChangeEdition("v2")}
        aria-pressed={edition === "v2"}
        className={`rounded-md px-2.5 py-1 font-medium transition-colors whitespace-nowrap cursor-pointer ${
          edition === "v2"
            ? "bg-[var(--ss-accent)] text-[var(--ss-accent-ink)]"
            : "text-[var(--ss-ink-muted)] hover:text-[var(--ss-ink)]"
        }`}
      >
        V2
      </button>
    </div>
  );

  const renderPrimaryAction = () => {
    const nextMap: Record<ScreenId, { label: string; to: ScreenId }> = {
      overview: { label: "Insight engine", to: "insights" },
      insights: { label: "Human review", to: "review" },
      review: { label: "Opportunities", to: "opportunities" },
      opportunities: { label: "Decision brief", to: "summary" },
      summary: { label: "Print report", to: "summary" },
      "design-system": { label: "Back to overview", to: "overview" },
    };

    if (activeScreen === "summary") {
      return (
        <button
          type="button"
          onClick={onPrintReport}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--ss-accent)] px-3.5 py-1.5 text-xs font-medium text-[var(--ss-accent-ink)] hover:bg-[var(--ss-accent-hover)] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Printer className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Print report</span>
        </button>
      );
    }

    const next = nextMap[activeScreen];
    return (
      <button
        type="button"
        onClick={() => onNavigate(next.to)}
        className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--ss-accent)] px-3.5 py-1.5 text-xs font-medium text-[var(--ss-accent-ink)] hover:bg-[var(--ss-accent-hover)] whitespace-nowrap shrink-0 cursor-pointer"
      >
        <span>{next.label}</span>
        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    );
  };

  /* ============================================================================
     V1 SHELL — Dark analytical intelligence top nav + docked Shift AI Copilot
     ============================================================================ */
  if (edition === "v1") {
    return (
      <div
        data-edition="v1"
        className="edition-canvas min-h-screen flex flex-col text-[var(--ss-ink)]"
      >
        <header className="no-print sticky top-0 z-40 border-b border-[var(--ss-border)] bg-[var(--ss-shell)]/95 backdrop-blur-md">
          <div className="flex h-14 items-center justify-between gap-4 px-4 sm:px-6">
            <div className="flex items-center gap-4 min-w-0">
              <button
                type="button"
                onClick={() => onNavigate("overview")}
                className="inline-flex items-center gap-2 text-sm font-bold tracking-[0.06em] text-[var(--ss-ink)] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[var(--ss-accent)] text-[var(--ss-accent-ink)]">
                  <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <span>SIGNAL / SHIFT</span>
              </button>

              <div className="hidden md:flex items-center gap-2 text-xs text-[var(--ss-ink-muted)] min-w-0">
                {activeScreen !== "overview" && (
                  <button
                    type="button"
                    onClick={() => onNavigate("overview")}
                    aria-label="Back to overview"
                    className="rounded p-1 hover:bg-[var(--ss-surface-elevated)] hover:text-[var(--ss-ink)] cursor-pointer"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
                <span className="truncate font-medium text-[var(--ss-ink)]">
                  {STUDY_META.projectName}
                </span>
                <span className="text-[var(--ss-border-strong)]" aria-hidden="true">
                  /
                </span>
                <span className="text-[var(--ss-ink-muted)] truncate">{currentNav.label}</span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {renderEditionToggle()}

              <button
                type="button"
                onClick={() => onNavigate("design-system")}
                aria-current={activeScreen === "design-system" ? "page" : undefined}
                className={`hidden sm:inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer ${
                  activeScreen === "design-system"
                    ? "border-[var(--ss-accent)] bg-[var(--ss-accent-soft)] text-[var(--ss-ink)]"
                    : "border-[var(--ss-border)] bg-[var(--ss-surface)] text-[var(--ss-ink-muted)] hover:border-[var(--ss-border-strong)] hover:text-[var(--ss-ink)]"
                }`}
              >
                <Palette className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Design System</span>
              </button>

              <div className="hidden lg:flex items-center gap-2 rounded-lg border border-[var(--ss-border)] bg-[var(--ss-surface)] px-2.5 py-1 text-[11px]">
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[var(--ss-accent)] text-[10px] font-bold text-[var(--ss-accent-ink)]">
                  AR
                </span>
                <span className="text-[var(--ss-ink)] font-medium whitespace-nowrap">Alex Rivera</span>
              </div>

              <button
                type="button"
                onClick={() => setAiPanelOpen((v) => !v)}
                aria-expanded={aiPanelOpen}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  aiPanelOpen
                    ? "bg-[var(--ss-accent)] text-[var(--ss-accent-ink)]"
                    : "border border-[var(--ss-border)] bg-[var(--ss-surface)] text-[var(--ss-ink-muted)] hover:text-[var(--ss-ink)]"
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Shift AI</span>
              </button>
            </div>
          </div>

          {/* Workflow Stage Bar + Global Search */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--ss-border)] bg-[var(--ss-shell-sub)] px-4 py-2 sm:px-6">
            <nav className="flex items-center gap-1 overflow-x-auto" aria-label="Workflow stages">
              {NAV_ITEMS.map((item) => {
                const isActive = item.id === activeScreen;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onNavigate(item.id)}
                    aria-current={isActive ? "page" : undefined}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? "bg-[var(--ss-surface-elevated)] text-[var(--ss-ink)] border border-[var(--ss-border-strong)]"
                        : "text-[var(--ss-ink-muted)] hover:text-[var(--ss-ink)]"
                    }`}
                  >
                    <span
                      className={`font-mono text-[10px] ${
                        isActive ? "text-[var(--ss-accent)]" : "text-[var(--ss-ink-subtle)]"
                      }`}
                    >
                      {item.index}
                    </span>
                    <span>{item.label}</span>
                    {item.id === "review" && attentionCount > 0 && (
                      <span className="ml-0.5 rounded-md bg-[var(--ss-warn-bg)] px-1.5 text-[10px] font-mono text-[var(--ss-warn-text)] tabular-nums">
                        {attentionCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="flex items-center gap-2.5 ml-auto">
              <SearchInput
                value={searchQuery}
                onChange={onChangeSearchQuery}
                placeholder="Search themes, insights..."
                ariaLabel="Search themes, insights, and directions"
                className="hidden sm:block w-[205px]"
              />
              <span className="hidden md:inline-flex items-center gap-1.5 rounded-lg border border-[var(--ss-border)] bg-[var(--ss-surface)] px-2.5 py-1 font-mono text-[11px] text-[var(--ss-ink-muted)] tabular-nums whitespace-nowrap">
                <span className="font-semibold text-[var(--ss-ink)]">{reviewedCount}</span>
                <span>/{totalInsights} reviewed</span>
              </span>
              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  title="Reset demo session"
                  aria-label="Reset demo session"
                  className="rounded-lg border border-[var(--ss-border)] bg-[var(--ss-surface)] p-1.5 text-[var(--ss-ink-muted)] hover:text-[var(--ss-ink)] cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              ) : (
                <div className="flex items-center gap-1.5 rounded-lg border border-[var(--ss-warn-border)] bg-[var(--ss-surface-elevated)] px-2.5 py-1 text-[11px]">
                  <button
                    type="button"
                    onClick={() => {
                      onResetWorkspace();
                      setConfirmReset(false);
                    }}
                    className="font-semibold text-[var(--ss-warn-text)] cursor-pointer"
                  >
                    Reset?
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="text-[var(--ss-ink-muted)] hover:text-[var(--ss-ink)] cursor-pointer"
                  >
                    No
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <div className="flex flex-1 min-h-0">
          <main className="print-shell min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-[1160px]">{children}</div>
          </main>

          {aiPanelOpen && (
            <div className="no-print hidden xl:block xl:w-[340px] xl:shrink-0">
              <div className="sticky top-[98px] h-[calc(100vh-98px)]">
                <ShiftAiPanel
                  insights={insights}
                  selectedSegment={selectedSegment}
                  selectedOpportunityId={selectedOpportunityId}
                  onJumpToInsight={onJumpToInsight}
                  onNavigate={onNavigate}
                  onLogAiQuery={onLogAiQuery}
                  onClose={() => setAiPanelOpen(false)}
                />
              </div>
            </div>
          )}
        </div>

        <AnimatePresence>
          {aiPanelOpen && (
            <div className="no-print fixed inset-0 z-50 flex justify-end xl:hidden">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setAiPanelOpen(false)}
                className="absolute inset-0 bg-black/55"
              />
              <motion.div
                initial={{ x: "100%" }}
                animate={{ x: 0 }}
                exit={{ x: "100%" }}
                transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                className="relative h-full w-[345px] max-w-[90vw]"
              >
                <ShiftAiPanel
                  insights={insights}
                  selectedSegment={selectedSegment}
                  selectedOpportunityId={selectedOpportunityId}
                  onJumpToInsight={(id) => {
                    setAiPanelOpen(false);
                    onJumpToInsight(id);
                  }}
                  onNavigate={(s) => {
                    setAiPanelOpen(false);
                    onNavigate(s);
                  }}
                  onLogAiQuery={onLogAiQuery}
                  onClose={() => setAiPanelOpen(false)}
                />
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  /* ============================================================================
     V2 SHELL — Bright soft-shadow sidebar + Shift AI slide-over + global search
     ============================================================================ */
  const renderVersionDSidebar = (isMobile: boolean) => (
    <div className="flex h-full flex-col justify-between bg-[var(--ss-shell)] px-5 py-6 text-[var(--ss-ink)]">
      <div>
        {isMobile && (
          <div className="flex justify-end mb-2">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close menu"
              className="p-1.5 text-[var(--ss-ink-muted)] hover:text-[var(--ss-ink)] cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}

        <div className="flex flex-col items-center text-center pb-5 border-b border-[var(--ss-border)]">
          <div className="relative flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-[#F9D6E0] via-[#EEF2FF] to-[#DDF4FA] ring-4 ring-[var(--ss-surface-muted)]">
            <span className="font-editorial text-lg font-semibold text-[#1E2235]">AR</span>
            <span className="absolute -bottom-0.5 -right-0.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-white shadow-sm ring-1 ring-[var(--ss-border)] text-[10px] font-bold text-[var(--ss-accent)]">
              ✓
            </span>
          </div>
          <p className="mt-3 text-sm font-bold text-[var(--ss-ink)]">Alex Rivera</p>
          <p className="text-[11px] text-[var(--ss-ink-subtle)]">Senior Product Designer</p>

          <div className="mt-4 grid w-full grid-cols-3 gap-1 text-center">
            <div>
              <p className="font-mono text-xs font-bold text-[var(--ss-ink)] tabular-nums">1,284</p>
              <p className="text-[10px] text-[var(--ss-ink-subtle)]">Signals</p>
            </div>
            <div>
              <p className="font-mono text-xs font-bold text-[var(--ss-ink)] tabular-nums">4</p>
              <p className="text-[10px] text-[var(--ss-ink-subtle)]">Cohorts</p>
            </div>
            <div>
              <p className="font-mono text-xs font-bold text-[var(--ss-ink)] tabular-nums">
                {reviewedCount}/{totalInsights}
              </p>
              <p className="text-[10px] text-[var(--ss-ink-subtle)]">Reviewed</p>
            </div>
          </div>
        </div>

        <div className="mt-5">
          <p className="px-2 text-xs font-bold text-[var(--ss-ink)]">SIGNAL / SHIFT</p>
          <p className="px-2 mt-0.5 text-[10px] leading-snug text-[var(--ss-ink-subtle)]">
            From consumer signals to confident product decisions.
          </p>

          <nav className="mt-4 space-y-1.5" aria-label="Workflow stages">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = item.id === activeScreen;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onNavigate(item.id);
                    setMobileMenuOpen(false);
                  }}
                  aria-current={isActive ? "page" : undefined}
                  className={`flex w-full items-center justify-between rounded-xl px-2.5 py-2.5 text-left text-xs transition-colors cursor-pointer ${
                    isActive
                      ? "bg-[var(--ss-accent-soft)] font-semibold text-[var(--ss-accent)]"
                      : "font-medium text-[var(--ss-ink-muted)] hover:bg-[var(--ss-surface-muted)] hover:text-[var(--ss-ink)]"
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <span
                      className={`inline-flex h-7 w-7 items-center justify-center rounded-lg shrink-0 ${
                        isActive
                          ? "bg-[var(--ss-accent)] text-white shadow-[0_6px_14px_rgba(223,59,103,0.25)]"
                          : "bg-[var(--ss-surface-muted)] text-[var(--ss-ink-subtle)]"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                    <span className="truncate">{item.label}</span>
                  </span>
                  {isActive ? (
                    <span className="h-1.5 w-1.5 rounded-full bg-[var(--ss-accent)] shrink-0" />
                  ) : item.id === "review" && attentionCount > 0 ? (
                    <span className="font-mono text-[10px] text-[var(--ss-warn-text)] tabular-nums">
                      {attentionCount}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>

          {/* Secondary Nav: Design System Lab */}
          <div className="mt-4 border-t border-[var(--ss-border)] pt-3">
            <button
              type="button"
              onClick={() => {
                onNavigate("design-system");
                setMobileMenuOpen(false);
              }}
              aria-current={activeScreen === "design-system" ? "page" : undefined}
              className={`flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left text-xs transition-colors cursor-pointer ${
                activeScreen === "design-system"
                  ? "bg-[var(--ss-secondary-soft)] font-semibold text-[var(--ss-secondary-ink)]"
                  : "font-medium text-[var(--ss-ink-muted)] hover:bg-[var(--ss-surface-muted)] hover:text-[var(--ss-ink)]"
              }`}
            >
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--ss-surface-muted)] text-[var(--ss-ink-subtle)] shrink-0">
                <Palette className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <span>Design System Lab</span>
            </button>
          </div>

          <div className="mt-4 border-t border-[var(--ss-border)] pt-4 px-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[var(--ss-ink-muted)]">Light V2</span>
              <button
                type="button"
                role="switch"
                aria-checked={true}
                aria-label="Switch to Dark V1 (/v1)"
                onClick={() => onChangeEdition("v1")}
                className="relative inline-flex h-5 w-9 items-center rounded-full bg-[var(--ss-accent)] transition-colors cursor-pointer"
              >
                <span className="inline-block h-3.5 w-3.5 translate-x-4.5 rounded-full bg-white shadow transition-transform" />
              </button>
            </div>
            <p className="mt-1 text-[10px] text-[var(--ss-ink-subtle)]">
              Toggle switch to inspect Dark V1 (/v1)
            </p>
          </div>
        </div>
      </div>

      <div className="border-t border-[var(--ss-border)] pt-4 space-y-2.5 text-[11px]">
        <p className="text-[var(--ss-ink-muted)] truncate">
          {selectedDirectionLabel
            ? `Selected: ${selectedDirectionLabel}`
            : `${approvedCount}/${totalInsights} insights approved`}
        </p>

        {!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex items-center gap-1.5 font-medium text-[var(--ss-ink-subtle)] hover:text-[var(--ss-ink)] cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            <span>Reset demo session</span>
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <span className="font-medium text-[var(--ss-ink)]">Reset edits?</span>
            <button
              type="button"
              onClick={() => {
                onResetWorkspace();
                setConfirmReset(false);
              }}
              className="font-semibold text-[var(--ss-accent)] cursor-pointer"
            >
              Confirm
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="text-[var(--ss-ink-subtle)] cursor-pointer"
            >
              Cancel
            </button>
          </div>
        )}
        <p className="text-[10px] leading-relaxed text-[var(--ss-ink-subtle)]">
          Fictional demo dataset only. Independent portfolio prototype.
        </p>
      </div>
    </div>
  );

  return (
    <div data-edition="v2" className="edition-canvas min-h-screen lg:flex text-[var(--ss-ink)]">
      <aside className="no-print hidden lg:block lg:w-[244px] lg:shrink-0 lg:border-r lg:border-[var(--ss-border)]">
        <div className="sticky top-0 h-screen overflow-y-auto">{renderVersionDSidebar(false)}</div>
      </aside>

      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="no-print fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileMenuOpen(false)}
              className="absolute inset-0 bg-black/35"
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              className="relative h-full w-[264px] max-w-[85vw] border-r border-[var(--ss-border)]"
            >
              {renderVersionDSidebar(true)}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print sticky top-0 z-30 flex h-14 items-center justify-between gap-4 border-b border-[var(--ss-border)] bg-[var(--ss-shell)]/92 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[var(--ss-ink)] hover:bg-[var(--ss-surface-muted)] lg:hidden cursor-pointer"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </button>
            <div className="flex items-center gap-2 text-xs text-[var(--ss-ink-subtle)] min-w-0">
              <span className="font-bold text-[var(--ss-ink)] lg:hidden whitespace-nowrap">
                SIGNAL / SHIFT
              </span>
              <span className="hidden lg:inline truncate">{STUDY_META.projectName}</span>
              <span aria-hidden="true">/</span>
              <span className="font-semibold text-[var(--ss-ink)] truncate">{currentNav.label}</span>
              <span className="hidden xl:inline text-[var(--ss-border-strong)]" aria-hidden="true">
                ·
              </span>
              <span className="hidden xl:inline font-mono text-[11px] text-[var(--ss-ink-subtle)]">
                Fictional demo data
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <SearchInput
              value={searchQuery}
              onChange={onChangeSearchQuery}
              placeholder="Search themes, insights..."
              ariaLabel="Search themes, insights, and directions"
              className="hidden md:block w-[195px]"
            />
            {renderEditionToggle()}
            <button
              type="button"
              onClick={() => setAiPanelOpen((v) => !v)}
              aria-expanded={aiPanelOpen}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                aiPanelOpen
                  ? "border-[var(--ss-accent)] bg-[var(--ss-accent-soft)] text-[var(--ss-accent)]"
                  : "border-[var(--ss-border-strong)] bg-[var(--ss-surface)] text-[var(--ss-ink)] hover:border-[var(--ss-accent)]"
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Shift AI</span>
            </button>
            {renderPrimaryAction()}
          </div>
        </header>

        <main className="print-shell mx-auto w-full max-w-[1220px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>

      {/* V2 Slide-over Shift AI Copilot */}
      <AnimatePresence>
        {aiPanelOpen && (
          <div className="no-print fixed inset-0 z-50 flex justify-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setAiPanelOpen(false)}
              className="absolute inset-0 bg-black/35"
            />
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              className="relative h-full w-[360px] max-w-[92vw] shadow-2xl"
            >
              <ShiftAiPanel
                insights={insights}
                selectedSegment={selectedSegment}
                selectedOpportunityId={selectedOpportunityId}
                onJumpToInsight={(id) => {
                  setAiPanelOpen(false);
                  onJumpToInsight(id);
                }}
                onNavigate={(s) => {
                  setAiPanelOpen(false);
                  onNavigate(s);
                }}
                onLogAiQuery={onLogAiQuery}
                onClose={() => setAiPanelOpen(false)}
              />
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
