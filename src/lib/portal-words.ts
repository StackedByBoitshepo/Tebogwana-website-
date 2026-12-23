import { modules } from "./modules";
import { roleNames } from "./portal-home";

// The database's own names, in words a teacher would use.
const columnNames: Record<string, string> = {
  title: "Title",
  category: "Kind",
  closes_on: "Closes",
  status: "Status",
  visibility: "Who can see it",
  name: "Name",
  email: "Email",
  subject: "Subject",
  message: "Message",
  created_at: "When",
  mime_type: "Type",
  bucket: "Who can see it",
  size_bytes: "Size",
  action: "What happened",
  table_name: "Where",
  changed_fields: "Changed",
  actor_id: "Who",
  attempts: "Tries",
  delivered_at: "Delivered",
  last_error: "Problem",
  next_attempt_at: "Next try",
  display_name: "Name",
  active: "Can sign in",
  user_id: "Person",
  role: "Role",
  key: "Setting",
  value: "Value",
  provider: "Provider",
  provisioning_status: "Mailbox",
  educator_id: "Educator",
};
export const columnName = (column: string) =>
  columnNames[column] || sentence(column);

const valueNames: Record<string, string> = {
  ...roleNames,
  draft: "Draft",
  published: "Live",
  public: "Everyone",
  restricted: "Office only",
  pending: "Waiting",
  resolved: "Done",
  INSERT: "Added",
  UPDATE: "Changed",
  DELETE: "Deleted",
};
export const valueName = (value: string) =>
  valueNames[value] ||
  (value.endsWith("public-media")
    ? "Everyone"
    : value.endsWith("restricted-media")
      ? "Office only"
      : value);

export function sentence(value: string) {
  const words = value.replaceAll("_", " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}
export const placeName = (table: string) =>
  Object.hasOwn(modules, table) ? modules[table].label : sentence(table);

export function fileSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
export function greeting(now = new Date()) {
  const hour = Number(
    new Intl.DateTimeFormat("en-ZA", {
      timeZone: "Africa/Johannesburg",
      hour: "2-digit",
      hourCycle: "h23",
    }).format(now),
  );
  return hour < 12
    ? "Good morning"
    : hour < 18
      ? "Good afternoon"
      : "Good evening";
}
