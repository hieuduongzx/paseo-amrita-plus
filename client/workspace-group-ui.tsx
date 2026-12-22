import type { PluginTheme, WorkspaceIndicator } from "@getpaseo/plugin";
import { Icon, Modal, TextInput } from "@getpaseo/plugin/client/ui";
import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import type { WorkspaceGroup } from "../shared/workspace-groups";
import { CountChip } from "./count-chip";
import { AppearanceFields, Button, GroupIconView, groupColorValue } from "./group-editor";
import { useT } from "./i18n";
import { UrgentDot } from "./urgent-status";
import { MenuItem } from "./workspace-actions";
import { type WorkspaceGroupDraft, useWorkspaceGroups } from "./workspace-groups";

const EMPTY_DRAFT: WorkspaceGroupDraft = { name: "", color: null, icon: null };
const SHOW_ACTIONS_ALWAYS = true;

function FieldLabel({ title, theme }: { title: string; theme: PluginTheme }) {
  return (
    <Text
      style={{
        color: theme.colors.foregroundMuted,
        fontSize: 11,
        lineHeight: 16,
        fontWeight: "600",
        letterSpacing: 0.6,
        textTransform: "uppercase",
        marginBottom: 6,
      }}
    >
      {title}
    </Text>
  );
}

/**
 * A workspace group heading inside a project: collapse chevron, icon/color dot, name, urgent dot (when collapsed),
 * workspace count, and a ⋯ menu button.
 */
export function WorkspaceGroupHeader({
  group,
  collapsed,
  count,
  status = null,
  indent,
  onToggle,
  onMenu,
  pressProps,
  theme,
  fontSize,
  lineHeight,
}: {
  group: WorkspaceGroup;
  collapsed: boolean;
  count: number;
  status?: WorkspaceIndicator | null;
  indent: number;
  onToggle(): void;
  onMenu(): void;
  pressProps?: { onLongPress?(): void; onPressOut?(): void; delayLongPress?: number };
  theme: PluginTheme;
  fontSize: number;
  lineHeight: number;
}) {
  const t = useT();
  const [hovered, setHovered] = useState(false);
  const [buttonHovered, setButtonHovered] = useState(false);
  const color = groupColorValue(group.color, theme);
  const showActions = SHOW_ACTIONS_ALWAYS || hovered || buttonHovered;
  return (
    <View style={{ paddingTop: 3, paddingHorizontal: 4 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t(collapsed ? "a11y.expandGroup" : "a11y.collapseGroup", { name: group.name })}
        accessibilityState={{ expanded: !collapsed }}
        onHoverIn={() => setHovered(true)}
        onHoverOut={() => setHovered(false)}
        onPress={onToggle}
        {...pressProps}
        style={({ pressed }) => ({
          flexDirection: "row",
          alignItems: "center",
          gap: 6,
          borderRadius: 6,
          paddingLeft: Math.max(8, indent - 4),
          paddingRight: 4,
          paddingVertical: 4,
          backgroundColor: pressed ? theme.colors.surface2 : hovered ? theme.colors.surface1 : "transparent",
          opacity: pressed ? 0.8 : 1,
        })}
      >
        <Icon name={collapsed ? "ChevronRight" : "ChevronDown"} color={theme.colors.foregroundMuted} size={fontSize} />
        {group.icon ? (
          <GroupIconView icon={group.icon} color={color} size={fontSize + 1} />
        ) : group.color ? (
          <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: color }} />
        ) : (
          <Icon name="Folder" color={theme.colors.foregroundMuted} size={fontSize} />
        )}
        <Text
          numberOfLines={1}
          style={{
            flex: 1,
            minWidth: 0,
            color: group.color ? color : theme.colors.foregroundMuted,
            fontSize,
            lineHeight,
            fontWeight: "600",
          }}
        >
          {group.name}
        </Text>
        {collapsed ? <UrgentDot indicator={status} theme={theme} /> : null}
        <CountChip count={count} theme={theme} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("a11y.groupActions", { name: group.name })}
          onHoverIn={() => setButtonHovered(true)}
          onHoverOut={() => setButtonHovered(false)}
          onPress={onMenu}
          style={({ pressed }) => ({
            width: 28,
            height: 28,
            marginVertical: -4,
            marginLeft: 2 - 6,
            borderRadius: 6,
            alignItems: "center",
            justifyContent: "center",
            opacity: showActions ? 1 : 0,
            backgroundColor: pressed || buttonHovered ? theme.colors.surface2 : "transparent",
          })}
        >
          <Icon name="Ellipsis" color={theme.colors.foregroundMuted} size={14} />
        </Pressable>
      </Pressable>
    </View>
  );
}

/** Target for creating or editing a workspace group inside a project. */
export type WorkspaceGroupEditorTarget =
  | { mode: "create"; projectKey: string; initialWorkspaceKey?: string | null }
  | { mode: "edit"; group: WorkspaceGroup };

/** Create or edit a workspace group inside a project (name, color, Lucide icon or emoji). */
export function WorkspaceGroupEditorModal({
  target,
  onClose,
  theme,
}: {
  target: WorkspaceGroupEditorTarget | null;
  onClose(): void;
  theme: PluginTheme;
}) {
  const t = useT();
  const { state, createWorkspaceGroup, updateWorkspaceGroup } = useWorkspaceGroups();
  const [draft, setDraft] = useState<WorkspaceGroupDraft>(EMPTY_DRAFT);
  const [emoji, setEmoji] = useState("");
  const [busy, setBusy] = useState(false);

  const open = target !== null;
  const editing = target?.mode === "edit" ? target.group : null;

  useEffect(() => {
    if (!open) return;
    const initial = editing ? { name: editing.name, color: editing.color, icon: editing.icon } : EMPTY_DRAFT;
    setDraft(initial);
    setEmoji(initial.icon?.kind === "emoji" ? initial.icon.value : "");
    setBusy(false);
  }, [open, editing]);

  const ready = state.status === "ready";
  const name = draft.name.trim();
  const canSave = ready && !busy && name.length > 0;

  const run = async (action: () => Promise<boolean>) => {
    setBusy(true);
    const ok = await action();
    setBusy(false);
    if (ok) onClose();
  };

  const save = () => {
    if (!canSave || !target) return;
    const next = { ...draft, name };
    void run(() =>
      target.mode === "edit"
        ? updateWorkspaceGroup(target.group.id, next)
        : createWorkspaceGroup(target.projectKey, next, target.initialWorkspaceKey ?? null),
    );
  };

  return (
    <Modal
      title={editing ? t("editor.editProjectGroup") : t("editor.newProjectGroup")}
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <Modal.Content contentContainerStyle={{ paddingHorizontal: 20, paddingVertical: 16, gap: 16 }}>
        <View>
          <FieldLabel title={t("editor.name")} theme={theme} />
          <TextInput
            value={draft.name}
            onChangeText={(text) => setDraft((current) => ({ ...current, name: text }))}
            onSubmitEditing={save}
            placeholder={t("editor.groupName")}
            placeholderTextColor={theme.colors.foregroundMuted}
            maxLength={80}
            autoFocus
            accessibilityLabel={t("editor.groupName")}
            style={{
              minHeight: 34,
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

        <AppearanceFields
          value={draft}
          onChange={(next) => setDraft((current) => ({ ...current, color: next.color, icon: next.icon }))}
          emoji={emoji}
          onEmojiChange={setEmoji}
          theme={theme}
        />

        {state.saveError ? (
          <Text style={{ color: theme.colors.statusDanger, fontSize: 12 }}>{state.saveError}</Text>
        ) : null}

        <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 4 }}>
          <View style={{ flex: 1 }} />
          <Button label={t("common.cancel")} onPress={onClose} theme={theme} />
          <Button
            label={editing ? t("common.save") : t("common.create")}
            tone="primary"
            disabled={!canSave}
            onPress={save}
            theme={theme}
          />
        </View>
      </Modal.Content>
    </Modal>
  );
}

type MenuPage = "menu" | "delete";

/** A workspace group's ⋯ actions: choose workspaces, edit, archive workspaces (bulk sheet), and delete (with confirm). */
export function WorkspaceGroupMenuModal({
  group,
  empty,
  onChoose,
  onEdit,
  onArchiveMany,
  onClose,
  theme,
}: {
  group: WorkspaceGroup | null;
  /** No workspaces to archive. */
  empty: boolean;
  onChoose(group: WorkspaceGroup): void;
  onEdit(group: WorkspaceGroup): void;
  /** Opens the bulk archive sheet; nothing archives from the menu itself. */
  onArchiveMany(group: WorkspaceGroup): void;
  onClose(): void;
  theme: PluginTheme;
}) {
  const t = useT();
  const { state, deleteWorkspaceGroup } = useWorkspaceGroups();
  const [page, setPage] = useState<MenuPage>("menu");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setPage("menu");
    setBusy(false);
  }, [group?.id]);

  const ready = state.status === "ready";
  const run = async (action: () => Promise<boolean>) => {
    setBusy(true);
    const ok = await action();
    setBusy(false);
    if (ok) onClose();
  };

  return (
    <Modal
      title={page === "delete" ? t("groupMenu.deleteGroupTitle") : (group?.name ?? t("groupMenu.fallbackTitle"))}
      open={group !== null}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <Modal.Content contentContainerStyle={{ paddingHorizontal: 12, paddingVertical: 12, gap: 2 }}>
        {group && page === "menu" ? (
          <>
            <MenuItem
              label={t("groupMenu.chooseWorkspaces")}
              icon="ListChecks"
              disabled={busy || !ready}
              onPress={() => onChoose(group)}
              theme={theme}
            />
            <MenuItem
              label={t("groupMenu.editGroup")}
              icon="Pencil"
              disabled={busy}
              onPress={() => onEdit(group)}
              theme={theme}
            />
            <View style={{ height: 1, backgroundColor: theme.colors.border, marginVertical: 6 }} />
            <MenuItem
              label={t("projectMenu.archiveWorkspaces")}
              icon="Archive"
              danger
              disabled={busy || empty}
              onPress={() => onArchiveMany(group)}
              theme={theme}
            />
            <MenuItem
              label={t("groupMenu.deleteGroup")}
              icon="Trash2"
              danger
              disabled={busy || !ready}
              onPress={() => setPage("delete")}
              theme={theme}
            />
          </>
        ) : null}

        {group && page === "delete" ? (
          <View style={{ gap: 12, paddingHorizontal: 8, paddingVertical: 4 }}>
            <Text style={{ color: theme.colors.foreground, fontSize: 13, lineHeight: 18 }}>
              {t("groupMenu.deleteProjectGroupConfirm", { name: group.name })}
            </Text>
            <View style={{ flexDirection: "row", justifyContent: "flex-end", gap: 8 }}>
              <Button label={t("common.cancel")} onPress={() => setPage("menu")} theme={theme} />
              <Button
                label={t("common.delete")}
                tone="danger"
                disabled={busy || !ready}
                onPress={() => void run(() => deleteWorkspaceGroup(group.id))}
                theme={theme}
              />
            </View>
          </View>
        ) : null}

        {state.saveError ? (
          <Text style={{ color: theme.colors.statusDanger, fontSize: 12, marginTop: 6, paddingHorizontal: 10 }}>
            {state.saveError}
          </Text>
        ) : null}
      </Modal.Content>
    </Modal>
  );
}
