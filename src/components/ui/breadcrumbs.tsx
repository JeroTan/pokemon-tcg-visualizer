import { CaretLeft, CaretRight } from "@phosphor-icons/react";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

/** One crumb in a breadcrumb trail. Omit `to` to render plain text. */
export interface BreadcrumbItem {
  label: string;
  /** Route to link to; omit for plain-text crumbs. */
  to?: string;
}

/** Target for the mobile-only back link (defaults to the parent crumb). */
export interface BreadcrumbBack {
  label: string;
  to: string;
}

export interface BreadcrumbsProps {
  /** Ordered trail, root first. The last item is the current page. */
  items: readonly BreadcrumbItem[];
  /** Override the mobile-only "‹ {parent}" back link. */
  mobileBack?: BreadcrumbBack;
  className?: string;
}

/**
 * Breadcrumb trail (DESIGN.md §5): `nav aria-label="Breadcrumb"` with an `ol`,
 * `CaretRight` separators (aria-hidden), the last item `aria-current="page"`,
 * long labels truncated with an ellipsis and full text in `title`. On mobile
 * only a "‹ {parent}" back link is shown.
 */
export function Breadcrumbs({
  items,
  mobileBack,
  className,
}: BreadcrumbsProps) {
  const lastIndex = items.length - 1;
  const parent = items.length >= 2 ? items[lastIndex - 1] : undefined;
  const back: BreadcrumbBack | undefined =
    mobileBack ??
    (parent?.to ? { label: parent.label, to: parent.to } : undefined);

  return (
    <nav aria-label="Breadcrumb" className={cn("label mb-6 min-w-0", className)}>
      <ol className="hidden min-w-0 items-center gap-3 md:flex">
        {items.map((item, index) => {
          const isLast = index === lastIndex;
          return (
            <li
              key={`${item.label}-${index}`}
              className={
                index === 0 ? "shrink-0" : "flex min-w-0 items-center gap-3"
              }
            >
              {index > 0 && (
                <CaretRight size={20} aria-hidden="true" className="shrink-0" />
              )}
              {isLast ? (
                <span
                  aria-current="page"
                  title={item.label}
                  className="truncate"
                >
                  {item.label}
                </span>
              ) : item.to ? (
                <Link
                  to={item.to}
                  title={item.label}
                  className="inline-flex min-h-11 min-w-0 items-center underline underline-offset-4"
                >
                  <span className="truncate">{item.label}</span>
                </Link>
              ) : (
                <span title={item.label} className="truncate">
                  {item.label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
      {back && (
        <Link
          to={back.to}
          title={back.label}
          className="inline-flex min-h-11 max-w-full items-center gap-2 underline underline-offset-4 md:hidden"
        >
          <CaretLeft size={20} aria-hidden="true" className="shrink-0" />
          <span className="truncate">{back.label}</span>
        </Link>
      )}
    </nav>
  );
}
