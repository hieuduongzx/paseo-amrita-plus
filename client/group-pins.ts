import { useSettings } from "@getpaseo/plugin/client";
import { useCallback, useMemo } from "react";
import {
  EMPTY_GROUP_PINS,
  type LocalPinScope,
  addPinKey,
  groupPinsSettings,
  removePinKey,
} from "../shared/group-pins";

/**
 * Host-scoped group-level and project-level pinned workspaces (shared across devices).
 * Both scopes are distinct from Paseo's global Pinned (`workspace.pinnedAt`).
 */
export function useGroupPins() {
  const state = useSettings(groupPinsSettings);
  const ready = state.status === "ready";
  const keys = ready ? state.values.keys : EMPTY_GROUP_PINS.keys;
  const projectKeys = ready ? state.values.projectKeys : EMPTY_GROUP_PINS.projectKeys;
  const groupPinnedSet = useMemo(() => new Set(keys), [keys]);
  const projectPinnedSet = useMemo(() => new Set(projectKeys), [projectKeys]);

  const isGroupPinned = useCallback((key: string) => groupPinnedSet.has(key), [groupPinnedSet]);
  const isProjectPinned = useCallback((key: string) => projectPinnedSet.has(key), [projectPinnedSet]);
  const isAnyLocalPinned = useCallback(
    (key: string) => groupPinnedSet.has(key) || projectPinnedSet.has(key),
    [groupPinnedSet, projectPinnedSet],
  );

  /** Atomically sets a workspace's local pin scope ("group", "project", or "none") in one save. */
  const setLocalPinScope = useCallback(
    (key: string, scope: LocalPinScope): Promise<boolean> => {
      if (state.status !== "ready") return Promise.resolve(false);
      const nextKeys =
        scope === "group" ? addPinKey(state.values.keys, key) : removePinKey(state.values.keys, key);
      const nextProjectKeys =
        scope === "project" ? addPinKey(state.values.projectKeys, key) : removePinKey(state.values.projectKeys, key);
      return state.save({ ...state.values, keys: nextKeys, projectKeys: nextProjectKeys }, state.revision);
    },
    [state],
  );

  const setGroupPinOrder = useCallback(
    (next: string[]): Promise<boolean> => {
      if (state.status !== "ready") return Promise.resolve(false);
      return state.save({ ...state.values, keys: next }, state.revision);
    },
    [state],
  );

  const setProjectPinOrder = useCallback(
    (next: string[]): Promise<boolean> => {
      if (state.status !== "ready") return Promise.resolve(false);
      return state.save({ ...state.values, projectKeys: next }, state.revision);
    },
    [state],
  );

  return {
    ready,
    keys,
    projectKeys,
    groupPinnedSet,
    projectPinnedSet,
    isGroupPinned,
    isProjectPinned,
    isAnyLocalPinned,
    setLocalPinScope,
    setGroupPinOrder,
    setProjectPinOrder,
  };
}
