export const TOPICS = [
  { slug: "forms", title: "Forms", summary: "Text, choices, dates, range, suggestions and validation" },
  { slug: "buttons", title: "Buttons and keys", summary: "Clicks, double-clicks, right-clicks, hover and keyboard" },
  { slug: "dialogs", title: "Dialogs and tabs", summary: "Browser alerts, modals, messages, menus and new tabs" },
  { slug: "tables", title: "Tables", summary: "Sorting, selecting rows and reading totals" },
  { slug: "drag-and-drop", title: "Drag and drop", summary: "Move cards between columns, by mouse or keyboard" },
  { slug: "waiting", title: "Waiting", summary: "Slow answers, progress, retries and elements that come and go" },
  { slug: "frames", title: "Frames and shadow DOM", summary: "Three layers of iframes, slow ones, ones that reload, and components" },
  { slug: "files", title: "Files", summary: "Upload with rules, and download" },
] as const;

export type TopicSlug = (typeof TOPICS)[number]["slug"];
