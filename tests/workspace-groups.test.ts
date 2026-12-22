import { describe, expect, it } from "vitest";
import {
  type WorkspaceGroupsDocument,
  withGroupMembers,
  withWorkspaceGroupAt,
  withWorkspaceMoved,
  withoutWorkspaceGroup,
  workspaceGroupOf,
  workspaceGroupsOfProject,
  workspaceGroupsSettings,
} from "../shared/workspace-groups";

const group = (id: string, projectKey = "p1") => ({ id, projectKey, name: id, color: null, icon: null });
const doc: WorkspaceGroupsDocument = {
  groups: [group("a"), group("b"), group("c", "p2")],
  membership: { w1: "a", w2: "a", w3: "b", offline: "c" },
};

describe("workspace groups", () => {
  it("lists a project's groups in display order", () => {
    expect(workspaceGroupsOfProject(doc, "p1").map((entry) => entry.id)).toEqual(["a", "b"]);
  });

  it("ignores membership in a missing group or another project's group", () => {
    expect(workspaceGroupOf(doc, "p1", "w1")?.id).toBe("a");
    expect(workspaceGroupOf(doc, "p2", "w1")).toBeNull();
    expect(workspaceGroupOf({ ...doc, membership: { w1: "gone" } }, "p1", "w1")).toBeNull();
  });

  it("adds and removes many members in one step, keeping everyone else", () => {
    expect(withGroupMembers(doc, "a", ["w3", "w4"], ["w1"]).membership).toEqual({
      w2: "a",
      w3: "a",
      w4: "a",
      offline: "c",
    });
  });

  it("does not ungroup a workspace that has since moved to another group", () => {
    expect(withGroupMembers(doc, "a", [], ["w3"]).membership.w3).toBe("b");
  });

  it("moves and ungroups one workspace", () => {
    expect(withWorkspaceMoved(doc, "w1", "b").membership.w1).toBe("b");
    expect(withWorkspaceMoved(doc, "w1", null).membership).not.toHaveProperty("w1");
  });

  it("deletes a group and only its own memberships", () => {
    const next = withoutWorkspaceGroup(doc, "a");
    expect(next.groups.map((entry) => entry.id)).toEqual(["b", "c"]);
    expect(next.membership).toEqual({ w3: "b", offline: "c" });
  });

  it("reorders among the other groups and leaves an unknown id alone", () => {
    expect(withWorkspaceGroupAt(doc, "a", 1).groups.map((entry) => entry.id)).toEqual(["b", "a", "c"]);
    expect(withWorkspaceGroupAt(doc, "nope", 0)).toBe(doc);
  });

  it("does not change the document it is given", () => {
    const before = structuredClone(doc);
    withGroupMembers(doc, "a", ["w3"], ["w1"]);
    withWorkspaceMoved(doc, "w1", null);
    withoutWorkspaceGroup(doc, "a");
    withWorkspaceGroupAt(doc, "a", 1);
    expect(doc).toEqual(before);
  });

  it("rejects duplicate group ids", () => {
    expect(workspaceGroupsSettings.schema.safeParse({ groups: [group("a"), group("a")] }).success).toBe(false);
  });
});
