import { defineSettings } from "@getpaseo/plugin";
import { z } from "zod";
import { GROUP_COLORS, groupIcon } from "./groups";

const workspaceGroup = z.object({
  /** Stable id, never reused; membership references it. */
  id: z.string().min(1),
  /** The project this group belongs to (`ProjectRef.key`, host-qualified). */
  projectKey: z.string().min(1),
  name: z.string().trim().min(1).max(80),
  color: z.enum(GROUP_COLORS).nullable().default(null),
  icon: groupIcon.nullable().default(null),
});
export type WorkspaceGroup = z.output<typeof workspaceGroup>;

/**
 * Host-scoped (shared across devices) groups inside projects, organizing workspaces (chat sessions).
 * `groups` array order is the display order; `membership` maps a workspace ref key (`WorkspaceRef.key`)
 * to a workspace group id.
 */
export const workspaceGroupsSettings = defineSettings({
  id: "workspace-groups",
  scope: "host",
  version: 1,
  schema: z
    .object({
      groups: z.array(workspaceGroup).default([]),
      membership: z.record(z.string(), z.string()).default({}),
    })
    .refine((doc) => new Set(doc.groups.map((entry) => entry.id)).size === doc.groups.length, {
      message: "Workspace group ids must be unique",
      path: ["groups"],
    }),
});

export type WorkspaceGroupsDocument = z.output<typeof workspaceGroupsSettings.schema>;

export const EMPTY_WORKSPACE_GROUPS: WorkspaceGroupsDocument = workspaceGroupsSettings.schema.parse({});

/** Workspace groups belonging to `projectKey`, in display order. */
export function workspaceGroupsOfProject(doc: WorkspaceGroupsDocument, projectKey: string): WorkspaceGroup[] {
  return doc.groups.filter((entry) => entry.projectKey === projectKey);
}

/** The workspace group a workspace belongs to within `projectKey`, or null when ungrouped or invalid. */
export function workspaceGroupOf(
  doc: WorkspaceGroupsDocument,
  projectKey: string,
  workspaceKey: string,
): WorkspaceGroup | null {
  const groupId = doc.membership[workspaceKey];
  if (!groupId) return null;
  const group = doc.groups.find((entry) => entry.id === groupId);
  return group && group.projectKey === projectKey ? group : null;
}

/** Puts the `add` workspaces in `groupId`; `remove` ones become ungrouped only if they are still in it. */
export function withGroupMembers(
  doc: WorkspaceGroupsDocument,
  groupId: string,
  add: readonly string[],
  remove: readonly string[],
): WorkspaceGroupsDocument {
  const removed = new Set(remove);
  const membership = Object.fromEntries(
    Object.entries(doc.membership).filter(([key, current]) => !(removed.has(key) && current === groupId)),
  );
  for (const key of add) membership[key] = groupId;
  return { ...doc, membership };
}

/** Moves a workspace into `groupId`, or ungroups it when `groupId` is null. */
export function withWorkspaceMoved(
  doc: WorkspaceGroupsDocument,
  workspaceKey: string,
  groupId: string | null,
): WorkspaceGroupsDocument {
  const { [workspaceKey]: _previous, ...rest } = doc.membership;
  return { ...doc, membership: groupId ? { ...rest, [workspaceKey]: groupId } : rest };
}

/** Removes a group; its workspaces become ungrouped. */
export function withoutWorkspaceGroup(doc: WorkspaceGroupsDocument, groupId: string): WorkspaceGroupsDocument {
  return {
    groups: doc.groups.filter((entry) => entry.id !== groupId),
    membership: Object.fromEntries(Object.entries(doc.membership).filter(([, current]) => current !== groupId)),
  };
}

/** Moves a group to `index` among the other groups. */
export function withWorkspaceGroupAt(doc: WorkspaceGroupsDocument, groupId: string, index: number): WorkspaceGroupsDocument {
  const moved = doc.groups.find((entry) => entry.id === groupId);
  if (!moved) return doc;
  const others = doc.groups.filter((entry) => entry.id !== groupId);
  return { ...doc, groups: [...others.slice(0, index), moved, ...others.slice(index)] };
}
