import { Gears } from "@/components/gears";

// The finished page arrives hidden, after the footer. Tailwind hides it with an
// "important" rule in its base layer, and only an earlier layer can overrule
// that: "important" turns the usual order of layers around.
const withoutScripts = `.loading-screen{display:none}
@layer theme{div[hidden][id^="S:"]{display:block!important}}
body{display:flex;flex-direction:column}
body>footer{order:1}`;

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
        <style>{withoutScripts}</style>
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
