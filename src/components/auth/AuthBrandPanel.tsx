import React, { Suspense } from "react";
import { motion } from "framer-motion";
import AppLogo from "../AppLogo";
import { StafhiveWordmark } from "../StafhiveMark";
import { EASE } from "../../lib/motion";

const EcosystemVisual = React.lazy(() => import("./EcosystemVisual"));

/**
 * The desktop brand half of the authentication screen.
 *
 * It carries the product story - Stafhive is a full HRMS platform, not a leave
 * tool - and nothing else. No authentication state reaches this file, which is
 * what lets the visual layer be swapped or restyled without going near the
 * login logic.
 *
 * The visualisation is code-split: the parent only renders this panel above
 * `lg`, so GSAP and the hero markup are never fetched on a phone.
 */

const PROOF_POINTS = [
  "One employee record",
  "Real-time workforce insight",
  "Built to scale with you",
];

/** Holds the stage's footprint while the hero chunk is in flight. */
const VisualPlaceholder: React.FC = () => (
  <div
    className="relative"
    style={{ width: "min(100%, 560px)", maxHeight: "100%", aspectRatio: "1 / 1" }}
    aria-hidden="true"
  >
    <div className="absolute inset-0 flex items-center justify-center">
      <div className="h-[118px] w-[118px] rounded-full border border-white/10 bg-white/[0.05] backdrop-blur-xl" />
    </div>
  </div>
);

const AuthBrandPanel: React.FC = () => (
  <aside className="relative flex flex-col overflow-hidden">
    {/* Stafhive navy, lit from the top left. */}
    <div
      className="absolute inset-0"
      style={{
        background:
          "radial-gradient(900px circle at 15% 0%, #1d4ed8 0%, transparent 60%), linear-gradient(160deg, #0f1e5a 0%, #0c1849 60%, #0a1440 100%)",
      }}
    />
    {/* Hive grid, faded out towards the edges. */}
    <div
      className="absolute inset-0 opacity-[0.5]"
      style={{
        backgroundImage:
          'url(\"data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%2738.1%27 height=%2766%27 viewBox=%270 0 38.1 66%27%3E%3Cpath d=%27M19.05 0 38.1 11v22L19.05 44 0 33V11zM19.05 44v22%27 fill=%27none%27 stroke=%27%23ffffff%27 stroke-opacity=%27.07%27 stroke-width=%271%27/%3E%3C/svg%3E\")',
        backgroundSize: "38.1px 66px",
        maskImage:
          "radial-gradient(70% 55% at 50% 45%, #000 0%, transparent 100%)",
        WebkitMaskImage:
          "radial-gradient(70% 55% at 50% 45%, #000 0%, transparent 100%)",
      }}
    />

    {/* Brand lockup */}
    <motion.div
      initial={{ opacity: 0, x: -12 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.5, ease: EASE.out }}
      className="relative z-10 flex shrink-0 items-center gap-3 px-8 pt-7"
    >
      <AppLogo size={48} tone="white" />
      <div className="leading-none">
        <StafhiveWordmark tone="white" size={22} />
        <span className="mt-2 block text-[10px] font-semibold uppercase tracking-[0.3em] text-white/60">
          HR Management System
        </span>
      </div>
    </motion.div>

    {/* Ecosystem visualisation */}
    <div className="relative z-10 flex min-h-0 flex-1 items-center justify-center px-8 py-4">
      <Suspense fallback={<VisualPlaceholder />}>
        <EcosystemVisual />
      </Suspense>
    </div>

    {/* Product story */}
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.3, duration: 0.6, ease: EASE.out }}
      className="relative z-10 shrink-0 px-8 pb-7 xl:pb-8"
    >
      <p className="mb-3 text-[10px] text-white/30">
        Sample workspace. Modules marked{" "}
        <span className="text-white/45">Soon</span> are on the Stafhive roadmap.
      </p>

      <h1 className="max-w-xl text-[26px] font-bold leading-[1.15] tracking-tight text-white xl:text-[32px]">
        One workspace for your entire{" "}
        <span className="text-[#38BDF8]">employee lifecycle</span>.
      </h1>
      <p className="mt-2.5 max-w-xl text-[13px] leading-relaxed text-white/55 xl:mt-3 xl:text-sm">
        From hiring and onboarding to attendance, leave, payroll, documents and
        performance - Stafhive brings every part of HR into a single, intelligent
        platform.
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1.5 xl:mt-5">
        {PROOF_POINTS.map((point, i) => (
          <motion.span
            key={point}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 + i * 0.09, duration: 0.45 }}
            className="flex items-center gap-2 text-[11px] font-medium text-white/50 xl:text-xs"
          >
            <span className="h-1 w-1 rounded-full bg-emerald-400/70" />
            {point}
          </motion.span>
        ))}
      </div>
    </motion.div>
  </aside>
);

export default AuthBrandPanel;
