import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { expect, test, vi } from "vitest";
import { HowToPage } from "./how-to-page";
import { learningTopics, OFFICIAL_RULES_URL } from "./content";

function renderPage(path = "/how-to") {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/how-to/:topicId?" element={<HowToPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

test("renders all five topics in the bento grid with Core mechanics as the wide tile", () => {
  renderPage();
  const cards = screen.getAllByRole("article");
  expect(cards).toHaveLength(learningTopics.length);
  expect(learningTopics.map((t) => t.id)).toEqual([
    "core-mechanics",
    "energy",
    "pokemon",
    "trainer-categories",
    "deck-building",
  ]);
  const core = screen.getByRole("article", { name: "Core mechanics" });
  expect(core.className).toContain("learning-card-wide");
  // Every Learning Card links to the official rules in a new tab with an accessible label.
  for (const card of cards) {
    const link = within(card).getByRole("link", {
      name: /official rules.*\(opens in new tab\)/i,
    });
    expect(link).toHaveAttribute("href", OFFICIAL_RULES_URL);
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", expect.stringContaining("noopener"));
  }
});

test("Read more disclosure expands and collapses with correct aria-expanded and aria-controls", async () => {
  const user = userEvent.setup();
  renderPage();
  const card = screen.getByRole("article", { name: "Core mechanics" });
  const button = within(card).getByRole("button", { name: /read more/i });

  expect(button).toHaveAttribute("aria-expanded", "false");
  const controls = button.getAttribute("aria-controls");
  expect(controls).toBeTruthy();
  const details = document.getElementById(controls!);
  expect(details).not.toBeNull();
  expect(details).not.toBeVisible();

  await user.click(button);
  expect(button).toHaveAttribute("aria-expanded", "true");
  expect(details).toBeVisible();
  expect(within(details!).getByText(/exactly 60 cards/i)).toBeVisible();

  await user.click(button);
  expect(button).toHaveAttribute("aria-expanded", "false");
  expect(details).not.toBeVisible();
});

test("no rendered text contains internal references or developer terms", async () => {
  const user = userEvent.setup();
  renderPage();
  const buttons = screen.getAllByRole("button", { name: /read more/i });
  for (const button of buttons) {
    await user.click(button);
  }
  const text = document.body.textContent ?? "";
  expect(text).not.toContain("§");
  expect(text).not.toContain("GLOSSARY");
  expect(text).not.toContain("energyType");
  // Sources render once per card as a muted line.
  expect(screen.getAllByText(/^Source: /).length).toBe(learningTopics.length);
});

test("deep link #/how-to/:topicId scrolls to, expands and focuses that card", async () => {
  const scrollIntoView = vi
    .spyOn(Element.prototype, "scrollIntoView")
    .mockImplementation(() => {});

  renderPage("/how-to/trainer-categories");

  const card = await screen.findByRole("article", { name: "Trainer Categories" });
  const button = within(card).getByRole("button", {
    name: /read more|show less/i,
  });

  await waitFor(() =>
    expect(button).toHaveAttribute("aria-expanded", "true"),
  );
  await waitFor(() => expect(card).toHaveFocus());
  expect(scrollIntoView).toHaveBeenCalled();

  // The targeted topic's detail is expanded; others stay collapsed.
  const controls = button.getAttribute("aria-controls");
  expect(document.getElementById(controls!)).toBeVisible();
  const core = screen.getByRole("article", { name: "Core mechanics" });
  expect(
    within(core).getByRole("button", { name: /read more/i }),
  ).toHaveAttribute("aria-expanded", "false");
});
