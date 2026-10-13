"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Spinner } from "./spinner";

export interface ActionState {
  error?: string;
  success?: string;
}

export function SubmitButton({
  children,
  variant = "primary",
  className = "",
}: {
  children: React.ReactNode;
  variant?: "primary" | "secondary" | "danger";
  className?: string;
}) {
  const { pending } = useFormStatus();
  const tone =
    variant === "primary"
      ? "btn-primary"
      : variant === "danger"
        ? "border-[color:var(--color-stop)]/40 bg-[color:var(--surface)] text-[color:var(--color-stop)]"
        : "btn-secondary";

  return (
    <button
      type="submit"
      disabled={pending}
      className={`btn-base ${tone} px-3.5 py-2 text-[13px] disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
    >
      {pending ? <Spinner label="Memproses…" /> : children}
    </button>
  );
}

/** Form tipis yang membungkus server action beserta pesan hasil. */
export function ActionForm({
  action,
  children,
  className = "",
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  children: React.ReactNode;
  className?: string;
}) {
  const [state, formAction] = useActionState<ActionState, FormData>(action, {});

  return (
    <form action={formAction} className={className}>
      {children}
      {state.error && (
        <p role="alert" className="mt-2 text-[13px] text-[color:var(--color-stop)]">
          {state.error}
        </p>
      )}
      {state.success && (
        <p role="status" className="mt-2 text-[13px] text-[color:var(--color-ok)]">
          {state.success}
        </p>
      )}
    </form>
  );
}
