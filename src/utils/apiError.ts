/**
 * The sentence to show for a failed API call.
 *
 * The server's own message wins: it is written for the person reading it
 * ("You already have a pending request covering ..."). Without one, the
 * failure is named for what it is rather than hidden behind the caller's
 * generic line, because "Could not submit the request" for a timeout sends
 * people to retry something that may already have gone through.
 */
export const apiErrorMessage = (error: unknown, fallback: string): string => {
  const e = error as any;
  const data = e?.response?.data;
  if (typeof data?.message === "string" && data.message.trim())
    return data.message;
  if (typeof data?.error === "string" && data.error.trim()) return data.error;

  if (
    e?.code === "ECONNABORTED" ||
    e?.code === "ETIMEDOUT" ||
    /timeout/i.test(e?.message || "")
  )
    return `${fallback}: the server took too long to answer. It may still have gone through, so check before trying again.`;
  if (e?.isAxiosError && !e?.response)
    return `${fallback}: the server could not be reached. Check your connection and try again.`;

  const status = e?.response?.status;
  if (status >= 500)
    return `${fallback}: the server ran into a problem (${status}). Try again in a moment.`;
  if (status) return `${fallback} (${status}).`;
  return fallback;
};
