import type { PluginAgentSnapshot, PluginTheme, WorkspaceIndicator } from "@getpaseo/plugin";
import type { AgentRef, PluginSidebarViewProps, WorkspaceRef } from "@getpaseo/plugin/client";
import { useAgent, useAgents, usePaseo } from "@getpaseo/plugin/client";
import { memo, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { Pressable, Text, View } from "react-native";
import { type AgentTree, buildAgentTree } from "../shared/agent-tree";
import type { DensityMetrics } from "../shared/display-settings";
import { useT } from "./i18n";
import { StatusIndicator } from "./status-indicator";

type Navigation = PluginSidebarViewProps["navigation"];
type AgentFilter = (agent: PluginAgentSnapshot) => boolean;

/**
 * Workspaces whose agent list is open. In memory only, so a reload starts with every list closed. A list
 * stays open while it has nothing to show, so it shows again when the next agent starts.
 */
const openLists = new Set<string>();
const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function setAgentListOpen(workspaceKey: string, open: boolean): void {
  if (openLists.has(workspaceKey) === open) return;
  if (open) openLists.add(workspaceKey);
  else openLists.delete(workspaceKey);
  for (const listener of listeners) listener();
}

/** Closes every list, including those of rows that are not mounted (hidden by search or a folded section). */
export function closeAgentLists(): void {
  if (openLists.size === 0) return;
  openLists.clear();
  for (const listener of listeners) listener();
}

export function useAgentListOpen(workspaceKey: string): boolean {
  return useSyncExternalStore(subscribe, () => openLists.has(workspaceKey));
}

const NEWEST_FIRST = ["createdAt", "desc"] as const;
const NEST_INDENT = 12;

/** Starting or working, as the chip counts. */
function isRunning(agent: PluginAgentSnapshot): boolean {
  return agent.status === "running" || agent.status === "initializing";
}

/** Never an agent id. */
const NO_PARENT = "none";
const byParent = (agent: PluginAgentSnapshot) => agent.parentAgentId ?? NO_PARENT;

/** The agent's state as a row dot; a finished agent reads as "attention" until it is opened. */
function indicatorOf(agent: PluginAgentSnapshot): WorkspaceIndicator {
  if (agent.requiresAttention && agent.attentionReason === "permission") return "needs_input";
  if (isRunning(agent)) return "running";
  if (agent.status === "error" || (agent.requiresAttention && agent.attentionReason === "error")) return "failed";
  return agent.requiresAttention ? "attention" : "done";
}

function selectItem(agent: PluginAgentSnapshot) {
  return {
    id: agent.id,
    title: agent.title,
    provider: agent.provider,
    indicator: indicatorOf(agent),
  };
}

function sameItem(left: ReturnType<typeof selectItem> | null, right: ReturnType<typeof selectItem> | null): boolean {
  return (
    left === right ||
    (left !== null &&
      right !== null &&
      left.id === right.id &&
      left.title === right.title &&
      left.provider === right.provider &&
      left.indicator === right.indicator)
  );
}

/**
 * Whether the agent waits on a permission request. Such an agent stays running and its snapshot does not
 * carry the pending requests, so this fetches them from the host, again each time the snapshot changes.
 * Agents that are not running are never asked about.
 */
function useWaitsForPermission(reference: AgentRef, running: boolean): boolean {
  const paseo = usePaseo();
  const updatedAt = useAgent(reference, (agent) => agent.updatedAt);
  const [waits, setWaits] = useState(false);
  useEffect(() => {
    if (!running) {
      setWaits(false);
      return;
    }
    let stale = false;
    void (async () => {
      // Resolving the agent throws while its host is offline; the last known state stays.
      try {
        const result = await paseo.agents.ref(reference).refresh();
        if (!stale) setWaits((result?.agent.pendingPermissions.length ?? 0) > 0);
      } catch {}
    })();
    return () => {
      stale = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paseo, reference.key, updatedAt, running]);
  return waits;
}

/**
 * A workspace's agents under its row: sub-agents (finished ones stay until archived) under their parent, and
 * running agents, newest first. See `buildAgentTree` for what is listed where.
 */
export function WorkspaceAgentList({
  reference,
  navigation,
  activeAgentKey,
  theme,
  metrics,
  inset,
}: {
  reference: WorkspaceRef;
  navigation: Navigation;
  activeAgentKey: string | null;
  theme: PluginTheme;
  metrics: DensityMetrics;
  /** Left edge of the row's title, so the list lines up under it. */
  inset: number;
}) {
  const hosts = useMemo(() => [reference.hostId], [reference.hostId]);
  const inWorkspace = useMemo<AgentFilter>(
    () => (agent) => agent.workspace.key === reference.key && !agent.background,
    [reference.key],
  );
  const runningHere = useMemo<AgentFilter>(() => (agent) => inWorkspace(agent) && isRunning(agent), [inWorkspace]);
  const groups = useAgents({ hosts, where: inWorkspace, orderBy: NEWEST_FIRST, groupBy: byParent });
  const running = useAgents({ hosts, where: runningHere });
  const { top, childrenOf } = useMemo(
    () =>
      buildAgentTree(
        groups.map((group) => ({ parentId: group.key === NO_PARENT ? null : String(group.key), items: group.items })),
        new Set(running.map((agent) => agent.key)),
      ),
    [groups, running],
  );
  return (
    <View style={{ paddingBottom: 4 }}>
      {top.map((agent) => (
        <AgentItem
          key={agent.key}
          reference={agent}
          depth={0}
          childrenOf={childrenOf}
          navigation={navigation}
          activeAgentKey={activeAgentKey}
          theme={theme}
          metrics={metrics}
          inset={inset}
        />
      ))}
    </View>
  );
}

const AgentItem = memo(function AgentItem({
  reference,
  depth,
  childrenOf,
  navigation,
  activeAgentKey,
  theme,
  metrics,
  inset,
}: {
  reference: AgentRef;
  depth: number;
  childrenOf: AgentTree<AgentRef>["childrenOf"];
  navigation: Navigation;
  activeAgentKey: string | null;
  theme: PluginTheme;
  metrics: DensityMetrics;
  inset: number;
}) {
  const t = useT();
  const agent = useAgent(reference, selectItem, sameItem);
  const waitsForPermission = useWaitsForPermission(reference, agent?.indicator === "running");
  const children = childrenOf.get(reference.id) ?? [];
  if (!agent) return null;
  const title = agent.title ?? t("row.untitledAgent");
  const lineHeight = metrics.secondaryLineHeight + 6;
  const isActive = reference.key === activeAgentKey;
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t("a11y.openAgent", { name: title })}
        accessibilityState={{ selected: isActive }}
        onPress={() => navigation.openAgent(reference)}
        style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => ({
          position: "relative",
          flexDirection: "row",
          alignItems: "center",
          gap: 6,
          minHeight: lineHeight,
          marginHorizontal: 4,
          marginVertical: 1,
          borderRadius: 6,
          paddingLeft: Math.max(8, inset + depth * NEST_INDENT - 4),
          paddingRight: 8,
          backgroundColor:
            isActive || pressed ? theme.colors.surface2 : hovered ? theme.colors.surface1 : "transparent",
          opacity: pressed ? 0.8 : 1,
        })}
      >
        {isActive ? (
          <View
            pointerEvents="none"
            style={{
              position: "absolute",
              left: 0,
              top: 3,
              bottom: 3,
              width: 3,
              borderRadius: 2,
              backgroundColor: theme.colors.accent,
            }}
          />
        ) : null}
        <StatusIndicator indicator={waitsForPermission ? "needs_input" : agent.indicator} kind="local_checkout" theme={theme} height={lineHeight} />
        <Text
          numberOfLines={1}
          style={{
            flex: 1,
            minWidth: 0,
            color: agent.indicator === "done" && !isActive ? theme.colors.foregroundMuted : theme.colors.foreground,
            fontSize: metrics.secondaryFontSize,
            lineHeight: metrics.secondaryLineHeight,
            fontWeight: isActive ? "600" : "400",
          }}
        >
          {title}
        </Text>
        <Text style={{ flexShrink: 0, color: theme.colors.foregroundMuted, fontSize: metrics.secondaryFontSize, lineHeight: metrics.secondaryLineHeight }}>
          {agent.provider}
        </Text>
      </Pressable>
      {children.map((child) => (
        <AgentItem
          key={child.key}
          reference={child}
          depth={depth + 1}
          childrenOf={childrenOf}
          navigation={navigation}
          activeAgentKey={activeAgentKey}
          theme={theme}
          metrics={metrics}
          inset={inset}
        />
      ))}
    </>
  );
});
