import {
  BookOpen,
  CalendarDays,
  Contact,
  FileText,
  FolderOpen,
  Globe,
  GraduationCap,
  History,
  House,
  Images,
  KeyRound,
  LayoutTemplate,
  Library,
  ListChecks,
  Mail,
  MailOpen,
  Megaphone,
  MessagesSquare,
  Palette,
  Paperclip,
  Settings,
  ShieldCheck,
  Tags,
  UserPlus,
  Users,
  Wrench,
} from "lucide-react";
import { modules } from "./modules";
import { sharedAuth } from "./supabase/school";

export type NavItem = {
  href: string;
  label: string;
  icon: typeof House;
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
function mod(key: string, icon: typeof House, label?: string): NavItem {
  const config = modules[key];
  return {
    href: `/admin/${key}`,
    label: label ?? config.label,
    icon,
    superOnly: config.superOnly,
    educator: config.educator,
  };
}

export const navGroups: NavGroup[] = [
  {
    title: "Every day",
    icon: MessagesSquare,
    items: [
      {
        href: "/portal/staffroom",
        label: "Staffroom",
        icon: MessagesSquare,
        educator: true,
      },
      {
        href: "/portal/tasks",
        label: "Tasks",
        icon: ListChecks,
        educator: true,
      },
      mod("announcements", Megaphone),
      mod("opportunities", GraduationCap),
      mod("events", CalendarDays),
      {
        href: "/portal",
        label: "Learning library",
        icon: Library,
        educator: true,
      },
      mod("documents", FileText),
      mod("contact_enquiries", MailOpen, "Enquiries"),
      {
        href: "/portal/safety",
        label: "Safety inbox",
        icon: ShieldCheck,
        safety: true,
      },
    ],
  },
  {
    title: "Website",
    icon: Globe,
    folded: true,
    items: [
      mod("educators", Contact),
      mod("media_assets", FolderOpen),
      mod("gallery_items", Images),
      mod("content_pages", LayoutTemplate, "Pages"),
      mod("departments", BookOpen),
      mod("school_projects", Wrench),
      mod("project_media", Paperclip),
      mod("project_categories", Tags),
    ],
  },
  {
    title: "People",
    icon: Users,
    folded: true,
    items: [
      {
        href: "/portal/access",
        label: "Invite & approve",
        icon: UserPlus,
        superOnly: true,
      },
      mod("profiles", Users),
      mod("user_roles", KeyRound),
      mod("educator_email_accounts", Mail, "Email directory"),
    ],
  },
  {
    title: "Settings",
    icon: Settings,
    folded: true,
    items: [
      mod("website_settings", Palette, "Website & theme"),
      mod("audit_logs", History, "Activity log"),
      // Delivery needs a provider the shared set-up does not have, so the page
      // would only ever offer a button that fails.
      ...(sharedAuth()
        ? []
        : [mod("notification_outbox", Mail, "Notifications")]),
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
  { href: "/portal/tasks", label: "Tasks", icon: ListChecks },
  { href: "/admin/announcements", label: "News", icon: Megaphone },
];
