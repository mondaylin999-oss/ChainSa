"use client";

export default function GlobalError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <html lang="en" translate="no">
      <body translate="no" style={{ margin: 0, fontFamily: "Inter, system-ui, sans-serif", background: "#0a1228", color: "#e9edfa" }}>
        <main role="alert" style={{ maxWidth: 560, margin: "48px auto", padding: 24 }}>
          <h1>This page could not stay in sync</h1>
          <p>The screen hit a browser display error and stopped updating. Reload to continue.</p>
          {error.message ? <p>{error.message}</p> : null}
          <button type="button" onClick={() => retry()}>Reload</button>
        </main>
      </body>
    </html>
  );
}
