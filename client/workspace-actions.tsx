import type { PluginTheme, PluginWorkspaceSnapshot } from "@getpaseo/plugin";
import type { WorkspaceRef } from "@getpaseo/plugin/client";
import { usePaseo, useWorkspace, useWorkspaces } from "@getpaseo/plugin/client";
import { Icon, Modal, TextInput, copyText, useToast } from "@getpaseo/plugin/client/ui";
import { type ReactNode, useEffect, useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { groupOfProject } from "../shared/groups";
import { workspaceGroupOf, workspaceGroupsOfProject } from "../shared/workspace-groups";
import { Button, GroupIconView, groupColorValue } from "./group-editor";
import { useGroupPins } from "./group-pins";
import { useGroups } from "./groups";
import { useT } from "./i18n";
import { useWorkspaceGroups } from "./workspace-groups";

type Page = "menu" | "rename" | "group" | "labels" | "archive";

interface MenuTarget {
  title: string;
  name: string;
  directory: string;
  branch: string | null;
  hostId: string;
  projectKey: string;
  pinned: boolean;
  labels: readonly string[];
}

function selectTarget(workspace: PluginWorkspaceSnapshot): MenuTarget {
  return {
    title: workspace.title ?? workspace.name,
    name: workspace.name,
    directory: workspace.directory,
    branch: workspace.branch,
    hostId: workspace.hostId,
    projectKey: workspace.project.key,
    pinned: workspace.pinnedAt !== null,
    labels: workspace.labels,
  };
}

function sameTarget(left: MenuTarget | null, right: MenuTarget | null): boolean {
  if (left === right) return true;
  if (!left || !right) return false;
  return (
    left.title === right.title &&
    left.name === right.name &&
    left.directory === right.directory &&
    left.branch === right.branch &&
    left.hostId === right.hostId &&
    left.projectKey === right.projectKey &&
    left.pinned === right.pinned &&
    left.labels.join("\n") === right.labels.join("\n")
  );
}

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

const byLabel = (workspace: PluginWorkspaceSnapshot) => workspace.labels;

export function MenuItem({
  label,
  icon,
  onPress,
  theme,
  disabled = false,
  trailing,
  role = "button",
  checked,
  danger = false,
  iconColor,
}: {
  label: string;
  icon: string | null;
  onPress(): void;
  theme: PluginTheme;
  disabled?: boolean;
  trailing?: ReactNode;
  role?: "button" | "checkbox";
  checked?: boolean;
  /** Danger color for destructive actions. */
  danger?: boolean;
  /** Overrides the leading icon color. */
  iconColor?: string;
}) {
  const color = danger ? theme.colors.statusDanger : theme.colors.foreground;
  return (
    <Pressable
      accessibilityRole={role}
      accessibilityLabel={label}
      accessibilityState={role === "checkbox" ? { checked, disabled } : { disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => ({
        minHeight: 36,
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
        paddingHorizontal: 10,
        borderRadius: 8,
        backgroundColor: pressed || hovered ? theme.colors.surface2 : "transparent",
        opacity: disabled ? 0.5 : 1,
      })}
    >
      {icon ? (
        <View style={{ width: 18, alignItems: "center" }}>
          <Icon name={icon} color={iconColor ?? (danger ? color : theme.colors.foregroundMuted)} size={14} />
        </View>
      ) : null}
      <Text numberOfLines={1} style={{ flex: 1, minWidth: 0, color, fontSize: 13, lineHeight: 18 }}>
        {label}
      </Text>
      {trailing}
    </Pressable>
  );
}

/** Modal title back button (‹), as on the labels page. */
export function BackButton({ onPress, theme }: { onPress(): void; theme: PluginTheme }) {
  const t = useT();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t("common.back")}
      onPress={onPress}
      hitSlop={8}
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => ({
        width: 24,
        height: 24,
        borderRadius: 6,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: pressed || hovered ? theme.colors.surface2 : "transparent",
      })}
    >
      <Icon name="ChevronLeft" color={theme.colors.foreground} size={16} />
    </Pressable>
  );
}

const inputStyle = (theme: PluginTheme) => ({
  flex: 1,
  minHeight: 34,
  paddingHorizontal: 10,
  borderRadius: 8,
  borderWidth: 1,
  borderColor: theme.colors.border,
  backgroundColor: theme.colors.surface1,
  color: theme.colors.foreground,
  fontSize: 13,
});

/**
 * A workspace's ⋯ actions: copy path, copy branch name, rename, pin, labels, archive.
 * Rename, labels, and the archive confirmation open as pages inside the same modal.
 */
export function WorkspaceActionsModal({
  reference,
  onNewWorkspaceGroup,
  onClose,
  theme,
}: {
  reference: WorkspaceRef | null;
  /** Creates a new workspace group inside `projectKey` and moves `workspaceKey` into it. */
  onNewWorkspaceGroup(projectKey: string, workspaceKey: string): void;
  onClose(): void;
  theme: PluginTheme;
}) {
  const t = useT();
  const paseo = usePaseo();
  const toast = useToast();
  const { groups: groupsDoc } = useGroups();
  const { state: workspaceGroupsState, doc: workspaceGroupsDoc, moveWorkspace } = useWorkspaceGroups();
  const {
    ready: localPinsReady,
    saveError: pinsSaveError,
    isGroupPinned,
    isProjectPinned,
    isAnyLocalPinned,
    setLocalPinScope,
  } = useGroupPins();
  // A hook needs a ref every render; the snapshot of an unknown ref is null.
  const target = useWorkspace(reference ?? "", selectTarget, sameTarget);
  const group = target ? groupOfProject(groupsDoc, target.projectKey) : null;
  const projectWorkspaceGroups = target ? workspaceGroupsOfProject(workspaceGroupsDoc, target.projectKey) : [];
  const currentWorkspaceGroup =
    reference && target ? workspaceGroupOf(workspaceGroupsDoc, target.projectKey, reference.key) : null;
  const groupPinned = reference !== null && target !== null && !target.pinned && group !== null && isGroupPinned(reference.key);
  const projectPinned =
    reference !== null && target !== null && !target.pinned && !groupPinned && isProjectPinned(reference.key);
  const [page, setPage] = useState<Page>("menu");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);
  const [draft, setDraft] = useState("");
  const [query, setQuery] = useState("");

  useEffect(() => {
    setPage("menu");
    setBusy(false);
    setError(null);
    setSaveFailed(false);
    setQuery("");
  }, [reference]);

  // Labels already in use on this workspace's host; the SDK has no label catalog.
  const labelGroups = useWorkspaces({
    where: (workspace) => workspace.hostId === target?.hostId,
    groupBy: byLabel,
  });
  const knownLabels = useMemo(() => {
    const names = new Set(labelGroups.map((group) => group.key));
    for (const label of target?.labels ?? []) names.add(label);
    return [...names].sort((a, b) => a.localeCompare(b));
  }, [labelGroups, target?.labels]);

  const open = reference !== null && target !== null;
  const shownError = error ?? (saveFailed ? (workspaceGroupsState.saveError ?? pinsSaveError ?? t("workspaceMenu.saveFailed")) : null);
  const handle = () => paseo.workspaces.ref(reference!);
  const goTo = (next: Page) => {
    setError(null);
    setSaveFailed(false);
    setPage(next);
  };

  // Settings saves never throw: they resolve to false and leave the reason in `saveError`.
  const run = async (action: () => Promise<unknown>, closeAfter: boolean) => {
    setBusy(true);
    setError(null);
    setSaveFailed(false);
    try {
      if ((await action()) === false) setSaveFailed(true);
      else if (closeAfter) onClose();
    } catch (failure) {
      setError(errorText(failure));
    } finally {
      setBusy(false);
    }
  };

  const copy = (text: string, message: string) =>
    void run(async () => {
      await copyText(text);
      toast.show(message, { variant: "success" });
    }, true);

  const saveTitle = () => {
    if (busy) return;
    const title = draft.trim();
    void run(() => handle().setTitle(title.length > 0 ? title : null), true);
  };

  const toggleLabel = (label: string) => {
    if (busy || !target) return;
    void run(() => handle().setLabel(label, { assigned: !target.labels.includes(label) }), false);
  };

  const createLabel = (name: string) => {
    if (busy) return;
    void run(async () => {
      await handle().setLabel(name, { assigned: true });
      setQuery("");
    }, false);
  };

  // Search filters the labels; a name with no exact (case-insensitive) match can be created.
  const search = query.trim();
  const needle = search.toLowerCase();
  const matches = needle ? knownLabels.filter((label) => label.toLowerCase().includes(needle)) : knownLabels;
  const exact = knownLabels.find((label) => label.toLowerCase() === needle) ?? null;
  const canCreate = search.length > 0 && exact === null;
  const submitQuery = () => {
    if (exact) toggleLabel(exact);
    else if (canCreate) createLabel(search);
  };

  const title =
    page === "rename"
      ? t("workspaceMenu.renameTitle")
      : page === "group"
        ? t("workspaceMenu.moveToGroupTitle")
        : page === "labels"
          ? t("workspaceMenu.labels")
          : page === "archive"
            ? t("workspaceMenu.archiveTitle")
            : (target?.title ?? t("workspaceMenu.fallbackTitle"));

  return (
    <Modal
      title={title}
      icon={
        page === "labels" || page === "group" ? (
          <BackButton onPress={() => goTo("menu")} theme={theme} />
        ) : undefined
      }
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <Modal.Content contentContainerStyle={{ paddingHorizontal: 12, paddingVertical: 12, gap: 2 }}>
        {target && page === "menu" ? (
          <>
            <MenuItem
              label={t("common.copyPath")}
              icon="Copy"
              disabled={busy}
              onPress={() => copy(target.directory, t("common.copiedPath"))}
              theme={theme}
            />
            {target.branch ? (
              <MenuItem
                label={t("workspaceMenu.copyBranch")}
                icon="Copy"
                disabled={busy}
                onPress={() => copy(target.branch!, t("workspaceMenu.copiedBranch"))}
                theme={theme}
              />
            ) : null}
            <MenuItem
              label={t("workspaceMenu.rename")}
              icon="Pencil"
              disabled={busy}
              onPress={() => {
                setDraft(target.title);
                goTo("rename");
              }}
              theme={theme}
            />
            <MenuItem
              label={projectPinned ? t("workspaceMenu.unpinFromProject") : t("workspaceMenu.pinInProject")}
              icon={projectPinned ? "PinOff" : "Pin"}
              trailing={<Icon name="Folder" color={theme.colors.foregroundMuted} size={13} />}
              disabled={busy || !localPinsReady}
              onPress={() =>
                void run(async () => {
                  if (projectPinned) return setLocalPinScope(reference!.key, "none");
                  const ok = await setLocalPinScope(reference!.key, "project");
                  if (ok && target.pinned) await handle().setPinned(false);
                  return ok;
                }, true)
              }
              theme={theme}
            />
            {group ? (
              <MenuItem
                label={
                  groupPinned
                    ? t("workspaceMenu.unpinFromGroup", { name: group.name })
                    : t("workspaceMenu.pinInGroup", { name: group.name })
                }
                icon={groupPinned ? "PinOff" : "Pin"}
                iconColor={group.color ? groupColorValue(group.color, theme) : undefined}
                trailing={
                  group.icon ? (
                    <GroupIconView icon={group.icon} color={groupColorValue(group.color, theme)} size={13} />
                  ) : group.color ? (
                    <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: groupColorValue(group.color, theme) }} />
                  ) : (
                    <Icon name="Folders" color={theme.colors.foregroundMuted} size={13} />
                  )
                }
                disabled={busy || !localPinsReady}
                onPress={() =>
                  void run(async () => {
                    if (groupPinned) return setLocalPinScope(reference!.key, "none");
                    const ok = await setLocalPinScope(reference!.key, "group");
                    if (ok && target.pinned) await handle().setPinned(false);
                    return ok;
                  }, true)
                }
                theme={theme}
              />
            ) : null}
            <MenuItem
              label={target.pinned ? t("workspaceMenu.unpinGlobally") : t("workspaceMenu.pinGlobally")}
              icon={target.pinned ? "PinOff" : "Pin"}
              trailing={<Icon name="Globe" color={theme.colors.foregroundMuted} size={13} />}
              disabled={busy}
              onPress={() =>
                void run(async () => {
                  if (target.pinned) {
                    await handle().setPinned(false);
                    return true;
                  }
                  await handle().setPinned(true);
                  return isAnyLocalPinned(reference!.key) ? setLocalPinScope(reference!.key, "none") : true;
                }, true)
              }
              theme={theme}
            />
            <MenuItem
              label={t("common.moveToGroup")}
              icon="FolderInput"
              disabled={busy || workspaceGroupsState.status !== "ready"}
              onPress={() => goTo("group")}
              trailing={
                <View style={{ flexDirection: "row", alignItems: "center", gap: 6, maxWidth: "45%" }}>
                  {currentWorkspaceGroup ? (
                    <Text
                      numberOfLines={1}
                      style={{
                        flexShrink: 1,
                        color: currentWorkspaceGroup.color
                          ? groupColorValue(currentWorkspaceGroup.color, theme)
                          : theme.colors.foregroundMuted,
                        fontSize: 12,
                      }}
                    >
                      {currentWorkspaceGroup.name}
                    </Text>
                  ) : null}
                  <Icon name="ChevronRight" color={theme.colors.foregroundMuted} size={14} />
                </View>
              }
              theme={theme}
            />
            <MenuItem
              label={t("workspaceMenu.labels")}
              icon="Tag"
              disabled={busy}
              onPress={() => goTo("labels")}
              trailing={<Icon name="ChevronRight" color={theme.colors.foregroundMuted} size={14} />}
              theme={theme}
            />
            <MenuItem label={t("workspaceMenu.archiveEllipsis")} icon="Archive" danger disabled={busy} onPress={() => goTo("archive")} theme={theme} />
          </>
        ) : null}

        {target && page === "rename" ? (
          <View style={{ gap: 12, paddingHorizontal: 8, paddingVertical: 4 }}>
            <TextInput
              value={draft}
              onChangeText={setDraft}
              onSubmitEditing={saveTitle}
              placeholder={target.name}
              placeholderTextColor={theme.colors.foregroundMuted}
              maxLength={200}
              autoFocus
              selectTextOnFocus
              accessibilityLabel={t("workspaceMenu.titleInput")}
              style={inputStyle(theme)}
            />
            <Text style={{ color: theme.colors.foregroundMuted, fontSize: 12, lineHeight: 16 }}>
              {t("workspaceMenu.renameHint")}
            </Text>
            <View style={{ flexDirection: "row", justifyContent: "flex-end", gap: 8 }}>
              <Button label={t("common.back")} onPress={() => goTo("menu")} theme={theme} />
              <Button label={t("common.save")} tone="primary" disabled={busy} onPress={saveTitle} theme={theme} />
            </View>
          </View>
        ) : null}

        {target && reference && page === "group" ? (
          <>
            {projectWorkspaceGroups.map((entry) => {
              const selected = currentWorkspaceGroup?.id === entry.id;
              const entryColor = groupColorValue(entry.color, theme);
              return (
                <MenuItem
                  key={entry.id}
                  label={entry.name}
                  icon={null}
                  disabled={busy}
                  onPress={() => {
                    if (selected) {
                      onClose();
                      return;
                    }
                    void run(() => moveWorkspace(reference.key, entry.id), true);
                  }}
                  trailing={
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                      {entry.icon ? (
                        <GroupIconView icon={entry.icon} color={entryColor} size={13} />
                      ) : entry.color ? (
                        <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: entryColor }} />
                      ) : (
                        <Icon name="Folder" color={theme.colors.foregroundMuted} size={13} />
                      )}
                      {selected ? <Icon name="Check" color={theme.colors.foreground} size={14} /> : null}
                    </View>
                  }
                  theme={theme}
                />
              );
            })}
            {projectWorkspaceGroups.length > 0 ? (
              <View style={{ height: 1, backgroundColor: theme.colors.border, marginVertical: 6 }} />
            ) : null}
            <MenuItem
              label={t("common.ungrouped")}
              icon="FolderMinus"
              disabled={busy}
              onPress={() => {
                if (!currentWorkspaceGroup) {
                  onClose();
                  return;
                }
                void run(() => moveWorkspace(reference.key, null), true);
              }}
              trailing={!currentWorkspaceGroup ? <Icon name="Check" color={theme.colors.foreground} size={14} /> : undefined}
              theme={theme}
            />
            <MenuItem
              label={t("common.newGroupEllipsis")}
              icon="Plus"
              disabled={busy}
              onPress={() => {
                onClose();
                onNewWorkspaceGroup(target.projectKey, reference.key);
              }}
              theme={theme}
            />
          </>
        ) : null}

        {target && page === "labels" ? (
          <>
            <View style={{ paddingBottom: 6 }}>
              <TextInput
                value={query}
                onChangeText={setQuery}
                onSubmitEditing={submitQuery}
                placeholder={t("workspaceMenu.labelSearch")}
                placeholderTextColor={theme.colors.foregroundMuted}
                maxLength={64}
                autoFocus
                accessibilityLabel={t("workspaceMenu.labelSearch")}
                // 1px border + 9px padding puts the text where row content starts (10px).
                style={{ ...inputStyle(theme), paddingHorizontal: 9 }}
              />
            </View>
            {knownLabels.length === 0 && !canCreate ? (
              <Text
                style={{ color: theme.colors.foregroundMuted, fontSize: 13, lineHeight: 18, paddingHorizontal: 10, paddingVertical: 8 }}
              >
                {t("workspaceMenu.noLabels")}
              </Text>
            ) : null}
            {matches.map((label) => {
              const assigned = target.labels.includes(label);
              return (
                <MenuItem
                  key={label}
                  label={label}
                  icon={assigned ? "SquareCheck" : "Square"}
                  iconColor={assigned ? theme.colors.foreground : theme.colors.foregroundMuted}
                  role="checkbox"
                  checked={assigned}
                  disabled={busy}
                  onPress={() => toggleLabel(label)}
                  theme={theme}
                />
              );
            })}
            {canCreate ? (
              <MenuItem
                label={t("workspaceMenu.createLabel", { name: search })}
                icon="Plus"
                disabled={busy}
                onPress={() => createLabel(search)}
                theme={theme}
              />
            ) : null}
          </>
        ) : null}

        {target && page === "archive" ? (
          <View style={{ gap: 12, paddingHorizontal: 8, paddingVertical: 4 }}>
            <Text style={{ color: theme.colors.foreground, fontSize: 13, lineHeight: 18 }}>
              {t("workspaceMenu.archiveConfirm", { name: target.title })}
            </Text>
            <View style={{ flexDirection: "row", justifyContent: "flex-end", gap: 8 }}>
              <Button label={t("common.cancel")} onPress={() => goTo("menu")} theme={theme} />
              <Button
                label={t("workspaceMenu.archive")}
                tone="danger"
                disabled={busy}
                onPress={() =>
                  void run(async () => {
                    const result = await handle().archive();
                    if (result.error) throw new Error(result.error);
                  }, true)
                }
                theme={theme}
              />
            </View>
          </View>
        ) : null}

        {shownError ? (
          <Text style={{ color: theme.colors.statusDanger, fontSize: 12, marginTop: 6, paddingHorizontal: 10 }}>{shownError}</Text>
        ) : null}
      </Modal.Content>
    </Modal>
  );
}
