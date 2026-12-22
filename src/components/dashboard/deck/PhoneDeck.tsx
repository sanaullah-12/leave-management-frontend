import React from "react";
import { MorphTabs, MorphTabPanels } from "../../ui/MorphTabs";
import { DeckGrid } from "./primitives";

/**
 * The dashboard on a phone: the same cards as the desktop, split across
 * three screens under one sticky control, because on a narrow screen a card
 * you have to scroll past is a card that costs you the one you came for.
 *
 * The tab lives in `?tab=` (DashboardPage owns it), so a refresh or a shared
 * link opens on the same screen.
 */

export type PhoneTab = "overview" | "charts" | "activity";

interface Props {
  header: React.ReactNode;
  tab: PhoneTab;
  onTabChange: (tab: PhoneTab) => void;
  labels: Record<PhoneTab, string>;
  panels: Record<PhoneTab, React.ReactNode>;
}

const ORDER: PhoneTab[] = ["overview", "charts", "activity"];

const PhoneDeck: React.FC<Props> = ({
  header,
  tab,
  onTabChange,
  labels,
  panels,
}) => (
  <div>
    {header}

    <div className="glass-bar sticky top-[calc(var(--app-bar-h)+var(--safe-top))] z-20 -mx-[max(0.75rem,var(--safe-left))] mb-4 mt-4 px-[max(0.75rem,var(--safe-left))] pt-2">
      <MorphTabs
        value={tab}
        onChange={onTabChange}
        ariaLabel="Dashboard screens"
        variant="line"
        stretch
        options={ORDER.map((key) => ({ value: key, label: labels[key] }))}
      />
    </div>

    <MorphTabPanels value={tab} order={ORDER}>
      <DeckGrid key={tab} className="grid grid-cols-1 gap-4 pb-4">
        {panels[tab]}
      </DeckGrid>
    </MorphTabPanels>
  </div>
);

export default PhoneDeck;
