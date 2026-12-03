// Friendly labels for the tool ids in backend/app/roles.py.
const LABELS: Record<string, string> = {
  notion: "Notion",
  "notion.read": "Notion (read)",
  gmail: "Club Gmail",
  calendar: "Google Calendar",
  drive: "Google Drive",
  stack: "Stack bot",
  "memory.read": "Memory (read)",
  "memory.write": "Memory (write)",
};

export function toolLabel(id: string): string {
  return LABELS[id] ?? id;
}
