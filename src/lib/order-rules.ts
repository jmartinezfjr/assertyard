import type { OrderStatus, OrderStep, Role } from "@/contracts";

interface Step {
  from: OrderStatus;
  to: OrderStep;
  who: "admin" | "customer";
}

/** Every step an order can take. Anything that is not here is impossible. */
const STEPS: Step[] = [
  { from: "pending", to: "approved", who: "admin" },
  { from: "pending", to: "rejected", who: "admin" },
  { from: "pending", to: "cancelled", who: "customer" },
  { from: "approved", to: "shipped", who: "admin" },
];

export interface Actor {
  role: Role;
  /** True when this person placed the order. */
  isCustomer: boolean;
}

const mayTake = (step: Step, actor: Actor) => (step.who === "admin" ? actor.role === "admin" : actor.isCustomer);

export const nextSteps = (from: OrderStatus, actor: Actor): OrderStep[] =>
  STEPS.filter((step) => step.from === from && mayTake(step, actor)).map((step) => step.to);

export function checkStep(from: OrderStatus, to: OrderStep, actor: Actor): "allowed" | "impossible" | "forbidden" {
  const step = STEPS.find((candidate) => candidate.from === from && candidate.to === to);
  if (!step) return "impossible";
  return mayTake(step, actor) ? "allowed" : "forbidden";
}

/** These steps put the products back in stock. */
export const returnsStock = (to: OrderStep) => to === "rejected" || to === "cancelled";
