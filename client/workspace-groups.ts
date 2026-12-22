import { useSettings } from "@getpaseo/plugin/client";
import { useCallback } from "react";
import {
  EMPTY_WORKSPACE_GROUPS,
  type WorkspaceGroup,
  type WorkspaceGroupsDocument,
  workspaceGroupsSettings,
} from "../shared/workspace-groups";

/** Editable workspace group fields; id and projectKey are fixed on creation. */
export type WorkspaceGroupDraft = Omit<WorkspaceGroup, "id" | "projectKey">;

function newWorkspaceGroupId(): string {
  return `wg${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

/** Host-scoped workspace groups inside projects (shared across devices) plus atomic mutations. */
export function useWorkspaceGroups() {
  const state = useSettings(workspaceGroupsSettings);
  const doc = state.status === "ready" ? state.values : EMPTY_WORKSPACE_GROUPS;

  const update = useCallback(
    (patch: (current: WorkspaceGroupsDocument) => WorkspaceGroupsDocument): Promise<boolean> => {
      if (state.status !== "ready") return Promise.resolve(false);
      return state.save(patch(state.values), state.revision);
    },
    [state],
  );

  /**
   * Appends a workspace group inside `projectKey`. When `initialWorkspaceKey` is given, also moves
   * that workspace into the newly created group in the same save.
   */
  const createWorkspaceGroup = useCallback(
    (
      projectKey: string,
      draft: WorkspaceGroupDraft,
      initialWorkspaceKey: string | null = null,
    ): Promise<boolean> =>
      update((current) => {
        const id = newWorkspaceGroupId();
        return {
          groups: [...current.groups, { ...draft, id, projectKey }],
          membership: initialWorkspaceKey
            ? { ...current.membership, [initialWorkspaceKey]: id }
            : current.membership,
        };
      }),
    [update],
  );

  const updateWorkspaceGroup = useCallback(
    (id: string, draft: WorkspaceGroupDraft): Promise<boolean> =>
      update((current) => ({
        ...current,
        groups: current.groups.map((entry) => (entry.id === id ? { ...entry, ...draft, id } : entry)),
      })),
    [update],
  );

  /** Removes the workspace group; its workspaces become ungrouped inside their project. */
  const deleteWorkspaceGroup = useCallback(
    (id: string): Promise<boolean> =>
      update((current) => {
        const membership: Record<string, string> = {};
        for (const [workspaceKey, groupId] of Object.entries(current.membership)) {
          if (groupId !== id) membership[workspaceKey] = groupId;
        }
        return {
          groups: current.groups.filter((entry) => entry.id !== id),
          membership,
        };
      }),
    [update],
  );

  /** Moves a workspace into a workspace group, or ungroups it inside its project when `groupId` is null. */
  const moveWorkspace = useCallback(
    (workspaceKey: string, groupId: string | null): Promise<boolean> =>
      update((current) => {
        const { [workspaceKey]: _previous, ...rest } = current.membership;
        return { ...current, membership: groupId ? { ...rest, [workspaceKey]: groupId } : rest };
      }),
    [update],
  );

  /** Reorders a workspace group to `index` in the full `groups` array (an index among the other groups). */
  const reorderWorkspaceGroup = useCallback(
    (id: string, index: number): Promise<boolean> =>
      update((current) => {
        const moved = current.groups.find((entry) => entry.id === id);
        if (!moved) return current;
        const others = current.groups.filter((entry) => entry.id !== id);
        return { ...current, groups: [...others.slice(0, index), moved, ...others.slice(index)] };
      }),
    [update],
  );

  return {
    state,
    doc,
    createWorkspaceGroup,
    updateWorkspaceGroup,
    deleteWorkspaceGroup,
    moveWorkspace,
    reorderWorkspaceGroup,
  };
}
