import {
  Globe,
  MessagesSquare,
  House,
  Megaphone,
  Settings,
  Users,
} from "lucide-react";
import { modules } from "./modules";
import { sharedAuth } from "./supabase/school";

export type NavItem = {
  href: string;
  label: string;
  superOnly?: boolean;
  educator?: boolean;
  safety?: boolean;
};
export type NavGroup = {
  title: string;
  icon: typeof House;
  items: NavItem[];
  // Used rarely, so it stays folded until someone wants it.
  folded?: boolean;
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
    title: "Every day",
    icon: MessagesSquare,
    items: [
      { href: "/portal/staffroom", label: "Staffroom", educator: true },
      mod("announcements", "Announcements"),
      mod("events"),
      { href: "/portal", label: "Learning library", educator: true },
      mod("contact_enquiries", "Enquiries"),
      { href: "/portal/safety", label: "Safety inbox", safety: true },
    ],
  },
  {
    title: "Website",
    icon: Globe,
    folded: true,
    items: [
      mod("educators"),
      mod("documents"),
      mod("media_assets", "Photos & files"),
      mod("gallery_items", "Gallery"),
      mod("content_pages", "Pages"),
      mod("departments"),
      mod("school_projects", "Engineering projects"),
      mod("project_media", "Project attachments"),
      mod("project_categories", "Project categories"),
    ],
  },
  {
    title: "People",
    icon: Users,
    folded: true,
    items: [
      { href: "/portal/access", label: "Invite & approve", superOnly: true },
      mod("profiles", "Accounts"),
      mod("user_roles", "Roles"),
      mod("educator_email_accounts", "Email directory"),
    ],
  },
  {
    title: "Settings",
    icon: Settings,
    folded: true,
    items: [
      mod("website_settings", "Website & theme"),
      mod("audit_logs", "Activity log"),
      // Delivery needs a provider the shared set-up does not have, so the page
      // would only ever offer a button that fails.
      ...(sharedAuth() ? [] : [mod("notification_outbox", "Notifications")]),
    ],
  },
];

export function visibleGroups(role: string, safety = false) {
  return navGroups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) =>
        item.safety
          ? safety
          : (!item.superOnly || role === "super_admin") &&
            (role !== "educator" || item.educator),
      ),
    }))
    .filter((group) => group.items.length > 0);
}

// The ones that earn a place on a phone's bottom bar.
export const mobilePrimary = [
  { href: "/admin", label: "Home", icon: House },
  { href: "/portal/staffroom", label: "Staffroom", icon: MessagesSquare },
  { href: "/admin/announcements", label: "News", icon: Megaphone },
];
