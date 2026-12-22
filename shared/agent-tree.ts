/** What the tree needs to know about an agent. */
export interface AgentTreeRef {
  readonly key: string;
  readonly id: string;
}

export interface AgentTree<Ref extends AgentTreeRef> {
  /** Agents shown at the first level. */
  top: Ref[];
  childrenOf: ReadonlyMap<string, readonly Ref[]>;
}

/**
 * The agents to list under a workspace row, from its agents grouped by parent id (null: no parent).
 * Listed: sub-agents in any state, their parents, and running agents. A sub-agent whose parent is not in the
 * workspace moves to the top. When the workspace has one main agent, the row already stands for it, so its
 * sub-agents sit directly under the row.
 */
export function buildAgentTree<Ref extends AgentTreeRef>(
  groups: readonly { readonly parentId: string | null; readonly items: readonly Ref[] }[],
  runningKeys: ReadonlySet<string>,
): AgentTree<Ref> {
  const present = new Set(groups.flatMap((group) => group.items.map((item) => item.id)));
  const childrenOf = new Map<string, readonly Ref[]>();
  const roots: Ref[] = [];
  const orphans: Ref[] = [];
  for (const { parentId, items } of groups) {
    if (parentId === null) roots.push(...items);
    else if (present.has(parentId)) childrenOf.set(parentId, items);
    else orphans.push(...items);
  }
  const main = roots.length === 1 ? childrenOf.get(roots[0]!.id) : undefined;
  if (main) return { top: [...main, ...orphans], childrenOf };
  return { top: [...roots.filter((item) => childrenOf.has(item.id) || runningKeys.has(item.key)), ...orphans], childrenOf };
}
