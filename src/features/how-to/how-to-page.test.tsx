import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { expect, test } from "vitest";
import { HowToPage } from "./how-to-page";
import { learningTopics } from "./content";

function renderPage() {
  return render(
    <MemoryRouter initialEntries={["/how-to"]}>
      <HowToPage />
    </MemoryRouter>,
  );
}

test("renders all five topics in the bento grid with Core mechanics as the wide tile", () => {
  renderPage();
  const cards = screen.getAllByRole("article");
  expect(cards).toHaveLength(learningTopics.length);
  expect(learningTopics.map((topic) => topic.id)).toEqual([
    "core-mechanics",
    "energy",
    "pokemon",
    "trainer-categories",
    "deck-building",
  ]);
  const core = screen.getByRole("article", { name: "Core mechanics" });
  expect(core.className).toContain("learning-card-wide");
  // Title, summary, icon and sticker stay on every tile.
  for (const topic of learningTopics) {
    const card = screen.getByRole("article", { name: topic.title });
    expect(
      within(card).getByRole("heading", { level: 2, name: topic.title }),
    ).toBeVisible();
    expect(within(card).getByText(topic.summary)).toBeVisible();
    expect(within(card).getByText(topic.sticker)).toBeVisible();
  }
});

test("each tile links to its standalone topic page with a 'Read more about' name", () => {
  renderPage();
  for (const topic of learningTopics) {
    const card = screen.getByRole("article", { name: topic.title });
    const link = within(card).getByRole("link", {
      name: `Read more about ${topic.title}`,
    });
    expect(link).toHaveAttribute("href", `/how-to/${topic.id}`);
    expect(link.className).toContain("bg-surface");
    expect(link.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  }
});

test("nothing expands in place and tiles carry no Official rules link or Source line", () => {
  renderPage();
  // No disclosure buttons, no aria-expanded, and no body copy on the overview.
  expect(screen.queryByRole("button", { name: /read more/i })).toBeNull();
  expect(document.querySelector("[aria-expanded]")).toBeNull();
  expect(screen.queryByText(/exactly 60 cards/i)).toBeNull();
  expect(screen.queryByText(/^Source: /)).toBeNull();
  expect(screen.queryByRole("link", { name: /official rules/i })).toBeNull();
});
