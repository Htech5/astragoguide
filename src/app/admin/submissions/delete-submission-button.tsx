"use client";

import { useRef } from "react";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Spinner } from "@/components/spinner";
import { deleteSubmission, type ActionState } from "./actions";

function ConfirmButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="btn-base border-[color:var(--color-stop)]/40 bg-[color:var(--surface)] px-3.5 py-2 text-[13px] text-[color:var(--color-stop)] disabled:cursor-not-allowed disabled:opacity-50"
    >
      {pending ? <Spinner label="Menghapus…" /> : "Hapus"}
    </button>
  );
}

export function DeleteSubmissionButton({ id, name }: { id: string; name: string }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [state, formAction] = useActionState<ActionState, FormData>(deleteSubmission, {});

  return (
    <>
      <button
        type="button"
        onClick={() => dialogRef.current?.showModal()}
        className="text-xs font-medium text-[color:var(--color-stop)] underline"
      >
        Hapus
      </button>

      <dialog
        ref={dialogRef}
        className="m-auto w-[min(360px,calc(100vw-2rem))] rounded-[var(--radius-md)] border border-[color:var(--line)] bg-[color:var(--surface)] p-5 backdrop:bg-black/40"
      >
        <h2 className="display-2 text-[17px]">Hapus submission?</h2>
        <p className="mt-2 text-[13px] ink-muted">
          Jawaban milik <span className="font-semibold">{name}</span> akan dihapus permanen dan
          tidak bisa dikembalikan.
        </p>

        {state.error && (
          <p role="alert" className="mt-2 text-[13px] text-[color:var(--color-stop)]">
            {state.error}
          </p>
        )}

        <form action={formAction} className="mt-4 flex justify-end gap-2">
          <input type="hidden" name="id" value={id} />
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            className="btn-base btn-secondary px-3.5 py-2 text-[13px]"
          >
            Batal
          </button>
          <ConfirmButton />
        </form>
      </dialog>
    </>
  );
}
