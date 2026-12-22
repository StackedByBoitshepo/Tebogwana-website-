import Link from "next/link";
import {
  ArrowRight,
  BookUp,
  CalendarPlus,
  Megaphone,
  MessagesSquare,
  UserPlus,
} from "lucide-react";
import { dateZA } from "@/lib/catalog";
import { greeting, placeName, valueName } from "@/lib/portal-words";

export type HomeData = {
  role: string;
  name: string;
  drafts: number | null;
  enquiries: number | null;
  requests: number | null;
  live: number | null;
  events: number | null;
  failed: boolean;
  onlyOwner?: boolean;
  posts:
    { id: string; body: string; created_at: string; author: string }[] | null;
  activity: {
    id: string | number;
    action: string;
    table_name: string;
    created_at: string;
  }[];
};

export function HomeView({
  role,
  name,
  drafts,
  enquiries,
  requests,
  live,
  events,
  failed,
  onlyOwner = false,
  posts,
  activity,
}: HomeData) {
  const admin = role !== "educator";
  const owner = role === "super_admin";
  const actions = [
    {
      href: "/portal/staffroom",
      icon: MessagesSquare,
      title: "Message the staff",
      body: "Post in the Staffroom",
      show: true,
    },
    {
      href: "/admin/announcements?new=1",
      icon: Megaphone,
      title: "Write an announcement",
      body: admin
        ? "Publish it on the website"
        : "An administrator publishes it",
      show: true,
    },
    {
      href: "/admin/events?new=1",
      icon: CalendarPlus,
      title: "Add an event",
      body: "Show it on the school calendar",
      show: admin,
    },
    {
      href: "/portal#upload",
      icon: BookUp,
      title: "Share learning material",
      body: "Notes, past papers, homework",
      show: true,
    },
    {
      href: "/portal/access",
      icon: UserPlus,
      title: "Invite a teacher",
      body: "They get a code by email",
      show: owner,
    },
  ].filter((action) => action.show);

  const waiting = [
    {
      n: drafts,
      one: "announcement is waiting to be published",
      many: "announcements are waiting to be published",
      href: "/admin/announcements",
    },
    {
      n: enquiries,
      one: "website enquiry needs an answer",
      many: "website enquiries need an answer",
      href: "/admin/contact_enquiries",
    },
    {
      n: requests,
      one: "person is asking for access",
      many: "people are asking for access",
      href: "/portal/access",
    },
  ].filter((item) => item.n);
  return (
    <>
      <h1>
        {greeting()}
        {name ? `, ${name}` : ""}
      </h1>
      <p className="admin-hint">What would you like to do?</p>

      <div className="home-actions">
        {actions.map(({ href, icon: Icon, title, body }) => (
          <Link className="home-action" href={href} key={href}>
            <Icon size={20} aria-hidden="true" />
            <strong>{title}</strong>
            <span>{body}</span>
          </Link>
        ))}
      </div>

      {admin && (
        <section className="home-card">
          <h2>Needs attention</h2>
          {failed && (
            <p className="form-error" role="alert">
              Some numbers did not load. Refresh the page to try again.
            </p>
          )}
          {waiting.length > 0 ? (
            <ul className="home-list">
              {waiting.map((item) => (
                <li key={item.href}>
                  <Link href={item.href}>
                    <span>
                      <strong>{item.n}</strong>{" "}
                      {item.n === 1 ? item.one : item.many}
                    </span>
                    <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            !failed && <p className="admin-hint">You are all caught up.</p>
          )}
          {onlyOwner && (
            <p className="home-foot">
              You are the only super administrator. If you lose your phone,
              nobody can let you back in.{" "}
              <Link href="/portal/access">Invite a second one</Link>.
            </p>
          )}
          {!failed && (
            <p className="home-foot">
              On the website now: {live ?? 0}{" "}
              {live === 1 ? "announcement" : "announcements"} and {events ?? 0}{" "}
              upcoming {events === 1 ? "event" : "events"}.
            </p>
          )}
        </section>
      )}

      <section className="home-card">
        <div className="home-card-top">
          <h2>Latest in the Staffroom</h2>
          <Link href="/portal/staffroom">Open Staffroom</Link>
        </div>
        {posts === null ? (
          <p className="form-error">Messages did not load.</p>
        ) : posts.length ? (
          <ul className="home-posts">
            {posts.map((post) => (
              <li key={post.id}>
                <p>
                  <strong>{post.author}</strong>{" "}
                  <small>{dateZA(post.created_at, true)}</small>
                </p>
                <p className="home-post-body">{post.body}</p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="admin-hint">
            Nothing yet. Say hello, or share the first notice.
          </p>
        )}
      </section>

      {admin && activity.length > 0 && (
        <section className="home-card">
          <div className="home-card-top">
            <h2>Recent changes</h2>
            <Link href="/admin/audit_logs">See all</Link>
          </div>
          <ul className="home-changes">
            {activity.map((entry) => (
              <li key={entry.id}>
                <span>
                  {valueName(entry.action)} in {placeName(entry.table_name)}
                </span>
                <small>{dateZA(entry.created_at, true)}</small>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
