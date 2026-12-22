import { describe, expect, it } from "vitest";
import { buildAgentTree } from "../shared/agent-tree";

const ref = (id: string) => ({ id, key: `host:${id}` });
const ids = (items: readonly { id: string }[] | undefined) => items?.map((item) => item.id);
const running = (...list: string[]) => new Set(list.map((id) => `host:${id}`));

describe("agent tree", () => {
  it("puts the main agent's sub-agents directly under the row, finished ones too", () => {
    const tree = buildAgentTree([{ parentId: null, items: [ref("main")] }, { parentId: "main", items: [ref("a"), ref("b")] }], running("a"));
    expect(ids(tree.top)).toEqual(["a", "b"]);
  });

  it("nests sub-agents under their parent when there are several main agents", () => {
    const tree = buildAgentTree(
      [{ parentId: null, items: [ref("one"), ref("two"), ref("idle")] }, { parentId: "one", items: [ref("a")] }],
      running("two"),
    );
    expect(ids(tree.top)).toEqual(["one", "two"]);
    expect(ids(tree.childrenOf.get("one"))).toEqual(["a"]);
  });

  it("keeps deeper levels", () => {
    const tree = buildAgentTree(
      [{ parentId: null, items: [ref("main")] }, { parentId: "main", items: [ref("a")] }, { parentId: "a", items: [ref("a1")] }],
      running(),
    );
    expect(ids(tree.top)).toEqual(["a"]);
    expect(ids(tree.childrenOf.get("a"))).toEqual(["a1"]);
  });

  it("lifts a sub-agent whose parent is elsewhere, and lists a lone running agent", () => {
    expect(ids(buildAgentTree([{ parentId: "elsewhere", items: [ref("a")] }], running()).top)).toEqual(["a"]);
    expect(ids(buildAgentTree([{ parentId: null, items: [ref("main")] }], running("main")).top)).toEqual(["main"]);
    expect(buildAgentTree([{ parentId: null, items: [ref("main")] }], running()).top).toEqual([]);
  });
});
