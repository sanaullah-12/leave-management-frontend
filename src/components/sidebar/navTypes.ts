import type React from "react";

export type NavIcon = React.ComponentType<{ className?: string }>;

export interface PanelItem {
  name: string;
  href: string;
  icon: NavIcon;
  badge?: "notifications";
  /** Match the path exactly - for section landing pages that own sub-routes. */
  exact?: boolean;
}

export interface NavGroup {
  key: string;
  short: string; // rail / tab label
  label: string; // full label
  icon: NavIcon;
  items: PanelItem[];
}

export interface NavBand {
  key: string;
  label: string;
  groups: NavGroup[];
}

/**
 * Everything the Midnight navigation surfaces need to draw, computed once in
 * Layout. The desktop panel, the collapsed rail, the drawer and the More sheet
 * all read the same model, so a page added to the navigation shows up in all
 * four without a second list to keep in step.
 */
export interface NavModel {
  groups: NavGroup[];
  bands: NavBand[];
  activeGroupKey: string;
  isItemActive: (it: PanelItem) => boolean;
  badgeFor: (it: PanelItem) => string | null;
  unreadCount: number;
}

/** One colour per area, all from the Stafhive blues, for the More sheet's section dots and card glows. */
export const GROUP_TINT: Record<string, string> = {
  home: "#3b6cf1",
  leave: "#38bdf8",
  team: "#60a5fa",
  attendance: "#22d3ee",
  wfh: "#7dd3fc",
  payroll: "#93c5fd",
  documents: "#60a5fa",
  voice: "#38bdf8",
  settings: "#94a3b8",
};
