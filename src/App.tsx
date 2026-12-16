import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import type {
  ActivityLogEntry,
  OpportunityDirection,
  ScreenId,
  SegmentId,
  VisualEdition,
  WorkspaceState,
} from "./types";
import {
  formatCurrentTimestamp,
  INITIAL_ACTIVITY_LOG,
  INITIAL_INSIGHTS,
  INITIAL_NEXT_STEPS,
  OPPORTUNITIES,
  SEGMENT_MAP,
} from "./data/researchData";
import { AppShell } from "./components/AppShell";
import { OverviewScreen } from "./components/OverviewScreen";
import { InsightEngineScreen } from "./components/InsightEngineScreen";
import { HumanReviewScreen } from "./components/HumanReviewScreen";
import { OpportunitiesScreen } from "./components/OpportunitiesScreen";
import { DecisionSummaryScreen } from "./components/DecisionSummaryScreen";
import { DesignSystemLabScreen } from "./components/DesignSystemLabScreen";

const STORAGE_KEY = "signal-shift-workspace-v1";
const EDITION_KEY = "signal-shift-edition-v1";

function createInitialState(): WorkspaceState {
  return {
    insights: INITIAL_INSIGHTS.map((ins) => ({ ...ins, editHistory: [] })),
    activityLog: [...INITIAL_ACTIVITY_LOG],
    selectedOpportunityId: null,
    decisionRationale: "",
    nextSteps: INITIAL_NEXT_STEPS.map((s) => ({ ...s })),
  };
}

function loadWorkspaceState(): WorkspaceState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as Partial<WorkspaceState>;
    if (!Array.isArray(parsed.insights) || parsed.insights.length === 0) {
      return createInitialState();
    }
    const baseById = Object.fromEntries(INITIAL_INSIGHTS.map((ins) => [ins.id, ins]));
    const hydratedInsights = parsed.insights.map((ins) => {
      const base = baseById[ins.id];
      if (!base) return ins;
      return {
        ...base,
        ...ins,
        limitations: ins.limitations ?? base.limitations,
        recommendedValidation: ins.recommendedValidation ?? base.recommendedValidation,
        editHistory: Array.isArray(ins.editHistory) ? ins.editHistory : [],
      };
    });
    return {
      insights: hydratedInsights,
      activityLog: Array.isArray(parsed.activityLog) ? parsed.activityLog : [...INITIAL_ACTIVITY_LOG],
      selectedOpportunityId: parsed.selectedOpportunityId ?? null,
      decisionRationale: typeof parsed.decisionRationale === "string" ? parsed.decisionRationale : "",
      nextSteps: Array.isArray(parsed.nextSteps) ? parsed.nextSteps : INITIAL_NEXT_STEPS.map((s) => ({ ...s })),
    };
  } catch {
    return createInitialState();
  }
}

function parseEditionFromLocation(): VisualEdition | null {
  try {
    const path = window.location.pathname.toLowerCase().replace(/\/+$/, "");
    if (path === "/v1" || path.endsWith("/v1")) return "v1";
    if (path === "/v2" || path.endsWith("/v2")) return "v2";

    const params = new URLSearchParams(window.location.search);
    const vParam = params.get("v")?.toLowerCase();
    if (vParam === "1" || vParam === "v1") return "v1";
    if (vParam === "2" || vParam === "v2") return "v2";

    const edParam = params.get("edition")?.toLowerCase();
    if (edParam === "v1" || edParam === "c") return "v1";
    if (edParam === "v2" || edParam === "d") return "v2";
  } catch {
    // Ignore
  }
  return null;
}

function loadInitialEdition(): VisualEdition {
  const fromUrl = parseEditionFromLocation();
  if (fromUrl) return fromUrl;
  try {
    const saved = window.localStorage.getItem(EDITION_KEY);
    if (saved === "v1" || saved === "c") return "v1";
    if (saved === "v2" || saved === "d") return "v2";
  } catch {
    // Ignore
  }
  return "v1";
}

function makeActivity(
  actor: ActivityLogEntry["actor"],
  kind: ActivityLogEntry["kind"],
  title: string,
  detail: string,
  insightId?: string
): ActivityLogEntry {
  return {
    id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: formatCurrentTimestamp(),
    actor,
    kind,
    title,
    detail,
    insightId,
  };
}

const DEFAULT_RATIONALES: Record<OpportunityDirection["id"], string> = {
  lighter:
    "Strongest alignment with Performance runners (78% weight priority) and faster Everyday runners. Advancing to validate whether zoned heel rubber withstands 300+ miles without compromising step-in confidence.",
  performance:
    "Directly addresses Everyday cushioning (81%) and durability (76%) expectations while giving Performance buyers visible engineering proof. Advancing to test $165–$175 price elasticity and monochrome colorway lift.",
  technical:
    "Bridges the two largest complementary cohorts—Everyday runners (32.6%) and Style-conscious consumers (20.9%)—inside their $140–$160 median WTP window. Advancing to verify whether concealed technical storytelling holds credibility in blind wear testing.",
};

export function App() {
  const [edition, setEdition] = useState<VisualEdition>(loadInitialEdition);
  const [workspace, setWorkspace] = useState<WorkspaceState>(loadWorkspaceState);
  const [activeScreen, setActiveScreen] = useState<ScreenId>("overview");
  const [selectedSegment, setSelectedSegment] = useState<SegmentId | "all">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [focusedEngineInsightId, setFocusedEngineInsightId] = useState<string | null>(null);
  const [reviewFocusTarget, setReviewFocusTarget] = useState<{
    insightId: string;
    mode?: "challenge" | "edit";
  } | null>(null);
  const [lastUndoSnapshot, setLastUndoSnapshot] = useState<{
    label: string;
    previousState: WorkspaceState;
  } | null>(null);

  useEffect(() => {
    document.documentElement.setAttribute("data-edition", edition);
    try {
      window.localStorage.setItem(EDITION_KEY, edition);
      const targetPath = `/${edition}`;
      const currentPath = window.location.pathname.toLowerCase().replace(/\/+$/, "") || "/";
      if (currentPath !== targetPath) {
        window.history.replaceState({ edition }, "", targetPath);
      }
    } catch {
      // Ignore
    }
  }, [edition]);

  useEffect(() => {
    const onPopState = () => {
      const fromUrl = parseEditionFromLocation();
      if (fromUrl) setEdition(fromUrl);
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const handleChangeEdition = useCallback((next: VisualEdition) => {
    setEdition(next);
    try {
      const targetPath = `/${next}`;
      if (window.location.pathname !== targetPath) {
        window.history.pushState({ edition: next }, "", targetPath);
      }
    } catch {
      // Ignore
    }
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(workspace));
    } catch {
      // Ignore storage quota issues.
    }
  }, [workspace]);

  const handleNavigate = useCallback((screen: ScreenId) => {
    setActiveScreen(screen);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const handleJumpToInsight = useCallback((insightId: string) => {
    setFocusedEngineInsightId(insightId);
    setActiveScreen("insights");
  }, []);

  const handleOpenInReview = useCallback((insightId: string, mode?: "challenge" | "edit") => {
    setReviewFocusTarget({ insightId, mode });
    setActiveScreen("review");
  }, []);

  const handleApproveInsight = useCallback((insightId: string) => {
    const ts = formatCurrentTimestamp();
    setWorkspace((prev) => {
      const target = prev.insights.find((i) => i.id === insightId);
      if (!target) return prev;
      setLastUndoSnapshot({ label: `Approved ${target.code}`, previousState: prev });
      return {
        ...prev,
        insights: prev.insights.map((i) =>
          i.id === insightId
            ? { ...i, status: "approved", provenance: "human_approved", lastUpdatedAt: ts }
            : i
        ),
        activityLog: [
          makeActivity(
            "Human reviewer",
            "approved",
            `Approved insight: ${target.code}`,
            `Marked "${target.title}" as human-verified for opportunity mapping.`,
            insightId
          ),
          ...prev.activityLog,
        ],
      };
    });
  }, []);

  const handleReopenInsight = useCallback((insightId: string) => {
    const ts = formatCurrentTimestamp();
    setWorkspace((prev) => {
      const target = prev.insights.find((i) => i.id === insightId);
      if (!target) return prev;
      setLastUndoSnapshot({ label: `Reopened ${target.code}`, previousState: prev });
      const wasEdited =
        target.title !== target.originalTitle ||
        target.explanation !== target.originalExplanation;
      return {
        ...prev,
        insights: prev.insights.map((i) =>
          i.id === insightId
            ? {
                ...i,
                status: "pending",
                provenance: wasEdited ? "human_edited" : "ai_generated",
                lastUpdatedAt: ts,
              }
            : i
        ),
        activityLog: [
          makeActivity(
            "Human reviewer",
            "reviewed",
            `Reopened review: ${target.code}`,
            `Returned "${target.title}" to pending review queue.`,
            insightId
          ),
          ...prev.activityLog,
        ],
      };
    });
  }, []);

  const handleEditInsight = useCallback(
    (insightId: string, title: string, explanation: string, note?: string) => {
      const ts = formatCurrentTimestamp();
      setWorkspace((prev) => {
        const target = prev.insights.find((i) => i.id === insightId);
        if (!target) return prev;
        setLastUndoSnapshot({ label: `Edited ${target.code}`, previousState: prev });
        return {
          ...prev,
          insights: prev.insights.map((i) =>
            i.id === insightId
              ? {
                  ...i,
                  title,
                  explanation,
                  provenance: "human_edited",
                  status: i.status === "pending" ? "pending" : i.status,
                  editHistory: [
                    {
                      previousTitle: i.title,
                      previousExplanation: i.explanation,
                      editedAt: ts,
                      note,
                    },
                    ...i.editHistory,
                  ],
                  lastUpdatedAt: ts,
                }
              : i
          ),
          activityLog: [
            makeActivity(
              "Human reviewer",
              "edited",
              `Edited interpretation: ${target.code}`,
              note
                ? `Updated to "${title}". Note: ${note}`
                : `Updated title/explanation to "${title}". Original AI draft retained.`,
              insightId
            ),
            ...prev.activityLog,
          ],
        };
      });
    },
    []
  );

  const handleRestoreOriginal = useCallback((insightId: string) => {
    const ts = formatCurrentTimestamp();
    setWorkspace((prev) => {
      const target = prev.insights.find((i) => i.id === insightId);
      if (!target) return prev;
      setLastUndoSnapshot({ label: `Restored original AI draft for ${target.code}`, previousState: prev });
      return {
        ...prev,
        insights: prev.insights.map((i) =>
          i.id === insightId
            ? {
                ...i,
                title: i.originalTitle,
                explanation: i.originalExplanation,
                provenance: i.status === "approved" ? "human_approved" : "ai_generated",
                lastUpdatedAt: ts,
              }
            : i
        ),
        activityLog: [
          makeActivity(
            "Human reviewer",
            "edited",
            `Restored original AI draft: ${target.code}`,
            `Reverted wording back to "${target.originalTitle}".`,
            insightId
          ),
          ...prev.activityLog,
        ],
      };
    });
  }, []);

  const handleChallengeInsight = useCallback(
    (
      insightId: string,
      challenge: {
        assumption: string;
        missingEvidence: string;
        contradictingSegment: SegmentId | "multiple";
      }
    ) => {
      const ts = formatCurrentTimestamp();
      setWorkspace((prev) => {
        const target = prev.insights.find((i) => i.id === insightId);
        if (!target) return prev;
        setLastUndoSnapshot({ label: `Challenged ${target.code}`, previousState: prev });
        const segName =
          challenge.contradictingSegment === "multiple"
            ? "multiple segments"
            : SEGMENT_MAP[challenge.contradictingSegment].shortName;
        return {
          ...prev,
          insights: prev.insights.map((i) =>
            i.id === insightId
              ? {
                  ...i,
                  status: "challenged",
                  challenge: { ...challenge, submittedAt: ts },
                  lastUpdatedAt: ts,
                }
              : i
          ),
          activityLog: [
            makeActivity(
              "Human reviewer",
              "challenged",
              `Challenged assumption: ${target.code}`,
              `Flagged assumption regarding ${segName}: "${challenge.assumption}"`,
              insightId
            ),
            ...prev.activityLog,
          ],
        };
      });
    },
    []
  );

  const handleFlagUncertainty = useCallback((insightId: string, reason: string) => {
    const ts = formatCurrentTimestamp();
    setWorkspace((prev) => {
      const target = prev.insights.find((i) => i.id === insightId);
      if (!target) return prev;
      setLastUndoSnapshot({ label: `Flagged ${target.code} for validation`, previousState: prev });
      return {
        ...prev,
        insights: prev.insights.map((i) =>
          i.id === insightId
            ? { ...i, status: "needs_validation", flagReason: reason, lastUpdatedAt: ts }
            : i
        ),
        activityLog: [
          makeActivity(
            "Human reviewer",
            "flagged",
            `Flagged for validation: ${target.code}`,
            reason,
            insightId
          ),
          ...prev.activityLog,
        ],
      };
    });
  }, []);

  const handleRequestEvidence = useCallback(
    (
      insightId: string,
      req: { topic: string; method: string; ownerSegment: SegmentId | "multiple" }
    ) => {
      const ts = formatCurrentTimestamp();
      setWorkspace((prev) => {
        const target = prev.insights.find((i) => i.id === insightId);
        if (!target) return prev;
        setLastUndoSnapshot({ label: `Requested evidence for ${target.code}`, previousState: prev });
        const segName =
          req.ownerSegment === "multiple"
            ? "cross-segment"
            : SEGMENT_MAP[req.ownerSegment].shortName;
        return {
          ...prev,
          insights: prev.insights.map((i) =>
            i.id === insightId
              ? {
                  ...i,
                  status: "evidence_requested",
                  evidenceRequest: { ...req, requestedAt: ts },
                  lastUpdatedAt: ts,
                }
              : i
          ),
          activityLog: [
            makeActivity(
              "Human reviewer",
              "evidence_requested",
              `Requested evidence: ${target.code}`,
              `${req.method} (${segName}): "${req.topic}"`,
              insightId
            ),
            ...prev.activityLog,
          ],
        };
      });
    },
    []
  );

  const handleUndoLastAction = useCallback(() => {
    if (!lastUndoSnapshot) return;
    setWorkspace(lastUndoSnapshot.previousState);
    setLastUndoSnapshot(null);
  }, [lastUndoSnapshot]);

  const handleSelectOpportunity = useCallback((id: OpportunityDirection["id"]) => {
    setWorkspace((prev) => {
      if (prev.selectedOpportunityId === id) return prev;
      const opp = OPPORTUNITIES.find((o) => o.id === id);
      if (!opp) return prev;
      setLastUndoSnapshot({ label: `Selected Direction ${opp.letter}`, previousState: prev });
      const shouldSeedRationale =
        !prev.decisionRationale.trim() ||
        Object.values(DEFAULT_RATIONALES).includes(prev.decisionRationale);
      return {
        ...prev,
        selectedOpportunityId: id,
        decisionRationale: shouldSeedRationale ? DEFAULT_RATIONALES[id] : prev.decisionRationale,
        activityLog: [
          makeActivity(
            "Human reviewer",
            "selected",
            `Recommended Direction ${opp.letter}: ${opp.title}`,
            "Marked as recommended for further consumer and wear-trial validation."
          ),
          ...prev.activityLog,
        ],
      };
    });
  }, []);

  const handleChangeRationale = useCallback((value: string) => {
    setWorkspace((prev) => ({ ...prev, decisionRationale: value }));
  }, []);

  const handleToggleStep = useCallback((stepId: string) => {
    setWorkspace((prev) => ({
      ...prev,
      nextSteps: prev.nextSteps.map((s) =>
        s.id === stepId ? { ...s, completed: !s.completed } : s
      ),
    }));
  }, []);

  const handleLogAiQuery = useCallback((title: string, detail: string, insightId?: string) => {
    setWorkspace((prev) => ({
      ...prev,
      activityLog: [makeActivity("AI synthesis", "ai_query", title, detail, insightId), ...prev.activityLog],
    }));
  }, []);

  const handleResetWorkspace = useCallback(() => {
    const fresh = createInitialState();
    setWorkspace(fresh);
    setLastUndoSnapshot(null);
    setSelectedSegment("all");
    setSearchQuery("");
    setFocusedEngineInsightId(null);
    setReviewFocusTarget(null);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
  }, []);

  const handlePrintReport = useCallback(() => {
    if (activeScreen !== "summary") {
      setActiveScreen("summary");
      window.setTimeout(() => window.print(), 250);
    } else {
      window.print();
    }
  }, [activeScreen]);

  const pendingCount = workspace.insights.filter((i) => i.status === "pending").length;
  const approvedCount = workspace.insights.filter((i) => i.status === "approved").length;
  const attentionCount = workspace.insights.filter(
    (i) =>
      i.status === "needs_validation" ||
      i.status === "challenged" ||
      i.status === "evidence_requested"
  ).length;
  const selectedOpp = OPPORTUNITIES.find((o) => o.id === workspace.selectedOpportunityId) ?? null;

  return (
    <MotionConfig reducedMotion="user">
      <AppShell
        edition={edition}
        onChangeEdition={handleChangeEdition}
        activeScreen={activeScreen}
        onNavigate={handleNavigate}
        searchQuery={searchQuery}
        onChangeSearchQuery={setSearchQuery}
        pendingCount={pendingCount}
        attentionCount={attentionCount}
        approvedCount={approvedCount}
        totalInsights={workspace.insights.length}
        selectedDirectionLabel={selectedOpp ? `${selectedOpp.letter}. ${selectedOpp.title}` : null}
        selectedOpportunityId={workspace.selectedOpportunityId}
        insights={workspace.insights}
        selectedSegment={selectedSegment}
        onJumpToInsight={handleJumpToInsight}
        onLogAiQuery={handleLogAiQuery}
        onResetWorkspace={handleResetWorkspace}
        onPrintReport={handlePrintReport}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={`${edition}-${activeScreen}`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          >
            {activeScreen === "overview" && (
              <OverviewScreen
                edition={edition}
                selectedSegment={selectedSegment}
                onSelectSegment={setSelectedSegment}
                searchQuery={searchQuery}
                onClearSearch={() => setSearchQuery("")}
                insights={workspace.insights}
                activityLog={workspace.activityLog}
                selectedOpportunityId={workspace.selectedOpportunityId}
                onNavigate={handleNavigate}
                onJumpToInsight={handleJumpToInsight}
                onLogAiQuery={handleLogAiQuery}
              />
            )}

            {activeScreen === "insights" && (
              <InsightEngineScreen
                insights={workspace.insights}
                focusedInsightId={focusedEngineInsightId}
                onClearFocus={() => setFocusedEngineInsightId(null)}
                selectedSegment={selectedSegment}
                onSelectSegment={setSelectedSegment}
                searchQuery={searchQuery}
                onClearSearch={() => setSearchQuery("")}
                onFlagUncertainty={handleFlagUncertainty}
                onSubmitChallenge={handleChallengeInsight}
                onRequestEvidence={handleRequestEvidence}
                onEditInsight={handleEditInsight}
                onOpenInReview={handleOpenInReview}
                onNavigate={handleNavigate}
                onLogAiQuery={handleLogAiQuery}
              />
            )}

            {activeScreen === "review" && (
              <HumanReviewScreen
                insights={workspace.insights}
                activityLog={workspace.activityLog}
                searchQuery={searchQuery}
                onClearSearch={() => setSearchQuery("")}
                focusTarget={reviewFocusTarget}
                onClearFocusTarget={() => setReviewFocusTarget(null)}
                onApprove={handleApproveInsight}
                onReopen={handleReopenInsight}
                onEdit={handleEditInsight}
                onChallenge={handleChallengeInsight}
                onFlagUncertainty={handleFlagUncertainty}
                onRequestEvidence={handleRequestEvidence}
                onRestoreOriginal={handleRestoreOriginal}
                undoBanner={lastUndoSnapshot ? { label: lastUndoSnapshot.label } : null}
                onUndoLastAction={handleUndoLastAction}
                onDismissUndo={() => setLastUndoSnapshot(null)}
                onNavigate={handleNavigate}
                onLogAiQuery={handleLogAiQuery}
              />
            )}

            {activeScreen === "opportunities" && (
              <OpportunitiesScreen
                insights={workspace.insights}
                selectedOpportunityId={workspace.selectedOpportunityId}
                onSelectOpportunity={handleSelectOpportunity}
                decisionRationale={workspace.decisionRationale}
                onChangeRationale={handleChangeRationale}
                onNavigate={handleNavigate}
              />
            )}

            {activeScreen === "summary" && (
              <DecisionSummaryScreen
                insights={workspace.insights}
                selectedOpportunityId={workspace.selectedOpportunityId}
                decisionRationale={workspace.decisionRationale}
                onChangeRationale={handleChangeRationale}
                nextSteps={workspace.nextSteps}
                onToggleStep={handleToggleStep}
                activityLog={workspace.activityLog}
                onNavigate={handleNavigate}
                onPrintReport={handlePrintReport}
              />
            )}

            {activeScreen === "design-system" && (
              <DesignSystemLabScreen
                edition={edition}
                onChangeEdition={handleChangeEdition}
                onNavigate={handleNavigate}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </AppShell>
    </MotionConfig>
  );
}

export default App;
