"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import type { OrderStep } from "@/contracts";
import { Dialog } from "./dialog";
import { useHydrated } from "./use-hydrated";
import { useSave } from "./use-save";

const LABELS: Record<OrderStep, string> = {
  approved: "Approve order",
  rejected: "Reject order",
  cancelled: "Cancel order",
  shipped: "Mark as shipped",
};

export function OrderActions({ id, steps }: { id: string; steps: OrderStep[] }) {
  const hydrated = useHydrated();
  const router = useRouter();
  const [rejecting, setRejecting] = useState(false);
  const { busy, message, errors, save } = useSave();

  async function move(to: OrderStep, reason?: string) {
    const saved = await save("POST", `/orders/${id}/transitions`, { to, reason });
    if (saved) setRejecting(false);
    // After a failure too: somebody else may have decided first.
    router.refresh();
  }

  function reject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void move("rejected", String(new FormData(event.currentTarget).get("reason")));
  }

  const alert = message && (
    <p role="alert" className="alert">
      {message}
    </p>
  );

  return (
    <>
      {!rejecting && alert}
      <div className="buttons">
        {steps.map((step) => (
          <button
            key={step}
            type="button"
            className={step === "rejected" || step === "cancelled" ? "outline" : undefined}
            disabled={!hydrated || busy}
            onClick={() => (step === "rejected" ? setRejecting(true) : move(step))}
          >
            {LABELS[step]}
          </button>
        ))}
      </div>
      {rejecting && (
        <Dialog title="Reject order" onClose={() => setRejecting(false)}>
          <form method="post" onSubmit={reject} noValidate>
            <div className="field">
              <label htmlFor="reason">Reason</label>
              <textarea id="reason" name="reason" rows={3} aria-invalid={errors.reason ? true : undefined} aria-describedby={errors.reason && "reason-error"} />
              {errors.reason && (
                <p id="reason-error" className="error">
                  {errors.reason}
                </p>
              )}
            </div>
            {!errors.reason && alert}
            <div className="buttons">
              <button type="button" className="quiet" onClick={() => setRejecting(false)}>
                Keep pending
              </button>
              <button type="submit" className="danger" disabled={busy}>
                Reject order
              </button>
            </div>
          </form>
        </Dialog>
      )}
    </>
  );
}
