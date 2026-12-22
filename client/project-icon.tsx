import type { PluginTheme } from "@getpaseo/plugin";
import { type ProjectRef, useProject, useRpc } from "@getpaseo/plugin/client";
import { useEffect, useState } from "react";
import { Image, Platform } from "react-native";
import type { Appearance } from "../shared/appearance";
import { projectIconRpc } from "../shared/project-icon";
import { HeadingMark } from "./group-editor";

/** Icons loaded so far, by project key and icon revision (null: none), so a heading that mounts again shows its icon at once. */
const loaded = new Map<string, string | null>();

/** React Native's Image draws SVG and ICO data only on web. */
function drawable(icon: string): boolean {
  return Platform.OS === "web" || !/^data:image\/(svg\+xml|x-icon)/.test(icon);
}

/**
 * Paseo's own icon for the project as a data URI, or null: off, not loaded yet, or no icon.
 * Asked again when Paseo reports another icon revision.
 */
function useProjectIcon(reference: ProjectRef, enabled: boolean): string | null {
  const revision = useProject(reference, (project) => project.iconRevision);
  const getIcon = useRpc(projectIconRpc);
  const [, setLoads] = useState(0);
  // "automatic:none:…" is Paseo's revision for a project without an icon.
  const wanted = enabled && revision && !revision.startsWith("automatic:none");
  const key = wanted ? `${reference.key}\n${revision}` : null;
  useEffect(() => {
    if (key === null || !revision || loaded.has(key)) return;
    let current = true;
    getIcon({ projectId: reference.id, revision }).then(
      ({ icon }) => {
        loaded.set(key, icon && drawable(icon) ? icon : null);
        if (current) setLoads((count) => count + 1);
      },
      // A failed call is not kept: the heading asks again when it next mounts.
      () => {},
    );
    return () => {
      current = false;
    };
  }, [key, reference, revision, getIcon]);
  return key === null ? null : (loaded.get(key) ?? null);
}

/** A project heading's mark: Paseo's project icon when `paseoIcon` is on and the project has one, else the Amrita+ mark. */
export function ProjectMark({
  reference,
  paseoIcon,
  appearance,
  theme,
  fontSize,
}: {
  reference: ProjectRef;
  paseoIcon: boolean;
  appearance: Appearance;
  theme: PluginTheme;
  fontSize: number;
}) {
  const icon = useProjectIcon(reference, paseoIcon);
  if (!icon) return <HeadingMark appearance={appearance} theme={theme} fontSize={fontSize} />;
  return <Image source={{ uri: icon }} style={{ width: fontSize + 3, height: fontSize + 3, borderRadius: 3 }} />;
}
