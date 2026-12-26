import { AppWindow, FileUp, Frame, Hourglass, LogIn, MousePointerClick, Move, ShoppingCart, Table, TextCursorInput, Users, type LucideIcon } from "lucide-react";
import type { TopicSlug } from "./topics";

export const TOPIC_ICONS: Record<TopicSlug | "orders" | "users" | "sign-in", LucideIcon> = {
  orders: ShoppingCart,
  users: Users,
  "sign-in": LogIn,
  forms: TextCursorInput,
  buttons: MousePointerClick,
  dialogs: AppWindow,
  tables: Table,
  "drag-and-drop": Move,
  waiting: Hourglass,
  frames: Frame,
  files: FileUp,
};
