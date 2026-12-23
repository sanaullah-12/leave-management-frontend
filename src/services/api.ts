import axios from "axios";
import { getAccessToken, getRefreshToken, setTokens, clearTokens } from "./tokenStore";
import { withSampleData } from "../demo/sampleAdapter";

// Inline type definitions to avoid import issues
interface LoginCredentials {
  email: string;
  password: string;
}

interface RegisterCompanyData {
  companyName: string;
  companyEmail: string;
  adminName: string;
  adminEmail: string;
  password: string;
  phone?: string;
}

interface LeaveRequest {
  leaveType: string;
  startDate: string;
  endDate: string;
  reason: string;
}

interface InviteEmployeeData {
  name: string;
  email: string;
  /** E.164, e.g. "+923001234567". Enables WhatsApp notifications. */
  phone?: string;
  department: string;
  position: string;
  joinDate: string;
  employeeId?: string; // Optional custom employee ID
}

interface InviteAdminData {
  name: string;
  email: string;
  /** E.164, e.g. "+923001234567". Enables WhatsApp notifications. */
  phone?: string;
  /** Defaulted by the invite form; the backend accepts them optionally. */
  department?: string;
  position?: string;
  employeeId?: string;
}

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000, // Increased to 15 seconds for leave submissions
  headers: {
    "Content-Type": "application/json",
  },
});

// Create separate instance for invite operations with shorter timeout (since email is now async)
const inviteApi = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000, // 15 second timeout - faster since email is async
  headers: {
    "Content-Type": "application/json",
  },
});

// Create separate instance for attendance operations with longer timeout (ZKTeco operations can be slow)
const attendanceApi = axios.create({
  baseURL: API_BASE_URL,
  timeout: 120000, // 2 minute timeout for ZKTeco biometric machine operations (increased due to large datasets)
  headers: {
    "Content-Type": "application/json",
  },
});

// Request interceptor to add auth token (for both api instances)
const requestInterceptor = (config: any) => {
  const token = getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
};

const requestErrorInterceptor = (error: any) => {
  return Promise.reject(error);
};

/**
 * Exchange the refresh token for a new pair. One refresh at a time per tab,
 * and across tabs via the Web Locks API where available: the server rotates
 * the refresh token on every use, so two tabs racing with the same token would
 * otherwise be treated as a replay.
 */
let refreshInFlight: Promise<boolean> | null = null;

const doRefresh = async (staleAccessToken: string | null): Promise<boolean> => {
  // Another tab may already have refreshed while this one waited for the lock.
  const current = getAccessToken();
  if (current && current !== staleAccessToken) return true;

  const refreshToken = getRefreshToken();
  if (!refreshToken) return false;

  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const { data } = await axios.post(
        `${API_BASE_URL}/auth/refresh`,
        { refreshToken },
        { timeout: 15000 }
      );
      setTokens(data.token, data.refreshToken);
      return true;
    } catch (err: any) {
      // 409: a concurrent refresh won; pick up the tokens it stored.
      if (err?.response?.status === 409) {
        await new Promise((r) => setTimeout(r, 400));
        const after = getAccessToken();
        if (after && after !== staleAccessToken) return true;
        continue;
      }
      return false;
    }
  }
  return false;
};

const refreshSession = (staleAccessToken: string | null): Promise<boolean> => {
  if (!refreshInFlight) {
    const locks = (navigator as any).locks;
    const run = () => doRefresh(staleAccessToken);
    refreshInFlight = (locks?.request
      ? locks.request("nexora-session-refresh", run)
      : run()
    ).finally(() => {
      refreshInFlight = null;
    });
  }
  return refreshInFlight as Promise<boolean>;
};

/** A fresh access token for callers outside axios (the socket handshake). */
export const getFreshAccessToken = async (): Promise<string | null> => {
  const token = getAccessToken();
  if (!token) return null;
  try {
    const [, payload] = token.split(".");
    const { exp } = JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/")));
    if (typeof exp === "number" && exp * 1000 - Date.now() > 30_000) return token;
  } catch {
    // Unreadable token: try a refresh below.
  }
  return (await refreshSession(token)) ? getAccessToken() : null;
};

const endSession = () => {
  clearTokens();
  // Guard against redirect loops when we're already on the login screen.
  if (!window.location.pathname.startsWith("/login")) {
    window.location.href = "/login";
  }
};

// Response interceptor to handle auth errors (for both api instances)
const responseInterceptor = (response: any) => response;
const responseErrorInterceptor = async (error: any) => {
  const status = error.response?.status;
  const config = error.config || {};
  const url: string = config.url || "";

  // Auth "probe" calls handle their own 401s:
  //  - /auth/login  → LoginPage shows "invalid credentials" (must NOT reload the page)
  //  - /auth/refresh → handled inside refreshSession
  const isAuthProbe = url.includes("/auth/login") || url.includes("/auth/refresh");

  // A 401 from a data endpoint means the access token expired or the session
  // was revoked: refresh once and replay the request, or sign out.
  // 403 (authorization) is NOT a session problem and must never log the user out.
  if (status === 401 && !isAuthProbe && !config._retried) {
    const sent = String(config.headers?.Authorization || "").replace(/^Bearer /, "") || null;
    if (await refreshSession(sent)) {
      config._retried = true;
      config.headers = { ...(config.headers || {}), Authorization: `Bearer ${getAccessToken()}` };
      return axios.request(config);
    }
    if (!url.includes("/auth/profile")) endSession();
    else clearTokens();
  }
  return Promise.reject(error);
};

// Apply interceptors to all API instances
api.interceptors.request.use(requestInterceptor, requestErrorInterceptor);
api.interceptors.response.use(responseInterceptor, responseErrorInterceptor);

inviteApi.interceptors.request.use(requestInterceptor, requestErrorInterceptor);
inviteApi.interceptors.response.use(
  responseInterceptor,
  responseErrorInterceptor
);

attendanceApi.interceptors.request.use(
  requestInterceptor,
  requestErrorInterceptor
);
attendanceApi.interceptors.response.use(
  responseInterceptor,
  responseErrorInterceptor
);

// The dashboard's sample-data switch (development builds only; see
// demo/sampleMode.ts). Production builds drop this branch entirely.
if (import.meta.env.DEV) {
  withSampleData(api);
  withSampleData(attendanceApi);
}

// Auth API
export const authAPI = {
  login: (credentials: LoginCredentials) =>
    api.post("/auth/login", credentials),

  registerCompany: (data: RegisterCompanyData) =>
    api.post("/auth/register-company", data),

  getProfile: () => api.get("/auth/profile"),

  /** Revoke this device's session on the server. */
  logout: () => api.post("/auth/logout"),

  /** Revoke every session this account has, on every device. */
  logoutAll: () => api.post("/auth/logout-all"),

  changePassword: (data: { currentPassword: string; newPassword: string }) =>
    api.put("/auth/change-password", data),

  inviteEmployee: (data: InviteEmployeeData) =>
    inviteApi.post("/auth/invite-employee", data), // Use inviteApi with 15s timeout (email is now async)

  inviteAdmin: (data: InviteAdminData) =>
    inviteApi.post("/auth/invite-admin", data),

  // Email queue status endpoints
  getEmailQueueStatus: () => api.get("/auth/email-queue/status"),

  getEmailJobStatus: (jobId: string) =>
    api.get(`/auth/email-queue/job/${jobId}`),

  /* ---------------------------------------------------------------- */
  /* Public (token-based) flows                                        */
  /*                                                                   */
  /* These need no session - they authenticate via a one-time token in */
  /* the URL. They still go through the shared instance so they pick   */
  /* up the base URL, timeout and error shape every other call uses.   */
  /* The backend answers these with 200/400/500 only (never 401), so   */
  /* the session-expiry interceptor never fires for them.              */
  /* ---------------------------------------------------------------- */

  forgotPassword: (data: { email: string }) =>
    api.post("/auth/forgot-password", data),

  /** Validate a password-reset token before showing the form. */
  verifyResetToken: (token: string) =>
    api.get(`/auth/reset-password/${token}`),

  resetPassword: (token: string, data: { password: string }) =>
    api.post(`/auth/reset-password/${token}`, data),

  /** Fetch the invited user's details for the accept-invite screen. */
  getInvitation: (token: string) => api.get(`/auth/invitation/${token}`),

  /** Complete an invitation by setting the account password. */
  verifyInvitation: (token: string, data: { password: string }) =>
    api.post(`/auth/verify-invitation/${token}`, data),
};

// Users API
export const usersAPI = {
  getEmployees: (page = 1, limit = 50) =>
    api.get(`/users?page=${page}&limit=${limit}`),

  getAdmins: (page = 1, limit = 10) =>
    api.get(`/users/admins/list?page=${page}&limit=${limit}`),

  getEmployee: (id: string) => api.get(`/users/${id}`),

  updateEmployee: (id: string, data: Partial<any>) =>
    api.put(`/users/${id}`, data),

  deactivateEmployee: (id: string) => api.put(`/users/${id}/deactivate`),

  activateEmployee: (id: string) => api.put(`/users/${id}/activate`),

  deleteEmployee: (id: string) => api.delete(`/users/${id}`),
};

// Leaves API
export const leavesAPI = {
  submitLeave: (data: LeaveRequest) => api.post("/leaves", data),

  getLeaves: (page = 1, limit = 50, status?: string, employeeId?: string) => {
    let url = `/leaves?page=${page}&limit=${limit}`;
    if (status) url += `&status=${status}`;
    if (employeeId) url += `&employeeId=${employeeId}`;
    return api.get(url);
  },

  getLeave: (id: string) => api.get(`/leaves/${id}`),

  reviewLeave: (
    id: string,
    data: { status: string; reviewComments?: string }
  ) => api.put(`/leaves/${id}/review`, data),

  /** The employee's account of a day the 2 PM rule recorded as leave. */
  explainAutoLeave: (id: string, data: { outcome: string; note: string }) =>
    api.post(`/leaves/${id}/explanation`, data),

  reviewExplanation: (
    id: string,
    data: { decision: "approved" | "rejected"; comment?: string }
  ) => api.put(`/leaves/${id}/explanation/review`, data),

  getLeaveBalance: (employeeId?: string) => {
    const url = employeeId
      ? `/leaves/balance/${employeeId}`
      : "/leaves/balance";
    return api.get(url);
  },

  getDashboardStats: () => api.get("/leaves/stats/dashboard"),

  getEmployeeLeaves: (employeeId: string, page = 1, limit = 50) =>
    api.get(`/leaves/employee/${employeeId}?page=${page}&limit=${limit}`),

  getEmployeeLeaveBalance: (employeeId: string) =>
    api.get(`/leaves/balance/${employeeId}`),

  // Leave Policy Management
  getLeavePolicy: () => api.get("/leaves/policy"),

  updateLeavePolicy: (policy: any) => api.put("/leaves/policy", { policy }),

  updateEmployeeLeaveAllocation: (employeeId: string, allocations: any) =>
    api.put(`/leaves/allocation/${employeeId}`, { allocations }),
};

// Attendance API (Biometric Machine Integration)
export const attendanceAPI = {
  connectToMachine: (ip: string, port = 4370) =>
    attendanceApi.post("/attendance/connect", { ip, port }),

  // Remote door unlock via the same ZKTeco access-control device.
  // Uses the attendance axios instance (longer timeout for device ops).
  unlockDoor: (ip?: string) =>
    attendanceApi.post("/attendance/door/unlock", ip ? { ip } : {}),

  getMachineStatus: (ip: string) => api.get(`/attendance/status/${ip}`),

  getAllMachines: () => api.get("/attendance/machines"),

  disconnectFromMachine: (ip: string) =>
    attendanceApi.post("/attendance/disconnect", { ip }),

  // Employee data from biometric machine (use longer timeout)
  getEmployeesFromMachine: (ip: string) =>
    attendanceApi.get(`/attendance/employees/${ip}`),

  getEmployeeAttendance: (
    ip: string,
    employeeId: string,
    startDate?: string,
    endDate?: string,
    days = 7,
    forceSync = false,
    policy?: "flexible" | "strict"
  ) => {
    // NEW: Use database endpoint instead of machine endpoint
    // Note: ip parameter kept for backwards compatibility but not used
    let url = `/attendance/db/frontend/${employeeId}`;
    const params = new URLSearchParams();

    // Recalculates the response against the other office time. It is a view
    // only: the admin's saved policy stays the official rule.
    if (policy) params.append("policy", policy);

    if (startDate && endDate) {
      params.append("startDate", startDate);
      params.append("endDate", endDate);
    } else {
      params.append("days", days.toString());
    }

    // Note: forceSync parameter is ignored for database queries since data is already stored
    if (forceSync) {
      console.log("forceSync parameter ignored for database queries");
    }

    if (params.toString()) {
      url += `?${params.toString()}`;
    }

    console.log(
      `Fetching attendance from database: ${url} (ip parameter ${ip} ignored)`
    );
    return attendanceApi.get(url);
  },

  // Get attendance data from machine (for backwards compatibility)
  getEmployeeAttendanceFromMachine: (
    ip: string,
    employeeId: string,
    startDate?: string,
    endDate?: string,
    days = 7,
    forceSync = false
  ) => {
    let url = `/attendance/attendance/${ip}/${employeeId}`;
    const params = new URLSearchParams();

    if (startDate && endDate) {
      params.append("startDate", startDate);
      params.append("endDate", endDate);
    } else {
      params.append("days", days.toString());
    }

    if (forceSync) {
      params.append("forceSync", "true");
    }

    if (params.toString()) {
      url += `?${params.toString()}`;
    }

    console.log(`Fetching attendance from machine: ${url}`);
    return attendanceApi.get(url);
  },

  // Get real-time attendance data (forces sync)
  getRealTimeAttendance: (ip: string, employeeId: string, days = 30) =>
    attendanceApi.get(`/attendance/realtime/${ip}/${employeeId}?days=${days}`),

  // Force fetch real data from machine (batch processing)
  fetchRealAttendanceData: (ip: string, startDate: string, endDate: string) =>
    attendanceApi.post(`/attendance/fetch-real/${ip}`, { startDate, endDate }),

  // On-demand attendance fetch with date range (DEFAULT: last 2 months)
  fetchAttendanceRange: (ip: string, startDate?: string, endDate?: string) =>
    attendanceApi.post(`/attendance/fetch-attendance-range/${ip}`, {
      startDate,
      endDate,
    }),

  // Organisation-wide daily totals. Already served by the backend; this is the
  // read the dashboard needs so it has figures before anyone is selected.
  getAttendanceStats: (startDate: string, endDate: string) =>
    attendanceApi.get(
      `/attendance/db/stats?startDate=${startDate}&endDate=${endDate}`
    ),

  /**
   * The roster day by day: who arrived, when, and how the day counted.
   *
   * The same figures the status summary reports, with the rows left in, so a
   * table of people costs one request instead of one per employee. `detail`
   * asks for those rows; "summary" asks only for the per-date and per-employee
   * counts, which is what a month or a quarter should be read as.
   */
  getRosterDay: (
    startDate: string,
    endDate: string,
    detail: "day" | "summary" = "day",
    policy?: "flexible" | "strict"
  ) => {
    const params = new URLSearchParams({ startDate, endDate, detail });
    if (policy) params.append("policy", policy);
    return attendanceApi.get(`/attendance/db/roster-day?${params.toString()}`);
  },

  // Workforce split into on-time / late / absent employee-days for a range.
  // Computed server-side in one read; the alternative was one request per
  // employee from the dashboard.
  getAttendanceStatusSummary: (startDate: string, endDate: string) =>
    attendanceApi.get(
      `/attendance/db/status-summary?startDate=${startDate}&endDate=${endDate}`
    ),

  /**
   * Late hours for one employee: the running total and the daily late record
   * behind it.
   *
   * Derived from the same punches the attendance screen already reads, on
   * every request - there is no stored total, so nothing can be edited into
   * disagreeing with the records.
   */
  getLateHours: (
    employeeId: string,
    startDate?: string,
    endDate?: string,
    policy?: "flexible" | "strict"
  ) => {
    const params = new URLSearchParams();
    if (startDate && endDate) {
      params.append("startDate", startDate);
      params.append("endDate", endDate);
    }
    if (policy) params.append("policy", policy);
    const query = params.toString();
    return attendanceApi.get(
      `/attendance/db/late-hours/${employeeId}${query ? `?${query}` : ""}`
    );
  },

  /** Admin only. Late hours across the roster in one pass over the range. */
  getLateHoursOverview: (
    startDate?: string,
    endDate?: string,
    limit = 20,
    policy?: "flexible" | "strict"
  ) => {
    const params = new URLSearchParams();
    if (startDate && endDate) {
      params.append("startDate", startDate);
      params.append("endDate", endDate);
    }
    params.append("limit", String(limit));
    if (policy) params.append("policy", policy);
    return attendanceApi.get(
      `/attendance/db/late-hours?${params.toString()}`
    );
  },

  // Late time settings
  getLateTimeSettings: () =>
    attendanceApi.get("/attendance/settings/late-time"),

  // Admin only. Sending just `policy` switches the active rule without
  // disturbing the configured preset times.
  updateLateTimeSettings: (settings: {
    policy?: "flexible" | "strict" | "custom";
    flexibleCutoff?: string;
    strictCutoff?: string;
    cutoffTime?: string;
    useCustomCutoff?: boolean;
  }) => attendanceApi.put("/attendance/settings/late-time", settings),

  // Sync management endpoints
  triggerManualSync: (ip: string) =>
    attendanceApi.post("/attendance/sync/manual", { ip }),

  getSyncStatus: () => attendanceApi.get("/attendance/sync/status"),

  triggerSyncAllMachines: () => attendanceApi.post("/attendance/sync/all"),

  // Employee-specific: Get my own attendance data (JWT secured)
  getMyAttendance: (startDate?: string, endDate?: string, days = 7) => {
    let url = "/attendance/my-attendance";
    const params = new URLSearchParams();

    if (startDate && endDate) {
      params.append("startDate", startDate);
      params.append("endDate", endDate);
    } else {
      params.append("days", days.toString());
    }

    if (params.toString()) {
      url += `?${params.toString()}`;
    }

    console.log(`Employee fetching own attendance: ${url}`);
    return attendanceApi.get(url);
  },
};

// Employee Performance API
export const employeePerformanceAPI = {
  // Get employee leaderboard with rankings
  getLeaderboard: (params?: {
    startDate?: string;
    endDate?: string;
    limit?: number;
    department?: string;
  }) => {
    const queryParams = new URLSearchParams();
    if (params?.startDate) queryParams.append("startDate", params.startDate);
    if (params?.endDate) queryParams.append("endDate", params.endDate);
    if (params?.limit) queryParams.append("limit", params.limit.toString());
    if (params?.department) queryParams.append("department", params.department);

    const url = `/employee-performance/leaderboard${
      queryParams.toString() ? `?${queryParams.toString()}` : ""
    }`;
    console.log(`Fetching employee leaderboard: ${url}`);
    return api.get(url);
  },

  // Get department performance comparison
  getDepartmentPerformance: (params?: {
    startDate?: string;
    endDate?: string;
  }) => {
    const queryParams = new URLSearchParams();
    if (params?.startDate) queryParams.append("startDate", params.startDate);
    if (params?.endDate) queryParams.append("endDate", params.endDate);

    const url = `/employee-performance/department-performance${
      queryParams.toString() ? `?${queryParams.toString()}` : ""
    }`;
    console.log(`Fetching department performance: ${url}`);
    return api.get(url);
  },

  // Get employee achievements and badges
  getAchievements: (params?: { startDate?: string; endDate?: string }) => {
    const queryParams = new URLSearchParams();
    if (params?.startDate) queryParams.append("startDate", params.startDate);
    if (params?.endDate) queryParams.append("endDate", params.endDate);

    const url = `/employee-performance/achievements${
      queryParams.toString() ? `?${queryParams.toString()}` : ""
    }`;
    console.log(`Fetching employee achievements: ${url}`);
    return api.get(url);
  },

  // Get performance overview stats
  getOverview: (params?: { startDate?: string; endDate?: string }) => {
    const queryParams = new URLSearchParams();
    if (params?.startDate) queryParams.append("startDate", params.startDate);
    if (params?.endDate) queryParams.append("endDate", params.endDate);

    const url = `/employee-performance/overview${
      queryParams.toString() ? `?${queryParams.toString()}` : ""
    }`;
    console.log(`Fetching performance overview: ${url}`);
    return api.get(url);
  },
};

// Machine Performance API - For Biometric Machine Employees
export const machinePerformanceAPI = {
  // Get machine employee leaderboard with rankings
  getMachineLeaderboard: (
    ip: string,
    params?: {
      startDate?: string;
      endDate?: string;
      limit?: number;
    }
  ) => {
    const queryParams = new URLSearchParams();
    if (params?.startDate) queryParams.append("startDate", params.startDate);
    if (params?.endDate) queryParams.append("endDate", params.endDate);
    if (params?.limit) queryParams.append("limit", params.limit.toString());

    const url = `/machine-performance/machine-leaderboard/${ip}${
      queryParams.toString() ? `?${queryParams.toString()}` : ""
    }`;
    console.log(`Fetching machine employee leaderboard: ${url}`);
    return api.get(url);
  },

  // Get machine analytics and statistics
  getMachineAnalytics: (
    ip: string,
    params?: {
      startDate?: string;
      endDate?: string;
    }
  ) => {
    const queryParams = new URLSearchParams();
    if (params?.startDate) queryParams.append("startDate", params.startDate);
    if (params?.endDate) queryParams.append("endDate", params.endDate);

    const url = `/machine-performance/machine-analytics/${ip}${
      queryParams.toString() ? `?${queryParams.toString()}` : ""
    }`;
    console.log(`Fetching machine analytics: ${url}`);
    return api.get(url);
  },

  // Get complete machine dashboard
  getMachineDashboard: (
    ip: string,
    params?: {
      startDate?: string;
      endDate?: string;
    }
  ) => {
    const queryParams = new URLSearchParams();
    if (params?.startDate) queryParams.append("startDate", params.startDate);
    if (params?.endDate) queryParams.append("endDate", params.endDate);

    const url = `/machine-performance/machine-dashboard/${ip}${
      queryParams.toString() ? `?${queryParams.toString()}` : ""
    }`;
    console.log(`Fetching machine dashboard: ${url}`);
    return api.get(url);
  },
};

// Real Machine Performance API (uses actual machine users + attendance correlation)
export const realMachinePerformanceAPI = {
  getMachineUsersPerformance: (
    machineIP: string,
    params?: {
      startDate?: string;
      endDate?: string;
      limit?: number;
    }
  ) => {
    const queryParams = new URLSearchParams();
    if (params?.startDate) queryParams.append("startDate", params.startDate);
    if (params?.endDate) queryParams.append("endDate", params.endDate);
    if (params?.limit) queryParams.append("limit", params.limit.toString());

    const url = `/real-machine-performance/machine-users-performance/${machineIP}${
      queryParams.toString() ? `?${queryParams.toString()}` : ""
    }`;
    console.log(`Fetching real machine users performance: ${url}`);
    return api.get(url);
  },

  getMachineSummary: (machineIP: string) => {
    const url = `/real-machine-performance/machine-summary/${machineIP}`;
    console.log(`Fetching machine summary: ${url}`);
    return api.get(url);
  },
};

// Notifications API (in-app notification center + bell)
export const notificationsAPI = {
  getNotifications: (page = 1, limit = 20, unreadOnly = false) => {
    let url = `/notifications?page=${page}&limit=${limit}`;
    if (unreadOnly) url += "&unread=true";
    return api.get(url);
  },

  markRead: (id: string) => api.put(`/notifications/${id}/read`),

  markAllRead: () => api.put("/notifications/mark-all-read"),

  remove: (id: string) => api.delete(`/notifications/${id}`),
};

/**
 * Web Push subscription management.
 *
 * Transport only: which browsers may be pushed to. The notifications
 * themselves are still created by the backend notification layer and read
 * through notificationsAPI above, so nothing here changes what an employee is
 * told - only whether a copy reaches them outside the tab.
 */
export const pushAPI = {
  /** The server's VAPID public key, or supported:false when push is off. */
  getVapidPublicKey: () => api.get("/push/vapid-public-key"),

  /** Whether this account has any registered device. */
  getStatus: () => api.get("/push/status"),

  subscribe: (subscription: {
    endpoint: string;
    keys: { p256dh: string; auth: string };
  }) => api.post("/push/subscribe", subscription),

  unsubscribe: (payload: { endpoint: string }) =>
    api.post("/push/unsubscribe", payload),

  sendTest: () => api.post("/push/test"),
};

// Employee Voice API
export const employeeVoiceAPI = {
  // Submit a new voice. `formData` carries fields + attachments; axios v1
  // strips the JSON content-type for FormData so the browser sets the
  // multipart boundary automatically.
  submitVoice: (formData: FormData) => api.post("/employee-voice", formData),

  getVoices: (params?: {
    page?: number;
    limit?: number;
    status?: string;
    category?: string;
    priority?: string;
  }) => {
    const q = new URLSearchParams();
    q.append("page", String(params?.page ?? 1));
    q.append("limit", String(params?.limit ?? 50));
    if (params?.status) q.append("status", params.status);
    if (params?.category) q.append("category", params.category);
    if (params?.priority) q.append("priority", params.priority);
    return api.get(`/employee-voice?${q.toString()}`);
  },

  getMyVoices: () => api.get("/employee-voice/my-voices"),

  getVoice: (id: string) => api.get(`/employee-voice/${id}`),

  reply: (id: string, message: string) =>
    api.post(`/employee-voice/${id}/reply`, { message }),

  updateStatus: (id: string, status: string) =>
    api.put(`/employee-voice/${id}/status`, { status }),

  deleteVoice: (id: string) => api.delete(`/employee-voice/${id}`),

  getStats: () => api.get("/employee-voice/stats/dashboard"),
};

// Work From Home (request -> review -> approved working day)
export const workFromHomeAPI = {
  submitRequest: (data: {
    startDate: string;
    endDate?: string;
    reason: string;
    note?: string;
    /** Wall-clock "HH:MM" the employee intends to keep. Optional. */
    plannedStartTime?: string;
    plannedEndTime?: string;
    /** What the employee means to work on, one line per task. Optional. */
    plannedTasks?: string[];
  }) =>
    // A request is checked against the policy, existing requests and leave
    // before it is saved, which on a remote database can outlast the default
    // timeout - and a timeout would report a failure for a request that went
    // through.
    api.post("/work-from-home", data, { timeout: 45000 }),

  getRequests: (params?: {
    page?: number;
    limit?: number;
    status?: string;
    employeeId?: string;
    from?: string;
    to?: string;
  }) => {
    const q = new URLSearchParams();
    q.append("page", String(params?.page ?? 1));
    q.append("limit", String(params?.limit ?? 100));
    if (params?.status) q.append("status", params.status);
    if (params?.employeeId) q.append("employeeId", params.employeeId);
    if (params?.from) q.append("from", params.from);
    if (params?.to) q.append("to", params.to);
    return api.get(`/work-from-home?${q.toString()}`);
  },

  getRequest: (id: string) => api.get(`/work-from-home/${id}`),

  reviewRequest: (
    id: string,
    data: { status: "approved" | "rejected"; reviewComments?: string }
  ) =>
    // Approving can also return automatic leave, so it gets the same
    // allowance as submitting.
    api.put(`/work-from-home/${id}/review`, data, { timeout: 45000 }),

  cancelRequest: (id: string) => api.put(`/work-from-home/${id}/cancel`),

  getStats: () => api.get("/work-from-home/stats"),

  getPolicy: () => api.get("/work-from-home/policy"),

  /** The resolved work-mode schedule for a range, not the raw requests. */
  getSchedule: (startDate: string, endDate: string) =>
    api.get(
      `/work-from-home/schedule?startDate=${startDate}&endDate=${endDate}`
    ),
};

/**
 * Time change requests: an employee asks for a late day's arrival to be read
 * at an agreed time, and an admin decides. The machine check-in is never sent
 * from here - the server reads it off the device record.
 */
export const timeChangeAPI = {
  submit: (data: { date: string; requestedTime: string; reason: string }) =>
    api.post("/attendance-corrections", data),

  /** The signed-in person's own requests. */
  mine: (status = "all") =>
    api.get(`/attendance-corrections/mine?status=${status}`),

  /** The company's requests, for an admin, with a count per status. */
  list: (status = "all") => api.get(`/attendance-corrections?status=${status}`),

  review: (
    id: string,
    data: { status: "approved" | "rejected"; reviewComments?: string }
  ) => api.put(`/attendance-corrections/${id}/review`, data),

  cancel: (id: string) => api.put(`/attendance-corrections/${id}/cancel`),
};

/**
 * The work timer on an approved work-from-home day.
 *
 * Every call here is a request for the server to act and report; none of them
 * sends a time, a duration or a status. The timer on screen renders what comes
 * back - it is never the source of it.
 */
export const wfhSessionAPI = {
  /** Today's approved day, the plan, and the session if one has been started. */
  getToday: () => api.get("/work-from-home/sessions/today"),

  start: () => api.post("/work-from-home/sessions/start"),
  pause: () => api.post("/work-from-home/sessions/pause"),
  resume: () => api.post("/work-from-home/sessions/resume"),
  finish: () => api.post("/work-from-home/sessions/finish"),

  /**
   * "A browser belonging to this employee saw user input."
   *
   * Deliberately empty. There is no body because there is nothing about the
   * activity worth sending - only that it happened.
   */
  heartbeat: () => api.post("/work-from-home/sessions/heartbeat"),

  /**
   * What is being worked on. The title is the only thing the client supplies;
   * every time on a task is stamped by the server, as the day's own are.
   */
  addTask: (title: string) =>
    api.post("/work-from-home/sessions/tasks", { title }),
  startTask: (taskId: string) =>
    api.post(`/work-from-home/sessions/tasks/${taskId}/start`),
  completeTask: (taskId: string) =>
    api.post(`/work-from-home/sessions/tasks/${taskId}/complete`),

  /** Admin: every employee approved to work from home today, and their state. */
  getLive: (date?: string) =>
    api.get(
      `/work-from-home/sessions/live${date ? `?date=${date}` : ""}`
    ),

  getHistory: (params?: {
    page?: number;
    limit?: number;
    employeeId?: string;
    from?: string;
    to?: string;
    status?: string;
  }) => {
    const q = new URLSearchParams();
    q.append("page", String(params?.page ?? 1));
    q.append("limit", String(params?.limit ?? 50));
    if (params?.employeeId) q.append("employeeId", params.employeeId);
    if (params?.from) q.append("from", params.from);
    if (params?.to) q.append("to", params.to);
    if (params?.status) q.append("status", params.status);
    return api.get(`/work-from-home/sessions/history?${q.toString()}`);
  },

  /** One day in full: every stretch worked, and the audit trail behind it. */
  getSession: (id: string) => api.get(`/work-from-home/sessions/${id}`),
};

// Announcements (company notice board)
export const announcementsAPI = {
  getAnnouncements: (params?: {
    page?: number;
    limit?: number;
    category?: string;
    search?: string;
  }) => {
    const q = new URLSearchParams();
    q.append("page", String(params?.page ?? 1));
    q.append("limit", String(params?.limit ?? 50));
    if (params?.category) q.append("category", params.category);
    if (params?.search) q.append("search", params.search);
    return api.get(`/announcements?${q.toString()}`);
  },

  getUnreadCount: () => api.get("/announcements/unread-count"),

  getDashboard: () => api.get("/announcements/dashboard"),

  create: (data: {
    title: string;
    body: string;
    category?: string;
    audience?: string;
    pinned?: boolean;
    expiresAt?: string | null;
  }) => api.post("/announcements", data),

  update: (
    id: string,
    data: Partial<{
      title: string;
      body: string;
      category: string;
      audience: string;
      pinned: boolean;
      expiresAt: string | null;
    }>
  ) => api.put(`/announcements/${id}`, data),

  remove: (id: string) => api.delete(`/announcements/${id}`),

  markRead: (id: string) => api.post(`/announcements/${id}/read`),

  react: (id: string, emoji: string) =>
    api.post(`/announcements/${id}/reactions`, { emoji }),
};

export default api;
