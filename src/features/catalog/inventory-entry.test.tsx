import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { expect, test } from "vitest";
import { InventoryEntry } from "./inventory-entry";

function Destination() {
  const location = useLocation();
  return (
    <output>
      {location.pathname}
      {location.search}
    </output>
  );
}

test.each([
  [
    "/inventory?name=Boss%27s+Orders&type=Fire&type=Water&set=base1",
    "/cards?name=Boss%27s+Orders&type=Fire&type=Water&set=base1",
  ],
  [
    "/inventory/card/exu-%253F?category=Pokemon&type=Psychic",
    "/cards/card/exu-%253F?category=Pokemon&type=Psychic",
  ],
])(
  "old catalog URL %s redirects without changing its id or filters",
  async (oldUrl, newUrl) => {
    render(
      <MemoryRouter initialEntries={[oldUrl]}>
        <Routes>
          <Route path="/inventory/*" element={<InventoryEntry />} />
          <Route path="/cards/*" element={<Destination />} />
        </Routes>
      </MemoryRouter>,
    );
    expect(await screen.findByRole("status")).toHaveTextContent(newUrl);
  },
);

test("Inventory without catalog filters shows the owned Cards placeholder", () => {
  render(
    <MemoryRouter initialEntries={["/inventory"]}>
      <InventoryEntry />
    </MemoryRouter>,
  );
  expect(
    screen.getByRole("heading", { name: "Inventory is coming" }),
  ).toBeVisible();
});
