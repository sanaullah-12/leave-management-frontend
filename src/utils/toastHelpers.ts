import type React from "react";
import type { ReactElement } from "react";
import toast from "react-hot-toast";
import { TOAST_ICON, resolveIcon, type ToastIconName } from "./toastIcons";

export type { ToastIconName };

type ToastType = "success" | "error" | "warning" | "info" | "loading";

/**
 * The kind of toast, passed along to the card that draws it.
 *
 * Every toast is drawn by components/ui/ToastCard, which the Toaster in
 * App.tsx renders. react-hot-toast only knows success, error and loading, so
 * warning and info would otherwise arrive as the same blank toast; the kind
 * travels as a custom property on the style, the one free-form field a toast
 * carries through to its renderer. Nothing reads it as CSS.
 */
const getThemedToastStyle = (type: ToastType) =>
  ({ ["--toast-kind"]: type }) as React.CSSProperties;

// Custom toast helper functions with consistent theming
export const showSuccessToast = (
  message: string,
  options?: { duration?: number; icon?: ToastIconName | ReactElement },
) => {
  return toast.success(message, {
    duration: options?.duration || 5000,
    icon: resolveIcon(options?.icon) ?? TOAST_ICON.success,
    style: getThemedToastStyle("success"),
  });
};

export const showErrorToast = (
  message: string,
  options?: { duration?: number; icon?: ToastIconName | ReactElement },
) => {
  return toast.error(message, {
    duration: options?.duration || 6000,
    icon: resolveIcon(options?.icon) ?? TOAST_ICON.error,
    style: getThemedToastStyle("error"),
  });
};

export const showWarningToast = (
  message: string,
  options?: { duration?: number; icon?: ToastIconName | ReactElement },
) => {
  return toast(message, {
    duration: options?.duration || 5000,
    icon: resolveIcon(options?.icon) ?? TOAST_ICON.warning,
    style: getThemedToastStyle("warning"),
  });
};

export const showInfoToast = (
  message: string,
  options?: { duration?: number; icon?: ToastIconName | ReactElement },
) => {
  return toast(message, {
    duration: options?.duration || 4000,
    icon: resolveIcon(options?.icon) ?? TOAST_ICON.info,
    style: getThemedToastStyle("info"),
  });
};

export const showLoadingToast = (message: string) => {
  return toast.loading(message, {
    style: getThemedToastStyle("loading"),
  });
};

// Specialized toast functions for leave management with enhanced theming
export const showLeaveSubmissionSuccess = (days: number, leaveType: string) => {
  const dayText = days === 1 ? "day" : "days";
  return toast.success(
    `${leaveType} leave request submitted. ${days} ${dayText} pending approval.`,
    {
      icon: TOAST_ICON.success,
      duration: 6000,
      style: {
        ...getThemedToastStyle("success"),
      },
    },
  );
};

export const showLeaveApprovalSuccess = (
  employeeName: string,
  days: number,
) => {
  const dayText = days === 1 ? "day" : "days";
  return toast.success(
    `${employeeName}'s ${days} ${dayText} leave request has been approved.`,
    {
      icon: TOAST_ICON.success,
      duration: 6000,
      style: {
        ...getThemedToastStyle("success"),
      },
    },
  );
};

export const showLeaveRejectionSuccess = (employeeName: string) => {
  return toast(`${employeeName}'s leave request has been rejected.`, {
    icon: TOAST_ICON.error,
    duration: 5000,
    style: {
      ...getThemedToastStyle("warning"),
    },
  });
};

export const showInviteSuccess = (employeeName: string, email: string) => {
  return toast.success(
    `Invitation sent to ${employeeName} (${email}) successfully!`,
    {
      icon: TOAST_ICON.email,
      duration: 7000,
      style: {
        ...getThemedToastStyle("success"),
      },
    },
  );
};

export const showConnectionError = () => {
  return toast.error(
    "Connection error. Please check your internet connection and try again.",
    {
      icon: TOAST_ICON.network,
      duration: 8000,
      style: {
        ...getThemedToastStyle("error"),
      },
    },
  );
};

// Dismiss all toasts
export const dismissAllToasts = () => {
  toast.dismiss();
};

// Toast with action info - enhanced with theming
export const showActionToast = (
  message: string,
  actionLabel: string,
  _onAction: () => void, // Prefixed with _ to indicate intentionally unused
  options?: {
    duration?: number;
    icon?: ToastIconName | ReactElement;
    type?: "info" | "warning";
  },
) => {
  const type = options?.type || "info";
  return toast(`${message} - ${actionLabel}`, {
    duration: options?.duration || 8000,
    icon:
      resolveIcon(options?.icon) ??
      (type === "warning" ? TOAST_ICON.warning : TOAST_ICON.info),
    style: {
      ...getThemedToastStyle(type),
    },
  });
};

// Enhanced toast for critical system messages
export const showSystemToast = (
  message: string,
  type: "maintenance" | "update" | "security" = "update",
  options?: { duration?: number },
) => {
  return toast(message, {
    duration: options?.duration || 10000,
    icon: TOAST_ICON[type],
    // The info style already carries the brand rail, so there is nothing to
    // override - this used to restate it, and restate it as `borderLeft`,
    // which put the rail on the wrong side in RTL.
    style: getThemedToastStyle("info"),
  });
};

// Quick success feedback for form submissions
export const showQuickSuccess = (message: string = "Success!") => {
  return toast.success(message, {
    duration: 3000,
    icon: TOAST_ICON.celebrate,
    style: {
      ...getThemedToastStyle("success"),
      fontSize: "13px",
      padding: "10px 14px",
    },
  });
};

// Promise-based toast for async operations
export const showPromiseToast = <T>(
  promise: Promise<T>,
  messages: {
    loading: string;
    success: string | ((data: T) => string);
    error: string | ((error: any) => string);
  },
) => {
  return toast.promise(
    promise,
    {
      loading: messages.loading,
      success: (data) =>
        typeof messages.success === "function"
          ? messages.success(data)
          : messages.success,
      error: (error) =>
        typeof messages.error === "function"
          ? messages.error(error)
          : messages.error,
    },
    {
      style: getThemedToastStyle("loading"),
      success: {
        style: getThemedToastStyle("success"),
      },
      error: {
        style: getThemedToastStyle("error"),
      },
    },
  );
};
