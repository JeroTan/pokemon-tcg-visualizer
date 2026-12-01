import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, useLocation } from "react-router-dom";
import { expect, test } from "vitest";
import { CardBreadcrumbs } from "./card-breadcrumbs";

function Destination() {
  const location = useLocation();
  return (
    <output>
      {location.pathname}
      {location.search}
    </output>
  );
}

test("Card breadcrumbs expose an ordered hierarchy and keyboard navigation to its Set", async () => {
  const user = userEvent.setup();
  render(
    <MemoryRouter initialEntries={["/cards/card/base1-4"]}>
      <CardBreadcrumbs setId="base1" setName="Base Set" cardName="Charizard" />
      <Destination />
    </MemoryRouter>,
  );
  const trail = within(screen.getByRole("navigation", { name: "Breadcrumb" }));
  expect(trail.getByRole("list").tagName).toBe("OL");
  expect(trail.getAllByRole("listitem")).toHaveLength(3);
  expect(trail.getByText("Charizard")).toHaveAttribute("aria-current", "page");
  expect(trail.queryByRole("link", { name: "Charizard" })).toBeNull();
  expect(trail.getByRole("link", { name: "All Cards" })).toHaveAttribute(
    "href",
    "/cards",
  );
  const set = within(trail.getByRole("list")).getByRole("link", {
    name: "Base Set",
  });
  expect(set).toHaveAttribute("title", "Base Set");
  set.focus();
  await user.keyboard("{Enter}");
  expect(screen.getByRole("status")).toHaveTextContent("/cards?set=base1");
});

test("Card page from Inventory starts the trail at Inventory, All Cards unchanged", () => {
  render(
    <MemoryRouter initialEntries={["/cards/card/base1-4?from=inventory"]}>
      <CardBreadcrumbs setId="base1" setName="Base Set" cardName="Charizard" />
    </MemoryRouter>,
  );
  const trail = within(screen.getByRole("navigation", { name: "Breadcrumb" }));
  const roots = trail.getAllByRole("link", { name: "Inventory" });
  expect(roots).toHaveLength(2);
  roots.forEach((root) => expect(root).toHaveAttribute("href", "/inventory"));
  expect(trail.queryByRole("link", { name: "All Cards" })).toBeNull();
  // rest of the trail is unchanged
  expect(trail.getAllByRole("listitem")).toHaveLength(3);
  expect(
    within(trail.getByRole("list")).getByRole("link", { name: "Base Set" }),
  ).toHaveAttribute("href", "/cards?set=base1");
});
