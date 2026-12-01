import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test } from "vitest";
import { DeckChecks, DeckStatus } from "./deck-checks";
import { cardRowId } from "./deck-row-id";
import type { Violation } from "./validate-construction";

const violations: Violation[] = [
  {
    kind: "construction",
    code: "C3",
    message: "You have 5 copies of Boss's Orders. The limit is 4.",
    cardIds: ["swsh2-154", "me01-114"],
  },
];

test("shows Draft count with an icon and VALID when checks pass", () => {
  const view = render(<DeckStatus violations={violations} />);
  expect(screen.getByText("DRAFT · 1")).toBeVisible();
  expect(
    view.container.querySelector('svg[aria-hidden="true"]'),
  ).toBeInTheDocument();
  view.rerender(<DeckStatus violations={[]} />);
  expect(screen.getByText("VALID")).toBeVisible();
});

test("announces Construction violations politely and links every affected printing to a focusable row", async () => {
  const user = userEvent.setup();
  render(
    <>
      <DeckChecks violations={violations} />
      <ul>
        <li id={cardRowId("swsh2-154")} tabIndex={-1}>
          First printing
        </li>
        <li id={cardRowId("me01-114")} tabIndex={-1}>
          Second printing
        </li>
      </ul>
    </>,
  );
  const status = screen.getByRole("status", { name: "Deck checks" });
  expect(status).toHaveAttribute("aria-live", "polite");
  expect(
    within(status).getByRole("heading", { name: "Construction", level: 3 }),
  ).toBeVisible();
  expect(
    within(status).getByRole("heading", { name: "Format legality", level: 3 }),
  ).toBeVisible();
  expect(
    within(status).getByText("No Format legality violations."),
  ).toBeVisible();
  expect(within(status).getByText(violations[0].message)).toBeVisible();
  const links = within(status).getAllByRole("link", { name: /Go to/ });
  expect(links).toHaveLength(2);
  expect(links[0]).toHaveAttribute("href", `#${cardRowId("swsh2-154")}`);
  await user.click(links[1]);
  expect(screen.getByText("Second printing")).toHaveFocus();
});

test("deck-wide checks link to the card list when the Deck is empty", async () => {
  render(
    <>
      <DeckChecks
        violations={[
          {
            kind: "construction",
            code: "C2",
            message: "Add at least 1 Basic Pokémon.",
            cardIds: [],
          },
        ]}
      />
      <h2 id="deck-cards" tabIndex={-1}>
        Cards in this Deck
      </h2>
    </>,
  );
  await userEvent.click(
    screen.getByRole("link", { name: "Go to Cards in this Deck" }),
  );
  expect(
    screen.getByRole("heading", { name: "Cards in this Deck" }),
  ).toHaveFocus();
});

test("clears resolved violations in the status region", () => {
  const view = render(<DeckChecks violations={violations} />);
  view.rerender(<DeckChecks violations={[]} />);
  expect(screen.getByRole("status", { name: "Deck checks" })).toHaveTextContent(
    "No Construction violations.",
  );
  expect(screen.queryByText(violations[0].message)).not.toBeInTheDocument();
});

test("separates legality violations and shows the rotation and data dates", () => {
  render(
    <DeckChecks
      violations={[
        ...violations,
        {
          kind: "legality",
          code: "L1",
          message: "L1: Pikachu is not legal in Standard.",
          cardIds: ["sv01-081"],
        },
      ]}
      updated="2026-08-20"
    />,
  );
  expect(screen.getByRole("status", { name: "Deck checks" })).toHaveTextContent(
    "L1: Pikachu is not legal in Standard.",
  );
  expect(
    screen.getByText(/Standard 2026 rotation, effective 2026-04-10/),
  ).toHaveTextContent(
    "Banned list read 2026-12-01 · Card data updated 2026-08-20",
  );
});

test.each([
  { pending: true, label: "CHECKING…" },
  { incomplete: true, label: "CHECKS INCOMPLETE" },
])("uncertain status is neutral: $label", ({ label, ...state }) => {
  const { container } = render(<DeckStatus violations={[]} {...state} />);
  expect(screen.getByText(label)).toHaveClass("bg-bg-subtle");
  expect(container.querySelector(".bg-success")).toBeNull();
  expect(container.querySelector("svg")).toBeInTheDocument();
});
