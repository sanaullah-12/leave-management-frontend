import React from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowPathIcon,
  DocumentChartBarIcon,
  MagnifyingGlassIcon,
  NoSymbolIcon,
  PowerIcon,
  ShieldCheckIcon,
  Squares2X2Icon,
  TrashIcon,
  UserIcon,
  UserPlusIcon,
  UsersIcon,
  ListBulletIcon,
  XMarkIcon,
  ArrowTopRightOnSquareIcon,
} from "@heroicons/react/24/outline";
import { useAuth } from "../context/AuthContext";
import { usersAPI } from "../services/api";
import useRosterDay from "../hooks/useRosterDay";
import EmployeeInviteModal from "../components/EmployeeInviteModal";
import AdminInviteModal from "../components/AdminInviteModal";
import { Card, EmptyNote, Shimmer } from "../components/dashboard/deck/primitives";
import { toneOf } from "../components/dashboard/deck/primitives";
import { DECK_EASE } from "../components/dashboard/deck/motionKit";
import TeamOverview, {
  TODAY_PARTS,
  type TodayKey,
} from "../components/people/TeamOverview";
import { PersonCard, PersonPhoneRow, PersonRow } from "../components/people/PersonTile";
import PersonPanel from "../components/people/PersonPanel";
import {
  accountOf,
  byDepartment,
  deptOf,
  matches,
  type AccountState,
  type Person,
  type TodayRow,
} from "../components/people/peopleParts";
import type { DropdownSection } from "../components/ui/Dropdown";
import { apiErrorMessage } from "../utils/apiError";
import { showErrorToast, showSuccessToast } from "../utils/toastHelpers";

/**
 * People: the team directory.
 *
 * Two cards say who the team is and where it is today; their figures double
 * as filters. Below them the directory, grouped by department, as cards or
 * as a list. Clicking anyone opens their panel, which holds every action:
 * the full profile, their report, switching access off and on, and deleting.
 */

const PAGE = 200;

/** Every account of a role, however many pages the server splits it into. */
const fetchAll = async (
  get: (page: number, limit: number) => Promise<any>,
  key: "employees" | "admins",
): Promise<Person[]> => {
  const all: Person[] = [];
  for (let page = 1; page <= 50; page += 1) {
    const res = await get(page, PAGE);
    const body = res?.data ?? res;
    const list: Person[] = body?.[key] ?? body?.data?.[key] ?? [];
    all.push(...list);
    const pages = body?.pagination?.pages ?? 1;
    if (page >= pages || list.length < PAGE) break;
  }
  return all;
};

const officeDay = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const todayKeyOf = (p: Person, rows: Map<string, TodayRow>): TodayKey | null => {
  if (accountOf(p) !== "active" || p.role === "admin") return null;
  const row = p.employeeId ? rows.get(String(p.employeeId)) : undefined;
  const tone = row ? toneOf(row.status) : "none";
  if (tone === "onTime") return "office";
  if (tone === "late") return "late";
  if (tone === "remote") return "remote";
  if (tone === "leave") return "leave";
  return "out";
};

type Tab = "employees" | "admins";
type View = "cards" | "list";

const VIEW_KEY = "people.view";

const EmployeesPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const reduce = useReducedMotion();
  const isAdmin = user?.role === "admin";

  const [tab, setTab] = React.useState<Tab>("employees");
  const [view, setView] = React.useState<View>(() =>
    (localStorage.getItem(VIEW_KEY) as View) === "list" ? "list" : "cards",
  );
  const [query, setQuery] = React.useState("");
  const [account, setAccount] = React.useState<AccountState | "all">("all");
  const [department, setDepartment] = React.useState<string | null>(null);
  const [todayFilter, setTodayFilter] = React.useState<TodayKey | null>(null);
  const [openId, setOpenId] = React.useState<string | null>(null);
  const [inviteEmployee, setInviteEmployee] = React.useState(false);
  const [inviteAdmin, setInviteAdmin] = React.useState(false);
  const [deleteError, setDeleteError] = React.useState("");
  const [phone, setPhone] = React.useState(() => window.innerWidth < 640);

  React.useEffect(() => {
    const onResize = () => setPhone(window.innerWidth < 640);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  React.useEffect(() => {
    localStorage.setItem(VIEW_KEY, view);
  }, [view]);

  const employeesQ = useQuery({
    queryKey: ["people", "employees"],
    queryFn: () => fetchAll(usersAPI.getEmployees, "employees"),
    enabled: isAdmin,
    refetchOnWindowFocus: false,
  });
  const adminsQ = useQuery({
    queryKey: ["people", "admins"],
    queryFn: () => fetchAll(usersAPI.getAdmins, "admins"),
    enabled: isAdmin,
    refetchOnWindowFocus: false,
  });
  const day = officeDay();
  const roster = useRosterDay(day, day, "day", { enabled: isAdmin });

  const employees = employeesQ.data ?? [];
  const admins = adminsQ.data ?? [];
  const people = tab === "employees" ? employees : admins;

  const todayRows = React.useMemo(() => {
    const m = new Map<string, TodayRow>();
    for (const r of (roster.data?.rows ?? []) as any[]) {
      if (r?.employeeId) m.set(String(r.employeeId), r as TodayRow);
    }
    return m;
  }, [roster.data]);

  const accounts = React.useMemo(() => {
    const c: Record<AccountState, number> = { active: 0, invited: 0, inactive: 0 };
    employees.forEach((p) => (c[accountOf(p)] += 1));
    return c;
  }, [employees]);

  const departments = React.useMemo(
    () =>
      byDepartment(employees)
        .map((g) => ({ name: g.name, count: g.people.length }))
        .sort((a, b) => b.count - a.count),
    [employees],
  );

  const today = React.useMemo(() => {
    if (!roster.data) return null;
    const t: Record<TodayKey, number> = { office: 0, late: 0, remote: 0, leave: 0, out: 0 };
    employees.forEach((p) => {
      const k = todayKeyOf(p, todayRows);
      if (k) t[k] += 1;
    });
    return t;
  }, [employees, todayRows, roster.data]);

  const filtered = React.useMemo(
    () =>
      people.filter(
        (p) =>
          matches(p, query) &&
          (account === "all" || accountOf(p) === account) &&
          (!department || deptOf(p) === department) &&
          (tab === "admins" || !todayFilter || todayKeyOf(p, todayRows) === todayFilter),
      ),
    [people, query, account, department, todayFilter, tab, todayRows],
  );
  const groups = React.useMemo(() => byDepartment(filtered), [filtered]);
  const open = people.find((p) => p._id === openId) ?? null;

  const refresh = () => {
    void employeesQ.refetch();
    void adminsQ.refetch();
    roster.refresh();
  };
  const invalidate = () => {
    ["people", "employees", "admins"].forEach((k) =>
      queryClient.invalidateQueries({ queryKey: [k] }),
    );
  };

  const toggle = useMutation({
    mutationFn: (p: Person) =>
      accountOf(p) === "active"
        ? usersAPI.deactivateEmployee(p._id)
        : usersAPI.activateEmployee(p._id),
    onSuccess: (_r, p) => {
      showSuccessToast(
        accountOf(p) === "active"
          ? `${p.name} can no longer sign in`
          : `${p.name} can sign in again`,
      );
      invalidate();
    },
    onError: (e) => showErrorToast(apiErrorMessage(e, "Could not change their access")),
  });

  const remove = useMutation({
    mutationFn: (p: Person) => usersAPI.deleteEmployee(p._id),
    onSuccess: (_r, p) => {
      showSuccessToast(`${p.name} was deleted`);
      setOpenId(null);
      setDeleteError("");
      invalidate();
    },
    onError: (e) => setDeleteError(apiErrorMessage(e, "Could not delete them. Please try again.")),
  });

  const openReport = (p: Person) => {
    localStorage.setItem(
      "selectedEmployeeReport",
      JSON.stringify({
        employee: p,
        searchCriteria: { searchTerm: "", dateFrom: "", dateTo: "" },
        generatedAt: new Date().toISOString(),
      }),
    );
    navigate("/reports");
  };

  const menuFor = (p: Person): DropdownSection[] => {
    const acc = accountOf(p);
    const employee = p.role !== "admin";
    return [
      {
        items: [
          { label: "Open panel", icon: UserIcon, onClick: () => setOpenId(p._id) },
          {
            label: "Full profile",
            icon: ArrowTopRightOnSquareIcon,
            onClick: () => navigate(`/employees/${p._id}`),
          },
          { label: "Report", icon: DocumentChartBarIcon, onClick: () => openReport(p) },
        ],
      },
      ...(employee
        ? [
            {
              items: [
                ...(acc !== "invited"
                  ? [
                      {
                        label: acc === "active" ? "Deactivate" : "Activate",
                        icon: acc === "active" ? NoSymbolIcon : PowerIcon,
                        disabled: toggle.isPending,
                        onClick: () => toggle.mutate(p),
                      },
                    ]
                  : []),
                {
                  label: "Delete",
                  icon: TrashIcon,
                  danger: true,
                  onClick: () => setOpenId(p._id),
                },
              ],
            },
          ]
        : []),
    ];
  };

  const clearFilters = () => {
    setQuery("");
    setAccount("all");
    setDepartment(null);
    setTodayFilter(null);
  };
  const activeFilters = [
    account !== "all" && { key: "account", label: account[0].toUpperCase() + account.slice(1), clear: () => setAccount("all") },
    department && { key: "dept", label: department, clear: () => setDepartment(null) },
    tab === "employees" &&
      todayFilter && {
        key: "today",
        label: `Today: ${TODAY_PARTS.find((p) => p.key === todayFilter)?.label}`,
        clear: () => setTodayFilter(null),
      },
  ].filter(Boolean) as { key: string; label: string; clear: () => void }[];

  if (!isAdmin) {
    return (
      <div className="py-16">
        <EmptyNote
          icon={ShieldCheckIcon}
          title="Admins only"
          text="The people directory is for administrators."
        />
      </div>
    );
  }

  const loading = tab === "employees" ? employeesQ.isLoading : adminsQ.isLoading;
  const present = today ? today.office + today.late + today.remote : 0;
  const refreshing = employeesQ.isFetching || adminsQ.isFetching || roster.refreshing;

  return (
    <div className="space-y-6">
      {/* Header */}
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div className="min-w-0">
          <p className="inline-flex items-center gap-2 text-[13px] font-medium text-gray-500 dark:text-gray-400">
            <UsersIcon className="h-4 w-4 text-brand-600 dark:text-brand-300" />
            Workforce
          </p>
          <h1 className="mt-2 font-display text-[30px] font-bold leading-[1.08] tracking-[-0.04em] text-gray-900 sm:text-[34px] xl:text-[38px] dark:text-white">
            People
          </h1>
          <p className="mt-2 max-w-[60ch] text-[14.5px] leading-relaxed text-gray-500 dark:text-gray-400">
            {employeesQ.isLoading
              ? "Loading your team..."
              : `${employees.length} ${employees.length === 1 ? "employee" : "employees"} and ${admins.length} ${admins.length === 1 ? "admin" : "admins"}.${
                  today ? ` ${present} working today.` : ""
                }${accounts.invited ? ` ${accounts.invited} still to accept their invite.` : ""}`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={refresh}
            aria-label="Refresh"
            className="deck-focus grid h-10 w-10 place-items-center rounded-full bg-[var(--deck-card)] text-gray-600 shadow-[var(--deck-shadow)] transition-colors hover:text-brand-700 dark:text-gray-300"
          >
            <ArrowPathIcon className={`h-[18px] w-[18px] ${refreshing ? "animate-spin" : ""}`} />
          </button>
          <button
            type="button"
            onClick={() => setInviteAdmin(true)}
            className="deck-focus inline-flex h-10 items-center gap-2 rounded-full bg-[var(--deck-card)] px-4 text-[13px] font-semibold text-gray-800 shadow-[var(--deck-shadow)] transition-colors hover:text-brand-700 dark:text-gray-100"
          >
            <ShieldCheckIcon className="h-4 w-4" />
            Invite admin
          </button>
          <button
            type="button"
            onClick={() => setInviteEmployee(true)}
            className="deck-focus inline-flex h-10 items-center gap-1.5 rounded-full bg-brand-600 px-4 text-[13px] font-semibold text-white shadow-[0_14px_28px_-14px_rgb(var(--brand-600))] transition-all hover:-translate-y-0.5 hover:bg-brand-700"
          >
            <UserPlusIcon className="h-4 w-4" />
            Invite employee
          </button>
        </div>
      </header>

      <TeamOverview
        loading={employeesQ.isLoading}
        total={employees.length}
        accounts={accounts}
        departments={departments}
        today={today}
        todayLoading={roster.loading}
        todayAt={roster.fetchedAt}
        account={account}
        onAccount={(a) => {
          setTab("employees");
          setAccount(a);
        }}
        todayFilter={todayFilter}
        onToday={(k) => {
          setTab("employees");
          setTodayFilter(k);
        }}
        department={department}
        onDepartment={(d) => {
          setTab("employees");
          setDepartment(d);
        }}
      />

      {/* Directory */}
      <Card label="Directory" className="!h-auto">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="flex rounded-full bg-[var(--deck-well)] p-1">
            {(
              [
                { key: "employees", label: "Employees", n: employees.length },
                { key: "admins", label: "Admins", n: admins.length },
              ] as const
            ).map((t) => {
              const on = tab === t.key;
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setTab(t.key)}
                  className="deck-focus relative flex-1 rounded-full px-4 py-2 text-[13px] font-semibold lg:flex-none"
                >
                  {on && (
                    <motion.span
                      layoutId="people-tab"
                      className="absolute inset-0 rounded-full bg-[var(--deck-card)] shadow-sm"
                      transition={{ type: "spring", stiffness: 480, damping: 36 }}
                    />
                  )}
                  <span
                    className={`relative ${on ? "text-gray-900 dark:text-white" : "text-gray-500 dark:text-gray-400"}`}
                  >
                    {t.label}
                    <span className="ml-1.5 tabular-nums text-gray-400">{t.n}</span>
                  </span>
                </button>
              );
            })}
          </div>

          <label className="relative flex h-11 w-full shrink-0 items-center rounded-full lg:w-auto lg:flex-1 bg-[var(--deck-well)] px-4 transition-shadow focus-within:ring-2 focus-within:ring-brand-500/50">
            <MagnifyingGlassIcon className="h-[18px] w-[18px] shrink-0 text-gray-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={phone ? "Search people" : "Search by name, email, ID, department or position"}
              aria-label="Search people"
              className="ml-2.5 h-full min-w-0 flex-1 bg-transparent text-[13.5px] text-gray-900 outline-none placeholder:text-gray-400 dark:text-gray-100"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="grid h-7 w-7 place-items-center rounded-full text-gray-400 hover:bg-gray-500/10 hover:text-gray-700"
              >
                <XMarkIcon className="h-4 w-4" />
              </button>
            )}
          </label>

          <div className="hidden rounded-full bg-[var(--deck-well)] p-1 md:flex">
            {(
              [
                { key: "cards", icon: Squares2X2Icon, label: "Cards" },
                { key: "list", icon: ListBulletIcon, label: "List" },
              ] as const
            ).map((v) => (
              <button
                key={v.key}
                type="button"
                aria-label={`${v.label} view`}
                aria-pressed={view === v.key}
                onClick={() => setView(v.key)}
                className={`deck-focus grid h-9 w-10 place-items-center rounded-full transition-colors ${
                  view === v.key
                    ? "bg-[var(--deck-card)] text-gray-900 shadow-sm dark:text-white"
                    : "text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
                }`}
              >
                <v.icon className="h-[18px] w-[18px]" />
              </button>
            ))}
          </div>
        </div>

        <AnimatePresence initial={false}>
          {activeFilters.length > 0 && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <div className="flex flex-wrap items-center gap-2 pt-4">
                <span className="text-[12.5px] text-gray-500 dark:text-gray-400">
                  Showing {filtered.length} of {people.length}
                </span>
                {activeFilters.map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    onClick={f.clear}
                    className="deck-focus inline-flex h-7 items-center gap-1 rounded-full bg-brand-50 pl-3 pr-2 text-[12px] font-semibold text-brand-700 transition-colors hover:bg-brand-100 dark:bg-brand-400/15 dark:text-brand-200"
                  >
                    {f.label}
                    <XMarkIcon className="h-3.5 w-3.5" />
                  </button>
                ))}
                <button
                  type="button"
                  onClick={clearFilters}
                  className="text-[12.5px] font-semibold text-gray-500 underline-offset-2 hover:text-gray-900 hover:underline dark:hover:text-white"
                >
                  Clear all
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="mt-6">
          {loading ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }, (_, i) => (
                <Shimmer key={i} className="h-[168px] !rounded-[24px]" />
              ))}
            </div>
          ) : groups.length === 0 ? (
            <EmptyNote
              icon={UsersIcon}
              title={people.length ? "Nobody matches" : tab === "employees" ? "No employees yet" : "No admins yet"}
              text={
                people.length
                  ? "Try another search, or clear the filters."
                  : `Invite your first ${tab === "employees" ? "employee" : "admin"} to get started.`
              }
            />
          ) : (
            <div className="space-y-8">
              {groups.map((g, gi) => (
                <motion.section
                  key={g.name}
                  initial={reduce ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.3, delay: Math.min(gi, 6) * 0.04, ease: DECK_EASE }}
                >
                  <div className="mb-3 flex items-center gap-3 px-1">
                    <h3 className="text-[12px] font-bold uppercase tracking-[0.14em] text-gray-500 dark:text-gray-400">
                      {g.name}
                    </h3>
                    <span className="rounded-full bg-[var(--deck-well)] px-2 py-0.5 text-[11px] font-semibold tabular-nums text-gray-500">
                      {g.people.length}
                    </span>
                    <span className="h-px flex-1 bg-[var(--deck-line)]" />
                  </div>
                  {view === "list" ? (
                    <div className="hidden space-y-2 md:block">
                      {g.people.map((p, i) => (
                        <PersonRow
                          key={p._id}
                          person={p}
                          today={todayRows}
                          selected={openId === p._id}
                          index={i}
                          menu={menuFor(p)}
                          onOpen={() => setOpenId(p._id)}
                        />
                      ))}
                    </div>
                  ) : null}
                  <div className="space-y-2 sm:hidden">
                    {g.people.map((p, i) => (
                      <PersonPhoneRow
                        key={p._id}
                        person={p}
                        today={todayRows}
                        selected={openId === p._id}
                        index={i}
                        menu={menuFor(p)}
                        onOpen={() => setOpenId(p._id)}
                      />
                    ))}
                  </div>
                  <div
                    className={`hidden grid-cols-2 gap-4 sm:grid xl:grid-cols-3 2xl:grid-cols-4 ${
                      view === "list" ? "md:!hidden" : ""
                    }`}
                  >
                    {g.people.map((p, i) => (
                      <PersonCard
                        key={p._id}
                        person={p}
                        today={todayRows}
                        selected={openId === p._id}
                        index={i}
                        menu={menuFor(p)}
                        onOpen={() => setOpenId(p._id)}
                      />
                    ))}
                  </div>
                </motion.section>
              ))}
            </div>
          )}
        </div>
      </Card>

      <PersonPanel
        person={open}
        today={todayRows}
        busy={toggle.isPending}
        deleting={remove.isPending}
        deleteError={deleteError}
        onClose={() => {
          setOpenId(null);
          setDeleteError("");
        }}
        onProfile={(p) => navigate(`/employees/${p._id}`)}
        onReport={openReport}
        onToggle={(p) => toggle.mutate(p)}
        onDelete={(p) => remove.mutate(p)}
        onDeleteReset={() => setDeleteError("")}
      />

      <EmployeeInviteModal
        isOpen={inviteEmployee}
        onClose={() => {
          setInviteEmployee(false);
          invalidate();
        }}
      />
      <AdminInviteModal
        isOpen={inviteAdmin}
        onClose={() => {
          setInviteAdmin(false);
          invalidate();
        }}
      />
    </div>
  );
};

export default EmployeesPage;
