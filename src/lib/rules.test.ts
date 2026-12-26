import { describe, expect, it } from "vitest";
import { ORDER_STATUSES, type OrderStep } from "@/contracts";
import { checkStep, nextSteps, type Actor } from "./order-rules";
import { userChangeProblem } from "./user-rules";

const STEPS: OrderStep[] = ["approved", "rejected", "cancelled", "shipped"];
const adminCustomer: Actor = { role: "admin", isCustomer: true };
const admin: Actor = { role: "admin", isCustomer: false };
const customer: Actor = { role: "viewer", isCustomer: true };
const stranger: Actor = { role: "viewer", isCustomer: false };

describe("order steps", () => {
  // State transition testing: all 20 pairs are checked, not only the valid ones.
  const possible = ["pending>approved", "pending>rejected", "pending>cancelled", "approved>shipped"];
  it.each(ORDER_STATUSES.flatMap((from) => STEPS.map((to) => [from, to] as const)))("%s to %s", (from, to) => {
    expect(checkStep(from, to, adminCustomer)).toBe(possible.includes(`${from}>${to}`) ? "allowed" : "impossible");
  });

  it("depend on who is asking", () => {
    expect(nextSteps("pending", admin)).toEqual(["approved", "rejected"]);
    expect(nextSteps("pending", customer)).toEqual(["cancelled"]);
    expect(nextSteps("pending", stranger)).toEqual([]);
    expect(nextSteps("approved", customer)).toEqual([]);
    expect(checkStep("pending", "approved", customer)).toBe("forbidden");
    expect(checkStep("pending", "cancelled", admin)).toBe("forbidden");
  });
});

describe("changing a user", () => {
  const target = { id: "ana", role: "admin", active: true, owner: false } as const;

  it("is allowed while another admin remains", () => {
    expect(userChangeProblem(target, { role: "viewer" }, "bob", 1)).toBeNull();
    expect(userChangeProblem(target, { active: false }, "bob", 1)).toBeNull();
  });

  it("cannot leave the workspace without an active admin", () => {
    expect(userChangeProblem(target, { role: "viewer" }, "bob", 0)).toMatch(/at least one active admin/);
    expect(userChangeProblem(target, { active: false }, "bob", 0)).toMatch(/at least one active admin/);
    expect(userChangeProblem({ ...target, active: false }, { role: "viewer" }, "bob", 0)).toBeNull();
  });

  it("cannot change your own access or the owner's, but names are free", () => {
    expect(userChangeProblem(target, { active: false }, "ana", 5)).toMatch(/your own access/);
    expect(userChangeProblem({ ...target, owner: true }, { active: false }, "bob", 5)).toMatch(/owner/);
    expect(userChangeProblem(target, { name: "Ana B" }, "ana", 0)).toBeNull();
    expect(userChangeProblem(target, { role: "admin", active: true }, "ana", 0)).toBeNull();
  });
});
