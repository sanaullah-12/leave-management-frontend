import { NAMES, TEAMS } from "./sampleData";
import type { SampleViewer } from "./sampleData";

/**
 * Work from home, in sample mode.
 *
 * Unlike the rest of the sample set this one answers writes too, because the
 * page is mostly buttons: start, pause, finish, add a task, approve. Every
 * write changes a copy held in this tab's memory and nothing else - no request
 * reaches the server - so the page can be tried end to end without recording
 * a real work day or deciding a real request. A reload starts over.
 */

const MIN = 60000;
const pad = (n: number) => String(n).padStart(2, "0");
const isoDay = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const dayAt = (offset: number) => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + offset);
  return d;
};
/** A working day `n` working days away (negative for the past). */
const workDay = (n: number) => {
  const d = dayAt(0);
  const step = n < 0 ? -1 : 1;
  let left = Math.abs(n);
  while (left > 0) {
    d.setDate(d.getDate() + step);
    if (d.getDay() !== 0 && d.getDay() !== 6) left -= 1;
  }
  return d;
};

let seq = 0;
const id = (prefix: string) => `sample-${prefix}-${(seq += 1)}`;

const person = (i: number) => ({
  _id: `sample-u${i}`,
  name: NAMES[i],
  employeeId: String(101 + i),
  department: TEAMS[i % TEAMS.length][0],
  email: `${NAMES[i].toLowerCase().replace(" ", ".")}@example.com`,
  profilePicture: "",
});

/* ------------------------------------------------------------------ */
/*  Sessions                                                           */
/* ------------------------------------------------------------------ */

interface Seg {
  startedAt: number;
  endedAt: number | null;
  endedBy: "employee" | "inactivity" | "system" | null;
}
interface Span {
  from: number;
  to: number | null;
}
interface Task {
  _id: string;
  title: string;
  status: "pending" | "active" | "completed";
  startedAt: number | null;
  completedAt: number | null;
  source: "planned" | "added";
  spans: Span[];
}
interface Sess {
  _id: string;
  employee: ReturnType<typeof person>;
  request: string;
  date: string;
  status: "working" | "paused" | "completed";
  plannedStartTime: string;
  plannedEndTime: string;
  startedAt: number;
  finishedAt: number | null;
  finishedBy: "employee" | "system" | null;
  segments: Seg[];
  tasks: Task[];
  events: { type: string; at: number; actor: "employee" | "system" }[];
}

const overlap = (a: Span, segs: Seg[], now: number) =>
  segs.reduce((sum, s) => {
    const from = Math.max(a.from, s.startedAt);
    const to = Math.min(a.to ?? now, s.endedAt ?? now);
    return sum + Math.max(0, to - from);
  }, 0);

/** The session as the server would send it, counted up to now. */
const view = (s: Sess) => {
  const now = Date.now();
  const activeMs = s.segments.reduce(
    (sum, g) => sum + ((g.endedAt ?? now) - g.startedAt),
    0,
  );
  const lastEnd = s.segments.at(-1)?.endedAt ?? null;
  const span = (s.finishedAt ?? lastEnd ?? now) - s.startedAt;
  const tasks = s.tasks.map((t) => {
    const spans = t.spans.map((p) => ({
      from: new Date(p.from).toISOString(),
      to: p.to ? new Date(p.to).toISOString() : null,
      activeMs: overlap(p, s.segments, now),
    }));
    return {
      _id: t._id,
      title: t.title,
      status: t.status,
      startedAt: t.startedAt ? new Date(t.startedAt).toISOString() : null,
      completedAt: t.completedAt ? new Date(t.completedAt).toISOString() : null,
      source: t.source,
      activeMs: spans.reduce((n, p) => n + p.activeMs, 0),
      spans,
    };
  });
  const current = tasks.find((t) => t.status === "active") || null;
  return {
    _id: s._id,
    employee: s.employee,
    request: s.request,
    date: s.date,
    status: s.status,
    plannedStartTime: s.plannedStartTime,
    plannedEndTime: s.plannedEndTime,
    startedAt: new Date(s.startedAt).toISOString(),
    finishedAt: s.finishedAt ? new Date(s.finishedAt).toISOString() : null,
    finishedBy: s.finishedBy,
    lastWorkedAt:
      s.status === "working"
        ? new Date(now).toISOString()
        : lastEnd
          ? new Date(lastEnd).toISOString()
          : null,
    lastActivityAt: new Date(now).toISOString(),
    activeMs,
    idleMs: Math.max(0, span - activeMs),
    segmentCount: s.segments.length,
    countingSince: s.status === "working" ? new Date(now).toISOString() : null,
    idleDeadline: null,
    segments: s.segments.map((g) => ({
      startedAt: new Date(g.startedAt).toISOString(),
      endedAt: g.endedAt ? new Date(g.endedAt).toISOString() : null,
      endedBy: g.endedBy,
      durationMs: (g.endedAt ?? now) - g.startedAt,
    })),
    tasks,
    currentTask: current
      ? { _id: current._id, title: current.title, activeMs: current.activeMs }
      : null,
    events: s.events.map((e) => ({ ...e, at: new Date(e.at).toISOString() })),
  };
};

/**
 * A day already under way: started `ago` minutes back, with pauses at the
 * given minute marks, and the tasks worked through in order.
 */
const makeSession = (
  who: ReturnType<typeof person>,
  requestId: string,
  date: Date,
  opts: {
    startAgo: number;
    pauses: [number, number][];
    status: Sess["status"];
    titles: string[];
    doneCount: number;
    window: [string, string];
  },
): Sess => {
  const isToday = isoDay(date) === isoDay(new Date());
  const anchor = isToday
    ? Date.now()
    : date.getTime() + 9 * 60 * MIN + opts.startAgo * MIN;
  const start = anchor - opts.startAgo * MIN;
  const segs: Seg[] = [];
  let cursor = start;
  opts.pauses.forEach(([at, len]) => {
    segs.push({
      startedAt: cursor,
      endedAt: start + at * MIN,
      endedBy: "employee",
    });
    cursor = start + (at + len) * MIN;
  });
  const end =
    opts.status === "working" ? null : Math.min(anchor, cursor + 200 * MIN);
  segs.push({
    startedAt: cursor,
    endedAt: end,
    endedBy: end ? "employee" : null,
  });
  if (opts.status === "paused")
    segs[segs.length - 1].endedAt = anchor - 6 * MIN;
  const total = (segs.at(-1)!.endedAt ?? anchor) - start;
  const slice = total / Math.max(1, opts.titles.length);
  const tasks: Task[] = opts.titles.map((title, k) => {
    const from = start + k * slice;
    const done = k < opts.doneCount;
    const active = k === opts.doneCount && opts.status !== "completed";
    return {
      _id: id("t"),
      title,
      status: done ? "completed" : active ? "active" : "pending",
      startedAt: done || active ? from : null,
      completedAt: done ? from + slice : null,
      source: k < opts.titles.length - 1 ? "planned" : "added",
      spans:
        done || active
          ? [
              {
                from,
                to: done
                  ? from + slice
                  : opts.status === "working"
                    ? null
                    : from + slice,
              },
            ]
          : [],
    };
  });
  return {
    _id: id("s"),
    employee: who,
    request: requestId,
    date: isoDay(date),
    status: opts.status,
    plannedStartTime: opts.window[0],
    plannedEndTime: opts.window[1],
    startedAt: start,
    finishedAt: opts.status === "completed" ? segs.at(-1)!.endedAt : null,
    finishedBy: opts.status === "completed" ? "employee" : null,
    segments: segs,
    tasks,
    events: [{ type: "started", at: start, actor: "employee" }],
  };
};

/* ------------------------------------------------------------------ */
/*  Requests                                                           */
/* ------------------------------------------------------------------ */

type Req = {
  _id: string;
  employee: ReturnType<typeof person>;
  startDate: string;
  endDate: string;
  totalDays: number;
  reason: string;
  note?: string;
  plannedStartTime: string;
  plannedEndTime: string;
  plannedTasks: string[];
  workMode: string;
  status: "pending" | "approved" | "rejected" | "cancelled";
  appliedDate: string;
  reviewedBy: { _id: string; name: string } | null;
  reviewedDate?: string;
  reviewComments?: string;
  isBackdated: boolean;
  createdAt: string;
};

const TASKS = [
  ["Payroll export API", "Review pull requests", "Fix the leave sync bug"],
  ["Quarterly vendor report", "Reconcile November invoices"],
  ["Onboarding flow screens", "Icon set clean-up", "Design review notes"],
  ["Client follow-up calls", "Update the CRM pipeline"],
  ["Interview scheduling", "Policy handbook edits"],
  ["Server patching window", "Write the runbook"],
];

const REASONS = [
  "Plumber visiting in the morning",
  "Focus day for the release",
  "Child is unwell",
  "Car is in the workshop",
  "Waiting for a delivery",
  "Long-distance client calls",
  "Internet install at home",
];

const makeRequest = (
  i: number,
  from: Date,
  days: number,
  status: Req["status"],
  extra: Partial<Req> = {},
): Req => {
  const to = new Date(from);
  let left = days - 1;
  while (left > 0) {
    to.setDate(to.getDate() + 1);
    if (to.getDay() !== 0 && to.getDay() !== 6) left -= 1;
  }
  const applied = new Date(from.getTime() - (2 + (i % 4)) * 86400000);
  return {
    _id: id("r"),
    employee: person(i),
    startDate: from.toISOString(),
    endDate: to.toISOString(),
    totalDays: days,
    reason: REASONS[i % REASONS.length],
    plannedStartTime: i % 3 === 0 ? "10:00" : "09:00",
    plannedEndTime: i % 3 === 0 ? "18:00" : "17:00",
    plannedTasks: TASKS[i % TASKS.length],
    workMode: "work_from_home",
    status,
    appliedDate: applied.toISOString(),
    reviewedBy:
      status === "approved" || status === "rejected"
        ? { _id: "sample-admin", name: "Demo Admin" }
        : null,
    reviewedDate:
      status === "approved" || status === "rejected"
        ? new Date(applied.getTime() + 5 * 3600000).toISOString()
        : undefined,
    reviewComments:
      status === "rejected"
        ? "Team offsite that day, please come in."
        : status === "approved"
          ? "Approved, keep your status updated."
          : undefined,
    // Raised ahead of the day, as almost every request is.
    isBackdated: false,
    createdAt: applied.toISOString(),
    ...extra,
  };
};

/* ------------------------------------------------------------------ */
/*  State                                                              */
/* ------------------------------------------------------------------ */

interface State {
  key: string;
  requests: Req[];
  sessions: Sess[];
  me: ReturnType<typeof person>;
}

let state: State | null = null;

const build = (me: SampleViewer): State => {
  const meIndex = Math.max(0, Number(me.employeeId) - 101) % NAMES.length;
  const mine = { ...person(meIndex), _id: me.userId, name: me.name };
  const today = dayAt(0);
  const requests: Req[] = [];
  const sessions: Sess[] = [];

  // The viewer: approved for today, plus a short history.
  const myToday = makeRequest(meIndex, today, 1, "approved", {
    employee: mine,
    reason: "Focus day for the release",
    plannedTasks: [
      "Finish the payroll export API",
      "Review two pull requests",
      "Write release notes",
    ],
  });
  requests.push(
    myToday,
    makeRequest(meIndex + 3, workDay(4), 2, "pending", { employee: mine }),
    makeRequest(meIndex + 1, workDay(-6), 1, "approved", { employee: mine }),
    makeRequest(meIndex + 4, workDay(-14), 1, "rejected", { employee: mine }),
    makeRequest(meIndex + 2, workDay(-22), 3, "approved", { employee: mine }),
    makeRequest(meIndex + 5, workDay(-30), 1, "cancelled", { employee: mine }),
  );
  sessions.push(
    makeSession(mine, myToday._id, today, {
      startAgo: 150,
      pauses: [[70, 18]],
      status: "working",
      titles: myToday.plannedTasks,
      doneCount: 1,
      window: ["09:00", "17:00"],
    }),
  );
  [requests[2], requests[4]].forEach((r) =>
    sessions.push(
      makeSession(mine, r._id, new Date(r.startDate), {
        startAgo: 0,
        pauses: [
          [110, 40],
          [260, 20],
        ],
        status: "completed",
        titles: r.plannedTasks,
        doneCount: r.plannedTasks.length,
        window: [r.plannedStartTime, r.plannedEndTime],
      }),
    ),
  );

  // The rest of the company, for an admin.
  const live: [
    number,
    Sess["status"] | null,
    number,
    [number, number][],
    number,
  ][] = [
    [1, "working", 205, [[95, 25]], 1],
    [4, "working", 96, [], 0],
    [7, "paused", 180, [[60, 10]], 1],
    [
      10,
      "completed",
      470,
      [
        [120, 45],
        [300, 15],
      ],
      3,
    ],
    [13, null, 0, [], 0],
    [16, "working", 262, [[140, 30]], 2],
    [19, null, 0, [], 0],
  ];
  live.forEach(([i, status, ago, pauses, done]) => {
    const r = makeRequest(i, today, 1, "approved");
    requests.push(r);
    if (status)
      sessions.push(
        makeSession(person(i), r._id, today, {
          startAgo: ago,
          pauses,
          status,
          titles: r.plannedTasks,
          doneCount: Math.min(done, r.plannedTasks.length),
          window: [r.plannedStartTime, r.plannedEndTime],
        }),
      );
  });
  requests.push(
    makeRequest(2, workDay(1), 1, "pending"),
    makeRequest(5, workDay(2), 2, "pending"),
    makeRequest(8, workDay(-1), 1, "pending", { isBackdated: true }),
    makeRequest(11, workDay(3), 1, "pending", {
      note: "Can join the 11am stand-up on call.",
    }),
    makeRequest(14, workDay(-3), 1, "approved"),
    makeRequest(17, workDay(-5), 2, "approved"),
    makeRequest(20, workDay(-8), 1, "rejected"),
    makeRequest(23, workDay(-9), 1, "cancelled"),
  );
  return { key: me.userId, requests, sessions, me: mine };
};

const stateFor = (me: SampleViewer) => {
  if (!state || state.key !== me.userId) state = build(me);
  return state;
};

const CONFIG = {
  idleTimeoutMinutes: 5,
  idleTimeoutMs: 5 * MIN,
  inactivityAutoPause: false,
  heartbeatSeconds: 60,
  maxSessionHours: 12,
};

const visible = (s: State, me: SampleViewer) =>
  me.role === "admin"
    ? s.requests
    : s.requests.filter((r) => r.employee._id === s.me._id);

const todayRequest = (s: State) => {
  const today = isoDay(new Date());
  return s.requests.find(
    (r) =>
      r.employee._id === s.me._id &&
      r.status === "approved" &&
      isoDay(new Date(r.startDate)) <= today &&
      isoDay(new Date(r.endDate)) >= today,
  );
};

const mySession = (s: State) =>
  s.sessions.find(
    (x) => x.employee._id === s.me._id && x.date === isoDay(new Date()),
  );

/* ------------------------------------------------------------------ */
/*  Reads                                                              */
/* ------------------------------------------------------------------ */

export const wfhRead = (
  path: string,
  query: URLSearchParams,
  me: SampleViewer,
): unknown => {
  if (!path.startsWith("/work-from-home")) return undefined;
  const s = stateFor(me);
  const today = isoDay(new Date());

  if (path === "/work-from-home") {
    const status = query.get("status");
    const list = visible(s, me)
      .filter((r) => !status || r.status === status)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return { success: true, requests: list, total: list.length };
  }
  if (path === "/work-from-home/stats") {
    const list = visible(s, me);
    const n = (st: string) => list.filter((r) => r.status === st).length;
    return {
      pending: n("pending"),
      approved: n("approved"),
      rejected: n("rejected"),
      cancelled: n("cancelled"),
      total: list.length,
    };
  }
  if (path === "/work-from-home/policy") {
    return {
      success: true,
      policy: {
        backdatingWindowDays: 7,
        earliestStartDate: isoDay(dayAt(-7)),
        today,
        session: CONFIG,
      },
    };
  }
  if (path === "/work-from-home/schedule")
    return { success: true, schedule: {} };
  if (path === "/work-from-home/sessions/today") {
    const r = todayRequest(s);
    const sess = mySession(s);
    return {
      date: today,
      eligible: Boolean(r),
      request: r
        ? {
            _id: r._id,
            startDate: r.startDate,
            endDate: r.endDate,
            reason: r.reason,
            plannedStartTime: r.plannedStartTime,
            plannedEndTime: r.plannedEndTime,
            plannedTasks: r.plannedTasks,
          }
        : null,
      session: sess ? view(sess) : null,
      config: CONFIG,
    };
  }
  if (path === "/work-from-home/sessions/live") {
    const rows = s.requests
      .filter(
        (r) =>
          r.status === "approved" &&
          isoDay(new Date(r.startDate)) <= today &&
          isoDay(new Date(r.endDate)) >= today,
      )
      .map((r) => {
        const sess = s.sessions.find(
          (x) => x.employee._id === r.employee._id && x.date === today,
        );
        return {
          employee: r.employee,
          plannedStartTime: r.plannedStartTime,
          plannedEndTime: r.plannedEndTime,
          requestId: r._id,
          status: sess ? sess.status : "not_started",
          session: sess ? view(sess) : null,
        };
      });
    const count = (st: string) => rows.filter((r) => r.status === st).length;
    return {
      date: today,
      rows,
      summary: {
        not_started: count("not_started"),
        working: count("working"),
        paused: count("paused"),
        completed: count("completed"),
        total: rows.length,
        activeMs: rows.reduce((n, r) => n + (r.session?.activeMs || 0), 0),
      },
      config: CONFIG,
    };
  }
  if (path === "/work-from-home/sessions/history") {
    const who = query.get("employeeId");
    const list = s.sessions
      .filter((x) => !who || x.employee._id === who)
      .filter((x) => me.role === "admin" || x.employee._id === s.me._id)
      .map(view);
    return { success: true, sessions: list };
  }
  const detail = /^\/work-from-home\/sessions\/([^/]+)$/.exec(path);
  if (detail) {
    const sess = s.sessions.find((x) => x._id === detail[1]);
    return sess ? { success: true, session: view(sess) } : undefined;
  }
  const one = /^\/work-from-home\/([^/]+)$/.exec(path);
  if (one) {
    const r = s.requests.find((x) => x._id === one[1]);
    return r ? { success: true, request: r } : undefined;
  }
  return undefined;
};

/* ------------------------------------------------------------------ */
/*  Writes                                                             */
/* ------------------------------------------------------------------ */

const closeSpans = (sess: Sess, at: number) =>
  sess.tasks.forEach((t) =>
    t.spans.forEach((p) => {
      if (p.to === null) p.to = at;
    }),
  );

const openActiveSpan = (sess: Sess, at: number) => {
  const t = sess.tasks.find((x) => x.status === "active");
  if (t) t.spans.push({ from: at, to: null });
};

/**
 * Applies a write to the sample copy and answers as the server would, or
 * returns undefined for a write this set does not know (which is then refused
 * rather than sent on).
 */
export const wfhWrite = (
  method: string,
  path: string,
  body: any,
  me: SampleViewer,
): { status: number; data: unknown } | undefined => {
  if (!path.startsWith("/work-from-home")) return undefined;
  const s = stateFor(me);
  const now = Date.now();
  const ok = (data: unknown) => ({ status: 200, data });
  const fail = (message: string) => ({
    status: 400,
    data: { success: false, message },
  });

  {
    if (method === "post" && path === "/work-from-home") {
      const from = new Date(`${body.startDate}T00:00:00`);
      const to = new Date(`${body.endDate || body.startDate}T00:00:00`);
      let days = 0;
      for (let d = new Date(from); d <= to; d.setDate(d.getDate() + 1))
        if (d.getDay() !== 0 && d.getDay() !== 6) days += 1;
      const r: Req = {
        _id: id("r"),
        employee: s.me,
        startDate: from.toISOString(),
        endDate: to.toISOString(),
        totalDays: Math.max(1, days),
        reason: body.reason,
        note: body.note,
        plannedStartTime: body.plannedStartTime || "09:00",
        plannedEndTime: body.plannedEndTime || "17:00",
        plannedTasks: body.plannedTasks || [],
        workMode: "work_from_home",
        status: "pending",
        appliedDate: new Date(now).toISOString(),
        reviewedBy: null,
        isBackdated: from < dayAt(0),
        createdAt: new Date(now).toISOString(),
      };
      s.requests.unshift(r);
      return ok({ success: true, request: r });
    }

    const review = /^\/work-from-home\/([^/]+)\/(review|cancel)$/.exec(path);
    if (method === "put" && review) {
      const r = s.requests.find((x) => x._id === review[1]);
      if (!r) return fail("Request not found");
      if (r.status !== "pending")
        return fail("This request was already decided");
      if (review[2] === "cancel") r.status = "cancelled";
      else {
        r.status = body.status;
        r.reviewComments = body.reviewComments || undefined;
        r.reviewedBy = { _id: "sample-admin", name: "Demo Admin" };
        r.reviewedDate = new Date(now).toISOString();
      }
      return ok({ success: true, request: r });
    }

    if (method !== "post" || !path.startsWith("/work-from-home/sessions"))
      return undefined;
    const action = path.replace("/work-from-home/sessions/", "");
    let sess = mySession(s);

    if (action === "start") {
      const r = todayRequest(s);
      if (!r) return fail("You have no approved work from home day today");
      if (sess) return fail("Today's session has already started");
      sess = {
        _id: id("s"),
        employee: s.me,
        request: r._id,
        date: isoDay(new Date()),
        status: "working",
        plannedStartTime: r.plannedStartTime,
        plannedEndTime: r.plannedEndTime,
        startedAt: now,
        finishedAt: null,
        finishedBy: null,
        segments: [{ startedAt: now, endedAt: null, endedBy: null }],
        tasks: r.plannedTasks.map((title, k) => ({
          _id: id("t"),
          title,
          status: k === 0 ? "active" : "pending",
          startedAt: k === 0 ? now : null,
          completedAt: null,
          source: "planned",
          spans: k === 0 ? [{ from: now, to: null }] : [],
        })),
        events: [{ type: "started", at: now, actor: "employee" }],
      };
      s.sessions.push(sess);
      return ok({ success: true, session: view(sess) });
    }
    if (!sess) return fail("Today's session has not started");

    if (action === "heartbeat")
      return ok({ success: true, session: view(sess) });
    if (action === "pause" && sess.status === "working") {
      sess.segments.at(-1)!.endedAt = now;
      sess.segments.at(-1)!.endedBy = "employee";
      closeSpans(sess, now);
      sess.status = "paused";
      sess.events.push({ type: "paused", at: now, actor: "employee" });
    } else if (action === "resume" && sess.status === "paused") {
      sess.segments.push({ startedAt: now, endedAt: null, endedBy: null });
      openActiveSpan(sess, now);
      sess.status = "working";
      sess.events.push({ type: "resumed", at: now, actor: "employee" });
    } else if (action === "finish" && sess.status !== "completed") {
      const open = sess.segments.at(-1)!;
      if (open.endedAt === null) {
        open.endedAt = now;
        open.endedBy = "employee";
      }
      closeSpans(sess, now);
      sess.status = "completed";
      sess.finishedAt = now;
      sess.finishedBy = "employee";
      sess.events.push({ type: "finished", at: now, actor: "employee" });
    } else if (action === "tasks") {
      const title = String(body?.title || "").trim();
      if (!title) return fail("A task needs a title");
      sess.tasks.push({
        _id: id("t"),
        title,
        status: "pending",
        startedAt: null,
        completedAt: null,
        source: "added",
        spans: [],
      });
    } else {
      const task = /^tasks\/([^/]+)\/(start|complete)$/.exec(action);
      if (!task) return undefined;
      const t = sess.tasks.find((x) => x._id === task[1]);
      if (!t) return fail("Task not found");
      if (task[2] === "start") {
        sess.tasks.forEach((x) => {
          if (x.status === "active") x.status = "pending";
        });
        closeSpans(sess, now);
        t.status = "active";
        t.startedAt = t.startedAt ?? now;
        if (sess.status === "working") t.spans.push({ from: now, to: null });
      } else {
        t.spans.forEach((p) => {
          if (p.to === null) p.to = now;
        });
        t.status = "completed";
        t.completedAt = now;
      }
    }
    return ok({ success: true, session: view(sess) });
  }
};
