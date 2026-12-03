import Link from "next/link";

interface SectionHeaderProps {
  eyebrow: string;
  icon?: React.ReactNode;
  title: string;
  /** Rendered on the h2 so parent sections can reference it via aria-labelledby. */
  id?: string;
  seeAllHref?: string;
  seeAllLabel?: string;
  /** Shorter visible label below `sm` (e.g. "All"); the link keeps its full name. */
  seeAllShortLabel?: string;
  /** Hide the link below `sm` — for sections that repeat it as a full-width button. */
  seeAllDesktopOnly?: boolean;
  /** Custom control in the link's slot (e.g. a disclosure button). */
  action?: React.ReactNode;
}

export const SECTION_ACTION_CLASS =
  "shrink-0 whitespace-nowrap font-eyebrow text-sm font-medium tracking-[0.5px] text-ink decoration-amber decoration-2 underline-offset-4 hover:underline";

export function SectionHeader({
  eyebrow,
  icon,
  title,
  id,
  seeAllHref,
  seeAllLabel,
  seeAllShortLabel,
  seeAllDesktopOnly,
  action,
}: SectionHeaderProps) {
  return (
    <div className="flex items-end justify-between gap-4">
      <div className="flex min-w-0 flex-col gap-2.5">
        <p className="eyebrow flex items-center gap-2">
          {icon}
          {eyebrow}
        </p>
        <h2 id={id} className="display-heading">
          {title}
        </h2>
      </div>
      {action}
      {seeAllHref && seeAllLabel && (
        <Link
          href={seeAllHref}
          aria-label={seeAllShortLabel ? seeAllLabel : undefined}
          className={`${SECTION_ACTION_CLASS} ${seeAllDesktopOnly ? "hidden sm:inline" : ""}`}
        >
          {seeAllShortLabel ? (
            <>
              <span className="sm:hidden">{seeAllShortLabel}</span>
              <span className="hidden sm:inline">{seeAllLabel}</span>
            </>
          ) : (
            seeAllLabel
          )}{" "}
          <span aria-hidden="true">→</span>
        </Link>
      )}
    </div>
  );
}
