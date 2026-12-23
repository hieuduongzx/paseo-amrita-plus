import type { PluginAgentSnapshot } from "@getpaseo/plugin";
import type { WorkspaceRef } from "@getpaseo/plugin/client";
import { useAgents } from "@getpaseo/plugin/client";
import { useMemo } from "react";

/** Starting or working; idle, failed, and closed agents drop out. */
function isRunning(agent: PluginAgentSnapshot): boolean {
  return agent.status === "running" || agent.status === "initializing";
}

/**
 * Agents running in a workspace, sub-agents included (they are agents with a parent). Background helpers
 * are left out, as everywhere else in Paseo. Scoped to the workspace's host; when off, matches nothing.
 */
export function useRunningAgentCount(reference: WorkspaceRef, enabled: boolean): number {
  const hosts = useMemo(() => [reference.hostId], [reference.hostId]);
  const where = useMemo(
    () =>
      enabled
        ? (agent: PluginAgentSnapshot) => agent.workspace.key === reference.key && !agent.background && isRunning(agent)
        : () => false,
    [enabled, reference.key],
  );
  return useAgents({ hosts, where }).length;
}

/** Main agents (chats without a parent) in a workspace. Background helpers are left out. */
export function useMainAgentCount(reference: WorkspaceRef, enabled: boolean): number {
  const hosts = useMemo(() => [reference.hostId], [reference.hostId]);
  const where = useMemo(
    () =>
      enabled
        ? (agent: PluginAgentSnapshot) =>
            agent.workspace.key === reference.key && !agent.background && agent.parentAgentId === null
        : () => false,
    [enabled, reference.key],
  );
  return useAgents({ hosts, where }).length;
}

/** Sub-agents in a workspace, finished ones included, until they are archived. Background helpers are left out. */
export function useSubagentCount(reference: WorkspaceRef, enabled: boolean, runningOnly = false): number {
  const hosts = useMemo(() => [reference.hostId], [reference.hostId]);
  const where = useMemo(
    () =>
      enabled
        ? (agent: PluginAgentSnapshot) =>
            agent.workspace.key === reference.key && !agent.background && agent.parentAgentId !== null &&
            (!runningOnly || isRunning(agent))
        : () => false,
    [enabled, reference.key, runningOnly],
  );
  return useAgents({ hosts, where }).length;
}
