import { useSettings } from "@getpaseo/plugin/client";
import { useCallback, useMemo, useState } from "react";
import { type CollapseKind, EMPTY_COLLAPSE, collapseSettings } from "../shared/collapse";

/** Collapse lookups and toggles; the view and the group menu need nothing else. */
export interface CollapseControls {
  isCollapsed(kind: CollapseKind, id: string): boolean;
  toggle(kind: CollapseKind, id: string): Promise<boolean>;
  /** Collapses or expands every id in `ids` in one save. */
  setCollapsed(kind: CollapseKind, ids: readonly string[], value: boolean): Promise<boolean>;
  /** Collapses or expands the given groups, projects, sections, and (when `pinned`) the Pinned section in one save. */
  setAllCollapsed(targets: CollapseTargets, value: boolean): Promise<boolean>;
  /** Expands the given groups, projects, sections, and (when `pinned`) the Pinned section in one save. */
  expand(targets: CollapseTargets): Promise<boolean>;
  readonly pinnedCollapsed: boolean;
  togglePinned(): Promise<boolean>;
}

/** Groups, projects, sections, and (when `pinned`) the Pinned section a bulk change applies to. */
export interface CollapseTargets {
  groups?: readonly string[];
  projects?: readonly string[];
  workspaceGroups?: readonly string[];
  sections?: readonly string[];
  pinned?: boolean;
}

/**
 * Device-scoped collapsed groups, projects, status and label sections, and Pinned section, with lookups and toggles.
 * The stored lists always hold the ids whose state differs from the default (`collapsedByDefault`), so the default
 * can flip without rewriting them: an id in the list is collapsed when sections start expanded, and expanded when
 * they start collapsed.
 */
export function useCollapse() {
  const state = useSettings(collapseSettings);
  const values = state.status === "ready" ? state.values : EMPTY_COLLAPSE;
  const collapsedByDefault = values.collapsedByDefault;
  const flags = useMemo(
    () => ({
      groups: new Set(values.groups),
      projects: new Set(values.projects),
      workspaceGroups: new Set(values.workspaceGroups),
      sections: new Set(values.sections),
    }),
    [values],
  );
  const isCollapsed = useCallback(
    (kind: CollapseKind, id: string) => collapsedByDefault !== flags[kind].has(id),
    [flags, collapsedByDefault],
  );
  const toggle = useCallback(
    (kind: CollapseKind, id: string): Promise<boolean> => {
      if (state.status !== "ready") return Promise.resolve(false);
      const current = state.values[kind];
      const next = current.includes(id) ? current.filter((entry) => entry !== id) : [...current, id];
      return state.save({ ...state.values, [kind]: next }, state.revision);
    },
    [state],
  );
  /** Collapses or expands every id in `ids` in one save. */
  const setCollapsed = useCallback(
    (kind: CollapseKind, ids: readonly string[], value: boolean): Promise<boolean> => {
      if (state.status !== "ready") return Promise.resolve(false);
      const targets = new Set(ids);
      const rest = state.values[kind].filter((entry) => !targets.has(entry));
      // The list holds ids that differ from the default, so a state equal to the default removes them.
      const next = value !== collapsedByDefault ? [...rest, ...targets] : rest;
      return state.save({ ...state.values, [kind]: next }, state.revision);
    },
    [state, collapsedByDefault],
  );
  const togglePinned = useCallback((): Promise<boolean> => {
    if (state.status !== "ready") return Promise.resolve(false);
    return state.save({ ...state.values, pinned: !state.values.pinned }, state.revision);
  }, [state]);
  /**
   * Collapses or expands every given id in one save. The list holds ids that differ from the default,
   * so a state equal to the default removes them.
   */
  const setAllCollapsed = useCallback(
    (targets: CollapseTargets, value: boolean): Promise<boolean> => {
      if (state.status !== "ready") return Promise.resolve(false);
      const merged = (kind: CollapseKind) => {
        const ids = new Set(targets[kind] ?? []);
        const rest = state.values[kind].filter((entry) => !ids.has(entry));
        return value !== collapsedByDefault ? [...rest, ...ids] : rest;
      };
      return state.save(
        {
          ...state.values,
          groups: merged("groups"),
          projects: merged("projects"),
          workspaceGroups: merged("workspaceGroups"),
          sections: merged("sections"),
          pinned: targets.pinned ? value !== collapsedByDefault : state.values.pinned,
        },
        state.revision,
      );
    },
    [state, collapsedByDefault],
  );
  /** Expands the given groups, projects, sections, and (when `pinned`) the Pinned section in one save. */
  const expand = useCallback(
    (targets: CollapseTargets): Promise<boolean> => {
      if (state.status !== "ready") return Promise.resolve(false);
      const expandedFlag = collapsedByDefault;
      const keep = (kind: CollapseKind) => {
        const ids = new Set(targets[kind] ?? []);
        const rest = state.values[kind].filter((entry) => !ids.has(entry));
        return expandedFlag ? [...rest, ...ids] : rest;
      };
      return state.save(
        {
          ...state.values,
          groups: keep("groups"),
          projects: keep("projects"),
          workspaceGroups: keep("workspaceGroups"),
          sections: keep("sections"),
          pinned: targets.pinned ? expandedFlag : state.values.pinned,
        },
        state.revision,
      );
    },
    [state, collapsedByDefault],
  );
  /** Flips every section to the new default; the stored exceptions are cleared, since keeping them would invert them. */
  const setDefaultCollapsed = useCallback(
    (value: boolean): Promise<boolean> => {
      if (state.status !== "ready") return Promise.resolve(false);
      return state.save(
        { groups: [], projects: [], workspaceGroups: [], sections: [], pinned: false, collapsedByDefault: value },
        state.revision,
      );
    },
    [state],
  );
  const pinnedCollapsed = collapsedByDefault !== values.pinned;
  return {
    isCollapsed,
    toggle,
    setCollapsed,
    setAllCollapsed,
    expand,
    pinnedCollapsed,
    togglePinned,
    collapsedByDefault,
    setDefaultCollapsed,
  };
}

interface TemporaryCollapse {
  narrowed: boolean;
  groups: ReadonlySet<string>;
  projects: ReadonlySet<string>;
  workspaceGroups: ReadonlySet<string>;
  sections: ReadonlySet<string>;
  pinned: boolean;
}
const freshTemporary = (narrowed: boolean): TemporaryCollapse => ({
  narrowed,
  groups: new Set(),
  projects: new Set(),
  workspaceGroups: new Set(),
  sections: new Set(),
  pinned: false,
});

/**
 * Collapse state as the view uses it. While `narrowed` (a search or filter is active), everything starts
 * expanded and collapse changes are kept in memory only; when narrowing ends, the stored state applies again,
 * untouched. Same shape as `useCollapse`.
 */
export function useViewCollapse(collapse: CollapseControls, narrowed: boolean): CollapseControls {
  const [temporary, setTemporary] = useState<TemporaryCollapse>(() => freshTemporary(narrowed));
  // Starting or ending narrowing resets the in-memory layer (derived state, set during render).
  const current = temporary.narrowed === narrowed ? temporary : freshTemporary(narrowed);
  if (current !== temporary) setTemporary(current);
  return useMemo((): CollapseControls => {
    if (!narrowed) return collapse;
    const apply = (next: (state: TemporaryCollapse) => TemporaryCollapse) => {
      setTemporary((state) => next(state));
      return Promise.resolve(true);
    };
    const withIds = (ids: ReadonlySet<string>, targets: readonly string[], value: boolean) => {
      const next = new Set(ids);
      for (const id of targets) {
        if (value) next.add(id);
        else next.delete(id);
      }
      return next;
    };
    return {
      isCollapsed: (kind, id) => current[kind].has(id),
      toggle: (kind, id) =>
        apply((state) => ({ ...state, [kind]: withIds(state[kind], [id], !state[kind].has(id)) })),
      setCollapsed: (kind, ids, value) => apply((state) => ({ ...state, [kind]: withIds(state[kind], ids, value) })),
      setAllCollapsed: (targets, value) =>
        apply((state) => ({
          ...state,
          groups: withIds(state.groups, targets.groups ?? [], value),
          projects: withIds(state.projects, targets.projects ?? [], value),
          workspaceGroups: withIds(state.workspaceGroups, targets.workspaceGroups ?? [], value),
          sections: withIds(state.sections, targets.sections ?? [], value),
          pinned: targets.pinned ? value : state.pinned,
        })),
      expand: (targets) =>
        apply((state) => ({
          ...state,
          groups: withIds(state.groups, targets.groups ?? [], false),
          projects: withIds(state.projects, targets.projects ?? [], false),
          workspaceGroups: withIds(state.workspaceGroups, targets.workspaceGroups ?? [], false),
          sections: withIds(state.sections, targets.sections ?? [], false),
          pinned: targets.pinned ? false : state.pinned,
        })),
      pinnedCollapsed: current.pinned,
      togglePinned: () => apply((state) => ({ ...state, pinned: !state.pinned })),
    };
  }, [collapse, narrowed, current]);
}
