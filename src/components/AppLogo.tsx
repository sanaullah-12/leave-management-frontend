import React from "react";
import StafhiveMark, { type MarkTone } from "./StafhiveMark";

interface AppLogoProps {
  /** Pixel size of the (square) logo. Default 36. */
  size?: number;
  className?: string;
  /** Default "auto" (follows light/dark). "white" on royal-blue or navy grounds. */
  tone?: MarkTone;
  /** Loading state only. The logo in the chrome stays still. */
  animated?: boolean;
  /** Deprecated (kept for API compatibility). Use `animated`. */
  loop?: boolean;
}

/** Stafhive brand mark, at rest. */
const AppLogo: React.FC<AppLogoProps> = ({
  size = 36,
  className = "",
  tone = "auto",
  animated = false,
}) => <StafhiveMark size={size} className={className} tone={tone} animated={animated} />;

export default AppLogo;
