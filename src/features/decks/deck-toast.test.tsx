import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { DeckToast } from "./deck-toast";

const deck = {
  id: "deck",
  profileId: "ash",
  name: "Lugia",
  format: "standard" as const,
  entries: [],
  createdAt: 1,
  updatedAt: 1,
};
afterEach(() => vi.useRealTimers());

test("allows ten seconds to reach Undo and pauses while hovered or focused", () => {
  vi.useFakeTimers();
  const dismiss = vi.fn();
  render(<DeckToast deck={deck} onUndo={async () => {}} onDismiss={dismiss} />);
  const notification = screen.getByRole("region", {
    name: "Deck notification",
  });
  act(() => vi.advanceTimersByTime(9999));
  expect(dismiss).not.toHaveBeenCalled();
  fireEvent.mouseEnter(notification);
  act(() => vi.advanceTimersByTime(20000));
  expect(dismiss).not.toHaveBeenCalled();
  fireEvent.mouseLeave(notification);
  const undo = screen.getByRole("button", { name: "Undo" });
  fireEvent.focus(undo);
  act(() => vi.advanceTimersByTime(20000));
  expect(dismiss).not.toHaveBeenCalled();
  fireEvent.blur(undo, { relatedTarget: document.body });
  act(() => vi.advanceTimersByTime(10000));
  expect(dismiss).toHaveBeenCalledOnce();
});
