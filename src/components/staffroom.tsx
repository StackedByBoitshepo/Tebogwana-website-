"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Pin, PinOff, Reply, Trash2 } from "lucide-react";

export type Post = {
  id: string;
  body: string;
  pinned: boolean;
  created_at: string;
  author_id: string;
  author: string;
  replies: {
    id: string;
    body: string;
    created_at: string;
    author_id: string;
    author: string;
  }[];
};

function initials(name: string) {
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return parts.map((p) => p[0]?.toUpperCase() || "").join("") || "?";
}

function when(value: string) {
  const at = new Date(value);
  const minutes = Math.round((Date.now() - at.getTime()) / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  if (minutes < 60 * 24) return `${Math.round(minutes / 60)}h ago`;
  return at.toLocaleString("en-ZA", {
    timeZone: "Africa/Johannesburg",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function Staffroom({
  posts,
  me,
  canPin,
}: {
  posts: Post[];
  me: string;
  canPin: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [replyTo, setReplyTo] = useState("");

  // A room is only useful if new messages turn up. Look again when someone
  // comes back to the tab, and once a minute while they are here. Whatever is
  // being typed is left alone.
  useEffect(() => {
    const look = () => {
      if (document.visibilityState === "visible") router.refresh();
    };
    document.addEventListener("visibilitychange", look);
    const timer = setInterval(look, 60000);
    return () => {
      document.removeEventListener("visibilitychange", look);
      clearInterval(timer);
    };
  }, [router]);

  async function send(payload: Record<string, unknown>) {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/portal/staffroom", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "That did not save.");
      router.refresh();
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : "That did not save.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="room">
      <form
        className="room-compose"
        onSubmit={(event) => {
          event.preventDefault();
          const form = event.currentTarget;
          const value = String(new FormData(form).get("body") || "").trim();
          if (!value) return;
          void send({ action: "post", body: value }).then((saved) => {
            if (saved) form.reset();
          });
        }}
      >
        <textarea
          name="body"
          rows={3}
          maxLength={4000}
          aria-label="Message to all staff"
          placeholder="Write a message to all staff…"
          required
        />
        <div className="room-compose-actions">
          <span>Everyone with a staff account can read this.</span>
          <button className="button button-navy" disabled={busy}>
            {busy ? "Posting…" : "Post"}
          </button>
        </div>
      </form>

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      {posts.length === 0 && (
        <p className="room-empty">
          No messages yet. Write the first one above.
        </p>
      )}

      {posts.map((post) => (
        <article
          className={`room-post${post.pinned ? " pinned" : ""}`}
          key={post.id}
        >
          {post.pinned && (
            <p className="room-pinned-flag">
              <Pin size={12} aria-hidden="true" /> Pinned
            </p>
          )}
          <header>
            <span className="ws-avatar" aria-hidden="true">
              {initials(post.author)}
            </span>
            <span className="room-meta">
              <strong>{post.author}</strong>
              <small suppressHydrationWarning>{when(post.created_at)}</small>
            </span>
            <span className="room-tools">
              {canPin && (
                <button
                  type="button"
                  disabled={busy}
                  title={post.pinned ? "Unpin" : "Pin to the top"}
                  onClick={() =>
                    send({ action: "pin", id: post.id, pinned: !post.pinned })
                  }
                >
                  {post.pinned ? <PinOff size={14} /> : <Pin size={14} />}
                  <span className="sr-only">
                    {post.pinned ? "Unpin post" : "Pin post"}
                  </span>
                </button>
              )}
              {(canPin || post.author_id === me) && (
                <button
                  type="button"
                  disabled={busy}
                  title="Delete"
                  onClick={() => {
                    if (window.confirm("Delete this post and its replies?"))
                      void send({ action: "delete-post", id: post.id });
                  }}
                >
                  <Trash2 size={14} />
                  <span className="sr-only">Delete post</span>
                </button>
              )}
            </span>
          </header>
          <p className="room-body">{post.body}</p>

          {post.replies.map((reply) => (
            <div className="room-reply" key={reply.id}>
              <span className="ws-avatar small" aria-hidden="true">
                {initials(reply.author)}
              </span>
              <div>
                <p className="room-meta-inline">
                  <strong>{reply.author}</strong>
                  <small suppressHydrationWarning>
                    {when(reply.created_at)}
                  </small>
                  {(canPin || reply.author_id === me) && (
                    <button
                      type="button"
                      className="room-remove-reply"
                      disabled={busy}
                      onClick={() => {
                        if (window.confirm("Delete this reply?"))
                          void send({ action: "delete-reply", id: reply.id });
                      }}
                    >
                      Delete
                    </button>
                  )}
                </p>
                <p className="room-body">{reply.body}</p>
              </div>
            </div>
          ))}

          {replyTo === post.id ? (
            <form
              className="room-reply-form"
              onSubmit={(event) => {
                event.preventDefault();
                const form = event.currentTarget;
                const value = String(
                  new FormData(form).get("body") || "",
                ).trim();
                if (!value) return;
                void send({
                  action: "reply",
                  post_id: post.id,
                  body: value,
                }).then((saved) => {
                  if (saved) {
                    form.reset();
                    setReplyTo("");
                  }
                });
              }}
            >
              <textarea
                name="body"
                rows={2}
                maxLength={2000}
                aria-label="Your reply"
                placeholder="Write a reply…"
                autoFocus
                required
              />
              <div className="room-compose-actions">
                <button
                  type="button"
                  className="text-link"
                  onClick={() => setReplyTo("")}
                >
                  Cancel
                </button>
                <button className="button button-navy" disabled={busy}>
                  Reply
                </button>
              </div>
            </form>
          ) : (
            <button
              type="button"
              className="room-reply-open"
              onClick={() => setReplyTo(post.id)}
            >
              <Reply size={13} aria-hidden="true" />
              Reply
            </button>
          )}
        </article>
      ))}
    </div>
  );
}
