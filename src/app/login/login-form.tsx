"use client";

import { useActionState, useEffect, useState } from "react";
import { useFormStatus } from "react-dom";
import { PasswordField } from "@/components/password-field";
import { Spinner } from "@/components/spinner";
import { login, type LoginState } from "./actions";

function SubmitButton({ disabled }: { disabled: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending || disabled}
      className="btn-base btn-primary w-full disabled:cursor-not-allowed disabled:opacity-50"
    >
      {pending ? <Spinner label="Memeriksa…" /> : "Masuk"}
    </button>
  );
}

function useCountdown(initial: number | undefined) {
  const seed = initial ?? 0;
  const [state, setState] = useState({ seed, left: seed });

  // Pola resmi React untuk menyetel ulang state ketika prop berubah.
  if (state.seed !== seed) setState({ seed, left: seed });

  useEffect(() => {
    if (state.left <= 0) return;
    const timer = setInterval(
      () => setState((s) => ({ ...s, left: Math.max(0, s.left - 1) })),
      1000,
    );
    return () => clearInterval(timer);
  }, [state.left]);

  return state.left;
}

function formatClock(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function LoginForm() {
  const [state, formAction] = useActionState<LoginState, FormData>(login, {});
  const left = useCountdown(state.lockedUntilSeconds);

  return (
    <form action={formAction} className="flex flex-col gap-4" noValidate>
      {state.error && (
        <div
          role="alert"
          className="rounded-[var(--radius-sm)] bg-[color:var(--color-stop)] px-4 py-3 text-white"
        >
          <p className="text-sm font-medium">{state.error}</p>
          {left > 0 && (
            <p className="mt-1 font-mono text-sm text-white/90">
              Sisa waktu {formatClock(left)}
            </p>
          )}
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

      <SubmitButton disabled={left > 0} />
    </form>
  );
}
