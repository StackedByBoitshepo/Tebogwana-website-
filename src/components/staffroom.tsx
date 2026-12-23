"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  Ellipsis,
  Eye,
  FileText,
  Hash,
  Pencil,
  Pin,
  PinOff,
  Plus,
  Reply,
  SendHorizontal,
  ThumbsUp,
  Trash2,
} from "lucide-react";
import { askFirst } from "@/lib/ask-first";
import { documentMimes, fileLabel } from "@/lib/files";
import { askServer, sendFile } from "@/lib/send-file";
import { fileSize } from "@/lib/portal-words";
import { FilePicker } from "./file-picker";
import { LinkedText } from "./linked-text";

type Message = {
  id: string;
  body: string;
  created_at: string;
  edited_at: string | null;
  author_id: string;
  author: string;
};
export type Post = Message & {
  pinned: boolean;
  file_name: string | null;
  file_type: string | null;
  file_size: number | null;
  seen: string[];
  likes: string[];
  replies: Message[];
};
export type Pinned = {
  id: string;
  body: string;
  file_name: string | null;
  created_at: string;
  author: string;
};
export type Channel = {
  id: string;
  name: string;
  description: string;
  unread: number;
};

export function initials(name: string) {
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return parts.map((p) => p[0]?.toUpperCase() || "").join("") || "?";
}
// The same person always gets the same colour, which makes a busy room easier
// to follow. Every one is dark enough for white letters.
export function tint(id: string) {
  const shades = ["153dc4", "0f6a5b", "8a3a12", "6b2f94", "a02350", "2f5d1f"];
  let sum = 0;
  for (const letter of id) sum += letter.charCodeAt(0);
  return { background: `#${shades[sum % shades.length]}` };
}
const zone = { timeZone: "Africa/Johannesburg" };
const clock = (value: string) =>
  new Date(value).toLocaleTimeString("en-ZA", {
    ...zone,
    hour: "2-digit",
    minute: "2-digit",
  });
const day = (value: string | number) =>
  new Date(value).toLocaleDateString("en-ZA", {
    ...zone,
    weekday: "long",
    day: "numeric",
    month: "long",
  });

export function Staffroom({
  channels,
  channel,
  posts,
  pinned,
  me,
  admin,
  older,
  past,
}: {
  channels: Channel[];
  channel: Channel;
  posts: Post[];
  pinned: Pinned[];
  me: string;
  admin: boolean;
  older: string | null;
  // Looking back at older messages rather than at the newest ones.
  past: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [replyTo, setReplyTo] = useState("");
  const [editing, setEditing] = useState("");
  const [attaching, setAttaching] = useState(false);
  const [round, setRound] = useState(0);
  const [manage, setManage] = useState<"" | "add" | "edit">("");
  const [below, setBelow] = useState(false);
  const last = posts.at(-1);
  const newest = posts.reduce(
    (id, post) =>
      `${id}${post.replies.length ? post.replies.at(-1)!.id : post.id}`.slice(
        -36,
      ),
    "",
  );

  // New messages have to turn up by themselves. Look often while somebody is
  // busy here, once a minute while the page is only open, and not at all while
  // it is hidden. Whatever is being typed is left alone.
  useEffect(() => {
    let active = Date.now(),
      looked = Date.now();
    const look = () => {
      if (document.visibilityState !== "visible") return;
      looked = Date.now();
      router.refresh();
    };
    const awake = () => (active = Date.now());
    const events = ["pointerdown", "keydown", "scroll"] as const;
    events.forEach((name) =>
      document.addEventListener(name, awake, { passive: true }),
    );
    document.addEventListener("visibilitychange", look);
    const timer = setInterval(() => {
      const wait = Date.now() - active < 180000 ? 19000 : 59000;
      if (Date.now() - looked >= wait) look();
    }, 5000);
    return () => {
      events.forEach((name) => document.removeEventListener(name, awake));
      document.removeEventListener("visibilitychange", look);
      clearInterval(timer);
    };
  }, [router]);

  // Opens at the newest message, like any other chat. After that it follows
  // new ones only if the person is already at the bottom.
  const nearEnd = () =>
    window.innerHeight + window.scrollY >
    document.documentElement.scrollHeight - 260;
  const toEnd = useCallback(
    () =>
      window.scrollTo({
        top: document.documentElement.scrollHeight,
        behavior: "instant",
      }),
    [],
  );
  const wasNear = useRef(true);
  useEffect(() => {
    const note = () => {
      wasNear.current = nearEnd();
      if (wasNear.current) setBelow(false);
    };
    document.addEventListener("scroll", note, { passive: true });
    return () => document.removeEventListener("scroll", note);
  }, []);
  const shown = useRef("");
  useEffect(() => {
    // A link to one message goes there instead.
    if (!shown.current && window.location.hash) {
      shown.current = channel.id + newest;
      return;
    }
    const first = !shown.current.startsWith(channel.id);
    const changed = shown.current !== channel.id + newest;
    shown.current = channel.id + newest;
    if (first || (changed && wasNear.current)) toEnd();
    else if (changed) setBelow(true);
  }, [channel.id, newest, toEnd]);

  // What is on screen counts as read.
  useEffect(() => {
    if (!channel.unread || past) return;
    void askServer("/api/portal/staffroom", "POST", {
      action: "read",
      channel_id: channel.id,
    })
      .then(() => router.refresh())
      .catch(() => {});
  }, [channel.id, channel.unread, newest, past, router]);

  async function send(payload: Record<string, unknown>) {
    setBusy(true);
    setError("");
    try {
      const result = await askServer("/api/portal/staffroom", "POST", payload);
      router.refresh();
      return result as { ok: true; id?: string };
    } catch (e) {
      setError(e instanceof Error ? e.message : "That did not save.");
      return null;
    } finally {
      setBusy(false);
    }
  }
  async function post(form: HTMLFormElement) {
    const data = new FormData(form);
    const body = String(data.get("body") || "").trim();
    const file = data.get("file");
    const has = file instanceof File && Boolean(file.name);
    if ((!body && !has) || busy) return;
    setBusy(true);
    setError("");
    try {
      const sent = has
        ? await sendFile(file, documentMimes, {
            url: "/api/portal/files",
            value: { place: "staffroom" },
          })
        : null;
      wasNear.current = true;
      if (
        await send({
          action: "post",
          channel_id: channel.id,
          body,
          ...(sent && {
            file: { path: sent.path, name: (file as File).name.slice(-200) },
          }),
        })
      ) {
        setRound((n) => n + 1);
        setAttaching(false);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "The file did not upload.");
    } finally {
      setBusy(false);
    }
  }

  const time = (item: Message) => (
    <small>
      <time dateTime={item.created_at}>{clock(item.created_at)}</time>
      {item.edited_at && " (edited)"}
    </small>
  );
  const editor = (item: Message, kind: "edit-post" | "edit-reply") => (
    <form
      className="room-reply-form"
      onSubmit={(event) => {
        event.preventDefault();
        const body = String(
          new FormData(event.currentTarget).get("body") || "",
        ).trim();
        if (body)
          void send({ action: kind, id: item.id, body }).then(
            (saved) => saved && setEditing(""),
          );
      }}
    >
      <textarea
        name="body"
        rows={3}
        maxLength={kind === "edit-post" ? 4000 : 2000}
        aria-label="Change your message"
        defaultValue={item.body}
        autoFocus
        required
      />
      <div className="room-form-actions">
        <button
          type="button"
          className="button button-outline"
          onClick={() => setEditing("")}
        >
          Cancel
        </button>
        <button className="button button-navy" disabled={busy}>
          Save
        </button>
      </div>
    </form>
  );
  const channelForm = (item?: Channel) => (
    <form
      className="room-channel-form"
      onSubmit={(event) => {
        event.preventDefault();
        const value = Object.fromEntries(new FormData(event.currentTarget));
        void send(
          item
            ? { action: "edit-channel", id: item.id, ...value }
            : { action: "add-channel", ...value },
        ).then((saved) => {
          if (!saved) return;
          setManage("");
          if (saved.id) router.push(`/portal/staffroom?channel=${saved.id}`);
        });
      }}
    >
      <label>
        Channel name
        <input
          name="name"
          required
          minLength={2}
          maxLength={40}
          defaultValue={item?.name}
          autoFocus
        />
      </label>
      <label>
        What is it for? (optional)
        <input
          name="description"
          maxLength={200}
          defaultValue={item?.description}
        />
      </label>
      <div className="room-form-actions">
        <button
          type="button"
          className="button button-outline"
          onClick={() => setManage("")}
        >
          Cancel
        </button>
        <button className="button button-navy" disabled={busy}>
          {item ? "Save channel" : "Add channel"}
        </button>
      </div>
    </form>
  );
  const shut = (event: React.MouseEvent<HTMLElement>) =>
    event.currentTarget.closest("details")?.removeAttribute("open");

  return (
    <div className="room">
      <nav className="room-channels" aria-label="Channels">
        {channels.map((item) => (
          <Link
            key={item.id}
            href={`/portal/staffroom?channel=${item.id}`}
            aria-current={item.id === channel.id ? "page" : undefined}
            className={item.unread ? "unread" : undefined}
          >
            <Hash size={15} aria-hidden="true" />
            <span>{item.name}</span>
            {item.unread > 0 && item.id !== channel.id && (
              <b className="count">
                {item.unread > 99 ? "99+" : item.unread}
                <span className="sr-only"> new</span>
              </b>
            )}
          </Link>
        ))}
        {admin && (
          <button type="button" onClick={() => setManage("add")}>
            <Plus size={15} aria-hidden="true" />
            Add a channel
          </button>
        )}
      </nav>

      <section className="room-main" aria-label={channel.name}>
        <header className="room-head">
          <div>
            <h2>{channel.name}</h2>
            {channel.description && <p>{channel.description}</p>}
          </div>
          {admin && manage !== "edit" && (
            <button
              type="button"
              className="room-icon"
              onClick={() => setManage("edit")}
            >
              <Pencil size={16} aria-hidden="true" />
              <span className="sr-only">Change this channel</span>
            </button>
          )}
        </header>
        {manage === "add" && channelForm()}
        {manage === "edit" && (
          <>
            {channelForm(channel)}
            {!channel.id.endsWith("-000000000001") && (
              <button
                type="button"
                className="room-close-channel"
                disabled={busy}
                onClick={async () => {
                  if (
                    await askFirst(
                      `Close ${channel.name}? Staff will no longer see it or its messages.`,
                      "Close it",
                    )
                  )
                    void send({ action: "close-channel", id: channel.id }).then(
                      (saved) => {
                        if (!saved) return;
                        setManage("");
                        router.push("/portal/staffroom");
                      },
                    );
                }}
              >
                Close this channel
              </button>
            )}
          </>
        )}

        {pinned.length > 0 && (
          <details className="room-pinned">
            <summary>
              <Pin size={14} aria-hidden="true" />
              {pinned.length} pinned
            </summary>
            <ul>
              {pinned.map((item) => (
                <li key={item.id}>
                  <a
                    href={
                      posts.some((post) => post.id === item.id)
                        ? `#post-${item.id}`
                        : `/portal/staffroom?channel=${channel.id}&before=${encodeURIComponent(
                            new Date(
                              Date.parse(item.created_at) + 1000,
                            ).toISOString(),
                          )}#post-${item.id}`
                    }
                    onClick={shut}
                  >
                    <strong>{item.author}</strong>{" "}
                    {item.body.slice(0, 110) || item.file_name}
                  </a>
                </li>
              ))}
            </ul>
          </details>
        )}
        {older && (
          <p className="room-older">
            <Link
              href={`/portal/staffroom?channel=${channel.id}&before=${encodeURIComponent(older)}`}
            >
              Show older messages
            </Link>
          </p>
        )}
        {posts.length === 0 && (
          <div className="room-empty">
            <Hash size={26} aria-hidden="true" />
            <p>Nothing in {channel.name} yet. Write the first message below.</p>
          </div>
        )}

        <div className="room-feed">
          {posts.map((item, index) => {
            const mine = item.author_id === me;
            const newDay =
              !index ||
              day(posts[index - 1].created_at) !== day(item.created_at);
            return (
              <div key={item.id} className="room-row">
                {newDay && <p className="room-day">{day(item.created_at)}</p>}
                <article
                  className={`room-post${item.pinned ? " pinned" : ""}`}
                  id={`post-${item.id}`}
                >
                  <span
                    className="ws-avatar"
                    style={tint(item.author_id)}
                    aria-hidden="true"
                  >
                    {initials(item.author)}
                  </span>
                  <div className="room-content">
                    <p className="room-meta">
                      <strong>{item.author}</strong>
                      {time(item)}
                      {item.pinned && (
                        <span className="room-pin">
                          <Pin size={12} aria-hidden="true" /> Pinned
                        </span>
                      )}
                    </p>
                    {editing === item.id ? (
                      editor(item, "edit-post")
                    ) : (
                      <>
                        {item.body && (
                          <p className="room-body">
                            <LinkedText text={item.body} />
                          </p>
                        )}
                        {item.file_name &&
                          (item.file_type?.startsWith("image/") ? (
                            <a
                              className="room-image"
                              href={`/api/portal/staffroom/files/${item.id}?view=1`}
                              target="_blank"
                              rel="noreferrer"
                            >
                              <img
                                src={`/api/portal/staffroom/files/${item.id}?view=1`}
                                alt={item.file_name}
                                loading="lazy"
                              />
                            </a>
                          ) : (
                            <a
                              className="room-file"
                              href={`/api/portal/staffroom/files/${item.id}`}
                            >
                              <FileText size={24} aria-hidden="true" />
                              <span>
                                <strong>{item.file_name}</strong>
                                <small>
                                  {fileLabel(item.file_type)}
                                  {item.file_size
                                    ? `, ${fileSize(item.file_size)}`
                                    : ""}
                                  . Tap to download.
                                </small>
                              </span>
                            </a>
                          ))}
                      </>
                    )}
                    <div className="room-tools">
                      {(
                        [
                          ["seen", "Seen", Eye, item.seen],
                          ["like", "Agree", ThumbsUp, item.likes],
                        ] as const
                      ).map(([kind, label, Icon, people]) => {
                        const on = people.includes(me);
                        return (
                          <button
                            key={kind}
                            type="button"
                            className={on ? "on" : undefined}
                            aria-pressed={on}
                            disabled={busy}
                            onClick={() =>
                              send({
                                action: "react",
                                id: item.id,
                                kind,
                                on: !on,
                              })
                            }
                          >
                            <Icon size={15} aria-hidden="true" />
                            {label}
                            {people.length > 0 && <b>{people.length}</b>}
                          </button>
                        );
                      })}
                      <button
                        type="button"
                        onClick={() => {
                          setEditing("");
                          setReplyTo(replyTo === item.id ? "" : item.id);
                        }}
                      >
                        <Reply size={15} aria-hidden="true" />
                        Reply
                      </button>
                      {(mine || admin) && (
                        <details className="room-more">
                          <summary>
                            <Ellipsis size={17} aria-hidden="true" />
                            <span className="sr-only">More</span>
                          </summary>
                          <div>
                            {mine && (
                              <button
                                type="button"
                                onClick={(event) => {
                                  shut(event);
                                  setEditing(item.id);
                                }}
                              >
                                <Pencil size={15} aria-hidden="true" />
                                Edit message
                              </button>
                            )}
                            {admin && (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={(event) => {
                                  shut(event);
                                  void send({
                                    action: "pin",
                                    id: item.id,
                                    pinned: !item.pinned,
                                  });
                                }}
                              >
                                {item.pinned ? (
                                  <PinOff size={15} aria-hidden="true" />
                                ) : (
                                  <Pin size={15} aria-hidden="true" />
                                )}
                                {item.pinned ? "Unpin message" : "Pin message"}
                              </button>
                            )}
                            <button
                              type="button"
                              className="danger"
                              disabled={busy}
                              onClick={async (event) => {
                                shut(event);
                                if (
                                  await askFirst(
                                    "Delete this message and its replies?",
                                    "Delete",
                                  )
                                )
                                  void send({
                                    action: "delete-post",
                                    id: item.id,
                                  });
                              }}
                            >
                              <Trash2 size={15} aria-hidden="true" />
                              Delete message
                            </button>
                          </div>
                        </details>
                      )}
                    </div>

                    {item.replies.length > 0 && (
                      <div className="room-thread">
                        {item.replies.map((reply) => (
                          <div className="room-reply" key={reply.id}>
                            <span
                              className="ws-avatar small"
                              style={tint(reply.author_id)}
                              aria-hidden="true"
                            >
                              {initials(reply.author)}
                            </span>
                            <div>
                              <p className="room-meta">
                                <strong>{reply.author}</strong>
                                {time(reply)}
                              </p>
                              {editing === reply.id ? (
                                editor(reply, "edit-reply")
                              ) : (
                                <p className="room-body">
                                  <LinkedText text={reply.body} />
                                </p>
                              )}
                              {editing !== reply.id && (
                                <p className="room-reply-tools">
                                  {reply.author_id === me && (
                                    <button
                                      type="button"
                                      onClick={() => setEditing(reply.id)}
                                    >
                                      Edit
                                      <span className="sr-only"> reply</span>
                                    </button>
                                  )}
                                  {(admin || reply.author_id === me) && (
                                    <button
                                      type="button"
                                      disabled={busy}
                                      onClick={async () => {
                                        if (
                                          await askFirst(
                                            "Delete this reply?",
                                            "Delete",
                                          )
                                        )
                                          void send({
                                            action: "delete-reply",
                                            id: reply.id,
                                          });
                                      }}
                                    >
                                      Delete
                                      <span className="sr-only"> reply</span>
                                    </button>
                                  )}
                                </p>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                    {replyTo === item.id && (
                      <form
                        className="room-reply-form"
                        onSubmit={(event) => {
                          event.preventDefault();
                          const body = String(
                            new FormData(event.currentTarget).get("body") || "",
                          ).trim();
                          if (body)
                            void send({
                              action: "reply",
                              post_id: item.id,
                              body,
                            }).then((saved) => saved && setReplyTo(""));
                        }}
                      >
                        <textarea
                          name="body"
                          rows={2}
                          maxLength={2000}
                          aria-label="Your reply"
                          placeholder={`Reply to ${item.author}`}
                          autoFocus
                          required
                        />
                        <div className="room-form-actions">
                          <button
                            type="button"
                            className="button button-outline"
                            onClick={() => setReplyTo("")}
                          >
                            Cancel
                          </button>
                          <button
                            className="button button-navy"
                            disabled={busy}
                          >
                            Send reply
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                </article>
              </div>
            );
          })}
        </div>
        {past && (
          <p className="room-older">
            <Link href={`/portal/staffroom?channel=${channel.id}`}>
              Go to the newest messages
            </Link>
          </p>
        )}

        <div className="room-dock">
          {below && last && (
            <button type="button" className="room-new" onClick={toEnd}>
              <ArrowDown size={15} aria-hidden="true" />
              New messages
            </button>
          )}
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <form
            className="room-compose"
            key={`${channel.id}-${round}`}
            onSubmit={(event) => {
              event.preventDefault();
              void post(event.currentTarget);
            }}
          >
            {attaching && (
              <FilePicker
                name="file"
                label="Choose a file to send"
                mimes={documentMimes}
              />
            )}
            <div className="room-compose-row">
              <button
                type="button"
                className="room-icon"
                aria-expanded={attaching}
                onClick={() => setAttaching((on) => !on)}
              >
                <Plus
                  size={20}
                  aria-hidden="true"
                  className={attaching ? "turned" : undefined}
                />
                <span className="sr-only">Attach a file</span>
              </button>
              <textarea
                name="body"
                rows={1}
                maxLength={4000}
                aria-label={`Message ${channel.name}`}
                placeholder={`Message ${channel.name}`}
                onKeyDown={(event) => {
                  // Enter sends with a keyboard. On a phone it starts a new
                  // line, and the button sends.
                  if (
                    event.key === "Enter" &&
                    !event.shiftKey &&
                    !event.nativeEvent.isComposing &&
                    window.matchMedia("(hover: hover)").matches
                  ) {
                    event.preventDefault();
                    event.currentTarget.form?.requestSubmit();
                  }
                }}
              />
              <button className="room-send" disabled={busy}>
                <SendHorizontal size={19} aria-hidden="true" />
                <span className="sr-only">{busy ? "Sending" : "Send"}</span>
              </button>
            </div>
          </form>
        </div>
      </section>
    </div>
  );
}
