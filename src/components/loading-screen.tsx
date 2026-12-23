import { Gears } from "@/components/gears";

/**
 * Shown while a page is on its way. It waits a moment before it appears, so a
 * quick page never flashes it, and says so if the wait gets long.
 */
export function LoadingScreen({
  tone = "light",
}: {
  tone?: "light" | "blue" | "workspace";
}) {
  const body = (
    <>
      <div className="loading-body">
        <Gears />
        <p role="status">Loading the page</p>
        <p className="loading-slow" aria-hidden="true">
          Still working. Your connection may be slow.
        </p>
      </div>
      {/* The finished page is moved into place by a script. Without scripts,
          show it where it is instead of leaving the gears turning forever. */}
      <noscript>
        <style>{`.loading-screen{display:none}div[hidden][id^="S:"]{display:block!important}`}</style>
      </noscript>
    </>
  );
  const name = `loading-screen loading-${tone}`;
  // The workspace already has its own main area around this.
  return tone === "workspace" ? (
    <div className={name}>{body}</div>
  ) : (
    <main id="main-content" className={name}>
      {body}
    </main>
  );
}
