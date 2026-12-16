import { useState, type ReactNode } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Check,
  FileCheck2,
  GitBranch,
  Layers,
  Menu,
  Printer,
  RotateCcw,
  Search,
  Sparkles,
  UserCheck,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import type { Insight, ScreenId, SegmentId, VisualEdition } from "../types";
import { STUDY_META } from "../data/researchData";
import { ShiftAiPanel } from "./ShiftAiPanel";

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
  insights,
  selectedSegment,
  onJumpToInsight,
  onLogAiQuery,
  onResetWorkspace,
  onPrintReport,
  children,
}: AppShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [aiPanelOpen, setAiPanelOpen] = useState(true);
  const [confirmReset, setConfirmReset] = useState(false);

  const currentNav = NAV_ITEMS.find((item) => item.id === activeScreen) ?? NAV_ITEMS[0];
  const reviewedCount = totalInsights - pendingCount;

  const renderEditionToggle = () => (
    <div
      className="inline-flex items-center rounded-lg border border-[var(--ss-border)] bg-[var(--ss-surface-muted)] p-0.5 text-[11px]"
      role="group"
      aria-label="Visual edition switcher"
    >
      <button
        type="button"
        onClick={() => onChangeEdition("c")}
        aria-pressed={edition === "c"}
        className={`rounded-md px-2.5 py-1 font-medium transition-colors whitespace-nowrap cursor-pointer ${
          edition === "c"
            ? "bg-[var(--ss-accent)] text-white"
            : "text-[var(--ss-ink-muted)] hover:text-[var(--ss-ink)]"
        }`}
      >
        Version C
      </button>
      <button
        type="button"
        onClick={() => onChangeEdition("d")}
        aria-pressed={edition === "d"}
        className={`rounded-md px-2.5 py-1 font-medium transition-colors whitespace-nowrap cursor-pointer ${
          edition === "d"
            ? "bg-[var(--ss-accent)] text-white"
            : "text-[var(--ss-ink-muted)] hover:text-[var(--ss-ink)]"
        }`}
      >
        Version D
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
     VERSION C SHELL — Aligned with Image 1 (Dark top bar, sub-tabs, right Shift AI)
     ============================================================================ */
  if (edition === "c") {
    return (
      <div
        data-edition="c"
        className="edition-canvas min-h-screen flex flex-col text-[var(--ss-ink)]"
      >
        {/* Top Bar matching Image 1 */}
        <header className="no-print sticky top-0 z-40 border-b border-[var(--ss-border)] bg-[var(--ss-shell)]/95 backdrop-blur-md">
          <div className="flex h-14 items-center justify-between gap-4 px-4 sm:px-6">
            <div className="flex items-center gap-4 min-w-0">
              <button
                type="button"
                onClick={() => onNavigate("overview")}
                className="inline-flex items-center gap-2 text-sm font-bold tracking-[0.06em] text-[#F1F4FB] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[#6C6AF2] text-white">
                  <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <span>SIGNAL / SHIFT</span>
              </button>

              <div className="hidden md:flex items-center gap-2 text-xs text-[#A6AEC6] min-w-0">
                {activeScreen !== "overview" && (
                  <button
                    type="button"
                    onClick={() => onNavigate("overview")}
                    aria-label="Back to overview"
                    className="rounded p-1 hover:bg-[#191E32] hover:text-white cursor-pointer"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                  </button>
                )}
                <span className="truncate font-medium text-[#F1F4FB]">
                  {STUDY_META.projectName}
                </span>
                <span className="text-[#3C4466]">/</span>
                <span className="text-[#A6AEC6] truncate">{currentNav.label}</span>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              {renderEditionToggle()}

              <button
                type="button"
                onClick={() => onNavigate("summary")}
                className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-[#252A3F] bg-[#131726] px-3 py-1.5 text-xs font-medium text-[#A6AEC6] hover:border-[#3C4466] hover:text-white cursor-pointer"
              >
                <span>Brief</span>
              </button>

              <div className="hidden lg:flex items-center gap-2 rounded-lg border border-[#252A3F] bg-[#131726] px-2.5 py-1 text-[11px]">
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#6C6AF2] text-[10px] font-bold text-white">
                  AR
                </span>
                <span className="text-[#F1F4FB] font-medium">Alex Rivera</span>
              </div>

              <button
                type="button"
                onClick={() => setAiPanelOpen((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  aiPanelOpen
                    ? "bg-[#6C6AF2] text-white"
                    : "border border-[#252A3F] bg-[#131726] text-[#A6AEC6] hover:text-white"
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Shift AI</span>
              </button>
            </div>
          </div>

          {/* Secondary Sub-Bar matching Image 1 ("Overview ... + | Q Search | Widgets") */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#1D2235] bg-[#0B0E17] px-4 py-2 sm:px-6">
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
                        ? "bg-[#191E32] text-white border border-[#2E3552]"
                        : "text-[#8C95B4] hover:text-white"
                    }`}
                  >
                    <span className={`font-mono text-[10px] ${isActive ? "text-[#6C6AF2]" : "text-[#626A88]"}`}>
                      {item.index}
                    </span>
                    <span>{item.label}</span>
                    {item.id === "review" && attentionCount > 0 && (
                      <span className="ml-0.5 rounded-full bg-[#E6A47E]/20 px-1.5 text-[10px] font-mono text-[#E6A47E]">
                        {attentionCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="flex items-center gap-2.5 ml-auto">
              <div className="relative hidden sm:block">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#626A88]" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => onChangeSearchQuery(e.target.value)}
                  placeholder="Search themes..."
                  className="w-[175px] rounded-lg border border-[#252A3F] bg-[#131726] py-1 pl-8 pr-2.5 text-xs text-[#F1F4FB] placeholder:text-[#626A88]"
                />
              </div>
              <span className="hidden md:inline-flex items-center gap-1.5 rounded-lg border border-[#252A3F] bg-[#131726] px-2.5 py-1 font-mono text-[11px] text-[#A6AEC6] tabular-nums">
                <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#F1F4FB] text-[10px] font-bold text-[#0A0D16]">
                  {reviewedCount}
                </span>
                <span>/{totalInsights} reviewed</span>
              </span>
              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  title="Reset demo session"
                  className="rounded-lg border border-[#252A3F] bg-[#131726] p-1.5 text-[#8C95B4] hover:text-white cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              ) : (
                <div className="flex items-center gap-1.5 rounded-lg border border-[#E6A47E]/50 bg-[#191E32] px-2.5 py-1 text-[11px]">
                  <button
                    type="button"
                    onClick={() => {
                      onResetWorkspace();
                      setConfirmReset(false);
                    }}
                    className="font-semibold text-[#E6A47E] cursor-pointer"
                  >
                    Reset?
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="text-[#8C95B4] hover:text-white cursor-pointer"
                  >
                    No
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Body + Docked Right Shift AI Co-Pilot */}
        <div className="flex flex-1 min-h-0">
          <main className="print-shell min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-[1160px]">{children}</div>
          </main>

          {aiPanelOpen && (
            <div className="no-print hidden xl:block xl:w-[330px] xl:shrink-0">
              <div className="sticky top-[98px] h-[calc(100vh-98px)]">
                <ShiftAiPanel
                  insights={insights}
                  selectedSegment={selectedSegment}
                  onJumpToInsight={onJumpToInsight}
                  onNavigate={onNavigate}
                  onLogAiQuery={onLogAiQuery}
                  onClose={() => setAiPanelOpen(false)}
                />
              </div>
            </div>
          )}
        </div>

        {/* Mobile/Tablet AI Slide-over for Edition C */}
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
                className="relative h-full w-[340px] max-w-[90vw]"
              >
                <ShiftAiPanel
                  insights={insights}
                  selectedSegment={selectedSegment}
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
     VERSION D SHELL — Aligned with Image 2 (White left sidebar w/ profile & toggle)
     ============================================================================ */
  const renderVersionDSidebar = (isMobile: boolean) => (
    <div className="flex h-full flex-col justify-between bg-white px-5 py-6 text-[#1E2235]">
      <div>
        {isMobile && (
          <div className="flex justify-end mb-2">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close menu"
              className="p-1.5 text-[#5D647A] hover:text-[#1E2235] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Profile Block matching Image 2 top-left */}
        <div className="flex flex-col items-center text-center pb-5 border-b border-[#F1F3F8]">
          <div className="relative flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-[#F9D6E0] via-[#EEF2FF] to-[#DDF4FA] ring-4 ring-[#F7F8FC]">
            <span className="font-editorial text-lg font-semibold text-[#1E2235]">AR</span>
            <span className="absolute -bottom-0.5 -right-0.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-white shadow-sm ring-1 ring-[#E7EAF2] text-[10px] font-bold text-[#DF3B67]">
              ✓
            </span>
          </div>
          <p className="mt-3 text-sm font-bold text-[#1E2235]">Alex Rivera</p>
          <p className="text-[11px] text-[#8890A6]">Senior Product Designer</p>

          <div className="mt-4 grid w-full grid-cols-3 gap-1 text-center">
            <div>
              <p className="font-mono text-xs font-bold text-[#1E2235] tabular-nums">1,284</p>
              <p className="text-[10px] text-[#8890A6]">Signals</p>
            </div>
            <div>
              <p className="font-mono text-xs font-bold text-[#1E2235] tabular-nums">4</p>
              <p className="text-[10px] text-[#8890A6]">Cohorts</p>
            </div>
            <div>
              <p className="font-mono text-xs font-bold text-[#1E2235] tabular-nums">
                {reviewedCount}/{totalInsights}
              </p>
              <p className="text-[10px] text-[#8890A6]">Reviewed</p>
            </div>
          </div>
        </div>

        {/* Navigation Links matching Image 2 */}
        <div className="mt-5">
          <p className="px-2 text-xs font-bold text-[#1E2235]">SIGNAL / SHIFT</p>
          <p className="px-2 mt-0.5 text-[10px] text-[#8890A6]">{STUDY_META.projectName}</p>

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
                      ? "bg-[#FDF2F5] font-semibold text-[#DF3B67]"
                      : "font-medium text-[#8890A6] hover:bg-[#F7F8FC] hover:text-[#1E2235]"
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <span
                      className={`inline-flex h-7 w-7 items-center justify-center rounded-lg shrink-0 ${
                        isActive
                          ? "bg-[#DF3B67] text-white shadow-[0_6px_14px_rgba(223,59,103,0.28)]"
                          : "bg-[#F4F5F9] text-[#8890A6]"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                    <span className="truncate">{item.label}</span>
                  </span>
                  {isActive ? (
                    <span className="h-1.5 w-1.5 rounded-full bg-[#DF3B67] shrink-0" />
                  ) : item.id === "review" && attentionCount > 0 ? (
                    <span className="font-mono text-[10px] text-[#A14B0C]">{attentionCount}</span>
                  ) : null}
                </button>
              );
            })}
          </nav>

          {/* Edition Toggle Row matching Image 2 "Light Mode" switch */}
          <div className="mt-5 border-t border-[#F1F3F8] pt-4 px-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[#5D647A]">Light Edition D</span>
              <button
                type="button"
                role="switch"
                aria-checked={true}
                aria-label="Switch to Dark Version C"
                onClick={() => onChangeEdition("c")}
                className="relative inline-flex h-5 w-9 items-center rounded-full bg-[#DF3B67] transition-colors cursor-pointer"
              >
                <span className="inline-block h-3.5 w-3.5 translate-x-4.5 rounded-full bg-white shadow transition-transform" />
              </button>
            </div>
            <p className="mt-1 text-[10px] text-[#8890A6]">
              Toggle switch to inspect Dark Version C
            </p>
          </div>
        </div>
      </div>

      {/* Sidebar Footer */}
      <div className="border-t border-[#F1F3F8] pt-4 space-y-2.5 text-[11px]">
        <p className="text-[#5D647A] truncate">
          {selectedDirectionLabel
            ? `Selected: ${selectedDirectionLabel}`
            : `${approvedCount}/${totalInsights} insights approved`}
        </p>

        {!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex items-center gap-1.5 font-medium text-[#8890A6] hover:text-[#1E2235] cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Reset demo session</span>
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <span className="font-medium text-[#1E2235]">Reset edits?</span>
            <button
              type="button"
              onClick={() => {
                onResetWorkspace();
                setConfirmReset(false);
              }}
              className="font-semibold text-[#DF3B67] cursor-pointer"
            >
              Confirm
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="text-[#8890A6] cursor-pointer"
            >
              Cancel
            </button>
          </div>
        )}
        <p className="text-[10px] leading-relaxed text-[#8890A6]">
          Fictional demo dataset only. Independent portfolio prototype.
        </p>
      </div>
    </div>
  );

  return (
    <div data-edition="d" className="edition-canvas min-h-screen lg:flex text-[var(--ss-ink)]">
      {/* Left White Sidebar */}
      <aside className="no-print hidden lg:block lg:w-[244px] lg:shrink-0 lg:border-r lg:border-[#E7EAF2]">
        <div className="sticky top-0 h-screen overflow-y-auto">{renderVersionDSidebar(false)}</div>
      </aside>

      {/* Mobile Drawer */}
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
              className="relative h-full w-[264px] max-w-[85vw] border-r border-[#E7EAF2]"
            >
              {renderVersionDSidebar(true)}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print sticky top-0 z-30 flex h-14 items-center justify-between gap-4 border-b border-[#E7EAF2] bg-white/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#1E2235] hover:bg-[#F4F5F9] lg:hidden cursor-pointer"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-2 text-xs text-[#8890A6] min-w-0">
              <span className="font-bold text-[#1E2235] lg:hidden whitespace-nowrap">
                SIGNAL / SHIFT
              </span>
              <span className="hidden lg:inline truncate">{STUDY_META.projectName}</span>
              <span>/</span>
              <span className="font-semibold text-[#1E2235] truncate">{currentNav.label}</span>
              <span className="hidden xl:inline text-[#CFD5E4]">·</span>
              <span className="hidden xl:inline font-mono text-[11px] text-[#8890A6]">
                Fictional demo data
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {renderEditionToggle()}
            {renderPrimaryAction()}
          </div>
        </header>

        <main className="print-shell mx-auto w-full max-w-[1220px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
