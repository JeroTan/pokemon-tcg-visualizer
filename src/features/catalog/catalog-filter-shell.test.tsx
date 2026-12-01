import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { expect, test } from "vitest";
import { CatalogFilterShell } from "./catalog-filter-shell";

test("mobile Filters drawer close button is named 'Close filters'", async () => {
  const user = userEvent.setup();
  render(
    <MemoryRouter>
      <CatalogFilterShell
        count="0 cards"
        filters={{}}
        sets={[]}
        onChange={() => {}}
      />
    </MemoryRouter>,
  );
  const triggers = screen.getAllByRole("button", { name: "Filters" });
  await user.click(triggers[triggers.length - 1]);
  const close = await screen.findByRole("button", { name: "Close filters" });
  expect(close).toBeVisible();
  await user.click(close);
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});
