import {
  BookOpen,
  MessagesSquare,
  CalendarDays,
  House,
  Megaphone,
  Settings,
  ShieldAlert,
  Users,
} from "lucide-react";
import { modules } from "./modules";

export type NavItem = {
  href: string;
  label: string;
  superOnly?: boolean;
  educator?: boolean;
};
export type NavGroup = {
  title: string;
  icon: typeof House;
  items: NavItem[];
};

// Labels and role flags are read from the module registry so the two cannot
// drift apart.
function mod(key: string, label?: string): NavItem {
  const config = modules[key];
  return {
    href: `/admin/${key}`,
    label: label ?? config.label,
    superOnly: config.superOnly,
    educator: config.educator,
  };
}

export const navGroups: NavGroup[] = [
  {
    title: "Staff",
    icon: MessagesSquare,
    items: [{ href: "/portal/staffroom", label: "Staffroom", educator: true }],
  },
  {
    title: "Publish",
    icon: Megaphone,
    items: [
      mod("announcements", "Announcements"),
      mod("events"),
      mod("content_pages", "Pages"),
      mod("educators"),
      mod("departments"),
      mod("gallery_items", "Gallery"),
      mod("documents"),
      mod("media_assets", "Media"),
    ],
  },
  {
    title: "Projects",
    icon: CalendarDays,
    items: [
      mod("school_projects", "Engineering projects"),
      mod("project_media", "Attachments"),
      mod("project_categories", "Categories"),
    ],
  },
  {
    title: "People",
    icon: Users,
    items: [
      {
        href: "/portal/access",
        label: "Invitations & access",
        superOnly: true,
      },
      mod("profiles", "Accounts"),
      mod("user_roles", "Roles"),
      mod("educator_email_accounts", "Email directory"),
    ],
  },
  {
    title: "Wellbeing",
    icon: ShieldAlert,
    items: [
      { href: "/portal/safety", label: "Safety inbox" },
      mod("contact_enquiries", "Enquiries"),
    ],
  },
  {
    title: "Teaching",
    icon: BookOpen,
    items: [{ href: "/portal", label: "Learning library", educator: true }],
  },
  {
    title: "Settings",
    icon: Settings,
    items: [
      mod("website_settings", "Website & theme"),
      mod("audit_logs", "Activity log"),
      mod("notification_outbox", "Notifications"),
    ],
  },
];

export function visibleGroups(role: string) {
  return navGroups
    .map((group) => ({
      ...group,
      items: group.items.filter(
        (item) =>
          (!item.superOnly || role === "super_admin") &&
          (role !== "educator" || item.educator),
      ),
    }))
    .filter((group) => group.items.length > 0);
}

// The four that earn a place on a phone's bottom bar.
export const mobilePrimary = [
  { href: "/admin", label: "Home", icon: House },
  { href: "/portal/staffroom", label: "Staffroom", icon: MessagesSquare },
  { href: "/admin/announcements", label: "Publish", icon: Megaphone },
];
