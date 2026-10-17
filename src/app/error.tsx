"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main id="main-content" className="empty-state">
      <h1>This page couldn’t be loaded.</h1>
      <p>Please try again in a moment.</p>
      <button className="button button-navy" onClick={reset}>
        Try again
      </button>
    </main>
  );
}
