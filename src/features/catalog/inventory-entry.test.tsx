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
    "/inventory/card/base1-4?category=Pokemon&type=Fire",
    "/cards/card/base1-4?category=Pokemon&type=Fire",
  ],
  ["/inventory/card/exu-%253F", "/cards/card/exu-%253F"],
])(
  "old Inventory catalog URL %s redirects to All Cards without changing its id or filters",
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
