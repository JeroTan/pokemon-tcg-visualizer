import { useState } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test } from "vitest";
import { QuantityStepper } from "./quantity-stepper";

function View({ min = 0 }: { min?: number }) {
  const [value, setValue] = useState(1);
  return (
    <QuantityStepper
      label="Boss's Orders, swsh2 154"
      value={value}
      min={min}
      onChange={setValue}
    />
  );
}
test("supports buttons, arrow keys, direct zero and polite quantity announcements", async () => {
  const user = userEvent.setup();
  render(<View />);
  const input = screen.getByRole("spinbutton", {
    name: "Quantity for Boss's Orders, swsh2 154",
  });
  await user.click(
    screen.getByRole("button", {
      name: "Increase quantity for Boss's Orders, swsh2 154",
    }),
  );
  expect(input).toHaveValue(2);
  await user.click(input);
  await user.keyboard("{ArrowDown}");
  expect(input).toHaveValue(1);
  expect(
    screen.getByRole("button", { name: "Remove Boss's Orders, swsh2 154" }),
  ).toBeVisible();
  await user.clear(input);
  await user.type(input, "0{Enter}");
  expect(input).toHaveValue(0);
  expect(screen.getByRole("status")).toHaveTextContent(
    "Boss's Orders, swsh2 154: 0 copies.",
  );
});

test("keeps invalid drafts out of saved quantities and enforces the add-panel minimum", async () => {
  const user = userEvent.setup();
  render(<View min={1} />);
  const input = screen.getByRole("spinbutton");
  expect(
    screen.getByRole("button", { name: /Decrease quantity/ }),
  ).toBeDisabled();
  await user.clear(input);
  await user.type(input, "1.5{Enter}");
  expect(screen.getByRole("alert")).toHaveTextContent(
    "Use a whole number of 1 or more.",
  );
  expect(screen.getByRole("status")).toHaveTextContent("1 copy.");
  await user.clear(input);
  await user.type(input, "65{Enter}");
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  expect(screen.getByRole("status")).toHaveTextContent("65 copies.");
});
