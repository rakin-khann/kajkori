"use client";

/** Client-side provider wrapper for the root server layout. */
import { AuthProvider } from "../lib/auth";

export default function Providers({ children }: { children: React.ReactNode }) {
  return <AuthProvider>{children}</AuthProvider>;
}
