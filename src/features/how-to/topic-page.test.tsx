import { render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, expect, test, vi } from "vitest";
import { TopicPage } from "./topic-page";
import { learningTopics, OFFICIAL_RULES_URL } from "./content";

beforeEach(() => {
  // jsdom does not implement scrolling; the page scrolls to the top on arrival.
  vi.stubGlobal("scrollTo", vi.fn());
});

function renderPage(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/how-to/:topicId" element={<TopicPage />} />
        <Route path="/how-to" element={<p>How to overview</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

test("renders the topic page with breadcrumbs, a focused H1 and the full body", async () => {
  renderPage("/how-to/energy");
  const energy = learningTopics.find((topic) => topic.id === "energy")!;

  const heading = screen.getByRole("heading", {
    level: 1,
    name: energy.title,
  });
  expect(heading).toHaveAttribute("id", "page-title");
  await waitFor(() => expect(heading).toHaveFocus());

  // Breadcrumb trail: How to › Energy (Basic vs Special), current page last.
  const trail = within(
    screen.getByRole("navigation", { name: "Breadcrumb" }),
  );
  expect(
    within(trail.getByRole("list")).getByRole("link", { name: "How to" }),
  ).toHaveAttribute("href", "/how-to");
  expect(trail.getByText(energy.title)).toHaveAttribute(
    "aria-current",
    "page",
  );

  // Full body from the content module, not the summary only.
  for (const block of energy.body) {
    if (block.kind === "paragraph") {
      expect(screen.getByText(block.text)).toBeVisible();
    } else {
      for (const item of block.items) {
        expect(screen.getByText(item)).toBeVisible();
      }
    }
  }

  // Official rules opens in a new tab with an explicit accessible name.
  const rules = screen.getByRole("link", {
    name: /official rules.*\(opens in new tab\)/i,
  });
  expect(rules).toHaveAttribute("href", OFFICIAL_RULES_URL);
  expect(rules).toHaveAttribute("target", "_blank");
  expect(rules).toHaveAttribute("rel", expect.stringContaining("noopener"));

  // Source line renders once, muted.
  const source = screen.getByText(/^Source: /);
  expect(source).toHaveTextContent(energy.sources.join(" · "));

  // Page title follows "{Topic} · How to".
  expect(document.title).toBe(`${energy.title} · How to`);
});

test("Previous and Next topic links follow content order and name their topics", () => {
  renderPage("/how-to/energy");
  const previous = screen.getByRole("link", { name: /previous topic/i });
  const next = screen.getByRole("link", { name: /next topic/i });
  expect(previous).toHaveAttribute("href", "/how-to/core-mechanics");
  expect(previous).toHaveTextContent("Core mechanics");
  expect(next).toHaveAttribute("href", "/how-to/pokemon");
  expect(next).toHaveTextContent("Pokémon");
});

test("the first topic has no Previous link and the last has no Next link", () => {
  const { unmount } = renderPage("/how-to/core-mechanics");
  expect(screen.queryByRole("link", { name: /previous topic/i })).toBeNull();
  expect(
    screen.getByRole("link", { name: /next topic/i }),
  ).toHaveAttribute("href", "/how-to/energy");
  unmount();

  renderPage("/how-to/deck-building");
  expect(screen.queryByRole("link", { name: /next topic/i })).toBeNull();
  expect(
    screen.getByRole("link", { name: /previous topic/i }),
  ).toHaveAttribute("href", "/how-to/trainer-categories");
});

test("an unknown topic id shows Topic not found with a link back to How to", async () => {
  renderPage("/how-to/not-a-topic");
  const heading = screen.getByRole("heading", {
    level: 1,
    name: "Topic not found",
  });
  await waitFor(() => expect(heading).toHaveFocus());
  expect(screen.getByRole("link", { name: /back to how to/i })).toHaveAttribute(
    "href",
    "/how-to",
  );
  expect(screen.queryByText(/^Source: /)).toBeNull();
});

test("old deep links open the matching topic page", () => {
  renderPage("/how-to/trainer-categories");
  expect(
    screen.getByRole("heading", { level: 1, name: "Trainer Categories" }),
  ).toBeVisible();
});
