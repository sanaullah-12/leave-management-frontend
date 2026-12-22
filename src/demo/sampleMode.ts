/**
 * The dashboard's sample-data switch.
 *
 * Development builds only: a production build never shows invented figures.
 * In development it is on until turned off, with the notice's own button or
 * `?demo=0` on the dashboard (`?demo=1` turns it back on). The choice is
 * remembered in this browser. Nothing is written to the server either way.
 */

const KEY = "stafhive.sampleData";

export const SAMPLE_DATA_AVAILABLE = import.meta.env.DEV;

/** The routes sample answers are given on, and only while one is open. */
export const SAMPLE_DATA_PATHS = [
  "/",
  "/attendance",
  "/attendance/late-time",
  "/attendance/time-changes",
  "/work-from-home",
  "/employee-voice",
];

export const sampleDataOn = (): boolean => {
  if (!SAMPLE_DATA_AVAILABLE) return false;
  try {
    return localStorage.getItem(KEY) !== "0";
  } catch {
    return true;
  }
};

export const setSampleData = (on: boolean) => {
  try {
    localStorage.setItem(KEY, on ? "1" : "0");
  } catch {
    // Storage refused (private mode): the switch simply does not stick.
  }
};
