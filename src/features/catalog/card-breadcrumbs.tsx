import { CaretLeft, CaretRight } from "@phosphor-icons/react";
import { Link } from "react-router-dom";

export function CardBreadcrumbs({
  setId,
  setName,
  cardName,
}: {
  setId: string;
  setName: string;
  cardName: string;
}) {
  const setUrl = `/cards?${new URLSearchParams({ set: setId })}`;
  return (
    <nav aria-label="Breadcrumb" className="label mb-6 min-w-0">
      <ol className="hidden min-w-0 items-center gap-3 md:flex">
        <li className="shrink-0">
          <Link
            to="/cards"
            className="inline-flex min-h-11 items-center underline underline-offset-4"
          >
            All Cards
          </Link>
        </li>
        <li className="flex min-w-0 items-center gap-3">
          <CaretRight size={20} aria-hidden="true" className="shrink-0" />
          <Link
            to={setUrl}
            title={setName}
            className="inline-flex min-h-11 min-w-0 items-center underline underline-offset-4"
          >
            <span className="truncate">{setName}</span>
          </Link>
        </li>
        <li className="flex min-w-0 items-center gap-3">
          <CaretRight size={20} aria-hidden="true" className="shrink-0" />
          <span aria-current="page" title={cardName} className="truncate">
            {cardName}
          </span>
        </li>
      </ol>
      <Link
        to={setUrl}
        title={setName}
        className="inline-flex min-h-11 max-w-full items-center gap-2 underline underline-offset-4 md:hidden"
      >
        <CaretLeft size={20} aria-hidden="true" className="shrink-0" />
        <span className="truncate">{setName}</span>
      </Link>
    </nav>
  );
}
