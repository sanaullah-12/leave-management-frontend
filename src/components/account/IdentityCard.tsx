import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowPathIcon, CameraIcon } from "@heroicons/react/24/outline";
import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import { Face } from "../dashboard/deck/primitives";
import { DECK_EASE } from "../dashboard/deck/motionKit";
import { showErrorToast, showSuccessToast } from "../../utils/toastHelpers";
import { apiErrorMessage } from "../../utils/apiError";

/**
 * The signed-in person as a staff pass: photo, name, role and the facts an
 * admin set for them. The photo is the one thing changed from here, by a
 * click or by dropping an image on it.
 */

const MAX_BYTES = 5 * 1024 * 1024;

const joinedText = (iso?: string) => {
  if (!iso) return null;
  const d = new Date(iso);
  if (isNaN(d.getTime())) return null;
  return d.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

const tenureText = (iso?: string) => {
  if (!iso) return null;
  const start = new Date(iso);
  if (isNaN(start.getTime())) return null;
  const months =
    (new Date().getFullYear() - start.getFullYear()) * 12 +
    (new Date().getMonth() - start.getMonth());
  if (months < 1) return "New this month";
  if (months < 12) return `${months} ${months === 1 ? "month" : "months"}`;
  const years = Math.floor(months / 12);
  const rest = months % 12;
  return `${years} ${years === 1 ? "year" : "years"}${rest ? ` ${rest}m` : ""}`;
};

const Fact: React.FC<{
  label: string;
  value?: React.ReactNode;
  mono?: boolean;
}> = ({ label, value, mono }) => (
  <div className="min-w-0">
    <p className="text-[10.5px] font-bold uppercase tracking-[0.1em] text-gray-400">
      {label}
    </p>
    <p
      className={`mt-0.5 truncate text-[13.5px] font-semibold text-gray-900 dark:text-white ${
        mono ? "font-mono tabular-nums" : ""
      }`}
    >
      {value || "-"}
    </p>
  </div>
);

const IdentityCard: React.FC = () => {
  const { user, updateUser } = useAuth();
  const queryClient = useQueryClient();
  const reduce = useReducedMotion();
  const fileRef = React.useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = React.useState(false);
  const isAdmin = user?.role === "admin";

  const upload = useMutation({
    mutationFn: async (file: File) => {
      const fd = new FormData();
      fd.append("profilePicture", file);
      try {
        const res = await api.post("/users/profile-picture", fd);
        return res.data;
      } catch (e: any) {
        throw new Error(apiErrorMessage(e, "Upload failed"));
      }
    },
    onSuccess: (res) => {
      updateUser(
        res.user ? res.user : { ...user!, profilePicture: res.profilePicture },
      );
      queryClient.invalidateQueries({ queryKey: ["user"] });
      showSuccessToast("Photo updated");
    },
    onError: (e: any) => showErrorToast(e.message || "Failed to upload photo"),
  });

  const take = (file?: File | null) => {
    if (!file) return;
    if (!file.type.startsWith("image/"))
      return showErrorToast("Please choose an image");
    if (file.size > MAX_BYTES)
      return showErrorToast("The photo must be 5MB or smaller");
    upload.mutate(file);
  };

  return (
    <motion.aside
      initial={reduce ? false : { opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: DECK_EASE }}
      className="deck-card relative overflow-hidden !h-auto !p-0"
      aria-label="Your staff pass"
    >
      {/* The band across the top of the pass, with the lanyard slot. */}
      <div
        className="relative h-24"
        style={{
          background:
            "linear-gradient(135deg, rgb(var(--brand-600)), rgb(var(--brand-800)))",
        }}
      >
        <div
          aria-hidden
          className="absolute inset-0 opacity-25"
          style={{
            backgroundImage:
              "radial-gradient(circle at 1px 1px, rgb(255 255 255 / 0.6) 1px, transparent 0)",
            backgroundSize: "14px 14px",
          }}
        />
        <span
          aria-hidden
          className="absolute left-1/2 top-3 h-2 w-14 -translate-x-1/2 rounded-full bg-black/25"
        />
        <span className="absolute bottom-3 right-4 rounded-full bg-white/15 px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-[0.12em] text-white">
          {isAdmin ? "Administrator" : "Staff"}
        </span>
      </div>

      <div className="relative px-6 pb-6">
        {/* Photo: click or drop an image to change it. */}
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            take(e.dataTransfer.files?.[0]);
          }}
          disabled={upload.isPending}
          aria-label="Change your photo"
          className="deck-focus group relative -mt-12 block rounded-full ring-[5px] ring-[color:var(--deck-card)]"
        >
          <Face name={user?.name} src={user?.profilePicture} size={96} />
          <span
            className={`absolute inset-0 grid place-items-center rounded-full bg-gray-900/55 text-white transition-opacity ${
              dragging || upload.isPending
                ? "opacity-100"
                : "opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100"
            }`}
          >
            {upload.isPending ? (
              <ArrowPathIcon className="h-6 w-6 animate-spin" />
            ) : (
              <span className="flex flex-col items-center gap-0.5 text-[11px] font-semibold">
                <CameraIcon className="h-6 w-6" />
                {dragging ? "Drop" : "Change"}
              </span>
            )}
          </span>
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            take(e.target.files?.[0]);
            e.target.value = "";
          }}
        />

        <h2 className="mt-4 text-[21px] font-bold leading-tight tracking-tight text-gray-900 dark:text-white">
          {user?.name || "-"}
        </h2>
        <p className="mt-0.5 text-[13.5px] text-gray-500 dark:text-gray-400">
          {user?.position || (isAdmin ? "Administrator" : "Employee")}
          {user?.company ? ` at ${user.company}` : ""}
        </p>

        <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-4 rounded-2xl bg-[var(--deck-well)] p-4">
          <Fact label="Employee ID" value={user?.employeeId} mono />
          <Fact label="Department" value={user?.department} />
          <Fact label="Joined" value={joinedText(user?.joinDate)} />
          <Fact label="With us" value={tenureText(user?.joinDate)} />
        </div>

        <div className="mt-5 flex items-end justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[10.5px] font-bold uppercase tracking-[0.1em] text-gray-400">
              Signed in as
            </p>
            <p className="mt-0.5 truncate text-[13px] text-gray-700 dark:text-gray-200">
              {user?.email}
            </p>
          </div>
        </div>
        <p className="mt-4 text-[11.5px] text-gray-400 dark:text-gray-500">
          Click or drop an image on your photo to change it. JPG or PNG, up to
          5MB.
        </p>
      </div>
    </motion.aside>
  );
};

export default IdentityCard;
