import React from "react";
import { createPortal } from "react-dom";
import { useForm } from "react-hook-form";
import { useMutation } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowPathIcon, UserIcon } from "@heroicons/react/24/outline";
import { useAuth } from "../../context/AuthContext";
import { usersAPI } from "../../services/api";
import { showErrorToast, showSuccessToast } from "../../utils/toastHelpers";
import {
  PHONE_HINT,
  PHONE_PLACEHOLDER,
  phoneValidationRules,
} from "../../utils/phone";
import { DECK_EASE } from "../dashboard/deck/motionKit";
import { FIELD, Field, Locked, Section } from "./fields";
import { apiErrorMessage } from "../../utils/apiError";

/**
 * The details a person keeps up themselves. Everything here is saved on the
 * server: name and phone for everyone, and an admin's own designation. What
 * only an admin sets for an employee is shown locked, with who changes it.
 *
 * Saving happens from a bar that appears only when something has changed,
 * so an untouched form has no button asking to be pressed.
 */

interface Form {
  name: string;
  phone: string;
  position: string;
}

const ProfileSection = React.forwardRef<HTMLElement>((_, ref) => {
  const { user, updateUser } = useAuth();
  const isAdmin = user?.role === "admin";

  const values = React.useMemo<Form>(
    () => ({
      name: user?.name || "",
      phone: user?.phone || "",
      position: user?.position || "",
    }),
    [user?.name, user?.phone, user?.position],
  );

  const form = useForm<Form>({ defaultValues: values });
  const { reset, formState } = form;

  // The session is validated after first paint, so the user can arrive after
  // the form mounted: re-seed whenever the stored values change.
  React.useEffect(() => reset(values), [values, reset]);

  const save = useMutation({
    mutationFn: (data: { name: string; phone: string; position?: string }) =>
      usersAPI.updateEmployee(user!.id, data),
    onSuccess: (res) => {
      updateUser(res.data.user);
      showSuccessToast("Profile saved");
    },
    onError: (e: any) =>
      showErrorToast(
        apiErrorMessage(e, "Could not save your profile"),
      ),
  });

  const onSubmit = (data: Form) =>
    save.mutate({
      name: data.name.trim(),
      phone: data.phone.trim(),
      ...(isAdmin ? { position: data.position.trim() } : {}),
    });

  const dirty = formState.isDirty;
  const { errors } = formState;

  return (
    <Section
      ref={ref}
      id="profile"
      icon={UserIcon}
      title="Profile"
      caption="How you appear to your team, and where notifications reach you."
    >
      <form
        id="profile-form"
        onSubmit={form.handleSubmit(onSubmit)}
        className="grid gap-5 sm:grid-cols-2"
      >
        <Field label="Full name" htmlFor="pf-name" error={errors.name?.message}>
          <input
            id="pf-name"
            className={FIELD}
            autoComplete="name"
            {...form.register("name", {
              required: "Your name is required",
              maxLength: { value: 50, message: "Keep it to 50 characters" },
              validate: (v) =>
                !/[<>]/.test(v) || "Remove < and > from the name",
            })}
          />
        </Field>

        <Field
          label="Phone"
          htmlFor="pf-phone"
          error={errors.phone?.message}
          hint={PHONE_HINT}
        >
          <input
            id="pf-phone"
            type="tel"
            className={`${FIELD} font-mono tabular-nums`}
            placeholder={PHONE_PLACEHOLDER}
            autoComplete="tel"
            {...form.register("phone", phoneValidationRules)}
          />
        </Field>

        {isAdmin ? (
          <Field
            label="Designation"
            htmlFor="pf-position"
            hint="Shown under your name across the app."
          >
            <input
              id="pf-position"
              className={FIELD}
              placeholder="e.g. HR Manager"
              {...form.register("position", {
                maxLength: { value: 100, message: "Keep it to 100 characters" },
              })}
            />
          </Field>
        ) : (
          <Locked
            label="Designation"
            value={user?.position}
            note="Set by an admin on your employee record."
          />
        )}

        <Locked
          label="Email"
          value={user?.email}
          note="Your sign-in address. An admin can change it."
        />

        {!isAdmin && (
          <>
            <Locked
              label="Department"
              value={user?.department}
              note="Set by an admin."
            />
            <Locked
              label="Device ID"
              value={user?.employeeId}
              mono
              note="Links you to the attendance machine."
            />
          </>
        )}
      </form>

      {/* The save bar: only there while something has changed. Portalled so
          no transformed ancestor can pin it inside the card. */}
      {createPortal(
        <AnimatePresence>
          {dirty && (
            <motion.div
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 40 }}
              transition={{ duration: 0.35, ease: DECK_EASE }}
              className="fixed inset-x-0 bottom-5 z-40 flex justify-center px-4"
            >
              <div
                role="status"
                className="flex w-full max-w-lg items-center gap-3 rounded-full border border-[var(--deck-edge)] bg-[var(--deck-card)] py-2 pl-5 pr-2 shadow-[var(--deck-float-shadow)]"
              >
                <span className="h-2 w-2 shrink-0 rounded-full bg-[rgb(var(--warning-500))]" />
                <span className="flex-1 truncate text-[13px] font-semibold text-gray-800 dark:text-gray-100">
                  You have unsaved changes
                </span>
                <button
                  type="button"
                  onClick={() => reset(values)}
                  disabled={save.isPending}
                  className="deck-focus h-9 rounded-full px-4 text-[13px] font-semibold text-gray-600 hover:bg-[var(--deck-well)] dark:text-gray-300"
                >
                  Discard
                </button>
                <button
                  type="submit"
                  form="profile-form"
                  disabled={save.isPending}
                  className="deck-focus inline-flex h-9 items-center gap-2 rounded-full bg-brand-600 px-5 text-[13px] font-semibold text-white hover:bg-brand-700 disabled:opacity-70"
                >
                  {save.isPending && (
                    <ArrowPathIcon className="h-4 w-4 animate-spin" />
                  )}
                  {save.isPending ? "Saving" : "Save"}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </Section>
  );
});
ProfileSection.displayName = "ProfileSection";

export default ProfileSection;
