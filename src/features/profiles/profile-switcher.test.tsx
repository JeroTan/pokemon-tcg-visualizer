import { useState } from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test } from "vitest";
import { createProfileStore, type Profile } from "./profile-store";
import { ProfileSwitcher } from "./profile-switcher";

test("searches and switches Profiles by keyboard, creates another, and restores focus", async () => {
  const user = userEvent.setup();
  const store = createProfileStore(`switcher-${crypto.randomUUID()}`);
  const ash = await store.create("Ash");
  await store.create("Misty");
  await store.setActive(ash.id);
  function Harness() {
    const [active, setActive] = useState<Profile>(ash);
    return (
      <ProfileSwitcher
        active={active}
        store={store}
        onActiveChange={setActive}
      />
    );
  }
  render(<Harness />);
  const trigger = screen.getByRole("button", { name: /^Ash\s*Switch profile$/ });
  await user.click(trigger);
  const search = screen.getByRole("combobox", { name: "Search profiles" });
  expect(search).toHaveFocus();
  await screen.findByRole("option", { name: /Ash/ });
  await user.type(search, "mi");
  await waitFor(() =>
    expect(
      screen.queryByRole("option", { name: /Ash/ }),
    ).not.toBeInTheDocument(),
  );
  expect(screen.getByRole("option", { name: "Misty" })).toBeVisible();
  await user.keyboard("{ArrowDown}{Enter}");
  await screen.findByRole("button", { name: /^Misty\s*Switch profile$/ });
  expect((await store.getActive())?.name).toBe("Misty");
  await waitFor(() => expect(trigger).toHaveFocus());
  await user.click(trigger);
  await user.type(screen.getByRole("combobox"), "zzzz");
  expect(await screen.findByText("No profiles match")).toBeVisible();
  await user.click(screen.getByRole("button", { name: "Create profile" }));
  const field = screen.getByRole("textbox", {
    name: "Profile name (required)",
  });
  await user.type(field, "ash");
  await user.click(screen.getByRole("button", { name: "Create profile" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("already exists");
  await waitFor(() => expect(field).toHaveFocus());
  await user.clear(field);
  await user.type(field, "Brock");
  await user.click(screen.getByRole("button", { name: "Create profile" }));
  await screen.findByRole("button", { name: /^Brock\s*Switch profile$/ });
  expect((await store.getActive())?.name).toBe("Brock");
  await waitFor(() => expect(trigger).toHaveFocus());
});
