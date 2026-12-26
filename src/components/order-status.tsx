import { Ban, CircleCheck, CircleX, Clock, Truck, type LucideIcon } from "lucide-react";
import type { OrderStatus } from "@/contracts";

const STATUSES: Record<OrderStatus, { name: string; Icon: LucideIcon }> = {
  pending: { name: "Waiting for approval", Icon: Clock },
  approved: { name: "Approved", Icon: CircleCheck },
  rejected: { name: "Rejected", Icon: CircleX },
  cancelled: { name: "Cancelled", Icon: Ban },
  shipped: { name: "Shipped", Icon: Truck },
};

export const statusName = (status: OrderStatus) => STATUSES[status].name;

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const { name, Icon } = STATUSES[status];
  return (
    <span className={`status status-${status}`}>
      <Icon size={16} aria-hidden="true" />
      {name}
    </span>
  );
}

const dates = new Intl.DateTimeFormat("en-CA", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" });
export const formatDate = (iso: string) => `${dates.format(new Date(iso))} UTC`;
