import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Eye, EyeSlash } from "@phosphor-icons/react";
import type { Card } from "@/domain/card";
import { Button } from "@/components/ui/button";
import { CardImage } from "@/features/catalog/card-tile";
import { inventoryStore, type InventoryStore } from "./inventory-store";
import { ownedQuery } from "./inventory-queries";

export function CardOwnershipImage(props: {
  profileId: string;
  card: Card;
  store?: InventoryStore;
}) {
  return (
    <OwnershipImage key={`${props.profileId}:${props.card.id}`} {...props} />
  );
}
function OwnershipImage({
  profileId,
  card,
  store = inventoryStore,
}: {
  profileId: string;
  card: Card;
  store?: InventoryStore;
}) {
  const ownership = useQuery(ownedQuery(profileId, card.id, store));
  const [colour, setColour] = useState(false);
  const owned = (ownership.data?.qty ?? 0) > 0;
  const Icon = colour ? Eye : EyeSlash;
  return (
    <div
      className="space-y-4"
      data-testid="ownership-image"
      aria-busy={ownership.isPending}
    >
      <CardImage card={card} detail notOwned={!owned && !colour} />
      {ownership.isSuccess && !owned && (
        <Button
          type="button"
          aria-pressed={colour}
          className={colour ? "bg-accent" : "bg-surface"}
          onClick={() => setColour((value) => !value)}
        >
          <Icon size={24} aria-hidden="true" />
          Show in colour
        </Button>
      )}
    </div>
  );
}
