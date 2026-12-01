import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { expect, test } from "vitest";
import { Breadcrumbs } from "./breadcrumbs";

test("renders an ordered trail, hidden CaretRight separators and the last crumb as current", () => {
  render(
    <MemoryRouter>
      <Breadcrumbs
        items={[
          { label: "All Cards", to: "/cards" },
          { label: "Base Set", to: "/cards?set=base1" },
          { label: "Charizard" },
        ]}
      />
    </MemoryRouter>,
  );
  const nav = screen.getByRole("navigation", { name: "Breadcrumb" });
  const list = within(nav).getByRole("list");
  expect(list.tagName).toBe("OL");
  expect(within(list).getAllByRole("listitem")).toHaveLength(3);

  expect(within(list).getByRole("link", { name: "All Cards" })).toHaveAttribute(
    "href",
    "/cards",
  );
  expect(within(list).getByRole("link", { name: "Base Set" })).toHaveAttribute(
    "href",
    "/cards?set=base1",
  );

  const current = within(list).getByText("Charizard");
  expect(current).toHaveAttribute("aria-current", "page");
  expect(within(list).queryByRole("link", { name: "Charizard" })).toBeNull();

  // The two CaretRight separators are decorative and stay out of the a11y tree.
  const separators = list.querySelectorAll("svg");
  expect(separators).toHaveLength(2);
  separators.forEach((separator) =>
    expect(separator).toHaveAttribute("aria-hidden", "true"),
  );
});

test("truncates long labels and exposes the full text in title", () => {
  render(
    <MemoryRouter>
      <Breadcrumbs
        items={[
          { label: "All Cards", to: "/cards" },
          { label: "A very long Set name", to: "/cards?set=long" },
          { label: "A very long Card name" },
        ]}
      />
    </MemoryRouter>,
  );
  const nav = screen.getByRole("navigation", { name: "Breadcrumb" });
  const list = within(nav).getByRole("list");
  const setLink = within(list).getByRole("link", {
    name: "A very long Set name",
  });
  expect(setLink).toHaveAttribute("title", "A very long Set name");
  expect(setLink.querySelector(".truncate")).not.toBeNull();
  expect(within(list).getByText("A very long Card name")).toHaveAttribute(
    "title",
    "A very long Card name",
  );
});

test("shows only a '‹ parent' back link on mobile, targeting the parent crumb", () => {
  render(
    <MemoryRouter>
      <Breadcrumbs
        items={[
          { label: "How to", to: "/how-to" },
          { label: "Energy (Basic vs Special)" },
        ]}
      />
    </MemoryRouter>,
  );
  const nav = screen.getByRole("navigation", { name: "Breadcrumb" });
  // Desktop trail plus the mobile back link both point at the parent.
  const parents = within(nav).getAllByRole("link", { name: "How to" });
  expect(parents).toHaveLength(2);
  parents.forEach((parent) => {
    expect(parent).toHaveAttribute("href", "/how-to");
    expect(parent).toHaveAttribute("title", "How to");
  });
  // The mobile back link is the one outside the ordered list, with a CaretLeft.
  const mobile = nav.querySelector("ol + a");
  expect(mobile).not.toBeNull();
  expect(mobile).toHaveClass("md:hidden");
  expect(mobile!.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
});

test("lets a caller override the mobile back link", () => {
  render(
    <MemoryRouter>
      <Breadcrumbs
        items={[
          { label: "Inventory", to: "/inventory" },
          { label: "Base Set", to: "/cards?set=base1" },
          { label: "Charizard" },
        ]}
        mobileBack={{ label: "Inventory", to: "/inventory" }}
      />
    </MemoryRouter>,
  );
  const nav = screen.getByRole("navigation", { name: "Breadcrumb" });
  const roots = within(nav).getAllByRole("link", { name: "Inventory" });
  expect(roots).toHaveLength(2);
  roots.forEach((root) =>
    expect(root).toHaveAttribute("href", "/inventory"),
  );
});
