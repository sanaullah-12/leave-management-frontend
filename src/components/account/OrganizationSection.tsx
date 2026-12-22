import React from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowUpRightIcon,
  BuildingOffice2Icon,
  ClockIcon,
  DocumentTextIcon,
  RectangleGroupIcon,
  UsersIcon,
} from "@heroicons/react/24/outline";
import { useAuth } from "../../context/AuthContext";
import { DECK_EASE } from "../dashboard/deck/motionKit";
import { Section } from "./fields";

/**
 * The admin's company, and where each part of it is really set.
 *
 * Company settings are not kept on this page: leave rules, departments, the
 * people and the arrival rule each live on their own screen and take effect
 * from there. This section names the company and points at those screens,
 * rather than offering fields that would change nothing.
 */

const PLACES = [
  {
    to: "/leave-policies",
    icon: DocumentTextIcon,
    title: "Leave policies",
    text: "Yearly allowances and overlap rules for every leave type.",
  },
  {
    to: "/departments",
    icon: RectangleGroupIcon,
    title: "Departments",
    text: "The teams people belong to.",
  },
  {
    to: "/employees",
    icon: UsersIcon,
    title: "Employees",
    text: "Invite people, set roles, designations and device IDs.",
  },
  {
    to: "/attendance",
    icon: ClockIcon,
    title: "Attendance and arrival rule",
    text: "The device, and the time after which an arrival is late.",
  },
];

const OrganizationSection = React.forwardRef<HTMLElement>((_, ref) => {
  const { user } = useAuth();
  const reduce = useReducedMotion();
  return (
    <Section
      ref={ref}
      id="organization"
      icon={BuildingOffice2Icon}
      title="Organization"
      caption="Your company, and where each of its settings is managed."
    >
      <div className="flex items-center gap-4 rounded-2xl bg-[var(--deck-well)] p-4">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-gray-900 text-[17px] font-bold text-white dark:bg-white dark:text-gray-900">
          {(user?.company || "?").trim().charAt(0).toUpperCase()}
        </span>
        <div className="min-w-0">
          <p className="truncate text-[16px] font-bold text-gray-900 dark:text-white">
            {user?.company || "-"}
          </p>
          <p className="text-[12.5px] text-gray-500 dark:text-gray-400">
            You manage this company as an administrator.
          </p>
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {PLACES.map((p, i) => (
          <motion.div
            key={p.to}
            initial={reduce ? false : { opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-40px" }}
            transition={{ duration: 0.45, delay: i * 0.06, ease: DECK_EASE }}
          >
            <Link
              to={p.to}
              className="deck-focus group flex h-full items-start gap-3 rounded-2xl border border-[var(--deck-line)] p-4 transition-[border-color,background] hover:border-[rgb(var(--brand-500)/0.45)] hover:bg-[var(--deck-well)]"
            >
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700 dark:bg-brand-400/15 dark:text-brand-200">
                <p.icon className="h-5 w-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[13.5px] font-semibold text-gray-900 dark:text-white">
                  {p.title}
                </span>
                <span className="mt-0.5 block text-[12.5px] text-gray-500 dark:text-gray-400">
                  {p.text}
                </span>
              </span>
              <ArrowUpRightIcon className="h-4 w-4 shrink-0 text-gray-300 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-brand-600 dark:text-gray-600" />
            </Link>
          </motion.div>
        ))}
      </div>
    </Section>
  );
});
OrganizationSection.displayName = "OrganizationSection";

export default OrganizationSection;
