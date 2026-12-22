import React from "react";
import { useForm } from "react-hook-form";
import { useMutation } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowPathIcon,
  ArrowRightStartOnRectangleIcon,
  CheckIcon,
  EyeIcon,
  EyeSlashIcon,
  ShieldCheckIcon,
} from "@heroicons/react/24/outline";
import { useAuth } from "../../context/AuthContext";
import { authAPI } from "../../services/api";
import { showErrorToast, showSuccessToast } from "../../utils/toastHelpers";
import { DECK_EASE } from "../dashboard/deck/motionKit";
import { FIELD, Field, Section } from "./fields";
import { apiErrorMessage } from "../../utils/apiError";

/**
 * Password and sessions.
 *
 * The rules shown are the server's (8 to 128 characters, a letter and a
 * number), checked live so the button is only offered once they hold.
 * Changing the password signs out every other device; "Sign out everywhere"
 * ends every session, this one included.
 */

interface Form {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

const RULES: { label: string; test: (v: string, c: string) => boolean }[] = [
  {
    label: "At least 8 characters",
    test: (v) => v.length >= 8 && v.length <= 128,
  },
  { label: "A letter", test: (v) => /[A-Za-z]/.test(v) },
  { label: "A number", test: (v) => /\d/.test(v) },
  { label: "Both new fields match", test: (v, c) => v.length > 0 && v === c },
];

type PasswordProps = React.InputHTMLAttributes<HTMLInputElement> & {
  shown: boolean;
  onToggle: () => void;
};

const PasswordInput = React.forwardRef<HTMLInputElement, PasswordProps>(
  ({ shown, onToggle, ...rest }, ref) => (
    <div className="relative">
      <input
        ref={ref}
        type={shown ? "text" : "password"}
        className={`${FIELD} pr-11`}
        {...rest}
      />
      <button
        type="button"
        onClick={onToggle}
        aria-label={shown ? "Hide password" : "Show password"}
        className="deck-focus absolute right-1.5 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
      >
        {shown ? (
          <EyeSlashIcon className="h-4 w-4" />
        ) : (
          <EyeIcon className="h-4 w-4" />
        )}
      </button>
    </div>
  ),
);
PasswordInput.displayName = "PasswordInput";
const SecuritySection = React.forwardRef<HTMLElement>((_, ref) => {
  const { logout } = useAuth();
  const [shown, setShown] = React.useState(false);
  const [confirmAll, setConfirmAll] = React.useState(false);
  const form = useForm<Form>({
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });
  const next = form.watch("newPassword") || "";
  const again = form.watch("confirmPassword") || "";
  const current = form.watch("currentPassword") || "";
  const passed = RULES.map((r) => r.test(next, again));
  const ready = passed.every(Boolean) && current.length > 0;
  const strength =
    passed.slice(0, 3).filter(Boolean).length + (next.length >= 12 ? 1 : 0);

  const change = useMutation({
    mutationFn: authAPI.changePassword,
    onSuccess: () => {
      showSuccessToast("Password changed. Other devices have been signed out.");
      form.reset();
    },
    onError: (e: any) =>
      showErrorToast(
        apiErrorMessage(e, "Could not change the password"),
      ),
  });

  const signOutAll = useMutation({
    mutationFn: authAPI.logoutAll,
    onSuccess: () => logout(),
    onError: () => {
      showErrorToast("Could not sign out your other sessions");
      setConfirmAll(false);
    },
  });

  const onSubmit = (data: Form) =>
    change.mutate({
      currentPassword: data.currentPassword,
      newPassword: data.newPassword,
    });

  const meter = ["Too weak", "Weak", "Fair", "Good", "Strong"][strength];
  const meterInk =
    strength >= 4
      ? "var(--success)"
      : strength >= 3
        ? "rgb(var(--brand-500))"
        : strength >= 2
          ? "rgb(var(--warning-500))"
          : "rgb(var(--danger-500))";

  return (
    <Section
      ref={ref}
      id="security"
      icon={ShieldCheckIcon}
      title="Security"
      caption="Your password, and every place you are signed in."
    >
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="grid items-start gap-6 2xl:grid-cols-[minmax(0,1fr)_240px]"
      >
        <div className="space-y-5">
          <Field label="Current password" htmlFor="pw-current">
            <PasswordInput
              id="pw-current"
              autoComplete="current-password"
              shown={shown}
              onToggle={() => setShown((v) => !v)}
              {...form.register("currentPassword", { required: true })}
            />
          </Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="New password" htmlFor="pw-new">
              <PasswordInput
                id="pw-new"
                autoComplete="new-password"
                shown={shown}
                onToggle={() => setShown((v) => !v)}
                {...form.register("newPassword", { required: true })}
              />
            </Field>
            <Field label="Repeat new password" htmlFor="pw-again">
              <PasswordInput
                id="pw-again"
                autoComplete="new-password"
                shown={shown}
                onToggle={() => setShown((v) => !v)}
                {...form.register("confirmPassword", { required: true })}
              />
            </Field>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-[12.5px] text-gray-500 dark:text-gray-400">
              Every other device is signed out when you change it.
            </p>
            <button
              type="submit"
              disabled={!ready || change.isPending}
              className="deck-focus inline-flex h-10 items-center gap-2 rounded-full bg-brand-600 px-5 text-[13px] font-semibold text-white transition-colors hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-45"
            >
              {change.isPending && (
                <ArrowPathIcon className="h-4 w-4 animate-spin" />
              )}
              {change.isPending ? "Changing" : "Change password"}
            </button>
          </div>
        </div>

        {/* The rules, ticked off as they are met. */}
        <div className="rounded-2xl bg-[var(--deck-well)] p-4">
          <div className="flex items-center justify-between">
            <p className="text-[12px] font-bold uppercase tracking-[0.08em] text-gray-400">
              Strength
            </p>
            <p
              className="text-[12.5px] font-semibold"
              style={{ color: next ? meterInk : undefined }}
            >
              {next ? meter : "-"}
            </p>
          </div>
          <div className="mt-2 grid grid-cols-4 gap-1">
            {[0, 1, 2, 3].map((i) => (
              <motion.span
                key={i}
                className="h-1.5 rounded-full"
                animate={{
                  background:
                    next && i < strength ? meterInk : "var(--deck-line)",
                }}
                transition={{ duration: 0.25 }}
              />
            ))}
          </div>
          <ul className="mt-4 space-y-2.5">
            {RULES.map((r, i) => (
              <li
                key={r.label}
                className="flex items-center gap-2.5 text-[13px]"
              >
                <motion.span
                  className="grid h-5 w-5 shrink-0 place-items-center rounded-full"
                  animate={{
                    background: passed[i]
                      ? "var(--success)"
                      : "var(--deck-line)",
                    scale: passed[i] ? [1, 1.2, 1] : 1,
                  }}
                  transition={{ duration: 0.3, ease: DECK_EASE }}
                >
                  <CheckIcon
                    className={`h-3 w-3 ${passed[i] ? "text-white" : "text-transparent"}`}
                  />
                </motion.span>
                <span
                  className={
                    passed[i]
                      ? "text-gray-900 dark:text-white"
                      : "text-gray-500 dark:text-gray-400"
                  }
                >
                  {r.label}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </form>

      {/* Sessions. */}
      <div className="mt-7 flex flex-col gap-4 rounded-2xl border border-[var(--deck-line)] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <ArrowRightStartOnRectangleIcon className="mt-0.5 h-5 w-5 shrink-0 text-gray-400" />
          <div>
            <p className="text-[14px] font-semibold text-gray-900 dark:text-white">
              Sign out everywhere
            </p>
            <p className="text-[12.5px] text-gray-500 dark:text-gray-400">
              Ends every session on every device, this one included. Use it if a
              device was lost or shared.
            </p>
          </div>
        </div>
        <AnimatePresence mode="wait" initial={false}>
          {confirmAll ? (
            <motion.div
              key="confirm"
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 12 }}
              className="flex shrink-0 items-center gap-2"
            >
              <button
                type="button"
                onClick={() => setConfirmAll(false)}
                disabled={signOutAll.isPending}
                className="deck-focus h-9 rounded-full px-4 text-[13px] font-semibold text-gray-600 hover:bg-[var(--deck-well)] dark:text-gray-300"
              >
                Keep me in
              </button>
              <button
                type="button"
                onClick={() => signOutAll.mutate()}
                disabled={signOutAll.isPending}
                className="deck-focus inline-flex h-9 items-center gap-2 rounded-full px-4 text-[13px] font-semibold text-white"
                style={{ background: "rgb(var(--danger-600))" }}
              >
                {signOutAll.isPending && (
                  <ArrowPathIcon className="h-4 w-4 animate-spin" />
                )}
                Yes, sign out all
              </button>
            </motion.div>
          ) : (
            <motion.button
              key="ask"
              type="button"
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
              onClick={() => setConfirmAll(true)}
              className="deck-focus h-9 shrink-0 rounded-full border px-4 text-[13px] font-semibold"
              style={{
                color: "rgb(var(--danger-600))",
                borderColor: "rgb(var(--danger-500) / 0.35)",
              }}
            >
              Sign out everywhere
            </motion.button>
          )}
        </AnimatePresence>
      </div>
    </Section>
  );
});
SecuritySection.displayName = "SecuritySection";

export default SecuritySection;
