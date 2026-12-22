import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  AdjustmentsHorizontalIcon,
  BuildingOffice2Icon,
  ShieldCheckIcon,
  UserIcon,
} from "@heroicons/react/24/outline";
import { useAuth } from "../context/AuthContext";
import IdentityCard from "../components/account/IdentityCard";
import ProfileSection from "../components/account/ProfileSection";
import SecuritySection from "../components/account/SecuritySection";
import PreferencesSection from "../components/account/PreferencesSection";
import OrganizationSection from "../components/account/OrganizationSection";
import { DECK_EASE } from "../components/dashboard/deck/motionKit";

/**
 * Account
 * -------
 * One page for both roles: the person as a staff pass on the left, with a
 * section index under it that follows the scroll, and the settings on the
 * right. Every control here takes effect: profile fields and the password
 * are saved on the server, appearance, language and notifications apply on
 * the spot. An admin also gets the company, with links to the screens where
 * its settings are actually kept.
 */

type SectionId = "profile" | "security" | "preferences" | "organization";

const ProfilePage: React.FC = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const reduce = useReducedMotion();

  const sections = React.useMemo(
    () =>
      [
        { id: "profile", label: "Profile", icon: UserIcon },
        { id: "security", label: "Security", icon: ShieldCheckIcon },
        {
          id: "preferences",
          label: "Preferences",
          icon: AdjustmentsHorizontalIcon,
        },
        ...(isAdmin
          ? [
              {
                id: "organization",
                label: "Organization",
                icon: BuildingOffice2Icon,
              },
            ]
          : []),
      ] as { id: SectionId; label: string; icon: typeof UserIcon }[],
    [isAdmin],
  );

  const [active, setActive] = React.useState<SectionId>("profile");

  // The section nearest the top of the viewport is the one marked in the index.
  React.useEffect(() => {
    const els = sections
      .map((s) => document.getElementById(s.id))
      .filter(Boolean) as HTMLElement[];
    if (!els.length) return;
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id as SectionId);
      },
      { rootMargin: "-20% 0px -60% 0px", threshold: 0 },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [sections]);

  const go = (id: SectionId) => {
    setActive(id);
    document
      .getElementById(id)
      ?.scrollIntoView({
        behavior: reduce ? "auto" : "smooth",
        block: "start",
      });
  };

  const fadeIn = (i: number) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y: 18 },
          animate: { opacity: 1, y: 0 },
          transition: {
            duration: 0.55,
            delay: 0.08 + i * 0.07,
            ease: DECK_EASE,
          },
        };

  return (
    <div className="pb-24">
      <motion.header {...fadeIn(0)} className="mb-7">
        <p className="deck-overline text-brand-700 dark:text-brand-300">
          Account
        </p>
        <h1 className="mt-1 text-[30px] font-bold tracking-[-0.02em] text-gray-900 dark:text-white">
          Your account
        </h1>
        <p className="mt-1 text-[14px] text-gray-500 dark:text-gray-400">
          {isAdmin
            ? "Your own details, sign-in and preferences, and where your company's settings live."
            : "Your details, sign-in and preferences."}
        </p>
      </motion.header>

      <div className="grid items-start gap-6 xl:grid-cols-[320px_minmax(0,1fr)]">
        <div className="space-y-4 xl:sticky xl:top-24">
          <IdentityCard />

          <nav
            aria-label="Account sections"
            className="deck-card hidden !h-auto !p-2 xl:block"
          >
            {sections.map((s) => {
              const on = active === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => go(s.id)}
                  aria-current={on ? "true" : undefined}
                  className={`deck-focus relative flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-[13.5px] font-semibold transition-colors ${
                    on
                      ? "text-brand-800 dark:text-white"
                      : "text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
                  }`}
                >
                  {on && (
                    <motion.span
                      layoutId="acct-nav"
                      className="absolute inset-0 rounded-xl bg-brand-50 dark:bg-white/[0.07]"
                      transition={
                        reduce
                          ? { duration: 0 }
                          : { type: "spring", stiffness: 460, damping: 36 }
                      }
                    />
                  )}
                  <s.icon className="relative h-[18px] w-[18px]" />
                  <span className="relative">{s.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="min-w-0 space-y-6">
          <motion.div {...fadeIn(1)}>
            <ProfileSection />
          </motion.div>
          <motion.div {...fadeIn(2)}>
            <SecuritySection />
          </motion.div>
          <motion.div {...fadeIn(3)}>
            <PreferencesSection />
          </motion.div>
          {isAdmin && (
            <motion.div {...fadeIn(4)}>
              <OrganizationSection />
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;
