Amrita+ is a sidebar view where you create groups for your projects, or group workspaces by status or label. Workspace rows show agent status and can include branch, pull request, checks, and service details.

## Setup

- Requires Paseo 0.16.0 or later on the daemon and the app.
- After installing, choose **Amrita+** in **Settings > Sidebar**. Pick the default sidebar there to switch back.
- Select the sliders button at the top of the view to open **Display preferences**. Change row fields, text size, row height, or indentation there.
- Available in English, Chinese (Simplified), Japanese, Korean, Spanish, French, Portuguese (Brazil), Russian, and Arabic.

## Organize

- **Groups and subgroups:** put projects in groups, one subgroup level deep, each with a color and an icon or emoji.
- **Drag to arrange:** reorder groups, subgroups, projects, and Pinned workspaces, or drag a project into another group. On touch, long-press first.
- **Collapse:** collapsed groups and projects show a count, plus a status dot when work needs attention or is running. Collapse all in the header folds or opens every section at once. Sections can also start collapsed.
- **Open top workspace:** optional. A click on a project name opens its top workspace, and the chevron folds the project.
- **Project icons:** optional. Project names show Paseo's own project icon, uploaded in Paseo's project settings or found in the repository, in place of the Amrita+ icon. Projects without one keep their Amrita+ icon.
- **Group by:** project, status, or label.
- **Order:** by name, last activity, or creation date, or Manual to drag workspaces into a saved order. In Manual, New workspaces picks where undragged ones sit.
- **Caps:** show the newest few workspaces per project or label section, and hide ones untouched for a set number of days. The rest sit behind a Show more row, the header count stays the full one, the open workspace always shows, and searching or filtering ignores the caps.

## Workspace rows

- **Status:** running, needs input, attention, done, or failed.
- **Line 1:** the title, how many agents are running (sub-agents included), and last activity, each when its option is on.
- **Agents:** press the arrow at the start of a row to unfold its sub-agents and running agents below it, with sub-agents under their parent, and open one. Finished sub-agents stay listed until archived.
- **Row title:** the workspace title, name, or branch.
- **Fields:** branch, project, pull request, checks, diff stats, running services, and labels. Put each on line 2 or line 3, or hide it. Pinned rows keep their project visible.
- **Pull requests:** number and state, when the host has them. Press a pull request with a link to open it in your browser.
- **Checks:** shown with text, as an icon only, or hidden.
- **Services:** running services, with ports when available.
- **Short rows:** empty lines collapse, so simple workspaces stay one line tall.
- **Background workspaces:** hidden unless you turn on Show background workspaces.

## Find

- **Search:** matches title, branch, project, label, and host. The search field can be turned off in Display preferences.
- **Filters:** by host, project, or label.
- **Jump to current:** brings the open workspace back into view and expands its group if needed.
- **Jump to latest:** brings the most recently active workspace into view.
- **Sticky headings:** keep the current group and project in view on web and desktop.

## Act

- **Workspace menu:** copy path or branch, rename, pin, labels, and archive with a confirm step.
- **Project menu:** new workspace, copy path, color and icon, move to group, and archive workspaces.
- **Workspace groups:** group workspaces inside a project, choose which workspaces belong to a group, and archive a group's workspaces in bulk.
- **Pins:** pin a workspace globally, in its project, or in its project's group.
- **Group menu:** edit, new subgroup, move a subgroup to another group or make it a top-level group, collapse or expand all projects, and delete.
- **Bulk archive:** archive many workspaces from a project at once, with quick picks for done, merged, and idle workspaces. Running, needs input, pinned, and currently open workspaces, and those with an open or draft PR, are unselected by default.

## Data access

- Reads workspaces, projects, agents, and hosts from your connected Paseo hosts. This includes pull request, checks, and service details.
- With Paseo project icons on, reads the project's icon image on the host: the one uploaded in Paseo's project settings, or an icon file in the project folder.
- Changes a workspace (rename, pin, labels, archive) only when you choose that action.
- Groups, project order, heading colors and icons, display preferences, and manual workspace and Pinned order are saved in plugin settings on the Paseo host and shared by its devices.
- Filters and collapsed state are saved on each device.
- Contacts no service outside Paseo. Pull request links open in your browser.

Based on Sidebar+ by finly, under the MIT license.
