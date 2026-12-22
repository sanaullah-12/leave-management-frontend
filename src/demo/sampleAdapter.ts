import axios, { type AxiosInstance, type AxiosResponse } from "axios";
import { sampleResponse, type SampleViewer } from "./sampleData";
import { wfhRead, wfhWrite } from "./sampleWfh";
import { SAMPLE_DATA_PATHS, sampleDataOn } from "./sampleMode";

/**
 * Lets the sample set answer the dashboard's and attendance page's reads.
 *
 * Only while the switch is on and one of the sample pages is open, and only
 * for endpoints the sample set knows. Reads only, with one exception: on the
 * work from home page its own writes are answered from a copy in memory too
 * (see sampleWfh.ts), and one it does not know is refused rather than sent,
 * so trying the page out can never start a real work day or decide a real
 * request. Everything else goes to the real server unchanged.
 */

const viewer = (): SampleViewer => {
  let user: any = null;
  try {
    user = JSON.parse(localStorage.getItem("user") || "null");
  } catch {
    user = null;
  }
  return {
    role: user?.role || "employee",
    userId: String(user?._id || user?.id || "sample-me"),
    name: user?.name || "You",
    employeeId: String(user?.employeeId || "105"),
  };
};

export const withSampleData = (instance: AxiosInstance) => {
  const real = axios.getAdapter(instance.defaults.adapter);
  instance.defaults.adapter = async (config) => {
    const method = (config.method || "get").toLowerCase();
    if (
      SAMPLE_DATA_PATHS.includes(
        window.location.pathname.replace(/\/$/, "") || "/",
      ) &&
      sampleDataOn()
    ) {
      const url = new URL(instance.getUri(config), window.location.origin);
      const path = url.pathname.replace(/^.*?\/api(?=\/)/, "");
      const answer = (status: number, data: unknown): AxiosResponse => ({
        data,
        status,
        statusText: status < 400 ? "OK" : "Bad Request",
        headers: {},
        config,
        request: null,
      });
      if (method === "get") {
        const body =
          wfhRead(path, url.searchParams, viewer()) ??
          sampleResponse(path, url.searchParams, viewer());
        if (body !== undefined) return answer(200, body);
      } else if (path.startsWith("/work-from-home")) {
        let payload: unknown = config.data;
        try {
          payload =
            typeof config.data === "string"
              ? JSON.parse(config.data)
              : config.data;
        } catch {
          payload = {};
        }
        const result = wfhWrite(method, path, payload || {}, viewer()) ?? {
          status: 400,
          data: { success: false, message: "Not available with sample data" },
        };
        if (result.status >= 400) {
          // Rejected the way axios rejects a server's 4xx, so callers show
          // the message exactly as they would a real refusal.
          const error: any = new Error(
            `Request failed with status code ${result.status}`,
          );
          error.isAxiosError = true;
          error.config = config;
          error.response = answer(result.status, result.data);
          throw error;
        }
        return answer(result.status, result.data);
      }
    }
    return real(config);
  };
};
