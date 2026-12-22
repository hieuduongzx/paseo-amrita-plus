import type { PluginServerContext } from "@getpaseo/plugin/server";
import { projectIcon } from "./server/project-icon";
import { appearanceSettings } from "./shared/appearance";
import { displaySettings } from "./shared/display-settings";
import { groupPinsSettings } from "./shared/group-pins";
import { groupsSettings } from "./shared/groups";
import { pinnedOrderSettings } from "./shared/pinned-order";
import { projectIconRpc } from "./shared/project-icon";
import { workspaceGroupsSettings } from "./shared/workspace-groups";
import { workspaceOrderSettings } from "./shared/workspace-order";

export default function contribute(server: PluginServerContext) {
  server.registerSettings(groupsSettings);
  server.registerSettings(appearanceSettings);
  server.registerSettings(displaySettings);
  server.registerSettings(workspaceOrderSettings);
  server.registerSettings(pinnedOrderSettings);
  server.registerSettings(groupPinsSettings);
  server.registerSettings(workspaceGroupsSettings);
  server.handle(projectIconRpc, projectIcon);
  return () => {};
}
