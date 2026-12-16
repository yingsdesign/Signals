import { useState } from "react";

interface ConceptImageProps {
  src: string;
  alt: string;
  label: string;
  title: string;
  meta: string;
  className?: string;
  imgClassName?: string;
}

export function ConceptImage({
  src,
  alt,
  label,
  title,
  meta,
  className = "aspect-[4/3] w-full",
  imgClassName = "h-full w-full object-cover",
}: ConceptImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex flex-col justify-between bg-[var(--ss-surface-muted)] p-4 text-[var(--ss-ink)] ${className}`}
        role="img"
        aria-label={alt}
      >
        <span className="font-mono text-[11px] text-[var(--ss-ink-subtle)]">{label}</span>
        <div>
          <p className="font-editorial text-lg leading-tight">{title}</p>
          <p className="mt-1 font-mono text-[10px] text-[var(--ss-ink-subtle)]">{meta}</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`overflow-hidden bg-[var(--ss-surface-muted)] ${className}`}>
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={imgClassName}
      />
    </div>
  );
}
