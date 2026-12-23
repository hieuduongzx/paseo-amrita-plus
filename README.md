# Amrita+

**My own additions to Paseo, in one plugin.** The first is an organized sidebar; more parts of Paseo can follow.

Based on [Sidebar+](https://github.com/finly/paseo-sidebar-plus) by finly (MIT).

![Amrita+ for Paseo: groups and subgroups, with status, pull requests, checks, diff stats, and services on every row](assets/00-thumbnail.png)

Amrita+ puts your Paseo projects in groups and subgroups, and shows status, pull requests, checks, diff stats, and services on every workspace row.

https://github.com/user-attachments/assets/3d32fc54-c547-4ff6-aab1-5a94cf61741d

- **Remember the branch, but forgot the workspace?** Search by branch, project, label, or host.
- **Too many projects?** Put them in groups and subgroups with colors and icons.
- **Collapsed a project?** Its status dot still tells you when a workspace needs input.
- **PRs merged?** Select those workspaces and archive them together.

![Amrita+ grouped by project, with Pinned, status, pull requests, checks, and services](assets/01-hero.png)

## Get started

Requires Paseo 0.16.0 or later on the daemon and the app.

1. Turn on **Enable plugins** in **Settings > Plugins**.
2. Install Amrita+:

   ```bash
   git clone https://github.com/hieuduongzx/paseo-amrita-plus.git
   paseo plugin install /absolute/path/to/paseo-amrita-plus
   ```

3. Choose **Amrita+** in **Settings > Sidebar**.

You can switch back to the default sidebar in that same setting.

## Why Amrita+

- **Stop clicking into workspaces.** PR state and checks sit right in the row.
- **Know what's running.** Services and ports, at a glance.
- **Set it up once.** Your layout follows you to every device.
- **Make it fit.** Move fields, shrink rows, or go roomy.

## Organize

- **Groups and subgroups**, one level deep, each with a color and an icon or emoji.
- **Drag and drop** groups, subgroups, projects, and Pinned. Long-press on touch.
- **Order** workspaces by name, last activity, or creation date, or drag them into a manual order saved per project.
- **Caps** per section: show the newest few workspaces and hide ones untouched for a set number of days. The rest sit behind a Show more row.
- **Open top workspace**, optional: a click on a project name opens its top workspace.
- **Paseo project icons**, optional: project names show the icon Paseo uses for the project, uploaded in its project settings or found in the repository. Projects without one keep their Amrita+ icon.
- **Pinned** section with its own color and icon.
- **Collapse** groups and projects. They show a count, plus a status dot when work needs attention or is running. Collapse all in the header folds or opens every section, and sections can start collapsed.

![Group editor with colors, icons, and an emoji](assets/03-group-editor.png)

![Collapsed groups and projects with counts and status dots](assets/02-collapsed.png)

## See at a glance

- **Status** for running, needs input, attention, done, and failed.
- **Pull request** number and state: open, draft, merged, or closed. Press it to open the PR.
- **Checks** as passed, pending, or failed count. Show them with text, as an icon only, or hide them.
- **Diff stats**, **running services** (with ports when available), and **labels**.
- **Agents** per workspace, on by default. Press the arrow at the start of a row to unfold its sub-agents and running agents right below it, and open one. Finished sub-agents stay listed until archived.
- **Last activity** time, on by default.
- **Row title** from the workspace title, name, or branch.
- **Background workspaces** stay hidden unless you turn them on.
- **Compact rows** that shrink to one line when there is nothing more to show.

![Grouped by status, with pull requests, checks, diff stats, and services on each row](assets/05-group-by-status.png)

## Find

- **Search** by title, branch, project, label, or host. The search field can be turned off.
- **Filters** by host, project, or label.
- **Jump to current** brings the open workspace back into view.
- **Jump to latest** brings the most recently active workspace into view.
- **Sticky headings** on web and desktop.
- **Group by** project, status, or label.

![Search matching across groups, with Jump to current](assets/06-search.png)

## Act

- **Workspace menu:** copy path or branch, rename, pin, labels, archive.
- **Workspace groups:** group workspaces inside a project. Choose many at once, edit, archive its workspaces, or delete.
- **Pins:** pin a workspace globally, in its project, or in its project's group.
- **Group menu:** edit, new subgroup, move a subgroup to another group or make it top-level, collapse or expand all, delete.
- **Project:** start a workspace with the **+** button. Open its menu to move or style the project, copy its path, or archive workspaces.

![Workspace menu](assets/07-workspace-menu.png)

![Labels picker](assets/08-labels-picker.png)

## Bulk archive

- **Quick picks:** Done, PR merged, Idle > 7 days, All, None.
- **Unselected by default:** running, needs input, pinned, and currently open workspaces, and those with an open or draft PR. You can still pick them.
- **Live progress** with cancel and a failure summary.

![Bulk archive sheet](assets/09-bulk-archive.png)

## Multi-host

With projects on several hosts:

- **Ungrouped projects** split by host.
- **Host tags** on grouped projects, with a color per host.

## Your language, your theme

- **9 languages:** English, Chinese (Simplified), Japanese, Korean, Spanish, French, Portuguese (Brazil), Russian, and Arabic.
- **Theme colors** match Paseo in light and dark.

## What syncs

- **Shared across devices:** groups and subgroups, project, workspace, and Pinned order, project and Pinned colors and icons, and display preferences.
- **Only on this device:** filters, and collapsed groups and projects.

## Settings

Open **Display preferences** with the sliders button to choose row fields, adjust density, or filter by host, project, or label.

![Display preferences](assets/04-display-preferences.png)

## Development

```bash
npm install
npm run typecheck
npm test
paseo plugin install "$PWD" --id amrita-plus
paseo plugin reload amrita-plus
```

## License

[MIT](LICENSE)
