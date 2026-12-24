"use client";

/** Error + retry block for failed queries (never fakes data). */
import { IconRefresh } from "./icons";

export default function ErrorRetry({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="callout calloutWarn card" role="alert" style={{ display: "flex", gap: 12, alignItems: "center" }}>
      <div style={{ flex: 1 }}>
        <b>তথ্য আনা যায়নি।</b>
        <span> {message}</span>
      </div>
      <button className="btn btnSoft btnSm" onClick={onRetry}>
        <IconRefresh width={15} height={15} /> আবার চেষ্টা
      </button>
    </div>
  );
}
