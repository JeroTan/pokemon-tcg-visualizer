import { WarningOctagon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
export function CatalogError({
  heading = "Cards could not be loaded",
  message,
  retry,
}: {
  heading?: string;
  message: string;
  retry: () => void;
}) {
  return (
    <div role="alert" className="panel space-y-3 bg-danger-soft">
      <WarningOctagon size={32} aria-hidden="true" />
      <h2>{heading}</h2>
      <p>{message}</p>
      <Button onClick={retry}>Try again</Button>
    </div>
  );
}
