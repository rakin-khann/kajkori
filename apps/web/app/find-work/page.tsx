"use client";

/** Find work — full feed browser with filters, search, sort and pagination. */
import { useEffect, useState } from "react";
import AppShell from "../../components/app-shell";
import Feed from "../../components/feed";

export default function FindWorkPage() {
  const [category, setCategory] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setCategory(params.get("category") || "");
  }, []);

  return (
    <AppShell wide>
      <div className="pageHead">
        <h1>কাজ খুঁজুন</h1>
        <p>সারা দেশের খোলা কাজ — ফিল্টার ও সার্চ দিয়ে দ্রুত খুঁজে নিন।</p>
      </div>
      <Feed showFilters fixedCategory={category} />
    </AppShell>
  );
}
