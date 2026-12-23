/**
 * Sample answers for the endpoints the dashboard reads, shaped like the real
 * responses. Used only by the sample-data switch (see sampleMode.ts).
 *
 * The figures are fixed patterns, not random, so a reload shows the same
 * dashboard. Dates are relative to today, so the page never looks stale. The
 * pieces agree with each other: the people in today's roster are the people
 * in the employee list, and the two on approved leave today have an approved
 * request that covers today.
 */

export interface SampleViewer {
  role: string;
  userId: string;
  name: string;
  employeeId: string;
}

export const NAMES = [
  "Ayesha Khan",
  "Bilal Ahmed",
  "Sara Malik",
  "Hamza Raza",
  "Fatima Noor",
  "Usman Tariq",
  "Zainab Ali",
  "Omar Farooq",
  "Hira Shah",
  "Ali Hassan",
  "Maryam Iqbal",
  "Saad Qureshi",
  "Noor Fatima",
  "Danish Aslam",
  "Iqra Javed",
  "Fahad Butt",
  "Mahnoor Zia",
  "Talha Saeed",
  "Areeba Khan",
  "Kashif Mehmood",
  "Rabia Anwar",
  "Shoaib Akhtar",
  "Laiba Riaz",
  "Junaid Khan",
  "Sana Yousaf",
  "Waqas Ali",
  "Amna Siddiqui",
  "Hassan Nawaz",
];

export const TEAMS: [string, string][] = [
  ["Engineering", "Software Engineer"],
  ["Operations", "Operations Associate"],
  ["Finance", "Accountant"],
  ["Design", "Product Designer"],
  ["Sales", "Account Manager"],
  ["People", "HR Officer"],
];

const CUTOFF = "9:15 AM";
const CUTOFF_MINUTES = 9 * 60 + 15;

/* Today's reading for each person, by index: 17 on time, 4 late, 3 remote,
   2 on approved leave, 2 absent. */
const statusToday = (i: number) =>
  i < 17
    ? "On time"
    : i < 21
      ? "Late"
      : i < 24
        ? "Work from home"
        : i < 26
          ? "On leave"
          : "Absent";

/* ------------------------------------------------------------------ */
/*  Dates                                                              */
/* ------------------------------------------------------------------ */

const pad = (n: number) => String(n).padStart(2, "0");
const isoOf = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const localDay = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
};
/** Now, moved by a number of days (fractions allowed). */
const daysFromNow = (days: number) =>
  new Date(Date.now() + days * 86400000).toISOString();
const clock = (minutes: number) => {
  const h = Math.floor(minutes / 60);
  return `${h % 12 || 12}:${pad(minutes % 60)} ${h >= 12 ? "PM" : "AM"}`;
};

/** Monday to Friday between two ISO days, never past today. */
const workingDays = (from: string, to: string) => {
  const today = isoOf(new Date());
  const end = to < today ? to : today;
  const out: string[] = [];
  for (let d = localDay(from); isoOf(d) <= end; d.setDate(d.getDate() + 1)) {
    if (d.getDay() !== 0 && d.getDay() !== 6) out.push(isoOf(d));
  }
  return out;
};

/* ------------------------------------------------------------------ */
/*  People                                                             */
/* ------------------------------------------------------------------ */

const team = (i: number) => TEAMS[i % TEAMS.length];
const code = (i: number) => String(101 + i);

const employees = () =>
  NAMES.map((name, i) => {
    const [department, position] = team(i);
    const [first, last] = name.toLowerCase().split(" ");
    return {
      _id: `sample-u${i}`,
      name,
      email: `${first}.${last}@example.com`,
      employeeId: code(i),
      role: "employee",
      isActive: true,
      department: { _id: `sample-d${i % TEAMS.length}`, name: department },
      position,
      joinDate: daysFromNow(-(120 + i * 37)),
    };
  });

/* ------------------------------------------------------------------ */
/*  Attendance                                                         */
/* ------------------------------------------------------------------ */

const arrival = (i: number, status: string) =>
  status === "On time"
    ? 8 * 60 + 22 + ((i * 7) % 36)
    : status === "Late"
      ? CUTOFF_MINUTES + 6 + (i - 17) * 7
      : null;

/** Who has left by now, and how long they worked (or have worked so far). */
const shift = (i: number, m: number | null) => {
  if (m === null)
    return { checkOut: null, workedMinutes: null, workedDisplay: null };
  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const out = m + 8 * 60 + 20 + ((i * 13) % 50);
  const left = i % 3 !== 0 && nowMin >= out;
  const worked = Math.max(0, (left ? out : nowMin) - m);
  return {
    checkOut: left ? clock(out) : null,
    workedMinutes: worked,
    workedDisplay: `${Math.floor(worked / 60)}h ${worked % 60}m`,
  };
};

const rosterToday = () => {
  const today = isoOf(new Date());
  const rows = NAMES.map((name, i) => {
    const status = statusToday(i);
    const m = arrival(i, status);
    const late = status === "Late" && m !== null ? m - CUTOFF_MINUTES : 0;
    return {
      employeeId: code(i),
      name,
      department: team(i)[0],
      date: today,
      dateDisplay: today,
      status,
      checkIn: m === null ? null : clock(m),
      checkInAt: m === null ? null : clock(m),
      ...shift(i, m),
      lateMinutes: late,
      lateDisplay: late ? `${late}m` : null,
    };
  });
  const count = (s: string) => rows.filter((r) => r.status === s).length;
  return {
    success: true,
    detail: "day",
    cutoffTime: CUTOFF,
    days: [today],
    totals: {
      employees: rows.length,
      days: 1,
      onTime: count("On time"),
      late: count("Late"),
      absent: count("Absent"),
      workFromHome: count("Work from home"),
      onLeave: count("On leave"),
    },
    rows,
    byEmployee: rows.map((r) => ({
      employeeId: r.employeeId,
      name: r.name,
      department: r.department,
      onTime: r.status === "On time" ? 1 : 0,
      late: r.status === "Late" ? 1 : 0,
      absent: r.status === "Absent" ? 1 : 0,
      workFromHome: r.status === "Work from home" ? 1 : 0,
      onLeave: r.status === "On leave" ? 1 : 0,
      lateMinutes: r.lateMinutes,
      lateDisplay: r.lateDisplay,
      workedMinutes: 0,
      workedDisplay: null,
      daysWorked: 1,
      averageWorkedMinutes: 0,
      lastCheckIn: r.checkIn,
    })),
    byDate: [],
  };
};

const LATE = [3, 5, 2, 6, 4, 1, 3, 7, 2, 4, 5, 3, 2, 4, 6, 3, 2, 5, 4, 3, 2, 4];
const ABSENT = [
  1, 2, 0, 3, 1, 2, 1, 0, 2, 1, 3, 1, 2, 0, 1, 2, 1, 0, 2, 1, 2, 2,
];
const LEAVE = [
  2, 1, 2, 1, 3, 2, 1, 2, 2, 1, 1, 2, 3, 2, 1, 1, 2, 2, 1, 2, 2, 2,
];
const REMOTE = [
  3, 2, 4, 2, 3, 3, 2, 4, 3, 2, 2, 3, 4, 3, 2, 3, 3, 2, 4, 3, 3, 3,
];

/** The company's per-day totals over a range (an admin's trend). */
const companyRange = (from: string, to: string) => {
  const days = workingDays(from, to);
  const today = isoOf(new Date());
  const byDate = days.map((date, k) => {
    // Today matches today's roster, so the trend ends where Today starts.
    if (date === today) {
      const { onTime, late, absent, workFromHome, onLeave } =
        rosterToday().totals;
      return {
        date,
        dateDisplay: date,
        onTime,
        late,
        absent,
        workFromHome,
        onLeave,
        firstCheckIn: "8:22 AM",
        lastCheckIn: "9:42 AM",
      };
    }
    const n = k % LATE.length;
    const late = LATE[n];
    const absent = ABSENT[n];
    const onLeave = LEAVE[n];
    const workFromHome = REMOTE[n];
    return {
      date,
      dateDisplay: date,
      onTime: NAMES.length - late - absent - onLeave - workFromHome,
      late,
      absent,
      workFromHome,
      onLeave,
      firstCheckIn: "8:04 AM",
      lastCheckIn: "10:12 AM",
    };
  });
  return {
    success: true,
    detail: "summary",
    cutoffTime: CUTOFF,
    days,
    totals: rosterToday().totals,
    rows: [],
    byEmployee: [],
    byDate,
  };
};

const MY_ARRIVALS = [
  532, 541, 528, 566, 547, 519, 0, 538, 572, 535, 526, 544, 0, 531, 549, 539,
  527, 560, 533, 545, 529, 537,
];

/** One person's own days over a range (an employee's trend and week). */
const myRange = (from: string, to: string, me: SampleViewer) => {
  const days = workingDays(from, to);
  const rows = days.map((date, k) => {
    const m = MY_ARRIVALS[k % MY_ARRIVALS.length];
    const status =
      m === 0
        ? k % 2
          ? "On leave"
          : "Work from home"
        : m > CUTOFF_MINUTES
          ? "Late"
          : "On time";
    const late = m > CUTOFF_MINUTES ? m - CUTOFF_MINUTES : 0;
    return {
      employeeId: me.employeeId,
      name: me.name,
      department: "Operations",
      date,
      dateDisplay: date,
      status,
      checkIn: m ? clock(m) : null,
      checkInAt: null,
      checkOut: null,
      workedMinutes: m ? 470 + ((k * 13) % 50) : null,
      workedDisplay: null,
      lateMinutes: late,
      lateDisplay: late ? `${late}m` : null,
    };
  });
  return {
    success: true,
    detail: "day",
    cutoffTime: CUTOFF,
    days,
    totals: rosterToday().totals,
    rows,
    byEmployee: [],
    byDate: [],
  };
};

/** A month's split for the company (an admin's month gauge). */
const companyMonth = (from: string, to: string) => {
  const days = workingDays(from, to).length;
  const odd = localDay(from).getMonth() % 2 === 1;
  const shares = odd
    ? [0.73, 0.11, 0.09, 0.05, 0.02]
    : [0.77, 0.09, 0.08, 0.04, 0.02];
  const personDays = days * NAMES.length;
  const [onTime, late, workFromHome, onLeave, absent] = shares.map((s) =>
    Math.round(personDays * s),
  );
  return {
    success: true,
    activeDays: days,
    totalEmployees: NAMES.length,
    onTime,
    late,
    workFromHome,
    onLeave,
    absent,
    cutoffTime: CUTOFF,
  };
};

/** A month's split for one person (an employee's month gauge). */
const myMonth = (from: string, to: string) => {
  const days = workingDays(from, to).length;
  const odd = localDay(from).getMonth() % 2 === 1;
  const lateDays = Math.round(days * (odd ? 0.2 : 0.13));
  const wfhDays = Math.round(days * 0.1);
  const onLeaveDays = days > 8 ? 1 : 0;
  return {
    success: true,
    summary: {
      presentDays: Math.max(0, days - wfhDays - onLeaveDays),
      lateDays,
      wfhDays,
      onLeaveDays,
      absentDays: 0,
    },
    records: [],
    attendance: [],
  };
};

/**
 * One person's punches over a range, for the attendance page's roster and an
 * employee's own days. Today agrees with today's roster.
 */
const personRange = (employeeId: string, from: string, to: string) => {
  const i = Math.max(0, Number(employeeId) - 101) % NAMES.length;
  const today = isoOf(new Date());
  const records: any[] = [];
  const workModes: Record<string, string> = {};
  let present = 0;
  let late = 0;
  let absent = 0;
  let wfh = 0;
  let onLeave = 0;
  const days = workingDays(from, to);
  days.forEach((date, k) => {
    const seed = (i * 31 + k * 17 + Number(date.slice(-2)) * 7) % 100;
    const status =
      date === today
        ? statusToday(i)
        : seed < 4
          ? "Absent"
          : seed < 9
            ? "On leave"
            : seed < 18
              ? "Work from home"
              : seed < 18 + (i % 5) * 4 + 6
                ? "Late"
                : "On time";
    if (status === "Absent") absent += 1;
    else if (status === "On leave") {
      onLeave += 1;
      workModes[date] = "on_leave";
    } else if (status === "Work from home") {
      wfh += 1;
      workModes[date] = "work_from_home";
    } else {
      const m =
        date === today
          ? (arrival(i, status) as number)
          : status === "Late"
            ? CUTOFF_MINUTES + 3 + ((seed * 7) % 38)
            : 8 * 60 + 10 + ((seed * 11 + i * 5) % 62);
      present += 1;
      const isLate = m > CUTOFF_MINUTES;
      if (isLate) late += 1;
      records.push({
        date,
        time: clock(m),
        timeDisplay: clock(m),
        isLate,
        lateDisplay: isLate ? `${m - CUTOFF_MINUTES}m` : null,
        fullTimestamp: localDay(date).toISOString(),
      });
    }
  });
  records.reverse();
  return {
    success: true,
    records,
    attendance: records,
    workModes,
    summary: {
      totalDays: days.length,
      presentDays: present,
      lateDays: late,
      absentDays: absent,
      wfhDays: wfh,
      onLeaveDays: onLeave,
    },
    lateTimePolicy: { cutoffTime: "09:15", officialCutoffTime: "09:15" },
    source: "sample",
  };
};

/* ------------------------------------------------------------------ */
/*  Late hours                                                         */
/* ------------------------------------------------------------------ */

const lateLabel = (m: number) =>
  m < 1
    ? null
    : m < 60
      ? `${m}m`
      : m % 60
        ? `${Math.floor(m / 60)}h ${m % 60}m`
        : `${Math.floor(m / 60)}h`;

const minutesOfClock = (value: string) => {
  const m = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(value);
  if (!m) return 0;
  const h = (Number(m[1]) % 12) + (m[3].toUpperCase() === "PM" ? 12 : 0);
  return h * 60 + Number(m[2]);
};

const LATE_POLICY = {
  cutoffTime: "09:15",
  policy: "flexible",
  officialCutoffTime: "09:15",
  officialPolicy: "flexible",
  isPreview: false,
  flexibleCutoff: "09:15",
  strictCutoff: "09:30",
  graceMinutes: 0,
};

/** Sample people who are late every day, by how many days running. */
const DAILY_LATE: Record<string, number> = { "103": 6, "108": 3 };

/** Every punched day of one person, judged against the sample cutoff. */
const lateEntries = (employeeId: string, from: string, to: string) =>
  (personRange(employeeId, from, to).records as any[]).map((r, k) => {
    const at = minutesOfClock(r.time);
    // A few mornings run long, so the worst band is never empty.
    const seed = (Number(employeeId) * 13 + Number(r.date.slice(-2)) * 5) % 23;
    const daily = k < (DAILY_LATE[employeeId] ?? 0); // newest first
    const m =
      daily && !r.isLate
        ? CUTOFF_MINUTES + 8 + seed
        : r.isLate && seed === 0
          ? at + 34
          : at;
    const late = Math.max(0, m - CUTOFF_MINUTES);
    const [y, mo, d] = r.date.split("-");
    return {
      date: r.date,
      dateDisplay: `${Number(mo)}/${Number(d)}/${y}`,
      expected: "09:15",
      officeCutoff: "09:15",
      graceMinutes: 0,
      policySource: "company",
      punchIn: `${pad(Math.floor(m / 60))}:${pad(m % 60)}:00`,
      punchInDisplay: clock(m).replace(" ", ":00 "),
      isLate: late > 0,
      lateMinutes: late,
      lateDisplay: lateLabel(late),
    };
  });

const lateSummary = (entries: any[]) => {
  const late = entries.filter((e) => e.lateMinutes > 0);
  const total = late.reduce((n, e) => n + e.lateMinutes, 0);
  const avg = late.length ? Math.round(total / late.length) : 0;
  const worst = late.reduce(
    (w: any, e: any) => (!w || e.lateMinutes > w.lateMinutes ? e : w),
    null,
  );
  return {
    totalLateMinutes: total,
    lateHours: Math.floor(total / 60),
    remainderMinutes: total % 60,
    decimalHours: Math.round((total / 60) * 100) / 100,
    totalLateDisplay: lateLabel(total) || "0m",
    lateDays: late.length,
    averageLateMinutes: avg,
    averageLateDisplay: lateLabel(avg) || "0m",
    worstDay: worst
      ? {
          date: worst.date,
          dateDisplay: worst.dateDisplay,
          lateMinutes: worst.lateMinutes,
          lateDisplay: worst.lateDisplay,
        }
      : null,
    daysConsidered: entries.length,
    onTimeDays: entries.length - late.length,
  };
};

/** The run of late days up to the latest punch, as the server counts it. */
const lateStreak = (entries: any[]) => {
  const newest = [...entries].sort((a, b) => b.date.localeCompare(a.date));
  const end = newest.findIndex((e) => !(e.lateMinutes > 0));
  const run = end === -1 ? newest : newest.slice(0, end);
  return {
    lateStreak: run.length,
    streakFrom: run.length ? run[run.length - 1].date : null,
    streakTo: run.length ? run[0].date : null,
  };
};

const personLate = (employeeId: string, from: string, to: string) => {
  const entries = lateEntries(employeeId, from, to);
  const i = Math.max(0, Number(employeeId) - 101) % NAMES.length;
  return {
    employeeId,
    employee: { employeeId, name: NAMES[i], department: team(i)[0] },
    dateRange: { from, to },
    policy: LATE_POLICY,
    summary: lateSummary(entries),
    entries,
    lateEntries: entries.filter((e) => e.lateMinutes > 0),
  };
};

const rosterLate = (from: string, to: string, limit: number) => {
  const all: any[] = [];
  let considered = 0;
  const rows = NAMES.map((name, i) => {
    const id = code(i);
    const entries = lateEntries(id, from, to);
    considered += entries.length;
    entries
      .filter((e) => e.lateMinutes > 0)
      .forEach((e) =>
        all.push({ ...e, employeeId: id, name, department: team(i)[0] }),
      );
    return {
      employeeId: id,
      name,
      department: team(i)[0],
      ...lateSummary(entries),
      ...lateStreak(entries),
    };
  }).sort((a, b) => b.totalLateMinutes - a.totalLateMinutes);
  all.sort((a, b) => b.date.localeCompare(a.date));
  const totals = lateSummary(all);
  return {
    dateRange: { from, to },
    policy: LATE_POLICY,
    summary: {
      ...totals,
      daysConsidered: considered,
      onTimeDays: considered - totals.lateDays,
      employeesLate: rows.filter((r) => r.lateDays > 0).length,
      employeesConsidered: rows.length,
    },
    employees: rows,
    recentLateEntries: all.slice(0, Math.min(100, limit)),
  };
};

/* ------------------------------------------------------------------ */
/*  Time changes                                                       */
/* ------------------------------------------------------------------ */

const REASONS = [
  "Badge reader at the side door did not read my card, I was in by 9:05.",
  "Client call from home before leaving, agreed with my lead.",
  "Stuck at the lift during the fire drill, signed in at reception first.",
  "Machine was offline for a few minutes after the power cut.",
  "Dropped the courier package at the front desk for the office first.",
  "Train delay, the team lead was told in the morning channel.",
  "Punched in on the second try, the first scan failed.",
];

const daysAgoIso = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return isoOf(d);
};

/* Employee Voice ------------------------------------------------------- */

const hoursAgoIso = (h: number) =>
  new Date(Date.now() - h * 3600000).toISOString();

const VOICE_SEED: {
  who: number;
  category: string;
  title: string;
  description: string;
  priority: string;
  status: string;
  hours: number;
  anonymous?: boolean;
  replies?: [string, "admin" | "employee", string, number][];
}[] = [
  {
    who: 3,
    category: "workplace_issue",
    title: "AC on the second floor stops after lunch",
    description:
      "Since Monday the air conditioning on the second floor switches off around 2 PM and does not come back. By four it is hard to concentrate, and two people have moved to the meeting room to work.",
    priority: "high",
    status: "pending",
    hours: 3,
  },
  {
    who: 7,
    category: "suggestion",
    title: "A quiet room for focused work",
    description:
      "The open floor is great for collaboration but there is nowhere to go for two hours of heads-down work. Could the small meeting room near finance be bookable as a quiet room in the mornings?",
    priority: "medium",
    status: "under_review",
    hours: 26,
    replies: [
      [
        "HR Team",
        "admin",
        "Good idea. We are checking how often that room is booked before we decide.",
        20,
      ],
    ],
  },
  {
    who: 1,
    category: "complaint",
    title: "Repeated comments about my accent in stand-ups",
    description:
      "A colleague has made jokes about my accent in three stand-ups this month. I have asked them to stop. I would like HR to handle this quietly.",
    priority: "urgent",
    status: "in_progress",
    hours: 50,
    anonymous: true,
    replies: [
      [
        "HR Team",
        "admin",
        "Thank you for telling us. We are speaking to the team lead today and will keep this confidential.",
        44,
      ],
    ],
  },
  {
    who: 5,
    category: "hr_support",
    title: "Medical claim from March not reimbursed",
    description:
      "I submitted my hospital bills on the 4th of March with the claim form. Payroll has run twice since and the amount is still not there.",
    priority: "high",
    status: "waiting_employee",
    hours: 72,
    replies: [
      [
        "HR Team",
        "admin",
        "We found the claim, but the discharge summary is missing. Could you upload it here?",
        30,
      ],
    ],
  },
  {
    who: 9,
    category: "appreciation",
    title: "Thank you to the support team for the weekend fix",
    description:
      "The payment gateway went down on Saturday night and Hamza and Sara had it back up in under an hour. Our biggest client never noticed. They deserve a shout-out.",
    priority: "low",
    status: "resolved",
    hours: 120,
    replies: [
      [
        "HR Team",
        "admin",
        "Shared with the whole company in Friday's announcement. Thank you for flagging it.",
        100,
      ],
    ],
  },
  {
    who: 2,
    category: "feedback",
    title: "The new leave form is much faster",
    description:
      "Applying for leave on my phone now takes under a minute. The balance shown next to each type is especially useful.",
    priority: "low",
    status: "closed",
    hours: 240,
  },
  {
    who: 11,
    category: "workplace_issue",
    title: "Parking at the back gate is blocked every morning",
    description:
      "Delivery vans park across the back gate between 8:30 and 9:30, so staff cars queue on the main road and people arrive late.",
    priority: "medium",
    status: "pending",
    hours: 7,
  },
  {
    who: 4,
    category: "suggestion",
    title: "Publish the holiday list for next year in December",
    description:
      "Planning family travel is hard when the holiday list arrives in January. Sharing it in early December would help everyone book early.",
    priority: "low",
    status: "pending",
    hours: 30,
  },
  {
    who: 6,
    category: "hr_support",
    title: "Letter of employment for a visa appointment",
    description:
      "I need a signed letter of employment with my salary for a visa appointment on the 28th. Who should I ask?",
    priority: "medium",
    status: "resolved",
    hours: 160,
    replies: [
      [
        "HR Team",
        "admin",
        "Your letter is ready in Document Studio, signed and stamped.",
        140,
      ],
      ["You", "employee", "Got it, thank you!", 138],
    ],
  },
  {
    who: 8,
    category: "complaint",
    title: "Overtime from the audit week not paid",
    description:
      "Our team worked 12 extra hours each during audit week. The overtime was approved by our manager but did not appear on the payslip.",
    priority: "high",
    status: "under_review",
    hours: 96,
  },
];

const sampleVoices = (me: SampleViewer, isAdmin: boolean) =>
  VOICE_SEED.map((v, i) => {
    const name = isAdmin ? NAMES[v.who % NAMES.length] : me.name;
    const [department] = TEAMS[v.who % TEAMS.length];
    return {
      _id: `sample-voice-${i + 1}`,
      company: "sample",
      employee:
        v.anonymous && isAdmin
          ? { name: "Anonymous", anonymous: true }
          : {
              _id: isAdmin ? `sample-emp-${v.who}` : me.userId,
              name,
              department,
            },
      category: v.category,
      title: v.title,
      description: v.description,
      priority: v.priority,
      isAnonymous: !!v.anonymous,
      status: v.status,
      attachments: [],
      replies: (v.replies || []).map(([who, role, message, h], j) => ({
        _id: `sample-reply-${i}-${j}`,
        authorName: role === "employee" ? name : who,
        authorRole: role,
        message,
        createdAt: hoursAgoIso(h),
      })),
      createdAt: hoursAgoIso(v.hours),
      updatedAt: hoursAgoIso(
        v.replies?.length ? v.replies[v.replies.length - 1][3] : v.hours,
      ),
    };
  }).filter((_, i) => isAdmin || i % 3 !== 2);

const voiceStats = (voices: ReturnType<typeof sampleVoices>) => {
  const tally = (key: "status" | "category") =>
    Object.entries(
      voices.reduce<Record<string, number>>((m, v) => {
        m[v[key]] = (m[v[key]] || 0) + 1;
        return m;
      }, {}),
    ).map(([_id, count]) => ({ _id, count }));
  return {
    pending: voices.filter((v) => v.status === "pending").length,
    resolved: voices.filter((v) => v.status === "resolved").length,
    newToday: voices.filter(
      (v) => Date.now() - Date.parse(v.createdAt) < 86400000,
    ).length,
    highPriority: voices.filter(
      (v) => v.priority === "high" || v.priority === "urgent",
    ).length,
    total: voices.length,
    byStatus: tally("status"),
    byCategory: tally("category"),
  };
};

/** A request about one late entry, in the shape the server serialises. */
const requestFor = (
  e: any,
  i: number,
  k: number,
  status: string,
  ask: number,
  reviewer: string,
) => {
  const at = CUTOFF_MINUTES + e.lateMinutes;
  const asked = at - ask;
  const hh = `${pad(Math.floor(asked / 60))}:${pad(asked % 60)}`;
  const machine = localDay(e.date);
  machine.setHours(Math.floor(at / 60), at % 60, 0, 0);
  const created = localDay(e.date);
  created.setDate(created.getDate() + 1 + (k % 3));
  created.setHours(10 + (k % 6), (k * 13) % 60);
  if (created.getTime() > Date.now())
    created.setTime(Date.now() - 3600000 * (k + 2));
  // Pending requests are recent: a queue is worked, not left for weeks.
  if (status === "pending")
    created.setTime(Date.now() - (2 + (k % 5) * 19) * 3600000);
  const [department] = team(i);
  return {
    id: `sample-tc-${i}-${e.date}`,
    employee: {
      id: `sample-u${i}`,
      name: NAMES[i],
      employeeId: code(i),
      department,
      profilePicture: null,
    },
    employeeCode: code(i),
    date: e.date,
    dateDisplay: e.dateDisplay,
    machineCheckIn: machine.toISOString(),
    machineCheckInDisplay: clock(at).replace(" ", ":00 "),
    requestedTime: hh,
    requestedCheckIn: machine.toISOString(),
    requestedCheckInDisplay: clock(asked),
    reason: REASONS[(i + k) % REASONS.length],
    judgedAgainst: { cutoffTime: "09:15", lateMinutes: e.lateMinutes },
    status,
    reviewedBy:
      status === "approved" || status === "rejected"
        ? { id: "sample-admin", name: reviewer }
        : null,
    reviewedAt: status === "pending" ? null : created.toISOString(),
    reviewComments:
      status === "rejected"
        ? "The door log shows the same time as the machine."
        : status === "approved"
          ? "Confirmed with the front desk."
          : "",
    createdAt: created.toISOString(),
  };
};

const STATUS_CYCLE = [
  "pending",
  "approved",
  "approved",
  "rejected",
  "pending",
  "approved",
  "cancelled",
];

const companyTimeChanges = () => {
  const out: any[] = [];
  NAMES.forEach((_, i) => {
    if (i % 3 === 2) return;
    const late = lateEntries(code(i), daysAgoIso(45), daysAgoIso(1)).filter(
      (e) => e.lateMinutes > 0,
    );
    late.slice(-2).forEach((e, k) => {
      const status = STATUS_CYCLE[(i + k * 3) % STATUS_CYCLE.length];
      // Some asks clear the late mark, some only shorten it.
      const ask =
        (i + k) % 3 === 0
          ? Math.max(1, e.lateMinutes - 6)
          : e.lateMinutes + 4 + (i % 5);
      out.push(requestFor(e, i, k + i, status, ask, "Demo Admin"));
    });
  });
  return out;
};

const timeChangeCounts = (list: any[]) =>
  ["pending", "approved", "rejected", "cancelled"].reduce(
    (acc, k) => ({ ...acc, [k]: list.filter((r) => r.status === k).length }),
    {} as Record<string, number>,
  );

const myTimeChanges = (me: SampleViewer) => {
  const i = Math.max(0, Number(me.employeeId) - 101) % NAMES.length;
  const late = lateEntries(
    me.employeeId || code(0),
    daysAgoIso(60),
    daysAgoIso(0),
  )
    .filter((e) => e.lateMinutes > 0)
    .slice(0, -2);
  const mine = ["pending", "approved", "rejected", "approved", "cancelled"];
  return late
    .slice(0, mine.length)
    .map((e, k) =>
      requestFor(
        e,
        i,
        k,
        mine[k],
        k === 2 ? e.lateMinutes - 3 : e.lateMinutes + 2,
        "Demo Admin",
      ),
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
};

/* ------------------------------------------------------------------ */
/*  Leave                                                              */
/* ------------------------------------------------------------------ */

type Leave = {
  _id: string;
  employee: { _id: string; name: string };
  leaveType: string;
  status: string;
  startDate: string;
  endDate: string;
  totalDays: number;
  reason: string;
  createdAt: string;
};

const leave = (
  id: string,
  who: { _id: string; name: string },
  leaveType: string,
  status: string,
  startsIn: number,
  days: number,
  raisedAgo: number,
  reason: string,
): Leave => ({
  _id: `sample-l${id}`,
  employee: who,
  leaveType,
  status,
  startDate: daysFromNow(startsIn),
  endDate: daysFromNow(startsIn + days - 1),
  totalDays: days,
  reason,
  createdAt: daysFromNow(-raisedAgo),
});

const person = (i: number) => ({ _id: `sample-u${i}`, name: NAMES[i] });

const companyLeaves = (): Leave[] => [
  leave("1", person(3), "annual", "pending", 4, 3, 0.08, "Family wedding"),
  leave("2", person(7), "sick", "approved", -1, 1, 0.6, "Fever"),
  leave("3", person(12), "casual", "pending", 9, 2, 1.2, "Moving house"),
  leave("4", person(5), "annual", "approved", 14, 5, 3, "Year-end trip"),
  leave("5", person(9), "sick", "rejected", -2, 1, 8, "Dentist"),
  leave("6", person(24), "annual", "approved", -1, 4, 6, "Visiting family"),
  leave("7", person(25), "sick", "approved", 0, 2, 1.5, "Recovering from flu"),
  leave("8", person(1), "casual", "pending", 2, 1, 2.2, "Bank errand"),
  leave("9", person(18), "annual", "pending", 7, 3, 2.6, "Short break"),
  leave(
    "10",
    person(14),
    "maternity",
    "approved",
    20,
    90,
    12,
    "Maternity leave",
  ),
  leave("11", person(20), "unpaid", "pending", 11, 2, 4, "Personal matter"),
  leave("12", person(10), "casual", "approved", -9, 1, 14, "Exam"),
];

const myLeaves = (me: SampleViewer): Leave[] => {
  const who = { _id: me.userId, name: me.name };
  return [
    leave("m1", who, "annual", "pending", 4, 3, 0.08, "Family wedding"),
    leave("m2", who, "casual", "pending", 9, 2, 1, "Moving house"),
    leave("m3", who, "annual", "approved", 14, 5, 3, "Year-end trip"),
    leave("m4", who, "sick", "approved", -6, 1, 6, "Fever"),
    leave("m5", who, "sick", "rejected", -12, 1, 13, "Dentist"),
    leave("m6", who, "annual", "approved", -70, 3, 80, "Eid with family"),
    leave("m7", who, "casual", "approved", -120, 1, 125, "Bank errand"),
  ];
};

const leaveList = (all: Leave[], query: URLSearchParams) => {
  const status = query.get("status");
  const page = Math.max(1, Number(query.get("page")) || 1);
  const limit = Math.max(1, Number(query.get("limit")) || 50);
  const matching = all
    .filter((l) => !status || l.status === status)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return {
    success: true,
    leaves: matching.slice((page - 1) * limit, page * limit),
    total: matching.length,
    pagination: {
      page,
      limit,
      total: matching.length,
      pages: Math.ceil(matching.length / limit),
    },
  };
};

/* ------------------------------------------------------------------ */
/*  The answer for one request                                         */
/* ------------------------------------------------------------------ */

/**
 * The sample body for a GET to `path` (without the /api prefix), or undefined
 * when the dashboard's sample set has nothing for it and the real server
 * should answer.
 */
export const sampleResponse = (
  path: string,
  query: URLSearchParams,
  me: SampleViewer,
): unknown => {
  const isAdmin = me.role === "admin";
  const today = isoOf(new Date());
  const from = query.get("startDate") || today;
  const to = query.get("endDate") || today;

  switch (path) {
    case "/leaves/stats/dashboard":
      return {
        totalEmployees: NAMES.length,
        pendingLeaves: 6,
        thisMonthLeaves: 14,
        leavesByStatus: [
          { _id: "approved", count: 41 },
          { _id: "pending", count: 6 },
          { _id: "rejected", count: 4 },
        ],
        leavesByType: [
          { _id: "annual", count: 22 },
          { _id: "sick", count: 15 },
          { _id: "casual", count: 9 },
          { _id: "unpaid", count: 5 },
        ],
      };

    case "/leaves/balance":
      return {
        success: true,
        balance: {
          annual: { total: 18, used: 6, remaining: 12 },
          sick: { total: 10, used: 2, remaining: 8 },
          casual: { total: 8, used: 3, remaining: 5 },
        },
      };

    case "/leaves":
      return leaveList(isAdmin ? companyLeaves() : myLeaves(me), query);

    case "/users": {
      const list = employees();
      return {
        success: true,
        employees: list,
        total: list.length,
        pagination: {
          page: 1,
          limit: list.length,
          total: list.length,
          pages: 1,
        },
      };
    }

    case "/attendance/db/roster-day":
      if (!isAdmin && from === to && from === today) {
        // The same day the employee's own record shows, so both agree.
        const own = personRange(me.employeeId, from, to);
        const i = Math.max(0, Number(me.employeeId) - 101) % NAMES.length;
        const rec = own.records[0];
        const status = statusToday(i);
        const m = arrival(i, status);
        return {
          ...rosterToday(),
          rows: [
            {
              employeeId: me.employeeId,
              name: me.name,
              department: team(i)[0],
              date: today,
              dateDisplay: today,
              status,
              checkIn: rec?.timeDisplay || null,
              checkInAt: null,
              ...shift(i, m),
              lateMinutes: rec?.isLate ? (m || 0) - CUTOFF_MINUTES : 0,
              lateDisplay: rec?.lateDisplay || null,
            },
          ],
        };
      }
      if (!isAdmin) return myRange(from, to, me);
      return from === to && query.get("detail") !== "summary"
        ? rosterToday()
        : companyRange(from, to);

    case "/attendance/db/status-summary":
      return companyMonth(from, to);

    case "/announcements/dashboard":
      return {
        success: true,
        announcements: [
          {
            _id: "sample-a1",
            title: "Office closed on 25 December",
            category: "general",
            pinned: true,
            createdAt: daysFromNow(-0.2),
            authorName: "HR Team",
            author: { name: "HR Team" },
          },
          {
            _id: "sample-a2",
            title: "New hybrid work policy from January",
            category: "policy",
            pinned: false,
            createdAt: daysFromNow(-0.6),
            authorName: "People Team",
            author: { name: "People Team" },
          },
          {
            _id: "sample-a3",
            title: "Year-end town hall on Friday at 4 PM",
            category: "event",
            pinned: true,
            createdAt: daysFromNow(-2),
            authorName: "HR Team",
            author: { name: "HR Team" },
          },
        ],
      };

    case "/employee-voice/stats/dashboard":
      return voiceStats(sampleVoices(me, isAdmin));

    case "/employee-voice":
      return { success: true, voices: sampleVoices(me, isAdmin) };

    case "/attendance-corrections": {
      const all = companyTimeChanges();
      const status = query.get("status") || "all";
      const list =
        status === "all" ? all : all.filter((r) => r.status === status);
      list.sort((a, b) =>
        status === "pending"
          ? a.createdAt.localeCompare(b.createdAt)
          : b.createdAt.localeCompare(a.createdAt),
      );
      return { success: true, requests: list, counts: timeChangeCounts(all) };
    }

    case "/attendance-corrections/mine": {
      const all = myTimeChanges(me);
      const status = query.get("status") || "all";
      return {
        success: true,
        requests:
          status === "all" ? all : all.filter((r) => r.status === status),
      };
    }

    case "/attendance/db/late-hours":
      return {
        success: true,
        ...rosterLate(from, to, Number(query.get("limit")) || 20),
      };

    default:
      if (path.startsWith("/employee-voice/sample-voice-")) {
        const voice = sampleVoices(me, isAdmin).find((v) =>
          path.endsWith(`/${v._id}`),
        );
        if (voice) return { success: true, voice };
      }
      if (path.startsWith("/attendance/db/late-hours/")) {
        return {
          success: true,
          ...personLate(path.split("/").pop() || me.employeeId, from, to),
        };
      }
      // One person's attendance, for an employee's month gauge.
      if (
        path.startsWith("/attendance/db/frontend/") &&
        query.get("startDate")
      ) {
        return personRange(
          path.split("/").pop() || me.employeeId,
          query.get("startDate") as string,
          query.get("endDate") || today,
        );
      }
      if (path.startsWith("/attendance/status/")) {
        return {
          success: true,
          machine: {
            ip: path.split("/").pop(),
            port: 4370,
            status: "connected",
          },
        };
      }
      if (path.startsWith("/attendance/employees/")) {
        const list = NAMES.map((name, i) => ({
          machineId: code(i),
          employeeId: code(i),
          name,
          department: team(i)[0],
          enrolledAt: daysFromNow(-(200 + i * 9)),
          isActive: true,
          cardNumber: null,
        }));
        return { success: true, employees: list, count: list.length };
      }
      if (path === "/attendance/settings/late-time") {
        return {
          success: true,
          settings: {
            policy: "flexible",
            flexibleCutoff: "09:15",
            strictCutoff: "09:30",
            cutoffTime: "09:00",
            effectiveCutoffTime: "09:15",
            useCustomCutoff: false,
          },
        };
      }
      if (path.startsWith("/attendance/db/frontend/")) {
        const month = localDay(today);
        return myMonth(
          query.get("startDate") ||
            isoOf(new Date(month.getFullYear(), month.getMonth(), 1)),
          query.get("endDate") || today,
        );
      }
      return undefined;
  }
};
