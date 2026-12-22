import { describe, expect, it } from "vitest";
import { EMPTY_GROUP_PINS, addPinKey, orderPinnedItems, removePinKey, withPinScope } from "../shared/group-pins";

describe("local pins", () => {
  it("puts a new pin first, without duplicates", () => {
    expect(addPinKey(["a", "b"], "b")).toEqual(["b", "a"]);
    expect(removePinKey(["a", "b"], "a")).toEqual(["b"]);
  });

  it("keeps a workspace in one scope at a time", () => {
    const inGroup = withPinScope(EMPTY_GROUP_PINS, "w", "group");
    expect(inGroup).toEqual({ keys: ["w"], projectKeys: [] });
    const inProject = withPinScope(inGroup, "w", "project");
    expect(inProject).toEqual({ keys: [], projectKeys: ["w"] });
    expect(withPinScope(inProject, "w", "none")).toEqual(EMPTY_GROUP_PINS);
  });

  it("orders items by pin order, skipping unknown and repeated keys", () => {
    const items = [{ key: "a" }, { key: "b" }, { key: "c" }];
    expect(orderPinnedItems(items, ["c", "gone", "a", "c"], (item) => item.key)).toEqual([{ key: "c" }, { key: "a" }]);
  });
});
