import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import type { Card } from "@/domain/card";
import { inventoryStore, type InventoryStore } from "./inventory-store";
import { notifyOwnershipChanged, ownedQuery } from "./inventory-queries";
import { OwnedStepper } from "./owned-stepper";

export function InventoryPanel(props: {
  profileId: string;
  card: Card;
  store?: InventoryStore;
}) {
  return (
    <InventoryPanelContent
      key={`${props.profileId}:${props.card.id}`}
      {...props}
    />
  );
}
function InventoryPanelContent({
  profileId,
  card,
  store = inventoryStore,
}: {
  profileId: string;
  card: Card;
  store?: InventoryStore;
}) {
  const client = useQueryClient();
  const ownership = useQuery(ownedQuery(profileId, card.id, store));
  const [message, setMessage] = useState("");
  const save = useMutation({
    mutationFn: (qty: number) => store.setOwned(profileId, card, qty),
    onSuccess: (_, qty) => {
      client.setQueryData(
        ownedQuery(profileId, card.id, store).queryKey,
        qty ? { profileId, cardId: card.id, qty, snapshot: card } : null,
      );
      void client.invalidateQueries({
        queryKey: ["inventory", profileId],
      });
      notifyOwnershipChanged(profileId);
      setMessage(
        qty
          ? `Saved: you own ${qty} ${qty === 1 ? "copy" : "copies"} of ${card.name}.`
          : `Removed ${card.name} from your Inventory.`,
      );
    },
  });
  return (
    <div className="panel space-y-4 bg-blue-100">
      <h3>In your Inventory</h3>
      {ownership.isError ? (
        <p role="alert">
          Your Inventory could not be opened.{" "}
          <Button type="button" onClick={() => void ownership.refetch()}>
            Try again
          </Button>
        </p>
      ) : (
        <OwnedStepper
          value={ownership.data?.qty ?? 0}
          disabled={ownership.isPending || save.isPending}
          onChange={(qty) => {
            setMessage("");
            save.mutate(qty);
          }}
        />
      )}
      {save.isError && (
        <p role="alert">Your Owned Quantity could not be saved. Try again.</p>
      )}
      <p
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="text-ink-muted"
      >
        {message}
      </p>
    </div>
  );
}
