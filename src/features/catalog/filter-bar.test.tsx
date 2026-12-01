import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { FilterBar } from "./filter-bar";

it("debounces name search and exposes labelled category, Type and set filters", async () => {
  const onChange = vi.fn();
  render(
    <FilterBar
      filters={{}}
      sets={[{ id: "base1", name: "Base Set" }]}
      onChange={onChange}
    />,
  );
  fireEvent.change(screen.getByRole("searchbox", { name: "Card Name" }), {
    target: { value: "Boss's Orders" },
  });
  expect(onChange).not.toHaveBeenCalled();
  await waitFor(() =>
    expect(onChange).toHaveBeenCalledWith({ name: "Boss's Orders" }),
  );
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: "Energy" }));
  expect(onChange).toHaveBeenLastCalledWith({
    name: "Boss's Orders",
    category: "Energy",
  });
  await user.click(screen.getByRole("button", { name: "Fire" }));
  expect(onChange).toHaveBeenLastCalledWith({
    name: "Boss's Orders",
    types: ["Fire"],
  });
  await user.selectOptions(screen.getByLabelText("Set"), "base1");
  expect(onChange).toHaveBeenLastCalledWith({
    name: "Boss's Orders",
    setId: "base1",
  });
  await user.click(screen.getByRole("button", { name: "Clear search" }));
  expect(screen.getByRole("searchbox")).toHaveValue("");
});
