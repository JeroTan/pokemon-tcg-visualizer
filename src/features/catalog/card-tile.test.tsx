import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { expect, test } from "vitest";
import { CardTile } from "./card-tile";
import { card } from "@/features/inventory/fixture";

test.each([0, 2])(
  "All Cards tile shows ownership %i through text and icon, with greying on the image only",
  (qty) => {
    const client = new QueryClient();
    client.setQueryData(["catalog", "card", card.id], card);
    render(
      <QueryClientProvider client={client}>
        <MemoryRouter>
          <CardTile
            card={card}
            search=""
            ownedQuantity={qty}
            onOpen={() => {}}
          />
        </MemoryRouter>
      </QueryClientProvider>,
    );
    expect(screen.getByRole("link")).toHaveAccessibleName(
      expect.stringContaining(qty ? "OWNED · 2" : "NOT OWNED"),
    );
    expect(screen.getByRole("link")).toHaveAccessibleName(
      expect.stringContaining(`${card.setId} ${card.number}`),
    );
    const image = screen.getByRole("img");
    const chip = screen.getByText(qty ? "OWNED · 2" : "NOT OWNED");
    expect(chip.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    if (qty) expect(image).not.toHaveClass("card-image-not-owned");
    else expect(image).toHaveClass("card-image-not-owned");
    expect(screen.getByRole("link")).not.toHaveClass("card-image-not-owned");
    expect(chip).not.toHaveClass("card-image-not-owned");
  },
);
