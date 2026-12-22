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
