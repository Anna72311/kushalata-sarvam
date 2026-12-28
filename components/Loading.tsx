export default function Loading({ text = "Preparing your learning adventure" }: { text?: string }) {
  return (
    <div className="loading" role="status" aria-live="polite">
      <img src="/loading-spinner.png" alt="" className="loading-spin" />
      <div className="loading-title">Loading…</div>
      <div className="loading-sub">{text}</div>
    </div>
  );
}
