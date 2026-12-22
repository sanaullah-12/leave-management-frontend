import React from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { BeakerIcon } from "@heroicons/react/24/outline";
import {
  SAMPLE_DATA_AVAILABLE,
  sampleDataOn,
  setSampleData,
} from "./sampleMode";

/**
 * Wraps a page so it can show sample data (development builds only).
 *
 * While the switch is on, the dashboard runs on its own query cache. Sample
 * answers therefore never reach the app's shared cache, which other pages
 * read and which mirrors attendance into this browser's storage.
 */

/** Applies `?demo=1` or `?demo=0`, then reports whether the switch is on. */
const applyRequest = (asked: string | null) => {
  if (asked === "1") setSampleData(true);
  if (asked === "0") setSampleData(false);
  return sampleDataOn();
};

const SampleDataBoundary: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [params, setParams] = useSearchParams();
  const asked = SAMPLE_DATA_AVAILABLE ? params.get("demo") : null;

  // Decided while rendering, so the switch is set before any card below
  // sends its first request.
  const [on, setOn] = React.useState(() => applyRequest(asked));
  const [client] = React.useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            retry: false,
            staleTime: Infinity,
            refetchOnWindowFocus: false,
          },
        },
      }),
  );

  // The URL switch is one-shot: it is stored, then dropped from the address
  // so a copied link does not carry it.
  React.useEffect(() => {
    if (asked === null) return;
    setOn(applyRequest(asked));
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        next.delete("demo");
        return next;
      },
      { replace: true },
    );
  }, [asked, setParams]);

  if (!SAMPLE_DATA_AVAILABLE || !on) return <>{children}</>;

  const turnOff = () => {
    setSampleData(false);
    setOn(false);
  };

  return (
    <QueryClientProvider client={client}>
      <div
        role="status"
        className="mb-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-2xl border border-[var(--warning-border)] bg-[var(--warning-soft)] px-4 py-2.5 text-[13px] text-[var(--warning-text)]"
      >
        <span className="inline-flex items-center gap-2">
          <BeakerIcon className="h-4 w-4 shrink-0" />
          <span>
            <b className="font-semibold">Sample data.</b> These figures are made
            up to preview this page. Nothing is saved.
          </span>
        </span>
        <button
          type="button"
          onClick={turnOff}
          className="deck-focus inline-flex h-8 items-center rounded-full border border-[var(--warning-border)] px-3 text-[12.5px] font-semibold transition-colors hover:bg-[rgb(var(--warning-500)/0.1)]"
        >
          Show real data
        </button>
      </div>
      {children}
    </QueryClientProvider>
  );
};

export default SampleDataBoundary;
