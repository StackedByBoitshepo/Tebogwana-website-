"use client";
import { gearPath } from "@/lib/gear";

// The last resort: it replaces the whole document when even the site's frame
// fails, so it brings its own styles and depends on nothing else loading.
const styles = `
body{margin:0;min-height:100vh;display:grid;place-items:center;background:#153dc4;color:#fff;font:400 17px/1.6 system-ui,"Segoe UI",Roboto,Arial,sans-serif}
main{max-width:520px;padding:40px 24px}
svg{width:84px;fill:#ffd42a;display:block}
h1{margin:28px 0 0;font:400 clamp(36px,9vw,54px)/1.05 Georgia,"Times New Roman",serif;letter-spacing:-.02em;text-wrap:balance}
p{margin:18px 0 0}
a{color:inherit}
button{margin-top:28px;min-height:49px;padding:0 24px;border:0;background:#ffd42a;color:#153dc4;font:600 16px/1 inherit;font-family:inherit;cursor:pointer}
button:focus-visible,a:focus-visible{outline:3px solid #fff;outline-offset:3px}`;

export default function GlobalError({ retry }: { retry: () => void }) {
  return (
    <html lang="en-ZA">
      <body>
        <title>Something has jammed | Tebogwana</title>
        <style>{styles}</style>
        <main>
          <svg viewBox="-34 -34 68 68" aria-hidden="true">
            <path fillRule="evenodd" d={gearPath(12)} />
          </svg>
          <h1>Something has jammed.</h1>
          <p>
            The Tebogwana website could not load. The fault is on our side, not
            yours. Try again in a moment.
          </p>
          <button type="button" onClick={() => retry()}>
            Try again
          </button>
          <p>
            Need the school now? Call{" "}
            <a href="tel:+27128820851">(012) 882 0851</a>
          </p>
        </main>
      </body>
    </html>
  );
}
