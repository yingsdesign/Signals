import {
  AlertTriangle,
  Check,
  Clock,
  Cpu,
  FileSearch,
  HelpCircle,
  PenLine,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { motion } from "motion/react";
import type { AiResponseSource, ConfidenceTier, InsightProvenance, InsightStatus } from "../types";

export function InsightStatusBadge({ status }: { status: InsightStatus }) {
  if (status === "approved") {
    return (
      <span className="inline-flex items-center gap-1.5 border border-[var(--ss-good-border)] bg-[var(--ss-good-bg)] text-[var(--ss-good-text)] px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap shrink-0 rounded-md">
        <Check className="h-3 w-3 shrink-0" strokeWidth={2} aria-hidden="true" />
        <span>Approved</span>
      </span>
    );
  }
  if (status === "challenged") {
    return (
      <span className="inline-flex items-center gap-1.5 border border-[var(--ss-warn-border)] bg-[var(--ss-warn-bg)] text-[var(--ss-warn-text)] px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap shrink-0 rounded-md">
        <AlertTriangle className="h-3 w-3 shrink-0" strokeWidth={2} aria-hidden="true" />
        <span>Challenged</span>
      </span>
    );
  }
  if (status === "evidence_requested") {
    return (
      <span className="inline-flex items-center gap-1.5 border border-[var(--ss-info-border)] bg-[var(--ss-info-bg)] text-[var(--ss-info-text)] px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap shrink-0 rounded-md">
        <FileSearch className="h-3 w-3 shrink-0" strokeWidth={2} aria-hidden="true" />
        <span>Evidence requested</span>
      </span>
    );
  }
  if (status === "needs_validation") {
    return (
      <span className="inline-flex items-center gap-1.5 border border-[var(--ss-warn-border)] bg-[var(--ss-warn-bg)] text-[var(--ss-warn-text)] px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap shrink-0 rounded-md">
        <HelpCircle className="h-3 w-3 shrink-0" strokeWidth={2} aria-hidden="true" />
        <span>Needs validation</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 border border-[var(--ss-border-strong)] bg-[var(--ss-surface-muted)] text-[var(--ss-ink-muted)] px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap shrink-0 rounded-md">
      <Clock className="h-3 w-3 shrink-0" strokeWidth={2} aria-hidden="true" />
      <span>Pending review</span>
    </span>
  );
}

const PROVENANCE_CONFIG: Record<
  InsightProvenance,
  { label: string; tone: string; icon: typeof Cpu }
> = {
  ai_generated: {
    label: "AI-proposed draft",
    tone: "text-[var(--ss-ink-muted)]",
    icon: Cpu,
  },
  human_edited: {
    label: "Human-edited",
    tone: "text-[var(--ss-ink)]",
    icon: PenLine,
  },
  human_approved: {
    label: "Human-verified",
    tone: "text-[var(--ss-good-text)]",
    icon: UserCheck,
  },
};

export function ProvenanceLabel({ provenance }: { provenance: InsightProvenance }) {
  const cfg = PROVENANCE_CONFIG[provenance];
  const Icon = cfg.icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap shrink-0 ${cfg.tone}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
      <span>{cfg.label}</span>
    </span>
  );
}

const CONFIDENCE_BARS: Record<ConfidenceTier, { filled: number; colorClass: string }> = {
  "Strong directional signal": { filled: 3, colorClass: "bg-[var(--ss-accent)]" },
  "Moderate polarized signal": { filled: 2, colorClass: "bg-[var(--ss-secondary)]" },
  "Emerging hypothesis": { filled: 1, colorClass: "bg-[var(--ss-warn-text)]" },
};

export function ConfidenceMeter({
  tier,
  compact = false,
}: {
  tier: ConfidenceTier;
  compact?: boolean;
}) {
  const cfg = CONFIDENCE_BARS[tier];
  return (
    <div className="inline-flex items-center gap-2.5" aria-label={`Confidence: ${tier}`}>
      <div className="flex items-center gap-1" aria-hidden="true">
        {[1, 2, 3].map((step) => (
          <span
            key={step}
            className={`h-2 w-4 rounded-sm transition-colors ${
              step <= cfg.filled ? cfg.colorClass : "bg-[var(--ss-border-strong)]/60"
            }`}
          />
        ))}
      </div>
      <span className={`font-medium text-[var(--ss-ink)] ${compact ? "text-xs" : "text-[13px]"}`}>
        {tier}
      </span>
    </div>
  );
}

export function AiSourceNotice({
  source,
  notice,
  onRetry,
}: {
  source: AiResponseSource;
  notice?: string;
  onRetry?: () => void;
}) {
  if (source === "live") {
    return (
      <div className="flex items-center gap-2 text-xs text-[var(--ss-good-text)]">
        <ShieldCheck className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
        <span>Generated via live Gemini synthesis on fictional demo data.</span>
      </div>
    );
  }
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--ss-border)] pt-2.5 text-xs text-[var(--ss-ink-muted)]">
      <span className="inline-flex items-center gap-1.5">
        <Cpu className="h-3.5 w-3.5 shrink-0 text-[var(--ss-warn-text)]" strokeWidth={1.75} aria-hidden="true" />
        <span>
          <strong className="font-medium text-[var(--ss-ink)]">Local demo fallback.</strong>{" "}
          {notice ?? "Showing deterministic local analysis while live Gemini is unavailable."}
        </span>
      </span>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="text-xs font-medium text-[var(--ss-ink)] underline underline-offset-4 hover:opacity-80 whitespace-nowrap shrink-0 cursor-pointer"
        >
          Retry live
        </button>
      )}
    </div>
  );
}

export function SynthesisProgress({ label }: { label: string }) {
  return (
    <div
      className="border border-[var(--ss-border)] bg-[var(--ss-surface-muted)] p-4 rounded-[var(--ss-radius-sm)]"
      role="status"
      aria-live="polite"
    >
      <div className="flex items-center justify-between gap-4 text-xs text-[var(--ss-ink-muted)] mb-2.5">
        <span className="font-medium text-[var(--ss-ink)]">{label}</span>
        <span className="font-mono text-[11px] text-[var(--ss-ink-subtle)]">Structuring evidence</span>
      </div>
      <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-[var(--ss-border)]">
        <motion.div
          className="absolute inset-0 origin-left rounded-full bg-[var(--ss-accent)]"
          initial={{ scaleX: 0.08 }}
          animate={{ scaleX: [0.08, 0.52, 0.84, 0.94] }}
          transition={{ duration: 1.8, ease: [0.16, 1, 0.3, 1], repeat: Infinity }}
        />
      </div>
    </div>
  );
}
