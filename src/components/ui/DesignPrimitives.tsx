import type { ButtonHTMLAttributes, ReactNode } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, Search, X } from "lucide-react";

type ButtonVariant = "primary" | "secondary" | "ghost" | "warn";
type ButtonSize = "sm" | "md";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  children: ReactNode;
}

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary:
    "bg-[var(--ss-accent)] text-[var(--ss-accent-ink)] border border-transparent hover:bg-[var(--ss-accent-hover)]",
  secondary:
    "bg-[var(--ss-surface)] text-[var(--ss-ink)] border border-[var(--ss-border-strong)] hover:border-[var(--ss-accent)]",
  ghost:
    "bg-transparent text-[var(--ss-ink-muted)] border border-transparent hover:bg-[var(--ss-surface-muted)] hover:text-[var(--ss-ink)]",
  warn:
    "bg-[var(--ss-warn-bg)] text-[var(--ss-warn-text)] border border-[var(--ss-warn-border)] hover:brightness-105",
};

const BUTTON_SIZES: Record<ButtonSize, string> = {
  sm: "px-3 py-1.5 text-xs rounded-[var(--ss-radius-sm)]",
  md: "px-4 py-2 text-xs rounded-[var(--ss-radius-sm)]",
};

export function Button({
  variant = "secondary",
  size = "md",
  className = "",
  type = "button",
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-1.5 font-medium transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer ${BUTTON_VARIANTS[variant]} ${BUTTON_SIZES[size]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

export function Card({
  elevated = true,
  className = "",
  children,
}: {
  elevated?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={`${elevated ? "edition-card" : "edition-card-flat"} ${className}`}>
      {children}
    </div>
  );
}

export function SectionHeader({
  eyebrow,
  title,
  description,
  actions,
  rightSlot,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  actions?: ReactNode;
  rightSlot?: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-5 border-b border-[var(--ss-border)] pb-7 lg:flex-row lg:items-end lg:justify-between">
      <div className="max-w-2xl">
        <p className="text-xs font-medium text-[var(--ss-ink-subtle)]">{eyebrow}</p>
        <h1 className="font-editorial mt-2 text-[clamp(1.85rem,3.4vw,2.85rem)] font-normal leading-[1.08] tracking-[-0.02em] text-[var(--ss-ink)]">
          {title}
        </h1>
        {description && (
          <p className="mt-2.5 max-w-[64ch] text-[15px] leading-relaxed text-[var(--ss-ink-muted)]">
            {description}
          </p>
        )}
      </div>
      {(actions || rightSlot) && (
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {rightSlot}
          {actions}
        </div>
      )}
    </section>
  );
}

export interface FilterOption<T extends string> {
  id: T;
  label: string;
  count?: number;
}

export function FilterBar<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
}: {
  options: readonly FilterOption<T>[];
  value: T;
  onChange: (next: T) => void;
  ariaLabel: string;
}) {
  return (
    <div
      className="inline-flex flex-wrap items-center gap-1 border border-[var(--ss-border)] bg-[var(--ss-surface)] p-1 rounded-[var(--ss-radius-sm)]"
      role="tablist"
      aria-label={ariaLabel}
    >
      {options.map((opt) => {
        const active = opt.id === value;
        return (
          <button
            key={opt.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.id)}
            className={`px-3 py-1.5 text-xs font-medium transition-colors rounded-lg whitespace-nowrap cursor-pointer ${
              active
                ? "bg-[var(--ss-accent)] text-[var(--ss-accent-ink)]"
                : "text-[var(--ss-ink-muted)] hover:text-[var(--ss-ink)]"
            }`}
          >
            {opt.label}
            {typeof opt.count === "number" ? ` (${opt.count})` : ""}
          </button>
        );
      })}
    </div>
  );
}

export function SearchInput({
  value,
  onChange,
  placeholder = "Search…",
  ariaLabel = "Search workspace",
  className = "",
}: {
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  ariaLabel?: string;
  className?: string;
}) {
  return (
    <div className={`relative ${className}`}>
      <Search
        className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ss-ink-subtle)]"
        aria-hidden="true"
      />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel}
        className="edition-input w-full py-1.5 pl-8 pr-7 text-xs"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Clear search"
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-[var(--ss-ink-subtle)] hover:text-[var(--ss-ink)] cursor-pointer"
        >
          <X className="h-3 w-3" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="edition-card px-6 py-10 text-center">
      <p className="font-editorial text-xl text-[var(--ss-ink)]">{title}</p>
      <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-[var(--ss-ink-subtle)]">
        {description}
      </p>
      {actionLabel && onAction && (
        <Button variant="primary" size="md" onClick={onAction} className="mt-4">
          {actionLabel}
        </Button>
      )}
    </div>
  );
}

export function SortButton({
  label,
  active,
  direction,
  onClick,
  align = "left",
}: {
  label: string;
  active: boolean;
  direction: "asc" | "desc";
  onClick: () => void;
  align?: "left" | "right" | "center";
}) {
  const Icon = !active ? ArrowUpDown : direction === "asc" ? ArrowUp : ArrowDown;
  const alignClass =
    align === "right" ? "justify-end" : align === "center" ? "justify-center" : "justify-start";

  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex w-full items-center gap-1 font-medium transition-colors cursor-pointer ${alignClass} ${
        active ? "text-[var(--ss-accent)]" : "text-[var(--ss-ink-subtle)] hover:text-[var(--ss-ink)]"
      }`}
    >
      <span>{label}</span>
      <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
    </button>
  );
}
