import React from "react";
import {
  ArrowRightIcon,
  ArrowUpRightIcon,
  ChartBarIcon,
  ChevronRightIcon,
  ClockIcon,
  DocumentArrowDownIcon,
  DocumentChartBarIcon,
  MagnifyingGlassIcon,
  TableCellsIcon,
  UserGroupIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import {
  Card,
  CardHead,
  EmptyNote,
  Face,
  Shimmer,
} from "../dashboard/deck/primitives";
import { CountUp, useSeen } from "../dashboard/deck/motionKit";
import SmoothArea, { type AreaPoint } from "../dashboard/deck/SmoothArea";

/**
 * The cards of the Reports page, built from the dashboard's deck so the page
 * reads as part of the same product.
 *
 * Reports answers one question at a time: first who the report is about
 * (the roster, the people opened lately), then, for that person, what they
 * have left, how they asked for it and how they used it. The PDF and the
 * workbook are built from the page's report model, never from these cards.
 */

/* -------------------------------------------------------------------------
   Shared helpers
   ------------------------------------------------------------------------- */

export const deptName = (employee: any): string =>
  typeof employee?.department === "object" && employee.department?.name
    ? employee.department.name
    : employee?.department || "";

export const firstName = (name?: string) =>
  String(name || "")
    .trim()
    .split(/\s+/)[0] || "This employee";

const shortDate = (v: any) =>
  v
    ? new Date(v).toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "-";

/** Employment status, in the deck's status colours. */
const EMPLOYMENT: Record<string, { label: string; pill: string; dot: string }> =
  {
    active: {
      label: "Active",
      pill: "bg-emerald-50 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300",
      dot: "bg-emerald-500",
    },
    pending: {
      label: "Invited",
      pill: "bg-amber-50 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300",
      dot: "bg-amber-500",
    },
    inactive: {
      label: "Inactive",
      pill: "bg-gray-100 text-gray-600 dark:bg-white/5 dark:text-gray-300",
      dot: "bg-gray-400",
    },
  };

export const EmploymentPill: React.FC<{ status?: string }> = ({ status }) => {
  const s = EMPLOYMENT[status || ""] || EMPLOYMENT.inactive;
  return (
    <span
      className={`inline-flex h-6 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-[11.5px] font-semibold ${s.pill}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} />
      {s.label}
    </span>
  );
};

/* -------------------------------------------------------------------------
   Page header, in the dashboard's style
   ------------------------------------------------------------------------- */

export const ReportHeader: React.FC<{
  eyebrow: React.ReactNode;
  title: React.ReactNode;
  line: React.ReactNode;
  children?: React.ReactNode;
}> = ({ eyebrow, title, line, children }) => (
  <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
    <div className="min-w-0">
      <div className="inline-flex items-center gap-2 text-[13px] font-medium text-gray-500 dark:text-gray-400">
        {eyebrow}
      </div>
      <h1 className="mt-2 truncate font-display text-[30px] font-bold leading-[1.08] tracking-[-0.04em] text-gray-900 dark:text-white xl:text-[38px]">
        {title}
      </h1>
      <p className="mt-2 max-w-[62ch] text-[14.5px] leading-relaxed text-gray-500 dark:text-gray-400">
        {line}
      </p>
    </div>
    {children && (
      <div className="flex flex-wrap items-center gap-2.5">{children}</div>
    )}
  </header>
);

/** The header's quiet button. */
export const GhostButton: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement>
> = ({ className = "", children, ...rest }) => (
  <button
    type="button"
    {...rest}
    className={`deck-focus inline-flex h-10 items-center gap-2 rounded-full border border-[var(--deck-edge)] bg-[var(--deck-card)] px-4 text-[13px] font-semibold text-gray-800 shadow-[var(--deck-shadow)] transition-colors hover:text-brand-700 disabled:opacity-60 dark:text-gray-100 dark:hover:text-white ${className}`}
  >
    {children}
  </button>
);

/** The header's one strong button. */
export const PrimaryButton: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement>
> = ({ className = "", children, ...rest }) => (
  <button
    type="button"
    {...rest}
    className={`deck-focus inline-flex h-10 items-center gap-1.5 rounded-full bg-brand-600 px-4 text-[13px] font-semibold text-white shadow-[0_14px_28px_-14px_rgb(var(--brand-600))] transition-all hover:-translate-y-0.5 hover:bg-brand-700 disabled:translate-y-0 disabled:opacity-60 ${className}`}
  >
    {children}
  </button>
);

/* -------------------------------------------------------------------------
   Picker: the roster
   ------------------------------------------------------------------------- */

interface PickerProps {
  employees: any[];
  loading: boolean;
  error: boolean;
  onRetry: () => void;
  onSelect: (employee: any) => void;
}

export const RosterCard: React.FC<PickerProps> = ({
  employees,
  loading,
  error,
  onRetry,
  onSelect,
}) => {
  const [search, setSearch] = React.useState("");
  const [dept, setDept] = React.useState("all");

  // Departments by headcount, largest first; the chips are the filter.
  const depts = React.useMemo(() => {
    const m = new Map<string, number>();
    for (const e of employees) {
      const d = deptName(e) || "No department";
      m.set(d, (m.get(d) || 0) + 1);
    }
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [employees]);

  const shown = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return employees
      .filter(
        (e) => dept === "all" || (deptName(e) || "No department") === dept,
      )
      .filter(
        (e) =>
          !q ||
          [e.name, e.employeeId, e.email, deptName(e), e.position]
            .filter(Boolean)
            .some((v: string) => v.toLowerCase().includes(q)),
      )
      .sort((a, b) => String(a.name).localeCompare(String(b.name)));
  }, [employees, search, dept]);

  return (
    <Card className="flex flex-col" label="Choose an employee">
      <CardHead
        title="Choose an employee"
        caption="Their leave report opens on this page, ready to download."
        action={
          <label className="hidden h-9 w-60 items-center gap-2 rounded-full bg-[var(--deck-well)] px-3 text-[13px] text-gray-500 focus-within:ring-2 focus-within:ring-brand-500/40 sm:flex xl:w-72">
            <MagnifyingGlassIcon className="h-4 w-4 shrink-0" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Name, ID or department"
              aria-label="Search employees"
              className="min-w-0 flex-1 border-0 bg-transparent p-0 text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-0 dark:text-gray-100"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear search"
                className="text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
              >
                <XMarkIcon className="h-4 w-4" />
              </button>
            )}
          </label>
        }
      />

      {/* Phones get the search under the title. */}
      <label className="mt-4 flex h-10 items-center gap-2 rounded-full bg-[var(--deck-well)] px-3 text-[13px] text-gray-500 sm:hidden">
        <MagnifyingGlassIcon className="h-4 w-4 shrink-0" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Name, ID or department"
          aria-label="Search employees"
          className="min-w-0 flex-1 border-0 bg-transparent p-0 text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-0 dark:text-gray-100"
        />
      </label>

      {!loading && depts.length > 1 && (
        <div
          role="tablist"
          aria-label="Filter by department"
          className="-mx-1 mt-4 flex gap-1.5 overflow-x-auto px-1 pb-1 [scrollbar-width:none]"
        >
          {[["all", employees.length] as [string, number], ...depts].map(
            ([key, n]) => {
              const active = dept === key;
              return (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setDept(key)}
                  className={`deck-focus inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-[12.5px] font-semibold transition-colors ${
                    active
                      ? "bg-gray-900 text-white dark:bg-white dark:text-gray-900"
                      : "bg-[var(--deck-well)] text-gray-600 hover:text-gray-900 dark:text-gray-300 dark:hover:text-white"
                  }`}
                >
                  {key === "all" ? "Everyone" : key}
                  <span
                    className={`tabular-nums ${active ? "opacity-70" : "text-gray-400 dark:text-gray-500"}`}
                  >
                    {n}
                  </span>
                </button>
              );
            },
          )}
        </div>
      )}

      <div className="mt-3 flex-1">
        {loading ? (
          <div className="grid gap-2 sm:grid-cols-2">
            {Array.from({ length: 8 }).map((_, i) => (
              <div
                key={i}
                className="flex items-center gap-3 rounded-2xl border border-[var(--deck-line)] p-3"
              >
                <Shimmer className="h-10 w-10 !rounded-full" />
                <div className="flex-1 space-y-2">
                  <Shimmer className="h-3.5 w-32" />
                  <Shimmer className="h-3 w-20" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="rounded-2xl bg-[var(--deck-well)] px-6 py-10 text-center">
            <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">
              Could not load the roster.
            </p>
            <button
              type="button"
              onClick={onRetry}
              className="deck-focus mt-3 inline-flex h-8 items-center rounded-full bg-brand-600 px-3.5 text-[12.5px] font-semibold text-white hover:bg-brand-700"
            >
              Try again
            </button>
          </div>
        ) : shown.length === 0 ? (
          <EmptyNote
            icon={UserGroupIcon}
            title={
              employees.length
                ? "No one matches that search"
                : "No employees to report on yet"
            }
            text={
              employees.length
                ? "Try a different name, ID or department."
                : "Invite people first; their reports appear here."
            }
          />
        ) : (
          <ul className="grid max-h-[34rem] gap-2 overflow-y-auto pr-0.5 sm:grid-cols-2">
            {shown.map((e) => (
              <li key={e._id}>
                <button
                  type="button"
                  onClick={() => onSelect(e)}
                  className="deck-focus group flex w-full items-center gap-3 rounded-2xl border border-[var(--deck-line)] bg-[var(--deck-card)] p-3 text-left transition-all hover:-translate-y-px hover:border-brand-200 hover:shadow-[0_6px_18px_-10px_rgba(15,23,42,0.25)] dark:hover:border-brand-400/30"
                >
                  <Face name={e.name || "?"} src={e.profilePicture} size={40} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14px] font-semibold text-gray-900 dark:text-gray-100">
                      {e.name || "Unknown"}
                    </span>
                    <span className="mt-0.5 block truncate text-[12.5px] text-gray-500 dark:text-gray-400">
                      {[e.position, deptName(e)].filter(Boolean).join(" - ") ||
                        "Employee"}
                    </span>
                  </span>
                  {/* Only a status worth noticing is shown; the ID otherwise. */}
                  {e.status && e.status !== "active" ? (
                    <EmploymentPill status={e.status} />
                  ) : (
                    e.employeeId && (
                      <span className="hidden shrink-0 rounded-md bg-[var(--deck-well)] px-1.5 py-0.5 text-[11px] font-medium tabular-nums text-gray-500 dark:text-gray-400 md:inline">
                        {e.employeeId}
                      </span>
                    )
                  )}
                  <ChevronRightIcon className="h-4 w-4 shrink-0 text-gray-300 transition-transform group-hover:translate-x-0.5 group-hover:text-brand-600 dark:text-gray-600" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Card>
  );
};

/* -------------------------------------------------------------------------
   Picker: people opened lately
   ------------------------------------------------------------------------- */

export interface RecentReport {
  _id: string;
  name: string;
  position?: string;
  department?: string;
  profilePicture?: string | null;
  openedAt: string;
}

const agoShort = (iso: string) => {
  const mins = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const h = Math.floor(mins / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  return d === 1 ? "yesterday" : `${d}d ago`;
};

export const RecentCard: React.FC<{
  items: RecentReport[];
  onOpen: (r: RecentReport) => void;
  onClear: () => void;
}> = ({ items, onOpen, onClear }) => (
  <Card className="!h-auto" label="Opened lately">
    <CardHead
      title="Opened lately"
      caption="Reports you looked at on this device"
      action={
        items.length > 0 ? (
          <button
            type="button"
            onClick={onClear}
            className="deck-focus h-8 rounded-full px-3 text-[12.5px] font-semibold text-gray-500 hover:bg-[var(--deck-well)] hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
          >
            Clear
          </button>
        ) : undefined
      }
    />
    <div className="mt-4">
      {items.length === 0 ? (
        <p className="rounded-2xl bg-[var(--deck-well)] px-4 py-6 text-center text-[13px] text-gray-500 dark:text-gray-400">
          The people you open appear here, one click away.
        </p>
      ) : (
        <ul className="space-y-1">
          {items.map((r) => (
            <li key={r._id}>
              <button
                type="button"
                onClick={() => onOpen(r)}
                className="deck-focus group flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition-colors hover:bg-[var(--deck-well)]"
              >
                <Face name={r.name} src={r.profilePicture} size={32} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13.5px] font-semibold text-gray-900 dark:text-gray-100">
                    {r.name}
                  </span>
                  <span className="block truncate text-[12px] text-gray-500 dark:text-gray-400">
                    {[r.position, r.department].filter(Boolean).join(" - ") ||
                      "Employee"}
                  </span>
                </span>
                <span className="shrink-0 text-[11.5px] text-gray-400 dark:text-gray-500">
                  {agoShort(r.openedAt)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  </Card>
);

/* -------------------------------------------------------------------------
   Picker: what a report holds
   ------------------------------------------------------------------------- */

const CONTENTS = [
  { icon: ChartBarIcon, text: "Balance by leave type, against the policy" },
  { icon: ClockIcon, text: "Monthly usage and request habits" },
  { icon: DocumentChartBarIcon, text: "Every request, with its decision" },
];

export const ContentsCard: React.FC = () => (
  <Card tone="ink" className="!h-auto" label="What a report holds">
    <span
      aria-hidden
      className="pointer-events-none absolute -right-10 -top-10 h-44 w-44"
    >
      <DocumentChartBarIcon className="h-full w-full text-brand-600 opacity-[0.07] dark:text-white" />
    </span>
    <p className="deck-overline text-gray-500 dark:text-white/55">
      What a report holds
    </p>
    <ul className="mt-4 space-y-3">
      {CONTENTS.map(({ icon: Icon, text }) => (
        <li key={text} className="flex items-center gap-3">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-brand-600/[0.06] text-gray-900 ring-1 ring-inset ring-brand-600/[0.12] dark:bg-white/10 dark:text-white dark:ring-white/10">
            <Icon className="h-4 w-4" />
          </span>
          <span className="text-[13px] font-medium text-gray-700 dark:text-white/80">
            {text}
          </span>
        </li>
      ))}
    </ul>
    <div className="mt-5 flex flex-wrap gap-2 border-t border-gray-900/5 pt-4 text-[12px] font-semibold text-gray-600 dark:border-white/10 dark:text-white/70">
      <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-600/[0.06] px-2.5 py-1 dark:bg-white/10">
        <DocumentArrowDownIcon className="h-3.5 w-3.5" /> PDF
      </span>
      <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-600/[0.06] px-2.5 py-1 dark:bg-white/10">
        <TableCellsIcon className="h-3.5 w-3.5" /> Excel workbook
      </span>
    </div>
  </Card>
);

/* -------------------------------------------------------------------------
   Report: who
   ------------------------------------------------------------------------- */

export const ProfileCard: React.FC<{
  employee: any;
  tenureYears: string | null;
  period: string;
  onOpenProfile: () => void;
}> = ({ employee, tenureYears, period, onOpenProfile }) => {
  const facts: [string, string][] = [
    ["Employee ID", employee.employeeId || "-"],
    ["Department", deptName(employee) || "-"],
    ["Joined", shortDate(employee.joinDate)],
    ["Tenure", tenureYears ? `${tenureYears} years` : "-"],
    ["Report period", period],
  ];
  return (
    <Card tone="ink" className="flex flex-col" label="Employee">
      <div className="flex items-start justify-between gap-3">
        <p className="deck-overline text-gray-500 dark:text-white/55">
          Employee
        </p>
        <button
          type="button"
          onClick={onOpenProfile}
          aria-label="Open full profile"
          className="deck-focus grid h-9 w-9 place-items-center rounded-full bg-brand-600/[0.06] text-gray-900 ring-1 ring-inset ring-brand-600/[0.12] transition-colors hover:bg-brand-600/[0.1] dark:bg-white/10 dark:text-white dark:ring-white/15 dark:hover:bg-white/20"
        >
          <ArrowUpRightIcon className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-4 flex items-center gap-4">
        <Face
          name={employee.name || "?"}
          src={employee.profilePicture}
          size={60}
        />
        <div className="min-w-0">
          <p className="truncate font-display text-[20px] font-bold tracking-[-0.02em] text-gray-900 dark:text-white">
            {employee.name}
          </p>
          <p className="truncate text-[13px] text-gray-600 dark:text-white/70">
            {employee.position || "Employee"}
          </p>
          <div className="mt-1.5">
            <EmploymentPill status={employee.status} />
          </div>
        </div>
      </div>

      <dl className="mt-5 divide-y divide-gray-900/5 border-t border-gray-900/5 dark:divide-white/10 dark:border-white/10">
        {facts.map(([k, v]) => (
          <div
            key={k}
            className="flex items-center justify-between gap-3 py-2.5"
          >
            <dt className="text-[12.5px] text-gray-500 dark:text-white/55">
              {k}
            </dt>
            <dd className="truncate text-right text-[13px] font-semibold tabular-nums text-gray-900 dark:text-white">
              {v}
            </dd>
          </div>
        ))}
      </dl>
      {employee.email && (
        <p className="mt-auto truncate pt-3 text-[12px] text-gray-500 dark:text-white/55">
          {employee.email}
        </p>
      )}
    </Card>
  );
};

/* -------------------------------------------------------------------------
   Report: what is left
   ------------------------------------------------------------------------- */

export interface QuotaLine {
  key: "annual" | "sick" | "casual";
  label: string;
  total: number;
  used: number;
  remaining: number;
}

const RING_COLOR: Record<QuotaLine["key"], string> = {
  annual: "rgb(var(--brand-500))",
  sick: "rgb(var(--danger-500))",
  casual: "rgb(var(--warning-500))",
};

const Ring: React.FC<{
  share: number;
  color: string;
  delay: number;
  children: React.ReactNode;
}> = ({ share, color, delay, children }) => {
  const ref = React.useRef<HTMLDivElement>(null);
  const seen = useSeen(ref);
  const size = 112;
  const stroke = 10;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div ref={ref} className="relative h-28 w-28 shrink-0">
      <svg viewBox={`0 0 ${size} ${size}`} className="h-full w-full -rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--deck-well)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={
            seen ? c * (1 - Math.min(1, Math.max(0, share))) : c
          }
          style={{
            transition: `stroke-dashoffset 1.4s cubic-bezier(0.22,1,0.36,1) ${delay}ms`,
          }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        {children}
      </div>
    </div>
  );
};

/**
 * The allowance a day at a time: one tile per day, in groups by leave type,
 * filled for each day taken. A year's leave reads at a glance as how much of
 * the row is spent.
 */
const DayStrip: React.FC<{ lines: QuotaLine[]; loading: boolean }> = ({
  lines,
  loading,
}) => {
  const ref = React.useRef<HTMLDivElement>(null);
  const seen = useSeen(ref);
  const total = lines.reduce((a, l) => a + l.total, 0);
  if (!total || total > 60) return null;
  let n = 0;
  return (
    <div
      ref={ref}
      className="mt-auto border-t border-[var(--deck-line)] pt-5"
      role="img"
      aria-label={lines
        .map((l) => `${l.label}: ${l.used} of ${l.total} days taken`)
        .join(", ")}
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-[12px] text-gray-500 dark:text-gray-400">
        <span className="font-semibold text-gray-700 dark:text-gray-200">
          The year, day by day
        </span>
        <span className="inline-flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[3px] bg-gray-400" /> Taken
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[3px] bg-[var(--deck-well)] ring-1 ring-inset ring-[var(--deck-edge)]" />{" "}
            Left
          </span>
        </span>
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-3">
        {lines.map((l) => (
          <div key={l.key} className="flex flex-wrap gap-1">
            {Array.from({ length: l.total }).map((_, d) => {
              const taken = !loading && d < l.used;
              const i = n++;
              return (
                <span
                  key={d}
                  className={`h-5 w-5 rounded-md ${taken ? "" : "bg-[var(--deck-well)] ring-1 ring-inset ring-[var(--deck-edge)]"}`}
                  style={{
                    background: taken ? RING_COLOR[l.key] : undefined,
                    opacity: seen ? 1 : 0,
                    transform: seen ? "none" : "scale(0.6)",
                    transition: `opacity 0.4s ease ${300 + i * 22}ms, transform 0.4s cubic-bezier(0.22,1,0.36,1) ${300 + i * 22}ms`,
                  }}
                />
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
};

export const QuotaCard: React.FC<{
  lines: QuotaLine[];
  loading: boolean;
  year: number;
}> = ({ lines, loading, year }) => {
  const total = lines.reduce((a, l) => a + l.total, 0);
  const left = lines.reduce((a, l) => a + Math.max(0, l.remaining), 0);
  const used = lines.reduce((a, l) => a + l.used, 0);
  const pct = total ? Math.round((left / total) * 100) : 0;
  const tightest = [...lines]
    .filter((l) => l.total > 0)
    .sort((a, b) => a.remaining / a.total - b.remaining / b.total)[0];

  return (
    <Card className="flex flex-col" label="Leave balance">
      <CardHead
        title="Leave balance"
        caption={`Days left in ${year}, by type, against the company policy`}
      />

      <div className="mt-5 flex flex-col gap-6 lg:flex-row lg:items-center lg:gap-8">
        <div className="shrink-0 lg:w-48">
          {loading ? (
            <>
              <Shimmer className="h-11 w-32" />
              <Shimmer className="mt-2 h-4 w-40" />
            </>
          ) : (
            <>
              <p className="deck-figure text-[44px] text-gray-900 dark:text-white">
                <CountUp value={left} />
                <span className="text-[22px] text-gray-400 dark:text-gray-500">
                  {" "}
                  / {total}
                </span>
              </p>
              <p className="mt-1.5 text-[13px] text-gray-500 dark:text-gray-400">
                days left - {pct}% of the allowance
              </p>
              <div className="mt-4 flex flex-wrap gap-2 text-[12px]">
                <span className="inline-flex h-7 items-center rounded-full bg-[var(--deck-well)] px-3 font-medium text-gray-600 dark:text-gray-300">
                  {used} {used === 1 ? "day" : "days"} taken
                </span>
                {tightest && tightest.used > 0 && (
                  <span className="inline-flex h-7 items-center rounded-full bg-[var(--deck-well)] px-3 font-medium text-gray-600 dark:text-gray-300">
                    Lowest: {tightest.label.split(" ")[0]}
                  </span>
                )}
              </div>
            </>
          )}
        </div>

        <ul className="grid flex-1 grid-cols-1 gap-4 sm:grid-cols-3 lg:border-l lg:border-[var(--deck-line)] lg:pl-8">
          {lines.map((l, i) => {
            const share = l.total ? Math.max(0, l.remaining) / l.total : 0;
            return (
              <li
                key={l.key}
                className="flex items-center gap-4 sm:flex-col sm:text-center"
              >
                <Ring
                  share={loading ? 0 : share}
                  color={RING_COLOR[l.key]}
                  delay={500 + i * 180}
                >
                  <span>
                    <span className="block font-display text-[24px] font-bold leading-none tabular-nums text-gray-900 dark:text-white">
                      {loading ? (
                        "-"
                      ) : (
                        <CountUp value={Math.max(0, l.remaining)} />
                      )}
                    </span>
                    <span className="mt-1 block text-[10.5px] font-semibold uppercase tracking-[0.08em] text-gray-400">
                      left
                    </span>
                  </span>
                </Ring>
                <div>
                  <p className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-gray-900 dark:text-white">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ background: RING_COLOR[l.key] }}
                    />
                    {l.label}
                  </p>
                  <p className="mt-0.5 text-[12.5px] tabular-nums text-gray-500 dark:text-gray-400">
                    {l.used} used of {l.total}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      <DayStrip lines={lines} loading={loading} />
    </Card>
  );
};

/* -------------------------------------------------------------------------
   Report: monthly usage
   ------------------------------------------------------------------------- */

export type UsageRange = 6 | 12;

export const UsageCard: React.FC<{
  months: { key: string; label: string; year: number; days: number }[];
  loading: boolean;
  range: UsageRange;
  onRange: (r: UsageRange) => void;
  name: string;
}> = ({ months, loading, range, onRange, name }) => {
  const total = months.reduce((a, m) => a + m.days, 0);
  const busiest = months.reduce(
    (best, m) => (m.days > (best?.days ?? 0) ? m : best),
    null as (typeof months)[number] | null,
  );
  const points: AreaPoint[] = months.map((m) => ({
    key: m.key,
    label: m.label,
    sub: m.label === "Jan" ? String(m.year).slice(2) : undefined,
    value: m.days,
    note: `approved in ${m.label} ${m.year}`,
  }));

  return (
    <Card tone="tint" className="flex flex-col" label="Monthly usage">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="deck-title text-gray-900 dark:text-white">
            Monthly usage
          </h2>
          <p className="mt-1 text-[13px] text-gray-500 dark:text-gray-400">
            Approved leave days, by the month the leave started
          </p>
        </div>
        <div className="deck-pills" role="group" aria-label="Range">
          {([6, 12] as UsageRange[]).map((r) => (
            <button
              key={r}
              type="button"
              aria-pressed={range === r}
              onClick={() => onRange(r)}
            >
              {r} months
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        {loading ? (
          <div>
            <Shimmer className="h-8 w-24" />
            <Shimmer className="mt-2 h-3.5 w-28" />
          </div>
        ) : (
          <>
            <div className="flex items-baseline gap-2.5">
              <p className="deck-figure text-[30px] text-gray-900 dark:text-white">
                <CountUp value={total} />
              </p>
              <p className="text-[13px] text-gray-600 dark:text-gray-300">
                {total === 1 ? "day" : "days"} off in {range} months
              </p>
            </div>
            {busiest && (
              <p className="inline-flex h-7 items-center rounded-full bg-white/70 px-3 text-[12px] font-medium text-gray-600 ring-1 ring-inset ring-[var(--deck-edge)] dark:bg-white/5 dark:text-gray-300">
                Busiest: {busiest.label} {busiest.year}, {busiest.days}{" "}
                {busiest.days === 1 ? "day" : "days"}
              </p>
            )}
          </>
        )}
      </div>

      <div className="mt-auto min-w-0 pt-4">
        {loading ? (
          <Shimmer className="h-[200px] w-full" />
        ) : total > 0 ? (
          <SmoothArea
            key={range}
            points={points}
            format={(v) => `${v} ${v === 1 ? "day" : "days"}`}
            initialIndex={busiest ? months.indexOf(busiest) : undefined}
            icon={ChartBarIcon}
            ariaLabel={`${name}'s approved leave days per month over the last ${range} months`}
            height={170}
          />
        ) : (
          <div className="grid h-[200px] place-items-center rounded-2xl border border-dashed border-brand-300/50 text-center dark:border-white/10">
            <div className="px-6">
              <p className="text-sm font-semibold text-gray-800 dark:text-gray-100">
                No approved leave in this range
              </p>
              <p className="mt-1 text-[12.5px] text-gray-500 dark:text-gray-400">
                Try the 12 month view, or check back after their next leave.
              </p>
            </div>
          </div>
        )}
      </div>
    </Card>
  );
};

/* -------------------------------------------------------------------------
   Report: request habits
   ------------------------------------------------------------------------- */

export interface Habit {
  key: string;
  label: string;
  value: string;
  note: string;
  /** 0..1, drawn as a thin meter under the reading. */
  meter?: number;
}

export const HabitsCard: React.FC<{
  habits: Habit[];
  loading: boolean;
  onOpen: () => void;
}> = ({ habits, loading, onOpen }) => {
  const ref = React.useRef<HTMLDivElement>(null);
  const seen = useSeen(ref);
  return (
    <Card className="flex flex-col" label="How they take leave">
      <CardHead
        title="How they take leave"
        caption="Read from every request on record"
      />
      <div ref={ref} className="mt-4 flex-1">
        {loading ? (
          <div className="space-y-3">
            {[0, 1, 2, 3].map((i) => (
              <Shimmer key={i} className="h-14 w-full" />
            ))}
          </div>
        ) : habits.length === 0 ? (
          <EmptyNote
            icon={ClockIcon}
            title="Nothing to read yet"
            text="Habits appear once they have asked for leave."
          />
        ) : (
          <ul className="divide-y divide-[var(--deck-line)]">
            {habits.map((h, i) => (
              <li key={h.key} className="py-3 first:pt-0 last:pb-0">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-[13px] font-medium text-gray-600 dark:text-gray-300">
                    {h.label}
                  </span>
                  <span className="font-display text-[17px] font-bold tabular-nums text-gray-900 dark:text-white">
                    {h.value}
                  </span>
                </div>
                {h.meter !== undefined && (
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--deck-well)]">
                    <div
                      className="h-full rounded-full bg-brand-500"
                      style={{
                        width: seen ? `${Math.round(h.meter * 100)}%` : 0,
                        transition: `width 1s cubic-bezier(0.22,1,0.36,1) ${400 + i * 120}ms`,
                      }}
                    />
                  </div>
                )}
                <p className="mt-1 text-[12px] text-gray-500 dark:text-gray-400">
                  {h.note}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
      <button
        type="button"
        onClick={onOpen}
        className="deck-focus mt-5 inline-flex h-9 items-center gap-1.5 self-start rounded-full bg-[var(--deck-well)] px-3.5 text-[12.5px] font-semibold text-gray-700 transition-colors hover:text-brand-700 dark:text-gray-200 dark:hover:text-white"
      >
        Open leave requests
        <ArrowRightIcon className="h-3.5 w-3.5" />
      </button>
    </Card>
  );
};
