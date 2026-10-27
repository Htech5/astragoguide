"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { PasswordField } from "@/components/password-field";
import { Spinner } from "@/components/spinner";
import { login, type LoginState } from "./actions";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="btn-base btn-primary w-full disabled:cursor-not-allowed disabled:opacity-50"
    >
      {pending ? <Spinner label="Memeriksa…" /> : "Masuk"}
    </button>
  );
}

export function LoginForm() {
  const [state, formAction] = useActionState<LoginState, FormData>(login, {});

  return (
    <form action={formAction} className="flex flex-col gap-4" noValidate>
      {state.error && (
        <div
          role="alert"
          className="rounded-[var(--radius-sm)] bg-[color:var(--color-stop)] px-4 py-3 text-white"
        >
          <p className="text-sm font-medium">{state.error}</p>
        </div>
      )}

      <div className="flex flex-col gap-1.5">
        <label htmlFor="username" className="label-caps">
          Username
        </label>
        <input
          id="username"
          name="username"
          type="text"
          autoComplete="username"
          required
          maxLength={100}
          className="field"
        />
      </div>

      <PasswordField id="password" name="password" label="Password" required maxLength={200} />

      <label className="flex items-center gap-2.5 text-[13px]">
        <input
          type="checkbox"
          name="remember"
          className="size-4 accent-[color:var(--color-accent)]"
        />
        Tetap masuk di perangkat ini selama 30 hari
      </label>

      <SubmitButton />
    </form>
  );
}
