import { defineSettings } from "@getpaseo/plugin";
import { z } from "zod";

const groupPinsSchema = z.object({
  /**
   * Workspace ref keys (`WorkspaceRef.key`, host-qualified) pinned inside their group or subgroup.
   * Order is the display order (newest pin first, or drag-reordered).
   */
  keys: z.array(z.string()).default([]),
  /**
   * Workspace ref keys (`WorkspaceRef.key`, host-qualified) pinned at the top of their own project.
   * Order is the display order (newest pin first, or drag-reordered).
   */
  projectKeys: z.array(z.string()).default([]),
});

/**
 * Host-scoped (shared across devices) local pin scopes:
 * - `keys`: pinned at the top of a group or subgroup.
 * - `projectKeys`: pinned at the top of a project.
 * Both are distinct from Paseo's global Pinned (`workspace.pinnedAt`), which lives at the top of the sidebar.
 */
export const groupPinsSettings = defineSettings({
  id: "group-pins",
  scope: "host",
  version: 1,
  schema: groupPinsSchema,
});

export type GroupPinsState = z.output<typeof groupPinsSettings.schema>;
export type LocalPinScope = "none" | "project" | "group";

export const EMPTY_GROUP_PINS: GroupPinsState = groupPinsSettings.schema.parse({});

/** Prepends `key` to the pinned list (deduplicated), so newly pinned workspaces show first. */
export function addPinKey(keys: readonly string[], key: string): string[] {
  return [key, ...keys.filter((entry) => entry !== key)];
}

/** Removes `key` from the pinned list. */
export function removePinKey(keys: readonly string[], key: string): string[] {
  return keys.filter((entry) => entry !== key);
}

/** Pins `key` in one local scope and clears the other; "none" clears both. */
export function withPinScope(state: GroupPinsState, key: string, scope: LocalPinScope): GroupPinsState {
  return {
    ...state,
    keys: scope === "group" ? addPinKey(state.keys, key) : removePinKey(state.keys, key),
    projectKeys: scope === "project" ? addPinKey(state.projectKeys, key) : removePinKey(state.projectKeys, key),
  };
}

/** Orders `items` that appear in `pinnedKeys` by their position in `pinnedKeys`. */
export function orderPinnedItems<T>(
  items: readonly T[],
  pinnedKeys: readonly string[],
  keyOf: (item: T) => string,
): T[] {
  if (items.length === 0 || pinnedKeys.length === 0) return [];
  const byKey = new Map(items.map((item) => [keyOf(item), item]));
  const result: T[] = [];
  const seen = new Set<string>();
  for (const key of pinnedKeys) {
    if (seen.has(key)) continue;
    const item = byKey.get(key);
    if (!item) continue;
    seen.add(key);
    result.push(item);
  }
  return result;
}
