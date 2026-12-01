import { expect, test } from "vitest";
import { mapCardName } from "./card-name";

test.each([
  ["Boss's Orders (Lysandre)", "Boss's Orders", "Lysandre"],
  ["Boss's Orders (Giovanni)", "Boss's Orders", "Giovanni"],
  [
    "Professor's Research (Professor Magnolia)",
    "Professor's Research",
    "Professor Magnolia",
  ],
  [
    "Professor's Research (Professor Oak)",
    "Professor's Research",
    "Professor Oak",
  ],
  [
    "Professor's Research (Professor Juniper)",
    "Professor's Research",
    "Professor Juniper",
  ],
  ["PokéDex (HANDY909)", "PokéDex (HANDY909)", undefined],
  [
    "Thought Wave Machine (Rocket's Secret Machine)",
    "Thought Wave Machine (Rocket's Secret Machine)",
    undefined,
  ],
])("maps only the approved character alias %s", (raw, name, subtitle) => {
  expect(mapCardName(raw)).toEqual({ name, subtitle });
});
