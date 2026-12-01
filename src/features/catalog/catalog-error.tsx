import { WarningOctagon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
export function CatalogError({
  message,
  retry,
}: {
  message: string;
  retry: () => void;
}) {
  return (
    <div role="alert" className="panel space-y-3 bg-danger-soft">
      <WarningOctagon size={32} aria-hidden="true" />
      <h2>Cards could not be loaded</h2>
      <p>{message}</p>
      <Button onClick={retry}>Try again</Button>
    </div>
  );
}
