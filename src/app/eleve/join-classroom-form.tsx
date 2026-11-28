"use client";

import { useActionState, useEffect, useRef } from "react";
import { joinClassroom } from "@/app/actions/classrooms";
import { SubmitButton } from "@/components/submit-button";
import { FormError } from "@/components/form-error";

export function JoinClassroomForm() {
  const [state, action, pending] = useActionState(joinClassroom, undefined);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (!pending && !state?.error) formRef.current?.reset();
  }, [pending, state]);

  return (
    <form ref={formRef} action={action} className="card space-y-3">
      <label htmlFor="code" className="label">Rejoindre une classe</label>
      <div className="flex gap-2">
        <input
          id="code"
          name="code"
          className="input font-mono uppercase tracking-widest"
          placeholder="CODE"
          maxLength={12}
          required
          autoComplete="off"
        />
        <SubmitButton pendingText="…">Rejoindre</SubmitButton>
      </div>
      <FormError message={state?.error} />
    </form>
  );
}
