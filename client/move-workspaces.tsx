import type { PluginTheme, PluginWorkspaceSnapshot } from "@getpaseo/plugin";
import { useWorkspaces } from "@getpaseo/plugin/client";
import { FlatList, Modal, TextInput } from "@getpaseo/plugin/client/ui";
import { useCallback, useMemo, useState } from "react";
import { Text, View } from "react-native";
import type { WorkspaceGroup } from "../shared/workspace-groups";
import { WorkspaceChoice } from "./bulk-archive";
import { Button } from "./group-editor";
import { useT } from "./i18n";
import { BackButton } from "./workspace-actions";
import { useWorkspaceGroups } from "./workspace-groups";

type Snapshot = PluginWorkspaceSnapshot;

const NO_REASONS: readonly never[] = [];

const byName = (a: Snapshot, b: Snapshot) =>
  (a.title ?? a.name).localeCompare(b.title ?? b.name) || a.id.localeCompare(b.id);

function ChooseWorkspacesBody({
  group,
  includeBackground,
  onClose,
  theme,
}: {
  group: WorkspaceGroup;
  includeBackground: boolean;
  onClose(): void;
  theme: PluginTheme;
}) {
  const t = useT();
  const { state, doc, setGroupMembers } = useWorkspaceGroups();
  const [query, setQuery] = useState("");
  /** Only what the user changed, so unchanged rows keep following the saved membership. */
  const [changes, setChanges] = useState<ReadonlyMap<string, boolean>>(new Map());
  const [busy, setBusy] = useState(false);
  const needle = query.trim().toLowerCase();

  const inProject = useCallback(
    (workspace: Snapshot) =>
      workspace.project.key === group.projectKey &&
      workspace.archivingAt === null &&
      (includeBackground || !workspace.background),
    [group.projectKey, includeBackground],
  );
  const workspaces = useWorkspaces({ where: inProject, orderBy: byName });
  const matching = useWorkspaces({
    where: useCallback(
      (workspace: Snapshot) =>
        inProject(workspace) &&
        (!needle ||
          (workspace.title ?? workspace.name).toLowerCase().includes(needle) ||
          (workspace.branch ?? "").toLowerCase().includes(needle)),
      [inProject, needle],
    ),
    orderBy: byName,
  });

  const groupNames = useMemo(() => new Map(doc.groups.map((entry) => [entry.id, entry.name])), [doc.groups]);
  const isMember = (key: string) => doc.membership[key] === group.id;
  const isChecked = (key: string) => changes.get(key) ?? isMember(key);

  // Covers every workspace of the project, so a selection hidden by the filter is still saved.
  const add = workspaces.map((ref) => ref.key).filter((key) => isChecked(key) && !isMember(key));
  const remove = workspaces.map((ref) => ref.key).filter((key) => !isChecked(key) && isMember(key));
  const count = workspaces.filter((ref) => isChecked(ref.key)).length;
  const canSave = state.status === "ready" && !busy && add.length + remove.length > 0;

  const save = async () => {
    if (!canSave) return;
    setBusy(true);
    const ok = await setGroupMembers(group.id, add, remove);
    setBusy(false);
    if (ok) onClose();
  };

  return (
    <View style={{ flex: 1, minHeight: 0 }}>
      <View style={{ paddingHorizontal: 12, paddingVertical: 12, borderBottomWidth: 1, borderColor: theme.colors.border }}>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder={t("bulkArchive.filter")}
          placeholderTextColor={theme.colors.foregroundMuted}
          accessibilityLabel={t("bulkArchive.filter")}
          autoCapitalize="none"
          autoCorrect={false}
          style={{
            minHeight: 32,
            paddingHorizontal: 10,
            borderRadius: 8,
            borderWidth: 1,
            borderColor: theme.colors.border,
            backgroundColor: theme.colors.surface1,
            color: theme.colors.foreground,
            fontSize: 13,
          }}
        />
      </View>
      <FlatList
        data={matching}
        keyExtractor={(ref) => ref.key}
        style={{ flex: 1, minHeight: 0 }}
        contentContainerStyle={{ paddingHorizontal: 2, paddingVertical: 8 }}
        initialNumToRender={20}
        windowSize={7}
        extraData={[changes, doc]}
        ListEmptyComponent={
          <Text style={{ color: theme.colors.foregroundMuted, fontSize: 13, padding: 16 }}>
            {workspaces.length === 0 ? t("empty.projectGroup") : t("bulkArchive.noMatches")}
          </Text>
        }
        renderItem={({ item }) => {
          const current = doc.membership[item.key];
          const other = current && current !== group.id ? groupNames.get(current) : undefined;
          return (
            <WorkspaceChoice
              reference={item}
              reasons={NO_REASONS}
              detail={other}
              checked={isChecked(item.key)}
              onToggle={(key) => setChanges((previous) => new Map(previous).set(key, !(previous.get(key) ?? isMember(key))))}
              theme={theme}
            />
          );
        }}
      />
      {state.saveError ? (
        <Text style={{ color: theme.colors.statusDanger, fontSize: 12, paddingHorizontal: 12, paddingBottom: 8 }}>
          {state.saveError}
        </Text>
      ) : null}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
          paddingHorizontal: 12,
          paddingVertical: 10,
          borderTopWidth: 1,
          borderColor: theme.colors.border,
        }}
      >
        <Text numberOfLines={1} style={{ flex: 1, minWidth: 0, color: theme.colors.foregroundMuted, fontSize: 12 }}>
          {t("bulkArchive.selectedCount", { count })}
        </Text>
        <Button label={t("common.cancel")} onPress={onClose} theme={theme} />
        <Button label={t("common.save")} tone="primary" disabled={!canSave} onPress={() => void save()} theme={theme} />
      </View>
    </View>
  );
}

/** Choose which of a project's workspaces belong to a workspace group, many at once. */
export function ChooseWorkspacesModal({
  group,
  includeBackground,
  onBack,
  onClose,
  theme,
}: {
  group: WorkspaceGroup | null;
  includeBackground: boolean;
  onBack(group: WorkspaceGroup): void;
  onClose(): void;
  theme: PluginTheme;
}) {
  const t = useT();
  return (
    <Modal
      title={group ? t("groupMenu.workspacesIn", { name: group.name }) : t("groupMenu.fallbackTitle")}
      icon={group ? <BackButton onPress={() => onBack(group)} theme={theme} /> : undefined}
      open={group !== null}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <Modal.Content scrollable={false} contentContainerStyle={{ padding: 0, gap: 0 }}>
        {group ? (
          <ChooseWorkspacesBody
            key={group.id}
            group={group}
            includeBackground={includeBackground}
            onClose={onClose}
            theme={theme}
          />
        ) : null}
      </Modal.Content>
    </Modal>
  );
}
